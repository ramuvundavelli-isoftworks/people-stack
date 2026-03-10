# PeopleStack — Modern HR & Workforce Platform

A full-stack enterprise HR platform with AI, built on FastAPI + PostgreSQL + React. Manage your entire workforce — employees, leave, payroll, attendance, performance, and more — in one beautiful app.

---

## Tech Stack

| Layer       | Technology                              |
|-------------|-----------------------------------------|
| Backend     | Python FastAPI                          |
| Database    | PostgreSQL + SQLAlchemy ORM             |
| AI Engine   | Ollama (phi3) — runs fully locally      |
| Vector DB   | ChromaDB — local, no server needed      |
| Auth        | JWT + bcrypt                            |
| Frontend    | React 18 + Vite + Tailwind CSS          |

---

## Quick Start (Windows)

### Prerequisites

- Python 3.11+ — https://python.org
- Node.js 18+ — https://nodejs.org
- PostgreSQL — https://postgresql.org/download/windows
- Ollama — https://ollama.ai

### Step 1 — Pull AI models

```bat
ollama pull phi3
ollama pull nomic-embed-text
```

### Step 2 — Configure database

```bat
REM Copy backend\.env.example → backend\.env
REM Then set your PostgreSQL password:
DB_PASSWORD=your_postgres_password
```

### Step 3 — One-time setup

```bat
setup.bat
```

### Step 4 — Start everything

```bat
start.bat
```

Opens at **http://localhost:5173**

---

## Demo Accounts

Visit **http://localhost:5173/landing** to explore the landing page, then click any demo account to sign in instantly.

| Role        | Email             | Password   | Access                          |
|-------------|-------------------|------------|---------------------------------|
| Super Admin | admin@humi.hr     | Admin123!  | Full platform + admin panel     |
| HR Director | priya@humi.hr     | Pass123!   | All HR modules + payroll        |
| Employee    | liam@humi.hr      | Pass123!   | Self-service portal             |

---

## HR Modules

| Module              | Description                                          |
|---------------------|------------------------------------------------------|
| Employee Management | Directory, profiles, org chart, onboarding           |
| Leave Management    | Requests, approvals, balances, AI recommendations    |
| Payroll             | Payslips, deductions, anomaly detection via AI       |
| Attendance          | Clock in/out, timesheets, overtime                   |
| Performance         | Goals, KPIs, 360° reviews                            |
| AI Assistant        | Aria chatbot — RAG-powered HR copilot                |
| Recruitment         | Job postings, candidate pipeline, hiring             |
| Expenses            | Submit, approve and track claims                     |
| Assets              | Equipment tracking and assignment                    |
| Reports & Analytics | Custom dashboards, executive summaries               |
| Org Chart           | Visual hierarchy and reporting lines                 |
| Holiday Calendar    | Company-wide and department holidays                 |
| Audit Logs          | Full activity trail (admin only)                     |
| Policies            | Knowledge base with vector search                    |

---

## Project Structure

```
peoplestack/
├── .gitignore
├── setup.bat                     ← One-time setup (Windows)
├── start.bat                     ← Start all services
├── seed.bat                      ← Re-seed demo data
│
├── backend/
│   ├── .env.example              ← Copy to .env, set DB password
│   ├── requirements.txt
│   └── app/
│       ├── main.py               ← FastAPI app entry point
│       ├── core/
│       │   ├── config.py         ← Settings from .env
│       │   ├── database.py       ← SQLAlchemy engine
│       │   └── security.py       ← JWT auth helpers
│       ├── models/               ← SQLAlchemy models
│       ├── schemas/              ← Pydantic schemas
│       ├── ai/
│       │   └── engine.py         ← Ollama + ChromaDB AI engine
│       └── api/v1/endpoints/
│           ├── auth.py           ← Login / /me
│           ├── employees.py      ← CRUD + departments
│           ├── leave.py          ← Apply, approve, balance
│           ├── attendance.py     ← Clock in/out, team today
│           ├── payroll.py        ← Payslips + anomaly detection
│           ├── chat.py           ← Aria AI + WebSocket
│           └── dashboard.py      ← Stats + employee summary
│
└── frontend/
    └── src/
        ├── api/client.js         ← All API calls
        ├── hooks/
        │   ├── useAuth.jsx       ← Auth context + JWT
        │   ├── useTheme.jsx      ← Dark/light theme
        │   └── useNotifications.jsx
        ├── components/UI.jsx     ← Shared UI primitives
        ├── styles/global.css     ← Tailwind + design tokens
        └── pages/
            ├── Landing.jsx       ← Public landing page
            ├── Login.jsx         ← Sign-in + quick demo access
            ├── Dashboard.jsx     ← Clock in/out + stats
            ├── Chat.jsx          ← Aria AI chatbot
            ├── AllPages.jsx      ← Leave, Payroll, Employees, Admin
            └── ...               ← All other HR module pages
```

