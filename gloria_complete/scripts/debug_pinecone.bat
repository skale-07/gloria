@echo off
setlocal enabledelayedexpansion

echo ========================================
echo   Gloria - Pinecone Debug Setup
echo ========================================
echo.

cd /d "%~dp0.."

echo Setting up Pinecone environment...
set VECTOR_DB_TYPE=pinecone
REM Don't override EMBEDDING_DIMENSIONS and EMBEDDING_MODEL - use .env file values
set PYTHONPATH=%CD%

echo Environment variables set:
echo   VECTOR_DB_TYPE=%VECTOR_DB_TYPE%
echo   EMBEDDING_DIMENSIONS and EMBEDDING_MODEL will be loaded from .env file
echo.

echo Checking .env file...
if not exist ".env" (
    echo   ERROR: .env file not found!
    echo   Expected location: %CD%\.env
    pause
    exit /b 1
)
echo   .env file found: %CD%\.env

echo.
echo Running Pinecone debug script...
python scripts\fix_pinecone_debug.py

echo.
echo ========================================
echo   Debug Complete
echo ========================================
echo.

endlocal & exit /b 0
