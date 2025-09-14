# pinecone_service.py
# GLORIA Pinecone Vector Store Integration
# Handles embeddings, upserts, and patient-scoped searches

import os
import json
import logging
from typing import List, Dict, Any, Optional, Tuple
import numpy as np
from datetime import datetime
import openai
from pinecone import Pinecone, ServerlessSpec
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class PineconeService:
    def __init__(self):
        self.pc = None
        self.index = None
        self.openai_client = None
        # HARDCODED FOR TESTING
        self.embedding_model = 'text-embedding-3-small'
        self.embedding_dimensions = 1536
        self.index_name = 'gloria'
        self.environment = 'us-east-1'
        
        self._initialize_openai()
        self._initialize_pinecone()
    
    def _initialize_openai(self):
        """Initialize OpenAI client for embeddings"""
        # HARDCODED FOR TESTING
        api_key = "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"
        if not api_key:
            logger.warning("OpenAI API key not found - embeddings will be disabled")
            return
        
        try:
            self.openai_client = openai.OpenAI(api_key=api_key)
            logger.info(f"OpenAI client initialized with model: {self.embedding_model}")
        except Exception as e:
            logger.error(f"Failed to initialize OpenAI client: {e}")
    
    def _initialize_pinecone(self):
        """Initialize Pinecone client and index"""
        # HARDCODED FOR TESTING
        api_key = "pcsk_2WZykc_FMp7dK6HvGqjdyveJLuqqQujco4FN1si1BDCQA2eMKbkFUdvpSqykkENCMkh3tt"
        if not api_key:
            logger.warning("Pinecone API key not found - vector search will be disabled")
            return
        
        try:
            self.pc = Pinecone(api_key=api_key)
            
            # Check if index exists, create if not
            if self.index_name not in self.pc.list_indexes().names():
                logger.info(f"Creating Pinecone index: {self.index_name}")
                self.pc.create_index(
                    name=self.index_name,
                    dimension=self.embedding_dimensions,
                    metric='cosine',
                    spec=ServerlessSpec(
                        cloud='aws',
                        region=self.environment
                    )
                )
            
            self.index = self.pc.Index(self.index_name)
            logger.info(f"Connected to Pinecone index: {self.index_name}")
            
        except Exception as e:
            logger.error(f"Failed to initialize Pinecone: {e}")
    
    def create_embedding(self, text: str) -> Optional[List[float]]:
        """
        Create embedding for text using OpenAI
        
        Args:
            text: Text to embed
            
        Returns:
            Embedding vector or None if failed
        """
        if not self.openai_client:
            logger.warning("OpenAI client not initialized - cannot create embedding")
            return None
        
        try:
            response = self.openai_client.embeddings.create(
                model=self.embedding_model,
                input=text.strip()
            )
            
            embedding = response.data[0].embedding
            logger.debug(f"Created embedding for text: {text[:50]}...")
            return embedding
            
        except Exception as e:
            logger.error(f"Failed to create embedding: {e}")
            return None
    
    def upsert_memory(self, 
                     memory_id: str, 
                     text: str, 
                     patient_id: str,
                     exercise_type: str = 'memory',
                     tags: List[str] = None,
                     emotions: List[str] = None,
                     importance: int = 0) -> bool:
        """
        Upsert a memory to Pinecone with patient-scoped metadata
        
        Args:
            memory_id: Unique identifier for the memory
            text: Memory text content
            patient_id: Patient identifier (for scoping)
            exercise_type: Type of exercise (memory, reflection, etc.)
            tags: Memory tags
            emotions: Detected emotions
            importance: Importance score (0-10)
            
        Returns:
            True if successful, False otherwise
        """
        if not self.index:
            logger.warning("Pinecone index not initialized - cannot upsert")
            return False
        
        embedding = self.create_embedding(text)
        if not embedding:
            logger.error("Failed to create embedding for upsert")
            return False
        
        try:
            metadata = {
                'patient_id': patient_id,
                'exercise_type': exercise_type,
                'text': text,
                'tags': json.dumps(tags or []),
                'emotions': json.dumps(emotions or []),
                'importance': importance,
                'timestamp': datetime.utcnow().isoformat() + 'Z'
            }
            
            self.index.upsert(
                vectors=[{
                    'id': memory_id,
                    'values': embedding,
                    'metadata': metadata
                }]
            )
            
            logger.info(f"Upserted memory {memory_id} for patient {patient_id}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to upsert memory: {e}")
            return False
    
    def search_memories(self, 
                       query: str, 
                       patient_id: str,
                       top_k: int = 10,
                       filter_tags: List[str] = None,
                       filter_emotions: List[str] = None) -> List[Dict[str, Any]]:
        """
        Search memories for a specific patient using vector similarity
        
        Args:
            query: Search query text
            patient_id: Patient identifier (for scoping)
            top_k: Number of results to return
            filter_tags: Optional tags to filter by
            filter_emotions: Optional emotions to filter by
            
        Returns:
            List of memory results with similarity scores
        """
        if not self.index:
            logger.warning("Pinecone index not initialized - cannot search")
            return []
        
        query_embedding = self.create_embedding(query)
        if not query_embedding:
            logger.error("Failed to create query embedding")
            return []
        
        try:
            # Build filter for patient scoping
            filter_dict = {'patient_id': {'$eq': patient_id}}
            
            # Add tag filters if provided
            if filter_tags:
                filter_dict['tags'] = {'$in': filter_tags}
            
            # Add emotion filters if provided
            if filter_emotions:
                filter_dict['emotions'] = {'$in': filter_emotions}
            
            # Perform vector search
            results = self.index.query(
                vector=query_embedding,
                top_k=top_k,
                filter=filter_dict,
                include_metadata=True
            )
            
            # Format results
            memories = []
            for match in results.matches:
                metadata = match.metadata
                memory = {
                    'id': match.id,
                    'text': metadata.get('text', ''),
                    'tags': json.loads(metadata.get('tags', '[]')),
                    'emotions': json.loads(metadata.get('emotions', '[]')),
                    'importance': metadata.get('importance', 0),
                    'timestamp': metadata.get('timestamp', ''),
                    'similarity': float(match.score)
                }
                memories.append(memory)
            
            logger.info(f"Found {len(memories)} memories for patient {patient_id}")
            return memories
            
        except Exception as e:
            logger.error(f"Failed to search memories: {e}")
            return []
    
    def delete_memory(self, memory_id: str) -> bool:
        """
        Delete a memory from Pinecone
        
        Args:
            memory_id: Memory identifier to delete
            
        Returns:
            True if successful, False otherwise
        """
        if not self.index:
            logger.warning("Pinecone index not initialized - cannot delete")
            return False
        
        try:
            self.index.delete(ids=[memory_id])
            logger.info(f"Deleted memory {memory_id}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to delete memory: {e}")
            return False
    
    def get_index_stats(self) -> Dict[str, Any]:
        """
        Get Pinecone index statistics
        
        Returns:
            Dictionary with index statistics
        """
        if not self.index:
            return {'error': 'Index not initialized'}
        
        try:
            stats = self.index.describe_index_stats()
            return {
                'total_vector_count': stats.total_vector_count,
                'dimension': stats.dimension,
                'index_fullness': stats.index_fullness
            }
        except Exception as e:
            logger.error(f"Failed to get index stats: {e}")
            return {'error': str(e)}
    
    def health_check(self) -> Dict[str, Any]:
        """
        Check Pinecone service health
        
        Returns:
            Health status dictionary
        """
        status = {
            'pinecone_configured': self.pc is not None,
            'index_connected': self.index is not None,
            'openai_configured': self.openai_client is not None,
            'embedding_model': self.embedding_model,
            'embedding_dimensions': self.embedding_dimensions,
            'index_name': self.index_name
        }
        
        if self.index:
            try:
                stats = self.get_index_stats()
                status['index_stats'] = stats
            except Exception as e:
                status['index_error'] = str(e)
        
        return status

# Global instance
pinecone_service = PineconeService()

def get_pinecone_service() -> PineconeService:
    """Get the global Pinecone service instance"""
    return pinecone_service
