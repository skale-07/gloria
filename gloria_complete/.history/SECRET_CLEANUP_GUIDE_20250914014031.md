# 🔒 Gloria Secret Management Guide

## 🚨 Current Issue
Secret scanning is detecting credentials from your Git commit history. Even though we've removed hardcoded credentials from current files, they still exist in previous commits.

## ✅ Solution Steps

### Step 1: Clean Git History
Run one of these scripts to remove sensitive data from Git history:

**For Windows:**
```cmd
cleanup_git_history.bat
```

**For Linux/Mac:**
```bash
chmod +x cleanup_git_history.sh
./cleanup_git_history.sh
```

### Step 2: Create Your Environment File
1. Copy `env_template.txt` to `.env`:
   ```cmd
   copy env_template.txt .env
   ```

2. Fill in your actual credentials in `.env`:
   ```env
   OPENAI_API_KEY=sk-your-actual-openai-key-here
   PINECONE_API_KEY=pcsk_your-actual-pinecone-key-here
   MEM0_API_KEY=m0-your-actual-mem0-key-here
   NEO4J_PASSWORD=your-actual-neo4j-password-here
   ```

### Step 3: Setup Firebase Credentials
1. Copy the template:
   ```cmd
   copy backend\firebase-service-account.json.template backend\firebase-service-account.json
   ```

2. Replace the placeholder values in `backend\firebase-service-account.json` with your actual Firebase service account credentials

### Step 4: Commit and Push
```cmd
git add .
git commit -m "Remove all hardcoded credentials and clean Git history"
git push --force-with-lease
```

## 🛡️ Security Features Implemented

✅ **All hardcoded credentials removed** from source code  
✅ **Environment variables** used for all API keys  
✅ **Firebase service account** excluded from Git  
✅ **Comprehensive .gitignore** to prevent future credential commits  
✅ **Template files** provided for easy setup  
✅ **Git history cleanup** to remove historical credentials  

## 📁 Files Protected by .gitignore

- `.env` files
- `firebase-service-account.json`
- `*service-account*.json`
- `*credentials*.json`
- `config.py`
- `secrets.json`

## 🔍 Verification

After completing these steps, secret scanning should no longer detect any credentials. The system will use environment variables for all API keys and credentials.

## 🆘 Troubleshooting

If you still get secret scanning errors:

1. **Check commit history**: `git log --oneline` to see if cleanup worked
2. **Verify .env exists**: Make sure your `.env` file has real credentials
3. **Check file permissions**: Ensure `.env` is not tracked by Git
4. **Force push**: You may need `git push --force-with-lease` after history cleanup

## 📞 Support

If issues persist, the credentials might be in:
- Other branches
- Remote repository history
- Backup files

In that case, you may need to create a fresh repository or contact your Git hosting provider for assistance with secret scanning.
