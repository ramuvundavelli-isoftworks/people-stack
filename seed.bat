@echo off
echo.
echo Humi HRMS - Sample Data Loader
echo ================================
echo.
echo  1. Load sample data (fresh reset)
echo  2. Check database only
echo.
set /p choice=Enter 1 or 2: 

cd /d "%~dp0backend"

call venv\Scripts\activate.bat

if "%choice%"=="1" (
    echo.
    echo Resetting and loading sample data...
    python seed.py --reset
) else if "%choice%"=="2" (
    python seed.py --check
)

pause
