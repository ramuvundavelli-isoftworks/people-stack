# 🏢 Humi HRMS — Full Stack (FastAPI + PostgreSQL + Ollama AI)

A complete enterprise HRMS with **real AI** powered by local Ollama (no API keys needed).

---

## 🏗️ Tech Stack

| Layer      | Technology                          |
|------------|-------------------------------------|
| Backend    | Python FastAPI                      |
| Database   | PostgreSQL                          |
| ORM        | SQLAlchemy                          |
| AI Engine  | Ollama (phi3) — runs locally    |
| Vector DB  | ChromaDB — local, no server needed  |
| Auth       | JWT + bcrypt                        |
| Frontend   | React 18 + Vite                     |

---

## ⚡ Quick Start (Windows)

### Prerequisites
- Python 3.11+ → https://python.org
- Node.js 18+ → https://nodejs.org
- PostgreSQL → https://postgresql.org/download/windows
- Ollama → https://ollama.ai (download & install)

### Step 1 — Pull AI model
```bat
ollama pull phi3
ollama pull nomic-embed-text
```

### Step 2 — Configure database
```bat
REM Edit backend\.env.example, save as backend\.env
REM Set your PostgreSQL password:
DB_PASSWORD=your_postgres_password
```

### Step 3 — Run setup (one time only)
```bat
setup.bat
```

### Step 4 — Start everything
```bat
start.bat
```

Opens automatically at **http://localhost:5173** 🚀

---

## 🔑 Demo Credentials

| Role       | Email               | Password  |
|------------|---------------------|-----------|
| Employee   | sarah@humi.hr       | Pass123!  |
| HR Admin   | priya@humi.hr       | Pass123!  |
| Super Admin| admin@humi.hr       | Admin123! |

---

## 📁 Project Structure

```
humi-fullstack/
├── setup.bat                    ← One-time setup (Windows)
├── start.bat                    ← Start all services
│
├── backend/
│   ├── .env.example             ← Copy to .env, set DB password
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py              ← FastAPI app + seeder
│   │   ├── core/
│   │   │   ├── config.py        ← Settings from .env
│   │   │   ├── database.py      ← SQLAlchemy engine
│   │   │   └── security.py      ← JWT auth
│   │   ├── models/              ← SQLAlchemy models
│   │   │   ├── employee.py      ← Employee + Department
│   │   │   ├── leave.py         ← LeaveRequest + LeaveBalance
│   │   │   ├── attendance.py    ← Attendance records
│   │   │   ├── payroll.py       ← Payslips
│   │   │   └── policy.py        ← Policies + ChatHistory
│   │   ├── schemas/
│   │   │   └── schemas.py       ← All Pydantic schemas
│   │   ├── ai/
│   │   │   └── engine.py        ← Ollama + ChromaDB AI engine
│   │   └── api/v1/endpoints/
│   │       ├── auth.py          ← Login + /me
│   │       ├── employees.py     ← CRUD + departments
│   │       ├── leave.py         ← Apply, approve, balance
│   │       ├── attendance.py    ← Clock in/out, team today
│   │       ├── payroll.py       ← Payslips + anomaly detection
│   │       ├── chat.py          ← Aria chat + WebSocket
│   │       └── dashboard.py     ← Stats + my summary
│
└── frontend/
    ├── src/
    │   ├── api/client.js        ← All API calls
    │   ├── hooks/
    │   │   ├── useAuth.jsx      ← Auth context
    │   │   └── useTheme.jsx     ← Dark/light theme
    │   ├── components/UI.jsx    ← Design system components
    │   └── pages/
    │       ├── Login.jsx        ← Login with demo accounts
    │       ├── Dashboard.jsx    ← Clock in/out + stats
    │       ├── Chat.jsx         ← Aria AI chatbot
    │       └── AllPages.jsx     ← Leave, Payroll, Employees, Policies, Admin
```

---

## 🎨 Frontend Enhancements

The frontend has received several improvements to make the UI more robust and user‑friendly. Key changes include:

- **Design tokens & variables** – colors, spacing, shadows and radii are managed with
  CSS custom properties. This simplifies theming and makes the UI feel more cohesive.
- **Professional visual style** – updated palette, refined typography (`Inter` font),
  subtle shadows, consistent spacing and hover states give the app a polished look.
- **Theme persistence** – user dark/light preference is stored in `localStorage` and respects
  the operating system setting.
