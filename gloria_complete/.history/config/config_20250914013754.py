"""
Configuration management for Gloria.
"""
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# OpenAI Configuration
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
CHAT_MODEL = os.getenv("CHAT_MODEL", "gpt-4o-mini")
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "text-embedding-3-small")  # 1536 dims

# Vector Database Configuration
VECTOR_DB_TYPE = os.getenv("VECTOR_DB_TYPE", "faiss")  # faiss|pinecone|none

# Pinecone Configuration (if using Pinecone)
PINECONE_API_KEY = os.getenv("PINECONE_API_KEY")
PINECONE_ENVIRONMENT = os.getenv("PINECONE_ENVIRONMENT", "us-east1-gcp")
PINECONE_INDEX_NAME = os.getenv("PINECONE_INDEX_NAME", "gloria-memories")

# Neo4j Configuration
NEO4J_URI = os.getenv("NEO4J_URI", "bolt://localhost:7687")
NEO4J_USERNAME = os.getenv("NEO4J_USERNAME", "neo4j")
NEO4J_PASSWORD = os.getenv("NEO4J_PASSWORD")
NEO4J_DATABASE = os.getenv("NEO4J_DATABASE", "neo4j")

# Mem0 Configuration
MEMO_API_KEY = os.getenv("MEMO_API_KEY")

# Data Configuration
TEST_DATA_DIR = "test_data"
EMBEDDING_DIMENSIONS = int(os.getenv("EMBEDDING_DIMENSIONS", "1536"))  # Configurable
CHUNK_SIZE = 600
CHUNK_OVERLAP = 100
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
