@echo off
setlocal enabledelayedexpansion

echo ========================================
echo   Gloria - Skip Seeding for Fast Demo
echo ========================================
echo.
echo This will start Gloria WITHOUT seeding data stores
echo for a much faster startup experience.
echo.

cd /d "%~dp0.."

echo Starting Gloria Backend...
set VECTOR_DB_TYPE=faiss
set EMBEDDING_DIMENSIONS=1536
set EMBEDDING_MODEL=text-embedding-3-small
set PYTHONPATH=%CD%
start "Gloria Backend" cmd /k "python -m backend.app"

echo Waiting 3 seconds for backend to start...
timeout /t 3 /nobreak >nul

echo Starting Gloria Frontend...
cd frontend
start "Gloria Frontend" cmd /k "npm start"

echo Waiting 5 seconds for frontend to start...
timeout /t 5 /nobreak >nul

echo Opening Gloria in browser...
start http://localhost:3000

echo.
echo ========================================
echo   Gloria Started Successfully!
echo ========================================
echo.
echo Backend:  http://localhost:5000
echo Frontend: http://localhost:3000
echo.
echo NOTE: Data stores are NOT seeded for faster startup.
echo Use the web interface to seed data if needed.
echo.

endlocal & exit /b 0
