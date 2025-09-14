@echo off
setlocal enabledelayedexpansion
REM Debug version of start_gloria.bat

echo ========================================
echo    Gloria AI Companion - DEBUG VERSION
echo ========================================
echo.

REM Change to script directory and check if we're in the right location
cd /d "%~dp0.."
echo DEBUG: Current directory after cd: %CD%
if not exist "backend\app.py" (
    echo Error: Please run this script from the gloria_complete directory
    echo Expected: backend\app.py
    echo Current directory: %CD%
    pause
    exit /b 1
)

echo [1/5] Setting up environment...
set VECTOR_DB_TYPE=faiss
set EMBEDDING_DIMENSIONS=512
set EMBEDDING_MODEL=text-embedding-3-small
set PYTHONPATH=%CD%
echo DEBUG: Environment variables set

echo [2/5] Installing Python dependencies...
where python >nul 2>nul || (
    echo Error: Python not found in PATH
    echo Please install Python 3.8+ and add it to your PATH
    pause
    exit /b 1
)
echo DEBUG: Python found, installing dependencies...
pip install -r config\requirements.txt
if errorlevel 1 (
    echo Warning: Some Python dependencies failed to install
    echo Continuing anyway...
)
echo DEBUG: Python dependencies installed

echo [3/5] Installing frontend dependencies...
where node >nul 2>nul || (
    echo Error: Node.js not found in PATH
    echo Please install Node.js and add it to your PATH
    pause
    exit /b 1
)
echo DEBUG: Node.js found, installing frontend dependencies...
cd frontend
echo DEBUG: Changed to frontend directory: %CD%
npm install
if errorlevel 1 (
    echo Warning: Frontend dependencies failed to install
    echo Continuing anyway...
)
cd ..
echo DEBUG: Changed back to root directory: %CD%

echo [4/5] Starting Gloria Backend...
echo Backend will be available at: http://localhost:5000
echo DEBUG: About to start backend...
start "Gloria Backend" cmd /k "cd /d \"%CD%\backend\" && python app.py"
echo DEBUG: Backend start command executed

echo Waiting 5 seconds for backend to start...
timeout /t 5 /nobreak >nul
echo DEBUG: Wait completed

echo [5/5] Starting Gloria Frontend...
echo Frontend will be available at: http://localhost:3000
echo DEBUG: About to start frontend...
start "Gloria Frontend" cmd /k "cd /d \"%CD%\frontend\" && npm start"
echo DEBUG: Frontend start command executed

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
