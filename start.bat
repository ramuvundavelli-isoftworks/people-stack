@echo off
REM ═══════════════════════════════════════════════════════════════════════════
REM  Humi HRMS — Start All Services (Windows)
REM  Runs: Ollama + FastAPI backend + React frontend
REM ═══════════════════════════════════════════════════════════════════════════

echo.
echo  Starting Humi HRMS...
echo  ════════════════════════════════════
echo.

REM ── Start Ollama (if not running) ─────────────────────────────────────────────
echo [1/3] Checking Ollama...
curl -s http://localhost:11434 >nul 2>&1
if errorlevel 1 (
    echo Starting Ollama in background...
    start "Ollama" /min ollama serve
    timeout /t 3 /nobreak >nul
) else (
    echo [OK] Ollama already running
)

REM ── Start FastAPI Backend ─────────────────────────────────────────────────────
echo [2/3] Starting FastAPI backend on http://localhost:8000 ...
start "Humi Backend" cmd /k "cd /d %~dp0backend && call venv\Scripts\activate && uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"
timeout /t 4 /nobreak >nul

REM ── Start React Frontend ──────────────────────────────────────────────────────
echo [3/3] Starting React frontend on http://localhost:5173 ...
start "Humi Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"
timeout /t 3 /nobreak >nul

echo.
echo  ════════════════════════════════════════════════════════════
echo   Humi HRMS is running!
echo.
echo   Frontend:  http://localhost:5173
echo   Backend:   http://localhost:8000
echo   API Docs:  http://localhost:8000/docs
echo.
echo   Demo logins:
echo   Employee:  sarah@humi.hr  / Pass123!
echo   HR Admin:  priya@humi.hr  / Pass123!
echo   Super:     admin@humi.hr  / Admin123!
echo  ════════════════════════════════════════════════════════════
echo.

REM Open browser
timeout /t 2 /nobreak >nul
start http://localhost:5173

echo  Press any key to stop all services...
pause >nul

REM ── Cleanup ──────────────────────────────────────────────────────────────────
taskkill /FI "WINDOWTITLE eq Humi Backend*" /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq Humi Frontend*" /F >nul 2>&1
echo Services stopped.
