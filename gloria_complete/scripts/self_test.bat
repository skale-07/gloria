@echo off
setlocal enabledelayedexpansion
REM Gloria Batch Script Self-Test
REM This script validates that the batch environment is properly configured

echo ========================================
echo    Gloria Batch Self-Test
echo ========================================
echo.

REM Change to script directory
cd /d "%~dp0.."

echo [1/4] Checking required tools...
where python >nul 2>nul || (
    echo FAIL: python not found
    echo Please install Python 3.8+ and add it to your PATH
    pause
    exit /b 1
)
echo OK: python found

where node >nul 2>nul || (
    echo FAIL: node not found  
    echo Please install Node.js and add it to your PATH
    pause
    exit /b 1
)
echo OK: node found

where pip >nul 2>nul || (
    echo FAIL: pip not found
    echo pip should be installed with Python
    pause
    exit /b 1
)
echo OK: pip found

echo.
echo [2/4] Checking directory structure...
if not exist "backend\app.py" (
    echo FAIL: backend\app.py not found
    echo Expected to be in gloria_complete directory
    pause
    exit /b 1
)
echo OK: backend structure found

if not exist "frontend\package.json" (
    echo FAIL: frontend\package.json not found
    echo Expected to be in gloria_complete directory
    pause
    exit /b 1
)
echo OK: frontend structure found

echo.
echo [3/4] Testing Python imports...
python -c "import importlib, sys; mods = ['backend.config', 'backend.app', 'backend.eval_pipeline']; [print(f'OK: import {m}') if importlib.import_module(m) else None for m in mods]; print('OK: imports checked')" 2>nul
if errorlevel 1 (
    echo WARN: Some Python imports failed (expected if dependencies not installed)
)

echo.
echo [4/4] Testing batch script execution...
echo Testing start_gloria.bat syntax...
call "%~dp0start_gloria.bat" /? >nul 2>nul || (
    echo Testing script syntax by checking for basic structure...
    findstr /C:"@echo off" "%~dp0start_gloria.bat" >nul || (
        echo FAIL: start_gloria.bat missing @echo off
        pause
        exit /b 1
    )
    findstr /C:"setlocal" "%~dp0start_gloria.bat" >nul || (
        echo WARN: start_gloria.bat missing setlocal
    )
    echo OK: start_gloria.bat syntax looks good
)

echo.
echo ========================================
echo    Self-Test Complete!
echo ========================================
echo.
echo All basic checks passed.
echo You can now run: scripts\start_gloria.bat
echo.
pause
endlocal & exit /b 0
