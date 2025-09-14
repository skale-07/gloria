#!/bin/bash
# Git History Cleanup Script for Gloria
# This script removes sensitive data from Git history

echo "🔒 Gloria Git History Cleanup Script"
echo "=================================="
echo ""

# Check if we're in a git repository
if ! git rev-parse --git-dir > /dev/null 2>&1; then
    echo "❌ Error: Not in a Git repository"
    exit 1
fi

echo "⚠️  WARNING: This will rewrite Git history!"
echo "   Make sure you have backups of your work."
echo ""
read -p "Do you want to continue? (y/N): " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Operation cancelled"
    exit 1
fi

echo "🔄 Starting Git history cleanup..."

# List of files to remove from history
FILES_TO_REMOVE=(
    "backend/firebase-service-account.json"
    "backend/mem0_service_20250914013721.py"
    "*.env"
    "config.py"
    "secrets.json"
)

# Remove files from Git history
for file in "${FILES_TO_REMOVE[@]}"; do
    echo "🗑️  Removing $file from Git history..."
    git filter-branch --force --index-filter \
        "git rm --cached --ignore-unmatch '$file'" \
        --prune-empty --tag-name-filter cat -- --all
done

# Clean up refs
echo "🧹 Cleaning up Git references..."
git for-each-ref --format="delete %(refname)" refs/original | git update-ref --stdin
git reflog expire --expire=now --all
git gc --prune=now --aggressive

echo ""
echo "✅ Git history cleanup completed!"
echo ""
echo "📋 Next steps:"
echo "1. Create your .env file with actual credentials"
echo "2. Copy firebase-service-account.json.template to firebase-service-account.json"
echo "3. Fill in your Firebase credentials"
echo "4. Commit and push your changes"
echo ""
echo "⚠️  Note: You may need to force push if you've already pushed to remote:"
echo "   git push --force-with-lease"