---

## AI Features

### Aria Chatbot (RAG)
- Powered by **phi3** via Ollama — runs 100% locally, no API keys
- Accesses your personal HR data: leave balance, payslips, attendance
- Searches HR policies using **ChromaDB** vector search (nomic-embed-text)
- Maintains conversation context within a session
- Streams responses via WebSocket

### Leave AI Recommendations
- Analyses leave balance, history and frequency when a request is submitted
- Generates a plain-English recommendation visible to HR admins on the approval screen

### Payroll Anomaly Detection
- Compares each generated payslip to the previous month
- Flags unusual changes (>20%) in salary, bonus, tax or net pay
- Explains the anomaly in plain English

### Policy Vector Search
- All HR policies are embedded and indexed in ChromaDB
- Aria retrieves the most relevant policy chunks to answer questions accurately
- Source policy documents are shown inline in the chat

---

## API Reference

Swagger UI: **http://localhost:8000/docs**

```
POST /api/v1/auth/login              Sign in
GET  /api/v1/auth/me                 Current user

GET  /api/v1/employees               List employees
POST /api/v1/employees               Create employee
GET  /api/v1/employees/{id}          Employee detail
PATCH /api/v1/employees/{id}         Update employee (HR only)

GET  /api/v1/leaves                  My leave requests
POST /api/v1/leaves                  Apply for leave
GET  /api/v1/leaves/balance          My leave balance
PATCH /api/v1/leaves/{id}/action     Approve / reject (HR)

GET  /api/v1/attendance/today        Today's status
POST /api/v1/attendance/clock-in     Clock in
POST /api/v1/attendance/clock-out    Clock out

GET  /api/v1/payroll/my-payslips     My payslips
POST /api/v1/payroll/generate        Generate payslip (admin)

GET  /api/v1/policies                List policies (searchable)
POST /api/v1/chat                    Chat with Aria
WS   /api/v1/chat/ws/{emp_id}        Streaming WebSocket chat

GET  /api/v1/dashboard/stats         Admin dashboard stats
GET  /api/v1/dashboard/my-summary    Employee dashboard summary
```

---

## Manual Start

```bat
REM Terminal 1 — Ollama
ollama serve

REM Terminal 2 — Backend
cd backend
venv\Scripts\activate
uvicorn app.main:app --reload --port 8000

REM Terminal 3 — Frontend
cd frontend
npm run dev
```

---

## Configuration

`backend/.env`:

```env
DB_PASSWORD=your_postgres_password   # required
OLLAMA_MODEL=phi3                    # or mistral, llama3
OLLAMA_EMBED_MODEL=nomic-embed-text
```

---

## Troubleshooting

**"Ollama not reachable"**
→ Run `ollama serve` in a terminal first

**"Model not found"**
→ Run `ollama pull phi3` and `ollama pull nomic-embed-text`

**Database connection error**
→ Verify `DB_PASSWORD` in `backend/.env` matches your PostgreSQL password
→ Confirm PostgreSQL is running: Windows Services → `postgresql-x64-*`

**Aria is slow to respond**
→ Expected — phi3 runs locally. First response ~10s, subsequent ones faster
→ For speed, try `OLLAMA_MODEL=phi3-mini` in `.env`

**ChromaDB errors on first run**
→ Policies are auto-seeded at startup. Visit the Policies page to trigger seeding if needed

---

## License

MIT — free for personal and commercial use.
