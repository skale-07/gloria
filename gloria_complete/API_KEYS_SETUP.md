# 🔑 GLORIA API Keys Setup Guide

## Required API Keys

To run GLORIA, you need the following API keys:

### 1. OpenAI API Key (Required)
- **Purpose**: AI responses, anchor extraction, follow-up generation
- **Get it**: https://platform.openai.com/api-keys
- **Format**: `sk-...`
- **Cost**: Pay-per-use (very affordable for testing)

### 2. Pinecone API Key (Required)
- **Purpose**: Vector embeddings and semantic search
- **Get it**: https://app.pinecone.io/
- **Format**: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`
- **Cost**: Free tier available

### 3. Mem0 API Key (Required)
- **Purpose**: Memory storage and retrieval
- **Get it**: https://mem0.ai/
- **Format**: `m0_...`
- **Cost**: Free tier available

### 4. Neo4j (Optional)
- **Purpose**: Theme mapping and memory relationships
- **Get it**: https://neo4j.com/cloud/aura/
- **Cost**: Free tier available
- **Alternative**: Run locally with Docker

## Quick Setup

### Option 1: Automated Setup
```bash
# Run the setup script
python setup_env.py
```

### Option 2: Manual Setup
1. Copy `backend/env_template.txt` to `backend/.env`
2. Fill in your API keys in the `.env` file
3. Add your Firebase service account key as `backend/firebase-service-account.json`

### Option 3: Environment Variables
Set these in your system environment:
```bash
export OPENAI_API_KEY="sk-your-key-here"
export PINECONE_API_KEY="your-pinecone-key"
export MEMO_API_KEY="m0_your-key-here"
```

## Firebase Setup

1. Go to https://console.firebase.google.com/
2. Select your project (hackathon-test-42f76)
3. Go to Project Settings > Service Accounts
4. Click "Generate new private key"
5. Save the JSON file as `backend/firebase-service-account.json`

## Testing Your Setup

After setting up your API keys:

```bash
# Test the system
python test_system.py

# Or start everything
python quick_start.py
```

## Troubleshooting

### "API key not found" errors
- Check that your `.env` file is in the `backend/` directory
- Verify the API key format is correct
- Make sure there are no extra spaces or quotes

### "Connection failed" errors
- Check your internet connection
- Verify API keys are valid and have credits
- Check if services are experiencing outages

### Firebase errors
- Ensure `firebase-service-account.json` is in the backend directory
- Check that the service account has proper permissions
- Verify the project ID matches your Firebase project

## Cost Estimates

For testing and development:
- **OpenAI**: ~$0.01-0.10 per session (very affordable)
- **Pinecone**: Free tier covers small projects
- **Mem0**: Free tier covers testing
- **Neo4j**: Free tier or local Docker instance

## Security Notes

- Never commit `.env` files to version control
- Use environment variables in production
- Rotate API keys regularly
- Monitor usage and costs
