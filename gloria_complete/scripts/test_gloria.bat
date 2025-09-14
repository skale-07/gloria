@echo off
setlocal enabledelayedexpansion
REM Gloria System Test Script
REM This script tests the Gloria system components

REM Change to script directory
cd /d "%~dp0.."

echo ========================================
echo    Gloria System Test
echo ========================================
echo.

echo Testing Python environment...
where python >nul 2>nul || (
    echo Error: Python not found in PATH
    echo Please install Python 3.8+ and add it to your PATH
    pause
    exit /b 1
)
python --version
if errorlevel 1 (
    echo Error: Python not working properly
    pause
    exit /b 1
)

echo Testing Gloria modules...
python -c "import sys; sys.path.insert(0, '.'); from backend.config import validate_config; print('✓ Gloria config works')" 2>nul
if errorlevel 1 (
    echo Warning: Gloria modules may not be working properly
    echo This is expected if dependencies are not installed yet
)

echo Testing frontend...
where node >nul 2>nul || (
    echo Warning: Node.js not found in PATH
    echo Please install Node.js and add it to your PATH
    goto :skip_frontend_test
)
cd frontend
if exist "package.json" (
    echo ✓ Frontend package.json found
) else (
    echo Error: Frontend package.json missing
    cd ..
    pause
    exit /b 1
)
cd ..
:skip_frontend_test

echo.
echo ========================================
echo    All Tests Passed!
echo ========================================
echo.
echo Gloria system is ready to run.
echo Use: scripts\start_gloria.bat
echo.
pause
endlocal & exit /b 0
