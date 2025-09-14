@echo off
setlocal enabledelayedexpansion
REM Gloria System Shutdown Script
REM This script stops all Gloria services

REM Change to script directory
cd /d "%~dp0.."

echo ========================================
echo    Stopping Gloria AI Companion
echo ========================================
echo.

echo Stopping all Python processes...
taskkill /f /im python.exe 2>nul
if errorlevel 1 (
    echo No Python processes found
) else (
    echo Python processes stopped
)

echo Stopping all Node.js processes...
taskkill /f /im node.exe 2>nul
if errorlevel 1 (
    echo No Node.js processes found
) else (
    echo Node.js processes stopped
)

echo.
echo ========================================
echo    Gloria System Stopped
echo ========================================
echo.
echo All Gloria services have been stopped.
echo Press any key to exit...
pause >nul
endlocal & exit /b 0
