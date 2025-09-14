@echo off
setlocal enabledelayedexpansion

echo ========================================
echo   Gloria - Quick Start (No Seeding)
echo ========================================
echo.

REM Ensure we're in the correct directory
cd /d "%~dp0.."
echo Current directory: %CD%
echo .env file location: %CD%\.env

REM Check if .env exists
if not exist ".env" (
    echo ERROR: .env file not found!
    echo Expected location: %CD%\.env
    echo Please create .env file with your API keys
    pause
    exit /b 1
)

echo ✅ .env file found
echo.

echo Setting environment variables...

set PYTHONPATH=%CD%

echo Starting Gloria Backend...
start "Gloria Backend" cmd /k "python -m backend.app"

echo Waiting 3 seconds...
timeout /t 3 /nobreak >nul

echo Starting Gloria Frontend...
cd frontend
start "Gloria Frontend" cmd /k "npm start"

echo Waiting 5 seconds...
timeout /t 5 /nobreak >nul

echo Opening browser...
start http://localhost:3000

echo.
echo ========================================
echo   Gloria Started!
echo ========================================
echo Backend:  http://localhost:5000
echo Frontend: http://localhost:3000
echo.

endlocal & exit /b 0
