@echo off
setlocal enabledelayedexpansion

echo ========================================
echo   Gloria Interface Monitoring Test
echo ========================================
echo.

cd /d "%~dp0.."

echo Checking .env file...
if not exist ".env" (
    echo   ERROR: .env file not found!
    echo   Expected location: %CD%\.env
    pause
    exit /b 1
)
echo   .env file found: %CD%\.env

echo.
echo Running interface tests...
python scripts\test_interfaces.py

echo.
echo ========================================
echo   Test Complete
echo ========================================
echo.

pause
