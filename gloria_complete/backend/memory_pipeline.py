"""
Gloria Memory Pipeline - Integrates Firebase, Pinecone, and OpenAI for memory processing.
"""
import os
import json
import logging
from typing import List, Dict, Any, Optional, Tuple
from datetime import datetime
import uuid

from .firebase_service import get_firebase_service
from .vector_store import get_vector_store
from .mem0_service_v2 import save_memory as mem0_save
from .openai_client import embed, chat
from .config import EMBEDDING_MODEL, EMBEDDING_DIMENSIONS

logger = logging.getLogger(__name__)

class MemoryPipelineError(Exception):
    """Custom exception for memory pipeline errors."""
    pass

class MemoryPipeline:
    """Main pipeline for processing and storing memories."""
    
    def __init__(self):
        self.firebase_service = get_firebase_service()
        self.vector_store = get_vector_store()
        
        # Check availability
        self.firebase_available = self.firebase_service.is_available()
        self.vector_available = self.vector_store is not None
        
        logger.info(f"🔧 Memory Pipeline initialized:")
        logger.info(f"   Firebase: {'✅' if self.firebase_available else '❌'}")
        logger.info(f"   Vector Store: {'✅' if self.vector_available else '❌'}")
        logger.info(f"   Mem0: {'✅' if os.getenv('MEMO_API_KEY') else '❌'}")
    
    def process_memory(self, patient_uid: str, memory_text: str, metadata: Optional[Dict] = None) -> Dict[str, Any]:
        """
        Process a memory through the complete pipeline:
        1. Extract themes and sentiment using OpenAI
        2. Generate embedding
        3. Save to Firebase
        4. Save to Pinecone
        5. Return processed memory data
        """
        try:
            logger.info(f"🔄 Processing memory for patient {patient_uid}")
            
            # Step 1: Extract themes and sentiment
            themes, sentiment, emotion = self._extract_themes_and_sentiment(memory_text)
            
            # Step 2: Generate embedding
            embedding = self._generate_embedding(memory_text)
            
            # Step 3: Prepare memory data
            memory_data = {
                "type": self._categorize_memory(memory_text),
                "text": memory_text,
                "themes": themes,
                "sentiment": sentiment,
                "emotion": emotion,
                "source": "chat",
                "provisionalLabel": not metadata.get("patientName", False),
                "metadata": metadata or {}
            }
            
            # Step 4: Save to Firebase
            entry_id = None
            if self.firebase_available:
                entry_id = self.firebase_service.save_memory_entry(patient_uid, memory_data)
                logger.info(f"✅ Saved to Firebase: {entry_id}")
            else:
                logger.warning("⚠️ Firebase not available, skipping Firestore save")
            
            # Step 5: Save to Mem0
            mem0_saved = False
            mem0_id = None
            mem0_error = None
            
            try:
                mem0_metadata = {
                    "patientUid": patient_uid,
                    "type": memory_data["type"],
                    "themes": themes,
                    "sentiment": sentiment,
                    "emotion": emotion,
                    "source": "chat",
                    "entryId": entry_id
                }
                
                mem0_saved, mem0_id, mem0_error = mem0_save(
                    user_id=patient_uid,
                    patient_id=patient_uid,
                    text=memory_text,
                    metadata=mem0_metadata
                )
                
                if mem0_saved:
                    logger.info(f"✅ Mem0 saved id {mem0_id}")
                else:
                    logger.error(f"❌ Mem0 failed: {mem0_error}")
                    
            except Exception as e:
                logger.error(f"❌ Mem0 exception: {e}")
                mem0_error = f"Exception: {e}"
            
            # Step 6: Save to Vector Store
            if self.vector_available and embedding:
                logger.info(f"🔄 Creating vector data with embedding type: {type(embedding)}")
                logger.info(f"🔄 Embedding length: {len(embedding) if isinstance(embedding, list) else 'Not a list'}")
                
                vector_data = {
                    "id": entry_id or f"memory_{uuid.uuid4().hex[:8]}",
                    "vector": embedding,
                    "metadata": {
                        "patientUid": patient_uid,
                        "type": memory_data["type"],
                        "themes": themes,
                        "sentiment": sentiment,
                        "emotion": emotion,
                        "createdAt": datetime.now().isoformat(),
                        "source": "chat",
                        "text": memory_text[:500],  # Store truncated text for reference
                        "mem0Id": mem0_id or "none"  # Use "none" instead of null
                    }
                }
                
                logger.info(f"🔄 Vector data created: {vector_data['id']}")
                self.vector_store.upsert([vector_data], namespace=patient_uid)
                logger.info(f"✅ Saved to Vector Store")
            else:
                logger.warning("⚠️ Vector store not available, skipping vector save")
            
            # Step 7: Create Neo4j graph nodes (async, non-blocking)
            try:
                import requests
                import os
                
                # Get base URL for internal API calls
                base_url = os.getenv('BASE_URL', 'http://localhost:5000')
                if not base_url.startswith('http'):
                    base_url = f'http://{base_url}'
                
                graph_hook_data = {
                    'patientId': patient_uid,
                    'memoryId': entry_id or f"memory_{uuid.uuid4().hex[:8]}",
                    'finalText': memory_text,
                    'themes': themes
                }
                
                # Make async call to graph hook (don't wait for response)
                def call_graph_hook():
                    try:
                        response = requests.post(
                            f"{base_url}/api/hooks/graph/memory-themes",
                            json=graph_hook_data,
                            timeout=10
                        )
                        if response.status_code == 200:
                            logger.info(f"✅ Neo4j graph created for memory {graph_hook_data['memoryId']}")
                        else:
                            logger.warning(f"⚠️ Neo4j graph hook failed: {response.status_code}")
                    except Exception as e:
                        logger.warning(f"⚠️ Neo4j graph hook error: {e}")
                
                # Call in background thread
                import threading
                thread = threading.Thread(target=call_graph_hook)
                thread.daemon = True
                thread.start()
                
            except Exception as e:
                logger.warning(f"⚠️ Failed to trigger Neo4j graph hook: {e}")
            
            # Return processed memory
            result = {
                "entryId": entry_id,
                "patientUid": patient_uid,
                "themes": themes,
                "sentiment": sentiment,
                "emotion": emotion,
                "type": memory_data["type"],
                "firebaseSaved": self.firebase_available,
                "vectorSaved": self.vector_available,
                "mem0Saved": mem0_saved,
                "mem0Id": mem0_id
            }
            
            if mem0_error:
                result["mem0Error"] = mem0_error
            
            logger.info(f"🎉 Memory processing complete: {result}")
            return result
            
        except Exception as e:
            logger.error(f"❌ Memory processing failed: {e}")
            raise MemoryPipelineError(f"Memory processing failed: {e}")
    
    def _extract_themes_and_sentiment(self, text: str) -> Tuple[List[str], str, str]:
        """Extract themes and sentiment from text using OpenAI."""
        try:
            prompt = f"""
            Analyze the following text and extract:
            1. Main themes (3-5 keywords like: family, food, childhood, nature, tradition, joy, stress, etc.)
            2. Sentiment (one emoji: 🙂, 😐, or ☹️)
            3. Emotion (one word: happy, neutral, sad, excited, worried, etc.)
            
            Text: "{text}"
            
            Respond in JSON format:
            {{
                "themes": ["theme1", "theme2", "theme3"],
                "sentiment": "🙂",
                "emotion": "happy"
            }}
            """
            
            response = chat([{"role": "user", "content": prompt}])
            
            # Try to parse JSON response
            try:
                import re
                json_match = re.search(r'\{.*\}', response, re.DOTALL)
                if json_match:
                    data = json.loads(json_match.group())
                    themes = data.get("themes", ["general"])
                    sentiment = data.get("sentiment", "😐")
                    emotion = data.get("emotion", "neutral")
                else:
                    raise ValueError("No JSON found in response")
            except (json.JSONDecodeError, ValueError):
                # Fallback to simple extraction
                themes = self._simple_theme_extraction(text)
                sentiment = self._simple_sentiment_extraction(text)
                emotion = "neutral"
            
            return themes, sentiment, emotion
            
        except Exception as e:
            logger.warning(f"⚠️ Theme extraction failed: {e}, using fallback")
            return self._simple_theme_extraction(text), self._simple_sentiment_extraction(text), "neutral"
    
    def _simple_theme_extraction(self, text: str) -> List[str]:
        """Simple fallback theme extraction."""
        theme_words = {
            "family": ["family", "mother", "father", "grandmother", "grandfather", "sister", "brother", "mom", "dad"],
            "food": ["cooking", "recipe", "food", "meal", "kitchen", "dinner", "lunch", "dish", "cook"],
            "childhood": ["child", "young", "kid", "school", "play", "toy", "childhood"],
            "nature": ["garden", "tree", "flower", "mountain", "beach", "sky", "outdoor"],
            "tradition": ["tradition", "custom", "ceremony", "ritual", "celebration", "holiday"],
            "joy": ["happy", "joy", "laugh", "smile", "fun", "enjoy", "love"],
            "stress": ["stress", "worried", "anxious", "difficult", "hard", "struggle"]
        }
        
        lower_text = text.lower()
        found_themes = []
        
        for theme, words in theme_words.items():
            if any(word in lower_text for word in words):
                found_themes.append(theme)
        
        return found_themes if found_themes else ["general"]
    
    def _simple_sentiment_extraction(self, text: str) -> str:
        """Simple fallback sentiment extraction."""
        lower_text = text.lower()
        positive_words = ["happy", "joy", "love", "wonderful", "amazing", "great", "beautiful", "good"]
        negative_words = ["sad", "bad", "terrible", "awful", "hate", "angry", "upset", "worried"]
        
        positive_count = sum(1 for word in positive_words if word in lower_text)
        negative_count = sum(1 for word in negative_words if word in lower_text)
        
        if positive_count > negative_count:
            return "🙂"
        elif negative_count > positive_count:
            return "☹️"
        else:
            return "😐"
    
    def _categorize_memory(self, text: str) -> str:
        """Categorize memory type based on content using AI-powered classification."""
        try:
            # Use OpenAI to classify the conversation into specific categories
            classification_prompt = f"""
            Classify the following conversation text into ONE of these specific categories:
            
            - "memory_reflection": Memories, past experiences, personal stories, childhood recollections, life events, family stories
            - "mood": Emotional states, feelings, happiness, sadness, anxiety, depression, emotional well-being
            - "sleep": Sleep patterns, insomnia, sleep quality, bedtime routines, sleep disturbances, rest
            - "medication": Medication adherence, side effects, dosage, prescription management, drug interactions
            - "symptoms": Physical symptoms, pain, discomfort, health concerns, medical symptoms, body sensations
            
            Text to classify: "{text}"
            
            Respond with ONLY the category name (e.g., "mood", "sleep", "medication", "symptoms", "memory_reflection"):
            """
            
            response = chat(classification_prompt, max_tokens=20, temperature=0.1)
            category = response.strip().lower()
            
            # Validate the response is one of our expected categories
            valid_categories = ["memory_reflection", "mood", "sleep", "medication", "symptoms"]
            if category in valid_categories:
                return category
            
            # Fallback to keyword-based classification if AI response is invalid
            logger.warning(f"Invalid AI classification: {category}, falling back to keyword matching")
            return self._fallback_categorize_memory(text)
            
        except Exception as e:
            logger.error(f"Error in AI categorization: {e}, falling back to keyword matching")
            return self._fallback_categorize_memory(text)
    
    def _fallback_categorize_memory(self, text: str) -> str:
        """Fallback categorization using keyword matching."""
        lower_text = text.lower()
        
        # Symptom keywords (check first as they're most specific)
        symptom_keywords = [
            "pain", "ache", "hurt", "sore", "nausea", "dizzy", "headache", "stomach",
            "cough", "fever", "chills", "fatigue", "weakness", "shortness of breath",
            "symptom", "condition", "illness", "sick", "unwell", "discomfort"
        ]
        if any(word in lower_text for word in symptom_keywords):
            return "symptoms"
        
        # Medication keywords
        medication_keywords = [
            "medication", "pill", "medicine", "drug", "prescription", "dose", "dosage",
            "side effect", "adverse", "pharmacy", "refill", "take medication", "forgot medication"
        ]
        if any(word in lower_text for word in medication_keywords):
            return "medication"
        
        # Sleep keywords
        sleep_keywords = [
            "sleep", "slept", "sleeping", "insomnia", "bedtime", "wake up", "awake",
            "tired", "exhausted", "rest", "nap", "dream", "nightmare", "sleepy",
            "sleep quality", "sleep pattern", "wake up", "go to bed"
        ]
        if any(word in lower_text for word in sleep_keywords):
            return "sleep"
        
        # Mood keywords
        mood_keywords = [
            "mood", "feeling", "emotion", "happy", "sad", "anxious", "worried", "stressed",
            "depressed", "angry", "frustrated", "excited", "calm", "peaceful", "content",
            "emotional", "mentally", "psychologically", "wellbeing", "well-being"
        ]
        if any(word in lower_text for word in mood_keywords):
            return "mood"
        
        # Memory/Reflection keywords
        memory_keywords = [
            "memory", "remember", "recall", "past", "childhood", "youth", "family",
            "story", "experience", "event", "happened", "used to", "back when",
            "reflection", "think about", "ponder", "consider", "reflect"
        ]
        if any(word in lower_text for word in memory_keywords):
            return "memory_reflection"
        
        # Default to memory_reflection for general conversations
        return "memory_reflection"
    
    def _generate_embedding(self, text: str) -> Optional[List[float]]:
        """Generate embedding for text."""
        try:
            # embed() expects a list of texts and returns List[List[float]]
            embeddings = embed([text], model=EMBEDDING_MODEL)
            
            if not embeddings or len(embeddings) == 0:
                logger.error("❌ No embeddings returned from OpenAI")
                return None
            
            embedding = embeddings[0]  # Get the first (and only) embedding
            logger.info(f"✅ Generated embedding with {len(embedding)} dimensions")
            
            # Ensure embedding is a list of floats
            if not isinstance(embedding, list):
                logger.error(f"❌ Embedding is not a list: {type(embedding)}")
                return None
            
            # Check if elements are already floats, if not convert them
            if embedding and isinstance(embedding[0], (int, float)):
                logger.info(f"✅ Embedding already contains numeric values: {len(embedding)} dimensions")
                return embedding
            else:
                # Convert to floats if needed
                float_embedding = [float(x) for x in embedding]
                logger.info(f"✅ Converted embedding to floats: {len(float_embedding)} dimensions")
                return float_embedding
                
        except Exception as e:
            logger.error(f"❌ Embedding generation failed: {e}")
            return None
    
    def search_similar_memories(self, patient_uid: str, query: str, limit: int = 5) -> List[Dict[str, Any]]:
        """Search for similar memories using vector similarity."""
        if not self.vector_available:
            logger.warning("⚠️ Vector store not available for similarity search")
            return []
        
        try:
            # Generate embedding for query
            query_embedding = self._generate_embedding(query)
            if not query_embedding:
                return []
            
            # Search vector store
            results = self.vector_store.query(
                vector=query_embedding,
                top_k=limit,
                namespace=patient_uid
            )
            
            logger.info(f"✅ Found {len(results)} similar memories")
            return results
            
        except Exception as e:
            logger.error(f"❌ Similarity search failed: {e}")
            return []
    
    def get_patient_insights(self, patient_uid: str) -> Dict[str, Any]:
        """Get insights about a patient's memories."""
        try:
            insights = {
                "totalMemories": 0,
                "themes": {},
                "sentimentDistribution": {"🙂": 0, "😐": 0, "☹️": 0},
                "recentActivity": [],
                "topThemes": []
            }
            
            if not self.firebase_available:
                logger.warning("⚠️ Firebase not available for insights")
                return insights
            
            # Get recent entries
            entries = self.firebase_service.get_patient_entries(patient_uid, limit=100)
            insights["totalMemories"] = len(entries)
            
            # Analyze themes and sentiment
            for entry in entries:
                # Count themes
                for theme in entry.get("themes", []):
                    insights["themes"][theme] = insights["themes"].get(theme, 0) + 1
                
                # Count sentiment
                sentiment = entry.get("sentiment", "😐")
                if sentiment in insights["sentimentDistribution"]:
                    insights["sentimentDistribution"][sentiment] += 1
                
                # Recent activity
                if len(insights["recentActivity"]) < 5:
                    insights["recentActivity"].append({
                        "text": entry.get("text", "")[:100] + "...",
                        "date": entry.get("createdAt", ""),
                        "sentiment": sentiment
                    })
            
            # Get top themes
            insights["topThemes"] = sorted(
                insights["themes"].items(),
                key=lambda x: x[1],
                reverse=True
            )[:5]
            
            logger.info(f"✅ Generated insights for patient {patient_uid}")
            return insights
            
        except Exception as e:
            logger.error(f"❌ Failed to generate insights: {e}")
            return {"error": str(e)}

# Global memory pipeline instance
memory_pipeline = MemoryPipeline()

def get_memory_pipeline() -> MemoryPipeline:
    """Get the global memory pipeline instance."""
    return memory_pipeline
