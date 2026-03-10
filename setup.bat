@echo off
REM ═══════════════════════════════════════════════════════════════════════════
REM  Humi HRMS — Windows Local Setup Script
REM  Run once: setup.bat
REM ═══════════════════════════════════════════════════════════════════════════

echo.
echo  ██╗  ██╗██╗   ██╗███╗   ███╗██╗
echo  ██║  ██║██║   ██║████╗ ████║██║
echo  ███████║██║   ██║██╔████╔██║██║
echo  ██╔══██║██║   ██║██║╚██╔╝██║██║
echo  ██║  ██║╚██████╔╝██║ ╚═╝ ██║██║
echo  ╚═╝  ╚═╝ ╚═════╝ ╚═╝     ╚═╝╚═╝
echo.
echo  HRMS — Local Windows Setup
echo ════════════════════════════════════

REM ── Check Python ─────────────────────────────────────────────────────────────
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python not found. Install Python 3.11+ from https://python.org
    pause & exit /b 1
)
echo [OK] Python found

REM ── Check Node.js ────────────────────────────────────────────────────────────
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js not found. Install from https://nodejs.org
    pause & exit /b 1
)
echo [OK] Node.js found

REM ── Create .env from example ──────────────────────────────────────────────────
if not exist "backend\.env" (
    copy backend\.env.example backend\.env
    echo [CREATED] backend\.env — EDIT YOUR POSTGRES PASSWORD IN THIS FILE!
    echo.
    echo   Open backend\.env and set DB_PASSWORD=your_password
    echo.
    pause
)

REM ── Backend virtualenv ────────────────────────────────────────────────────────
echo.
echo [1/4] Setting up Python virtual environment...
cd backend
if not exist "venv" (
    python -m venv venv
    echo [OK] Virtual environment created
)

call venv\Scripts\activate.bat
echo [OK] Virtual environment activated

echo [2/4] Installing Python dependencies (this takes ~2 minutes)...
pip install -r requirements.txt --quiet
if errorlevel 1 (
    echo [ERROR] pip install failed. Check your internet connection.
    pause & exit /b 1
)
echo [OK] Backend dependencies installed

cd ..

REM ── Frontend ──────────────────────────────────────────────────────────────────
echo [3/4] Installing frontend dependencies...
cd frontend
call npm install --silent
if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause & exit /b 1
)
echo [OK] Frontend dependencies installed
cd ..

REM ── Create DB ─────────────────────────────────────────────────────────────────
echo [4/4] Creating PostgreSQL database...
psql -U postgres -c "CREATE DATABASE humi_hrms;" >nul 2>&1
if errorlevel 1 (
    echo [INFO] Database may already exist - continuing...
) else (
    echo [OK] Database humi_hrms created
)

echo.
echo ════════════════════════════════════════════════════════════
echo  Setup complete!
echo.
echo  Next steps:
echo  1. Make sure Ollama is installed: https://ollama.ai
echo  2. Pull the AI model: ollama pull phi3
echo  3. Run the app: start.bat
echo ════════════════════════════════════════════════════════════
echo.
pause
