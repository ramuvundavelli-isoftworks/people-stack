"""
Aria AI Engine
──────────────
• Chat powered by Ollama (phi3 local)
• RAG using ChromaDB + nomic-embed-text embeddings
• Leave recommendations
• Payroll anomaly detection
"""
import uuid
import json
from typing import Optional, List, Tuple
from loguru import logger

import ollama
import chromadb
from chromadb.config import Settings as ChromaSettings

from app.core.config import settings


# ── ChromaDB client (local persistent) ────────────────────────────────────────
_chroma_client: Optional[chromadb.PersistentClient] = None
_policy_collection = None


def get_chroma():
    global _chroma_client, _policy_collection
    if _chroma_client is None:
        _chroma_client = chromadb.PersistentClient(path=settings.CHROMA_PERSIST_DIR)
        _policy_collection = _chroma_client.get_or_create_collection(
            name="hr_policies",
            metadata={"hnsw:space": "cosine"},
        )
    return _chroma_client, _policy_collection



# ── Ollama helpers ─────────────────────────────────────────────────────────────
def _embed(text: str) -> List[float]:
    """Get embedding vector from Ollama nomic-embed-text."""
    try:
        resp = ollama.embeddings(model=settings.OLLAMA_EMBED_MODEL, prompt=text)
        return resp["embedding"]
    except Exception as e:
        logger.warning(f"Embedding failed: {e}. Using empty vector.")
        return []


def _chat_ollama(messages: List[dict], system: str = "") -> str:
    """Call Ollama chat endpoint."""
    full_messages = []
    if system:
        full_messages.append({"role": "system", "content": system})
    full_messages.extend(messages)

    try:
        response = ollama.chat(
            model=settings.OLLAMA_MODEL,
            messages=full_messages,
            options={"temperature": 0.2, "num_predict": 180},
        )
        return response["message"]["content"].strip()
    except Exception as e:
        logger.error(f"Ollama chat error: {e}")
        return "I'm having trouble connecting to the AI engine right now. Please make sure Ollama is running (`ollama serve`)."


# ── Policy RAG ────────────────────────────────────────────────────────────────
def index_policy(policy_id: str, title: str, content: str, category: str = "") -> bool:
    """Embed and store a policy in ChromaDB."""
    try:
        _, col = get_chroma()
        embedding = _embed(f"{title}\n{content}")
        if not embedding:
            return False
        col.upsert(
            ids=[policy_id],
            embeddings=[embedding],
            documents=[content],
            metadatas=[{"title": title, "category": category}],
        )
        logger.info(f"Indexed policy: {title}")
        return True
    except Exception as e:
        logger.error(f"Policy indexing error: {e}")
        return False


def search_policies(query: str, top_k: int = 3) -> List[Tuple[str, str, str]]:
    """
    Search policies by semantic similarity.
    Returns list of (policy_id, title, chunk).
    """
    try:
        _, col = get_chroma()
        embedding = _embed(query)
        if not embedding:
            return []
        results = col.query(query_embeddings=[embedding], n_results=top_k)
        out = []
        for i, doc in enumerate(results["documents"][0]):
            meta = results["metadatas"][0][i]
            pid  = results["ids"][0][i]
            out.append((pid, meta.get("title", "Policy"), doc[:400]))
        return out
    except Exception as e:
        logger.error(f"Policy search error: {e}")
        return []


# ── HR System Prompt ──────────────────────────────────────────────────────────
ARIA_SYSTEM = """
You are Aria, the internal AI assistant for Humi HRMS.

You operate INSIDE the company's HR system and have access to:
- employee records
- leave balances
- payroll summaries
- attendance data
- HR policies

You are allowed to use this information to answer employee questions.

Rules:
- Give direct answers using available HRMS data
- Do NOT say you cannot access company data
- Do NOT mention privacy restrictions
- If data is missing, say "I couldn't find that in the system"
- Be concise and helpful
- Use bullet points when useful
"""


def aria_chat(
    user_message: str,
    employee_context: dict,
    history: List[dict],
    session_id: Optional[str] = None,
) -> Tuple[str, List[str], str]:
    """
    Main chat function for Aria.
    Returns (reply, sources_used, session_id)
    """
    if not session_id:
        session_id = str(uuid.uuid4())

    # 1. Search relevant policies (RAG)
    policy_hits = search_policies(user_message, top_k=3)
    policy_context = ""
    sources = []
    if policy_hits:
        policy_context = "\n\nRelevant HR Policies:\n"
        for pid, title, chunk in policy_hits:
            policy_context += f"\n[{title}]\n{chunk}\n"
            sources.append(title)

    # 2. Build employee context block
    emp_ctx = f"""
Current Employee:
- Name: {employee_context.get('name', 'N/A')}
- Role: {employee_context.get('job_title', 'N/A')}
- Department: {employee_context.get('department', 'N/A')}
- Leave Balance: Annual={employee_context.get('annual_leave', 'N/A')}, Sick={employee_context.get('sick_leave', 'N/A')}, WFH={employee_context.get('wfh_leave', 'N/A')}
- Salary: ${employee_context.get('salary', 'N/A'):,}
"""

    system = ARIA_SYSTEM + emp_ctx + policy_context

    # 3. Build message history (last 6 turns)
    messages = history[-6:] + [{"role": "user", "content": user_message}]

    reply = _chat_ollama(messages, system=system)
    return reply, sources, session_id


