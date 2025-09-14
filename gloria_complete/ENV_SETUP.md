# Environment Variables Setup for Gloria

To use environment variables instead of hardcoded API keys, create a `.env` file in the `gloria_complete` directory with the following variables:

## Required Environment Variables

```bash
# OpenAI API Key
OPENAI_API_KEY=your_openai_api_key_here

# Pinecone Configuration
PINECONE_API_KEY=your_pinecone_api_key_here
PINECONE_ENVIRONMENT=us-east-1
PINECONE_INDEX_NAME=gloria

# Mem0 API Key
MEM0_API_KEY=your_mem0_api_key_here

# Firebase Configuration
FIREBASE_SERVICE_ACCOUNT_PATH=./backend/firebase-service-account.json

# Neo4j Configuration
NEO4J_URI=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=your_neo4j_password_here
```

## How to Set Up

1. Create a `.env` file in the `gloria_complete` directory
2. Copy the above template and replace the placeholder values with your actual API keys
3. Make sure the `.env` file is added to `.gitignore` (already done)
4. Restart your backend server to load the new environment variables

## Security Notes

- Never commit the `.env` file to version control
- Keep your API keys secure and rotate them regularly
- Use different API keys for development and production environments
- The Firebase service account file should be kept secure and not committed to git

## Files Updated

The following files have been updated to use environment variables:
- `backend/enhanced_ai_api.py` - OpenAI API key
- `backend/mem0_service.py` - OpenAI, Pinecone, and Mem0 API keys
- `backend/pinecone_service.py` - OpenAI and Pinecone API keys
- `backend/auth_middleware.py` - Firebase service account path
- `backend/firebase_service.py` - Firebase service account path
