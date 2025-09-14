#!/usr/bin/env python3
"""
Test script for memory pipeline with hardcoded credentials.
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

# Fix relative imports
import importlib.util
spec = importlib.util.spec_from_file_location("memory_pipeline", "memory_pipeline.py")
memory_pipeline = importlib.util.module_from_spec(spec)
sys.modules["memory_pipeline"] = memory_pipeline
spec.loader.exec_module(memory_pipeline)

import logging

# Set up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def test_memory_pipeline():
    """Test the memory pipeline with hardcoded credentials."""
    try:
        logger.info("🔄 Testing memory pipeline...")
        
        # Get memory pipeline
        pipeline = memory_pipeline.get_memory_pipeline()
        
        # Test memory processing
        test_memory = "I remember when I was a child, my family used to go camping every summer at Lake Tahoe. We would set up our tent near the water and spend days fishing, hiking, and telling stories around the campfire. The smell of pine trees and the sound of the lake waves were so peaceful."
        
        result = pipeline.process_memory("test-patient", test_memory, {
            'source': 'test',
            'conversation_context': True
        })
        
        logger.info(f"✅ Memory processing result: {result}")
        
        # Test similarity search
        similar_memories = pipeline.find_similar_memories("test-patient", "camping family", limit=3)
        logger.info(f"✅ Similar memories found: {len(similar_memories)}")
        
        return True
        
    except Exception as e:
        logger.error(f"❌ Memory pipeline test failed: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    success = test_memory_pipeline()
    if success:
        print("🎉 Memory pipeline test PASSED!")
    else:
        print("💥 Memory pipeline test FAILED!")
        sys.exit(1)