- **Mobile responsiveness** – sidebar collapses automatically on narrow screens; a
  hamburger menu appears in the header and the search box is hidden to save space.
- **User profile page** – employees can view & update their own information from
  the new “Profile” menu option; HR admins can also sign out from this page.
- **Employee management** – HR admins can add new staff and inspect/edit profiles
  directly from the Employees page via modals.
- **Notifications** – in‑app bell icon shows system messages (e.g. leave decision,
  account creation) with unread badge and quick actions.
- **Salary privacy** – employees only see their own salary; other salaries are hidden
  in the UI and stripped server‑side unless the viewer is an HR/super admin.
- **Enhanced component library** – reusable UI primitives now support theming and
  position adjustments for overlay use.

Upcoming enhancements (work in progress):

- Calendar view for leave/attendance schedules
- File upload & preview for documents and payslips
- Integration with a data-fetching library (React Query/SWR) for client caching
- Form validation with Zod/Yup and centralized error handling
- Storybook for isolated component development and visual tests
- E2E tests via Cypress or Playwright

---

## 🤖 AI Features

### 1. Aria Chatbot (RAG)
- Powered by **phi3** via Ollama
- Has access to your personal HR data (leave balance, payslip, etc.)
- Searches HR policies using **ChromaDB vector search** (nomic-embed-text embeddings)
- Session memory — remembers conversation context
- WebSocket endpoint for real-time streaming

### 2. Leave AI Recommendations
- When you apply for leave, AI analyzes: balance remaining, leave history, frequency
- Generates a recommendation visible to HR admins on the approval screen

### 3. Payroll Anomaly Detection
- When HR generates a payslip, AI compares it to the previous month
- Flags unusual changes (>20%) in salary, bonus, tax, net pay
- Explains the anomaly in plain English

### 4. Policy RAG Search
- All HR policies are embedded and stored in ChromaDB
- When Aria answers policy questions, it finds the most relevant policy chunks
- Shows which policy documents were used as sources in the chat

---

## 🔌 API Documentation

Once running, visit **http://localhost:8000/docs** for full interactive Swagger UI.

### Key endpoints:
```
POST /api/v1/auth/login          Login
POST /api/v1/auth/logout         Logout (token invalidation placeholder)
GET  /api/v1/auth/me             Current user

GET  /api/v1/employees           List employees
POST /api/v1/employees           Create employee
GET  /api/v1/employees/{id}      Employee details
PATCH /api/v1/employees/{id}     Update employee (HR only)

GET  /api/v1/leaves              My leave requests
POST /api/v1/leaves              Apply for leave
GET  /api/v1/leaves/balance      My leave balance
PATCH /api/v1/leaves/{id}/action Approve/reject

GET  /api/v1/attendance/today    Today's status
POST /api/v1/attendance/clock-in Clock in
POST /api/v1/attendance/clock-out Clock out

GET  /api/v1/payroll/my-payslips My payslips
POST /api/v1/payroll/generate    Generate payslip (admin)

GET  /api/v1/policies            List policies (searchable)
POST /api/v1/chat                Chat with Aria AI
WS   /api/v1/chat/ws/{emp_id}    WebSocket chat

GET  /api/v1/dashboard/stats     Admin dashboard stats
GET  /api/v1/dashboard/my-summary Employee dashboard
```

---

## 🔧 Manual Start (without start.bat)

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

## ⚙️ Configuration (backend/.env)

```env
DB_PASSWORD=your_postgres_password    # ← Only this needs changing
OLLAMA_MODEL=phi3               # or mistral, phi3
OLLAMA_EMBED_MODEL=nomic-embed-text
```

---

## 🐛 Troubleshooting

**"Ollama not reachable"**
→ Run `ollama serve` in a terminal first

**"Model not found"**
→ Run `ollama pull phi3` and `ollama pull nomic-embed-text`

**Database connection error**
→ Check `backend/.env` — make sure DB_PASSWORD matches your PostgreSQL password
→ Make sure PostgreSQL service is running (Windows Services → postgresql-x64-*)

**"Aria is slow to respond"**
→ Normal! phi3 runs locally. First response takes ~10s, subsequent ones are faster.
→ Try phi3-mini for faster responses: set `OLLAMA_MODEL=phi3` in .env

**ChromaDB errors on first run**
→ Policies must be created first. Go to Policies page — they're auto-seeded on startup.

---

## 📄 License
MIT — free for commercial use.
