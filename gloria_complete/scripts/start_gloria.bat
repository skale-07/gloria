@echo off
setlocal enabledelayedexpansion
REM Gloria Complete System Startup Script
REM This script starts both backend and frontend services

echo ========================================
echo    Gloria AI Companion - Complete System
echo ========================================
echo.

REM Change to script directory and check if we're in the right location
cd /d "%~dp0.."
if not exist "backend\app.py" (
    echo Error: backend\app.py not found
    echo Current directory: %CD%
    echo Please run this script from the gloria_complete directory
    echo Or ensure backend\app.py exists
    echo.
    echo Trying alternative path...
    cd /d "%~dp0..\.."
    if not exist "gloria_complete\backend\app.py" (
        echo Error: Still cannot find backend\app.py
        echo Please ensure you're running from the correct directory
        pause
        exit /b 1
    ) else (
        echo Found backend at alternative path, continuing...
        cd gloria_complete
    )
)

echo [1/5] Setting up environment...
REM Don't override .env file settings - let the app use .env values
set PYTHONPATH=%CD%

echo [2/5] Installing Python dependencies...
where python >nul 2>nul || (
    echo Error: Python not found in PATH
    echo Please install Python 3.8+ and add it to your PATH
    pause
    exit /b 1
)
pip install -r config\requirements.txt
if errorlevel 1 (
    echo Warning: Some Python dependencies failed to install
    echo Continuing anyway...
)

echo [3/5] Installing frontend dependencies...
where node >nul 2>nul || (
    echo Error: Node.js not found in PATH
    echo Please install Node.js and add it to your PATH
    pause
    exit /b 1
)
cd frontend
npm install --no-audit --no-fund
if errorlevel 1 (
    echo Warning: Frontend dependencies failed to install
    echo Continuing anyway...
) else (
    echo Frontend dependencies installed successfully
)
cd ..

echo [4/5] Starting Gloria Backend...
echo Backend will be available at: http://localhost:5000
if not exist ".env" (
    echo Warning: .env file not found
    echo Backend may fail to start without proper API keys
    echo Please create .env file with your API keys
    echo.
)
start "Gloria Backend" cmd /k "cd /d \"%CD%\" && python -m backend.app"

echo Waiting 5 seconds for backend to start...
timeout /t 5 /nobreak >nul

echo [5/5] Starting Gloria Frontend...
echo Frontend will be available at: http://localhost:3000
start "Gloria Frontend" cmd /k "cd /d \"%CD%\frontend\" && npm start"

echo.
echo ========================================
echo    Gloria AI Companion Started!
echo ========================================
echo.
echo Backend API:  http://localhost:5000
echo Frontend UI:  http://localhost:3000
echo.
echo Available Gloria Endpoints:
echo   GET  /                    - API information
echo   GET  /health             - Health check
echo   POST /query              - Chat with Gloria
echo   POST /api/memories       - Save chatbot memories
echo   POST /intake/madlibs/normalize - Convert text to intake
echo   POST /intake/madlibs/generate  - Generate prompts
echo   POST /data/synthetic/build     - Build test data
echo   POST /data/seed               - Seed data stores
echo   GET  /eval/run               - Run evaluation
echo.
echo Press any key to open Gloria in your browser...
pause >nul

start http://localhost:3000

echo.
echo Gloria is running! Check the opened command windows for logs.
echo Press any key to exit this script (services will continue running)...
pause >nul
endlocal & exit /b 0