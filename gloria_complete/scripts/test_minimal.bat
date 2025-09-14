@echo off
setlocal enabledelayedexpansion

echo ========================================
echo    Minimal Test Script
echo ========================================
echo.

cd /d "%~dp0.."
echo Current directory: %CD%

echo [1/3] Test step 1
echo.

echo [2/3] Test step 2
cd frontend
echo In frontend: %CD%
cd ..
echo Back to root: %CD%
echo.

echo [3/3] Test step 3
echo This should appear if script continues
echo.

echo Script completed successfully!
pause
endlocal & exit /b 0
