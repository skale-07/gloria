"""
Configuration management for Gloria.
"""
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# OpenAI Configuration
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
CHAT_MODEL = "gpt-4o-mini"
EMBEDDING_MODEL = "text-embedding-3-small"  # 1536 dims

# Vector Database Configuration
VECTOR_DB_TYPE = "pinecone"  # faiss|pinecone|none

# Pinecone Configuration
PINECONE_API_KEY = os.getenv("PINECONE_API_KEY")
PINECONE_ENVIRONMENT = "us-east-1"
PINECONE_INDEX_NAME = "gloria"

# Neo4j Configuration
NEO4J_URI = os.getenv("NEO4J_URI", "bolt://localhost:7687")
NEO4J_USERNAME = os.getenv("NEO4J_USERNAME", "neo4j")
NEO4J_PASSWORD = os.getenv("NEO4J_PASSWORD")
NEO4J_DATABASE = os.getenv("NEO4J_DATABASE", "neo4j")

# Mem0 Configuration - HARDCODED FOR TESTING
MEMO_API_KEY = "m0-X0zskOMqjc6by57tRExNBpNjerWlY3Enz129KwHi"

# Data Configuration
TEST_DATA_DIR = "test_data"
EMBEDDING_DIMENSIONS = 1536  # text-embedding-3-small dimensions
CHUNK_SIZE = 400  # Reduced from 600 for faster processing
CHUNK_OVERLAP = 50  # Reduced from 100 for faster processing
BATCH_SIZE = 200

def validate_config():
    """Validate required configuration."""
    required_vars = ["OPENAI_API_KEY"]
    missing = [var for var in required_vars if not os.getenv(var)]
    
    if missing:
        raise ValueError(f"Missing required environment variables: {missing}")
    
    if VECTOR_DB_TYPE == "pinecone" and not PINECONE_API_KEY:
        raise ValueError("PINECONE_API_KEY required when VECTOR_DB_TYPE=pinecone")
    
    # Optional warnings
    if not MEMO_API_KEY:
        print("Warning: MEMO_API_KEY not configured. Mem0 features will be disabled.")
    
    return True
