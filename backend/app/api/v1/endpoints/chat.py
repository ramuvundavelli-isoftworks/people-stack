from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import UUID
import uuid, json

from app.core.database import get_db
from app.core.security import get_current_user, require_hr_admin
from app.models.employee import Employee
from app.models.policy import Policy, ChatHistory
from app.schemas.schemas import PolicyCreate, PolicyOut, PolicyDetail, ChatMessage, ChatResponse
from app.ai.engine import aria_chat, index_policy, search_policies, summarize_policy

router     = APIRouter(prefix="/policies", tags=["policies"])
chat_router = APIRouter(prefix="/chat", tags=["chat"])


# ── Policies ──────────────────────────────────────────────────────────────────
@router.get("", response_model=List[PolicyOut])
def list_policies(
    search: Optional[str] = None,
    category: Optional[str] = None,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    q = db.query(Policy).filter(Policy.is_active == True)
    if search:
        q = q.filter(
            Policy.title.ilike(f"%{search}%") |
            Policy.content.ilike(f"%{search}%") |
            Policy.category.ilike(f"%{search}%")
        )
    if category:
        q = q.filter(Policy.category == category)
    return q.order_by(Policy.title).all()


@router.get("/{policy_id}", response_model=PolicyDetail)
def get_policy(policy_id: UUID, db: Session = Depends(get_db), _=Depends(get_current_user)):
    p = db.query(Policy).filter(Policy.id == policy_id, Policy.is_active == True).first()
    if not p:
        raise HTTPException(404, "Policy not found")
    return p


@router.post("", response_model=PolicyOut, status_code=201)
def create_policy(
    data: PolicyCreate,
    db: Session = Depends(get_db),
    _=Depends(require_hr_admin),
):
    # AI summary
    summary = summarize_policy(data.title, data.content)

    policy = Policy(
        title=data.title,
        category=data.category,
        content=data.content,
        summary=summary,
        icon=data.icon or "📄",
    )
    db.add(policy)
    db.flush()

    # Index into ChromaDB for RAG
    ok = index_policy(str(policy.id), data.title, data.content, data.category or "")
    policy.indexed = ok
    db.commit()
    db.refresh(policy)
    return policy


@router.delete("/{policy_id}", status_code=204)
def delete_policy(policy_id: UUID, db: Session = Depends(get_db), _=Depends(require_hr_admin)):
    p = db.query(Policy).filter(Policy.id == policy_id).first()
    if not p:
        raise HTTPException(404, "Policy not found")
    p.is_active = False
    db.commit()


# ── REST Chat endpoint ─────────────────────────────────────────────────────────
@chat_router.post("", response_model=ChatResponse)
def chat(
    msg: ChatMessage,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    lb = current_user.leave_balance
    emp_ctx = {
        "name": current_user.full_name,
        "job_title": current_user.job_title or "N/A",
        "department": current_user.department.name if current_user.department else "N/A",
        "salary": float(current_user.salary),
        "annual_leave": lb.remaining_annual if lb else 12,
        "sick_leave": lb.remaining_sick if lb else 5,
        "wfh_leave": lb.remaining_wfh if lb else 15,
    }

    # Load history for this session
    session_id = msg.session_id or str(uuid.uuid4())
    raw_history = (
        db.query(ChatHistory)
        .filter(ChatHistory.employee_id == str(current_user.id), ChatHistory.session_id == session_id)
        .order_by(ChatHistory.created_at.asc())
        .limit(10)
        .all()
    )
    history = [{"role": h.role, "content": h.content} for h in raw_history]

    # reply, sources, session_id = aria_chat(msg.message, emp_ctx, history, session_id)
    user_text = msg.message.lower()

    # ── Intent: total employees ─────────────────────────────
    if "how many employees" in user_text or "total employees" in user_text:
        total = db.query(Employee).filter(Employee.is_active == True).count()
        reply = f"There are currently {total} active employees in the system."
        sources = []

    # ── Intent: my leave balance ────────────────────────────
    elif "my leave balance" in user_text:
        reply = (
            f"Your leave balances:\n"
            f"• Annual: {emp_ctx['annual_leave']} days\n"
            f"• Sick: {emp_ctx['sick_leave']} days\n"
            f"• Work-from-home: {emp_ctx['wfh_leave']} days"
        )
        sources = []

    # ── Default → AI ───────────────────────────────────────
    else:
        reply, sources, session_id = aria_chat(msg.message, emp_ctx, history, session_id)

    # Persist
    db.add(ChatHistory(employee_id=str(current_user.id), role="user", content=msg.message, session_id=session_id))
    db.add(ChatHistory(employee_id=str(current_user.id), role="assistant", content=reply, session_id=session_id))
    db.commit()

    return ChatResponse(reply=reply, session_id=session_id, sources=sources)


@chat_router.get("/history")
def chat_history(
    session_id: Optional[str] = None,
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: Employee = Depends(get_current_user),
):
    q = db.query(ChatHistory).filter(ChatHistory.employee_id == str(current_user.id))
    if session_id:
        q = q.filter(ChatHistory.session_id == session_id)
    return q.order_by(ChatHistory.created_at.asc()).limit(limit).all()


# ── WebSocket Chat (for real-time streaming) ───────────────────────────────────
@chat_router.websocket("/ws/{employee_id}")
async def websocket_chat(websocket: WebSocket, employee_id: str, db: Session = Depends(get_db)):
    """
    WebSocket endpoint for real-time chat with Aria.
    Send JSON: {"message": "...", "session_id": "..."}
    Receive JSON: {"reply": "...", "sources": [...], "session_id": "..."}
    """
    await websocket.accept()
    session_id = str(uuid.uuid4())

    emp = db.query(Employee).filter(Employee.id == employee_id).first()
    if not emp:
        await websocket.send_json({"error": "Employee not found"})
        await websocket.close()
        return

    lb = emp.leave_balance
    emp_ctx = {
        "name": emp.full_name,
        "job_title": emp.job_title or "N/A",
        "department": emp.department.name if emp.department else "N/A",
        "salary": float(emp.salary),
        "annual_leave": lb.remaining_annual if lb else 12,
        "sick_leave": lb.remaining_sick if lb else 5,
        "wfh_leave": lb.remaining_wfh if lb else 15,
    }

    try:
        while True:
            data = await websocket.receive_json()
            user_msg = data.get("message", "").strip()
            session_id = data.get("session_id", session_id)

            if not user_msg:
                continue

            # Load history
            raw = (
                db.query(ChatHistory)
                .filter(ChatHistory.employee_id == employee_id, ChatHistory.session_id == session_id)
                .order_by(ChatHistory.created_at.asc()).limit(10).all()
            )
            history = [{"role": h.role, "content": h.content} for h in raw]

            reply, sources, session_id = aria_chat(user_msg, emp_ctx, history, session_id)

            db.add(ChatHistory(employee_id=employee_id, role="user", content=user_msg, session_id=session_id))
            db.add(ChatHistory(employee_id=employee_id, role="assistant", content=reply, session_id=session_id))
            db.commit()

            await websocket.send_json({"reply": reply, "sources": sources, "session_id": session_id})

    except WebSocketDisconnect:
        pass