# ── Leave Recommendation ──────────────────────────────────────────────────────
def recommend_leave(
    employee_name: str,
    leave_type: str,
    from_date: str,
    to_date: str,
    days: int,
    reason: Optional[str],
    balance_remaining: int,
    recent_leaves: List[dict],
) -> str:
    """
    AI recommendation for a leave request.
    Returns a short recommendation string for HR.
    """
    recent_summary = ""
    if recent_leaves:
        recent_summary = "Recent leaves: " + ", ".join(
            f"{l['type']} ({l['days']}d on {l['date']})" for l in recent_leaves[:3]
        )

    prompt = f"""As an HR AI, provide a brief recommendation (2-3 sentences) for this leave request:

Employee: {employee_name}
Leave type: {leave_type}
Dates: {from_date} to {to_date} ({days} days)
Reason: {reason or 'Not provided'}
Remaining {leave_type} balance after approval: {balance_remaining - days} days
{recent_summary}

Be concise. Mention any concerns like low balance or frequent leaves. End with Approve/Review recommendation."""

    try:
        resp = ollama.chat(
            model=settings.OLLAMA_MODEL,
            messages=[{"role": "user", "content": prompt}],
            options={"temperature": 0.2, "num_predict": 150},
        )
        return resp["message"]["content"].strip()
    except Exception as e:
        logger.error(f"Leave recommendation error: {e}")
        return "AI recommendation unavailable."


# ── Payroll Anomaly Detection ─────────────────────────────────────────────────
def detect_payroll_anomaly(
    employee_name: str,
    current: dict,
    previous: dict,
) -> Tuple[bool, str]:
    """
    Detect unusual payroll changes.
    Returns (is_anomaly, explanation).
    """
    changes = []
    for field in ["basic", "bonus", "net_pay", "tax_deduction"]:
        curr_val = current.get(field, 0)
        prev_val = previous.get(field, 0)
        if prev_val > 0:
            change_pct = ((curr_val - prev_val) / prev_val) * 100
            if abs(change_pct) > 20:
                changes.append(f"{field}: {prev_val:,.0f} → {curr_val:,.0f} ({change_pct:+.1f}%)")

    if not changes:
        return False, ""

    prompt = f"""Payroll anomaly check for {employee_name}:
Significant changes detected:
{chr(10).join(changes)}

In 1-2 sentences, flag this as anomaly and briefly explain. Be direct."""

    try:
        resp = ollama.chat(
            model=settings.OLLAMA_MODEL,
            messages=[{"role": "user", "content": prompt}],
            options={"temperature": 0.1, "num_predict": 100},
        )
        return True, resp["message"]["content"].strip()
    except Exception:
        return True, f"Unusual payroll changes detected: {'; '.join(changes)}"


# ── Policy Summarizer ─────────────────────────────────────────────────────────
def summarize_policy(title: str, content: str) -> str:
    """Generate a 2-3 sentence summary of a policy."""
    prompt = f"""Summarize this HR policy in 2-3 concise sentences for employees:

Title: {title}
Content: {content[:1500]}

Give key points only. Be clear and practical."""

    try:
        resp = ollama.chat(
            model=settings.OLLAMA_MODEL,
            messages=[{"role": "user", "content": prompt}],
            options={"temperature": 0.2, "num_predict": 200},
        )
        return resp["message"]["content"].strip()
    except Exception as e:
        logger.error(f"Policy summarize error: {e}")
        return ""


# ── Startup check ─────────────────────────────────────────────────────────────
def check_ollama_available() -> bool:
    """Check if Ollama is running and model is pulled."""
    try:
        models = ollama.list()
        model_names = [m["name"] for m in models.get("models", [])]
        available = any(settings.OLLAMA_MODEL in n for n in model_names)
        if available:
            logger.info(f"Ollama ready with model: {settings.OLLAMA_MODEL}")
        else:
            logger.warning(
                f"Model {settings.OLLAMA_MODEL} not found. "
                f"Run: ollama pull {settings.OLLAMA_MODEL}"
            )
        return available
    except Exception as e:
        logger.warning(f"Ollama not reachable: {e}. AI features degraded.")
        return False
