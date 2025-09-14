"""
Vector store implementation for Gloria (FAISS and Pinecone).
"""
import os
import json
import logging
from typing import List, Dict, Any, Optional
from pathlib import Path
from .config import VECTOR_DB_TYPE, PINECONE_API_KEY, PINECONE_ENVIRONMENT, PINECONE_INDEX_NAME, EMBEDDING_DIMENSIONS, TEST_DATA_DIR

logger = logging.getLogger(__name__)

class VectorStoreError(Exception):
    """Custom exception for vector store errors."""
    pass

class VectorStore:
    """Abstract base class for vector stores."""
    
    def upsert(self, items: List[Dict[str, Any]], namespace: Optional[str] = None) -> None:
        """Upsert items to the vector store."""
        raise NotImplementedError
    
    def query(self, vector: List[float], top_k: int, namespace: Optional[str] = None, filter: Optional[Dict] = None) -> List[Dict]:
        """Query the vector store."""
        raise NotImplementedError

class FAISSStore(VectorStore):
    """FAISS-based vector store."""
    
    def __init__(self, index_path: str = None, meta_path: str = None):
        try:
            import faiss
            self.faiss = faiss
        except ImportError:
            raise VectorStoreError("faiss-cpu not installed. Install with: pip install faiss-cpu")
        
        self.index_path = index_path or f"{TEST_DATA_DIR}/faiss.index"
        self.meta_path = meta_path or f"{TEST_DATA_DIR}/faiss_meta.json"
        
        # Create directory if it doesn't exist
        Path(TEST_DATA_DIR).mkdir(exist_ok=True)
        
        # Initialize index and metadata
        self.index = None
        self.metadata = {}
        self._load_or_create_index()
    
    def _load_or_create_index(self):
        """Load existing index or create new one."""
        if os.path.exists(self.index_path) and os.path.exists(self.meta_path):
            try:
                self.index = self.faiss.read_index(self.index_path)
                with open(self.meta_path, 'r') as f:
                    self.metadata = json.load(f)
                logger.info(f"Loaded FAISS index with {self.index.ntotal} vectors")
            except Exception as e:
                logger.warning(f"Failed to load existing index: {e}. Creating new one.")
                self._create_new_index()
        else:
            self._create_new_index()
    
    def _create_new_index(self):
        """Create a new FAISS index."""
        # Use IndexFlatIP for cosine similarity (requires normalized vectors)
        self.index = self.faiss.IndexFlatIP(EMBEDDING_DIMENSIONS)
        self.metadata = {}
        logger.info(f"Created new FAISS index with {EMBEDDING_DIMENSIONS} dimensions")
    
    def upsert(self, items: List[Dict[str, Any]], namespace: Optional[str] = None) -> None:
        """Upsert items to FAISS index."""
        if not items:
            return
        
        vectors = []
        ids = []
        
        for item in items:
            vector = item["vector"]
            item_id = item["id"]
            
            # Normalize vector for cosine similarity
            import numpy as np
            vector_np = np.array(vector, dtype=np.float32)
            norm = np.linalg.norm(vector_np)
            if norm > 0:
                vector_np = vector_np / norm
            
            vectors.append(vector_np)
            ids.append(item_id)
            
            # Store metadata
            self.metadata[item_id] = {
                "metadata": item.get("metadata", {}),
                "namespace": namespace
            }
        
        # Convert to numpy array
        import numpy as np
        vectors_array = np.vstack(vectors).astype(np.float32)
        
        # Add to index
        self.index.add(vectors_array)
        
        # Save index and metadata
        self._save_index()
        
        logger.info(f"Upserted {len(items)} vectors to FAISS index")
    
    def query(self, vector: List[float], top_k: int, namespace: Optional[str] = None, filter: Optional[Dict] = None) -> List[Dict]:
        """Query FAISS index."""
        if self.index.ntotal == 0:
            return []
        
        # Normalize query vector
        import numpy as np
        vector_np = np.array(vector, dtype=np.float32)
        norm = np.linalg.norm(vector_np)
        if norm > 0:
            vector_np = vector_np / norm
        
        # Search
        scores, indices = self.index.search(vector_np.reshape(1, -1), min(top_k, self.index.ntotal))
        
        results = []
        for score, idx in zip(scores[0], indices[0]):
            if idx == -1:  # FAISS returns -1 for empty slots
                continue
            
            # Get metadata for this index
            item_id = list(self.metadata.keys())[idx] if idx < len(self.metadata) else f"item_{idx}"
            metadata = self.metadata.get(item_id, {})
            
            # Apply namespace filter
            if namespace and metadata.get("namespace") != namespace:
                continue
            
            # Apply metadata filter
            if filter:
                item_metadata = metadata.get("metadata", {})
                if not all(item_metadata.get(k) == v for k, v in filter.items()):
                    continue
            
            results.append({
                "id": item_id,
                "score": float(score),
                "metadata": metadata.get("metadata", {})
            })
        
        return results
    
    def _save_index(self):
        """Save index and metadata to disk."""
        self.faiss.write_index(self.index, self.index_path)
        with open(self.meta_path, 'w') as f:
            json.dump(self.metadata, f, indent=2)

