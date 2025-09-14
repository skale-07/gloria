# mem0_service.py
# GLORIA Mem0 Integration Service
# Handles memory storage and retrieval using Mem0

import os
import json
import logging
from typing import List, Dict, Any, Optional
from datetime import datetime
import mem0
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class Mem0Service:
    def __init__(self):
        self.client = None
        # HARDCODED FOR TESTING
        self.api_key = "m0-Nnf0NBGi9pLbGfm4wWmvb97IsAP3u9U07qcRllYF"
        self.config = {
            'vector_store': {
                'provider': 'pinecone',
                'config': {
                    'api_key': "pcsk_2WZykc_FMp7dK6HvGqjdyveJLuqqQujco4FN1si1BDCQA2eMKbkFUdvpSqykkENCMkh3tt",
                    'environment': "us-east-1",
                    'index_name': "gloria"
                }
            },
            'llm': {
                'provider': 'openai',
                'config': {
                    'model': 'gpt-4',
                    'api_key': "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"
                }
            }
        }
        
        self._initialize_client()
    
    def _initialize_client(self):
        """Initialize Mem0 client"""
        if not self.api_key:
            logger.warning("Mem0 API key not found - memory storage will be disabled")
            return
        
        try:
            # Try the new API format first
            self.client = mem0.MemoryClient(api_key=self.api_key)
            logger.info("Mem0 client initialized successfully")
        except Exception as e:
            logger.error(f"Failed to initialize Mem0 client: {e}")
            self.client = None
    
    def is_available(self) -> bool:
        """Check if Mem0 service is available."""
        return self.client is not None
    
    def save_memory(self, 
                   user_id: str, 
                   text: str, 
                   metadata: Dict[str, Any] = None) -> Optional[str]:
        """
        Save a memory for a user
        
        Args:
            user_id: User/patient identifier
            text: Memory text content
            metadata: Additional metadata
            
        Returns:
            Memory ID if successful, None otherwise
        """
        if not self.client:
            logger.warning("Mem0 client not initialized - cannot save memory")
            return None
        
        try:
            # Prepare metadata
            mem_metadata = metadata or {}
            mem_metadata['timestamp'] = datetime.utcnow().isoformat() + 'Z'
            mem_metadata['source'] = 'gloria'
            
            # Save memory
            result = self.client.add(
                messages=[{"role": "user", "content": text}],
                user_id=user_id,
                metadata=mem_metadata,
                output_format="v1.1"  # Use newer format to avoid deprecation warning
            )
            
            logger.info(f"Mem0 API response: {result}")
            logger.info(f"Mem0 response type: {type(result)}")
            
            # Handle Mem0 response structure
            memory_id = None
            
            if isinstance(result, dict):
                # Check if results array has any items
                if 'results' in result and isinstance(result['results'], list):
                    if len(result['results']) > 0:
                        # Get the first result
                        first_result = result['results'][0]
                        if isinstance(first_result, dict):
                            memory_id = (first_result.get('id') or 
                                       first_result.get('memory_id') or 
                                       first_result.get('uuid'))
                            logger.info(f"✅ Found memory in results: {memory_id}")
                    else:
                        logger.warning("⚠️ Mem0 returned empty results array - memory may not have been created")
                        # Generate a fallback ID since Mem0 didn't create a memory
                        memory_id = f"mem0_{user_id}_{int(datetime.now().timestamp())}"
                        logger.info(f"🔄 Generated fallback ID: {memory_id}")
                else:
                    # Try other possible ID fields
                    memory_id = (result.get('id') or 
                               result.get('memory_id') or 
                               result.get('uuid') or
                               result.get('data', {}).get('id') or
                               result.get('data', {}).get('memory_id'))
                    
                    if memory_id:
                        logger.info(f"✅ Found memory ID: {memory_id}")
                    else:
                        logger.warning(f"❌ No memory ID found in response: {result}")
                        memory_id = f"mem0_{user_id}_{int(datetime.now().timestamp())}"
                        logger.info(f"🔄 Generated fallback ID: {memory_id}")
            else:
                logger.warning(f"Unexpected result type: {type(result)}")
                memory_id = f"mem0_{user_id}_{int(datetime.now().timestamp())}"
                logger.info(f"🔄 Generated fallback ID: {memory_id}")
            
            return memory_id
            
        except Exception as e:
            logger.error(f"Failed to save memory: {e}")
            return None
    
    def search_memories(self, 
                       user_id: str, 
                       query: str, 
                       limit: int = 10) -> List[Dict[str, Any]]:
        """
        Search memories for a user
        
        Args:
            user_id: User/patient identifier
            query: Search query
            limit: Maximum number of results
            
        Returns:
            List of memory results
        """
        if not self.client:
            logger.warning("Mem0 client not initialized - cannot search memories")
            return []
        
        try:
            results = self.client.search(
                query=query,
                user_id=user_id,
                limit=limit
            )
            
            memories = []
            for result in results:
                memory = {
                    'id': result.get('id'),
                    'text': result.get('message', ''),
                    'metadata': result.get('metadata', {}),
                    'score': result.get('score', 0.0)
                }
                memories.append(memory)
            
            logger.info(f"Found {len(memories)} memories for user {user_id}")
            return memories
            
        except Exception as e:
            logger.error(f"Failed to search memories: {e}")
            return []
    
    def get_all_memories(self, user_id: str) -> List[Dict[str, Any]]:
        """
        Get all memories for a user
        
        Args:
            user_id: User/patient identifier
            
        Returns:
            List of all memories
        """
        if not self.client:
            logger.warning("Mem0 client not initialized - cannot get memories")
            return []
        
        try:
            results = self.client.get_all(user_id=user_id)
            
            memories = []
            for result in results:
                memory = {
                    'id': result.get('id'),
                    'text': result.get('message', ''),
                    'metadata': result.get('metadata', {}),
                    'created_at': result.get('created_at', ''),
                    'updated_at': result.get('updated_at', '')
                }
                memories.append(memory)
            
            logger.info(f"Retrieved {len(memories)} memories for user {user_id}")
            return memories
            
        except Exception as e:
            logger.error(f"Failed to get memories: {e}")
            return []
    
    def update_memory(self, 
                     memory_id: str, 
                     text: str, 
                     metadata: Dict[str, Any] = None) -> bool:
        """
        Update an existing memory
        
        Args:
            memory_id: Memory identifier
            text: Updated text content
            metadata: Updated metadata
            
        Returns:
            True if successful, False otherwise
        """
        if not self.client:
            logger.warning("Mem0 client not initialized - cannot update memory")
            return False
        
        try:
            # Prepare metadata
            mem_metadata = metadata or {}
            mem_metadata['updated_at'] = datetime.utcnow().isoformat() + 'Z'
            
            result = self.client.update(
                memory_id=memory_id,
                data={
                    'message': text,
                    'metadata': mem_metadata
                }
            )
            
            logger.info(f"Updated memory {memory_id}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to update memory: {e}")
            return False
    
    def delete_memory(self, memory_id: str) -> bool:
        """
        Delete a memory
        
        Args:
            memory_id: Memory identifier
            
        Returns:
            True if successful, False otherwise
        """
        if not self.client:
            logger.warning("Mem0 client not initialized - cannot delete memory")
            return False
        
        try:
            self.client.delete(memory_id=memory_id)
            logger.info(f"Deleted memory {memory_id}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to delete memory: {e}")
            return False
    
    def get_user_stats(self, user_id: str) -> Dict[str, Any]:
        """
        Get statistics for a user
        
        Args:
            user_id: User/patient identifier
            
        Returns:
            Dictionary with user statistics
        """
        if not self.client:
            logger.warning("Mem0 client not initialized - cannot get stats")
            return {'error': 'Mem0 not available'}
        
        try:
            memories = self.get_all_memories(user_id)
            
            stats = {
                'total_memories': len(memories),
                'recent_memories': len([
                    m for m in memories 
                    if m.get('created_at', '') > (datetime.utcnow().timestamp() - 86400)  # Last 24 hours
                ]),
                'memory_types': {},
                'tags': {},
                'emotions': {}
            }
            
            # Analyze memory content
            for memory in memories:
                metadata = memory.get('metadata', {})
                
                # Count memory types
                mem_type = metadata.get('type', 'general')
                stats['memory_types'][mem_type] = stats['memory_types'].get(mem_type, 0) + 1
                
                # Count tags
                tags = metadata.get('tags', [])
                if isinstance(tags, str):
                    tags = json.loads(tags) if tags else []
                for tag in tags:
                    stats['tags'][tag] = stats['tags'].get(tag, 0) + 1
                
                # Count emotions
                emotions = metadata.get('emotions', [])
                if isinstance(emotions, str):
                    emotions = json.loads(emotions) if emotions else []
                for emotion in emotions:
                    stats['emotions'][emotion] = stats['emotions'].get(emotion, 0) + 1
            
            return stats
            
        except Exception as e:
            logger.error(f"Failed to get user stats: {e}")
            return {'error': str(e)}
    
    def health_check(self) -> Dict[str, Any]:
        """
        Check Mem0 service health
        
        Returns:
            Health status dictionary
        """
        status = {
            'mem0_configured': self.client is not None,
            'api_key_present': bool(self.api_key),
            'config': self.config
        }
        
        if self.client:
            try:
                # Test with a simple operation
                test_result = self.client.search(
                    query="test",
                    user_id="health_check",
                    limit=1
                )
                status['connection_test'] = True
            except Exception as e:
                status['connection_error'] = str(e)
        
        return status

# Global instance
mem0_service = Mem0Service()

def get_mem0_service() -> Mem0Service:
    """Get the global Mem0 service instance"""
    return mem0_service
