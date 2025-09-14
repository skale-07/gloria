@echo off
REM Git History Cleanup Script for Gloria (Windows)
REM This script removes sensitive data from Git history

echo 🔒 Gloria Git History Cleanup Script
echo ==================================
echo.

REM Check if we're in a git repository
git rev-parse --git-dir >nul 2>&1
if errorlevel 1 (
    echo ❌ Error: Not in a Git repository
    pause
    exit /b 1
)

echo ⚠️  WARNING: This will rewrite Git history!
echo    Make sure you have backups of your work.
echo.
set /p continue="Do you want to continue? (y/N): "

if /i not "%continue%"=="y" (
    echo ❌ Operation cancelled
    pause
    exit /b 1
)

echo 🔄 Starting Git history cleanup...

REM Remove files from Git history
echo 🗑️  Removing backend/firebase-service-account.json from Git history...
git filter-branch --force --index-filter "git rm --cached --ignore-unmatch backend/firebase-service-account.json" --prune-empty --tag-name-filter cat -- --all

echo 🗑️  Removing backend/mem0_service_20250914013721.py from Git history...
git filter-branch --force --index-filter "git rm --cached --ignore-unmatch backend/mem0_service_20250914013721.py" --prune-empty --tag-name-filter cat -- --all

echo 🗑️  Removing .env files from Git history...
git filter-branch --force --index-filter "git rm --cached --ignore-unmatch .env" --prune-empty --tag-name-filter cat -- --all

REM Clean up refs
echo 🧹 Cleaning up Git references...
git for-each-ref --format="delete %(refname)" refs/original | git update-ref --stdin
git reflog expire --expire=now --all
git gc --prune=now --aggressive

echo.
echo ✅ Git history cleanup completed!
echo.
echo 📋 Next steps:
echo 1. Create your .env file with actual credentials
echo 2. Copy firebase-service-account.json.template to firebase-service-account.json
echo 3. Fill in your Firebase credentials
echo 4. Commit and push your changes
echo.
echo ⚠️  Note: You may need to force push if you've already pushed to remote:
echo    git push --force-with-lease
echo.
pause