class PineconeStore(VectorStore):
    """Pinecone-based vector store."""
    
    def __init__(self):
        try:
            from pinecone import Pinecone
            self.pc = Pinecone(api_key=PINECONE_API_KEY)
        except ImportError:
            raise VectorStoreError("pinecone-client not installed. Install with: pip install pinecone-client")
        
        if not PINECONE_API_KEY:
            raise VectorStoreError("PINECONE_API_KEY not configured")
        
        # Get or create index
        if PINECONE_INDEX_NAME not in [idx.name for idx in self.pc.list_indexes()]:
            from pinecone import ServerlessSpec
            self.pc.create_index(
                name=PINECONE_INDEX_NAME,
                dimension=EMBEDDING_DIMENSIONS,
                metric="cosine",
                spec=ServerlessSpec(
                    cloud="aws",
                    region="us-east-1"
                )
            )
        
        self.index = self.pc.Index(PINECONE_INDEX_NAME)
        logger.info(f"Connected to Pinecone index: {PINECONE_INDEX_NAME}")
    
    def upsert(self, items: List[Dict[str, Any]], namespace: Optional[str] = None) -> None:
        """Upsert items to Pinecone."""
        if not items:
            return
        
        vectors = []
        for item in items:
            vectors.append({
                "id": item["id"],
                "values": item["vector"],
                "metadata": item.get("metadata", {})
            })
        
        # Upsert in batches
        batch_size = 100
        for i in range(0, len(vectors), batch_size):
            batch = vectors[i:i + batch_size]
            self.index.upsert(vectors=batch, namespace=namespace)
        
        logger.info(f"Upserted {len(items)} vectors to Pinecone")
    
    def query(self, vector: List[float], top_k: int, namespace: Optional[str] = None, filter: Optional[Dict] = None) -> List[Dict]:
        """Query Pinecone index."""
        try:
            query_response = self.index.query(
                vector=vector,
                top_k=top_k,
                namespace=namespace,
                filter=filter,
                include_metadata=True
            )
            
            results = []
            for match in query_response.matches:
                results.append({
                    "id": match.id,
                    "score": float(match.score),
                    "metadata": match.metadata or {}
                })
            
            return results
        except Exception as e:
            if "dimension" in str(e).lower():
                logger.error(f"Pinecone dimension mismatch: {e}")
                logger.error("Consider using FAISS instead or recreating Pinecone index with correct dimensions")
                raise VectorStoreError(f"Pinecone dimension error: {e}. Use FAISS or fix Pinecone index dimensions.")
            else:
                logger.error(f"Pinecone query error: {e}")
                raise VectorStoreError(f"Pinecone query failed: {e}")

def get_vector_store() -> Optional[VectorStore]:
    """Get the configured vector store with debugging."""
    import logging
    logger = logging.getLogger(__name__)
    
    logger.info(f"🔧 Vector store type: {VECTOR_DB_TYPE}")
    logger.info(f"🔧 Embedding dimensions: {EMBEDDING_DIMENSIONS}")
    
    try:
        if VECTOR_DB_TYPE == "faiss":
            logger.info("🔌 Initializing FAISS store...")
            return FAISSStore()
        elif VECTOR_DB_TYPE == "pinecone":
            logger.info("🔌 Initializing Pinecone store...")
            logger.info(f"🔧 Pinecone API key: {'✅ Set' if PINECONE_API_KEY else '❌ Missing'}")
            logger.info(f"🔧 Pinecone index: {PINECONE_INDEX_NAME}")
            return PineconeStore()
        elif VECTOR_DB_TYPE == "none":
            logger.info("⏭️  Vector store disabled")
            return None
        else:
            raise VectorStoreError(f"Unknown VECTOR_DB_TYPE: {VECTOR_DB_TYPE}")
    except Exception as e:
        logger.error(f"❌ Failed to initialize vector store: {e}")
        raise
