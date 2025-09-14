"""
Debug script for Gloria seeding process - Pinecone version.
Run this to test seeding with detailed logging.
"""
import os
import sys
import logging
from pathlib import Path

# Add the backend directory to Python path
backend_path = Path(__file__).parent.parent / "backend"
sys.path.insert(0, str(backend_path))

# Set up detailed logging without emojis for Windows compatibility
logging.basicConfig(
    level=logging.DEBUG,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler('seeding_debug.log', encoding='utf-8')
    ]
)

logger = logging.getLogger(__name__)

def test_seeding():
    """Test the seeding process with debugging."""
    logger.info("Starting seeding debug test")
    
    # Set Pinecone environment
    os.environ['VECTOR_DB_TYPE'] = 'pinecone'
    os.environ['EMBEDDING_DIMENSIONS'] = '1536'
    
    # Check environment
    logger.info("Environment check:")
    logger.info(f"  VECTOR_DB_TYPE: {os.getenv('VECTOR_DB_TYPE', 'faiss')}")
    logger.info(f"  EMBEDDING_DIMENSIONS: {os.getenv('EMBEDDING_DIMENSIONS', '1536')}")
    logger.info(f"  OPENAI_API_KEY: {'Set' if os.getenv('OPENAI_API_KEY') else 'Missing'}")
    logger.info(f"  MEMO_API_KEY: {'Set' if os.getenv('MEMO_API_KEY') else 'Missing'}")
    logger.info(f"  PINECONE_API_KEY: {'Set' if os.getenv('PINECONE_API_KEY') else 'Missing'}")
    
    # Check if test data exists
    test_data_file = "test_data/memories.jsonl"
    if Path(test_data_file).exists():
        logger.info(f"Test data file found: {test_data_file}")
        with open(test_data_file, 'r') as f:
            lines = sum(1 for line in f)
        logger.info(f"Test data contains {lines} lines")
    else:
        logger.error(f"Test data file not found: {test_data_file}")
        return
    
    try:
        # Import and test seeding
        from backend.seeders import seed_all
        
        logger.info("Testing with limited data (5 memories)...")
        results = seed_all(
            memories_file=test_data_file,
            vector=True,
            mem0=True
        )
        
        logger.info(f"Test completed! Results: {results}")
        
    except Exception as e:
        logger.error(f"Test failed: {e}")
        import traceback
        logger.error(traceback.format_exc())

if __name__ == "__main__":
    test_seeding()
