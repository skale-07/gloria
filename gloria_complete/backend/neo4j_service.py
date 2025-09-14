# neo4j_service.py
# GLORIA Neo4j Graph Database Integration
# Handles theme mapping and memory relationships

import os
import json
import logging
from typing import List, Dict, Any, Optional
from datetime import datetime
from neo4j import GraphDatabase
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class Neo4jService:
    def __init__(self):
        self.driver = None
        self.uri = os.getenv('NEO4J_URI', 'bolt://localhost:7687')
        self.username = os.getenv('NEO4J_USERNAME', 'neo4j')
        self.password = os.getenv('NEO4J_PASSWORD', 'password')
        self.database = os.getenv('NEO4J_DATABASE', 'neo4j')
        
        self._initialize_driver()
    
    def _initialize_driver(self):
        """Initialize Neo4j driver"""
        try:
            self.driver = GraphDatabase.driver(
                self.uri,
                auth=(self.username, self.password)
            )
            
            # Test connection
            with self.driver.session(database=self.database) as session:
                session.run("RETURN 1")
            
            logger.info(f"Connected to Neo4j database: {self.database}")
            
        except Exception as e:
            logger.error(f"Failed to connect to Neo4j: {e}")
            self.driver = None
    
    def close(self):
        """Close the Neo4j driver"""
        if self.driver:
            self.driver.close()
            logger.info("Neo4j driver closed")
    
    def create_memory_graph(self, 
                           memory_id: str,
                           patient_id: str,
                           text: str,
                           tags: List[str] = None,
                           emotions: List[str] = None,
                           places: List[str] = None,
                           people: List[str] = None) -> Dict[str, int]:
        """
        Create memory graph nodes and relationships
        
        Args:
            memory_id: Unique memory identifier
            patient_id: Patient identifier
            text: Memory text content
            tags: Memory tags/themes
            emotions: Detected emotions
            places: Mentioned places
            people: Mentioned people
            
        Returns:
            Dictionary with counts of created nodes and relationships
        """
        if not self.driver:
            logger.warning("Neo4j driver not initialized - cannot create graph")
            return {'error': 'Neo4j not available'}
        
        try:
            with self.driver.session(database=self.database) as session:
                # Create memory node
                memory_query = """
                MERGE (m:Memory {id: $memory_id})
                SET m.patientId = $patient_id,
                    m.text = $text,
                    m.createdAt = $created_at
                RETURN m
                """
                
                session.run(memory_query, {
                    'memory_id': memory_id,
                    'patient_id': patient_id,
                    'text': text,
                    'created_at': datetime.utcnow().isoformat() + 'Z'
                })
                
                counts = {
                    'memory_nodes': 1,
                    'theme_nodes': 0,
                    'emotion_nodes': 0,
                    'place_nodes': 0,
                    'person_nodes': 0,
                    'relationships': 0
                }
                
                # Create theme nodes and relationships
                if tags:
                    for tag in tags:
                        theme_query = """
                        MERGE (t:Theme {name: $tag_name})
                        MERGE (m:Memory {id: $memory_id})
                        MERGE (m)-[:HAS_THEME]->(t)
                        """
                        session.run(theme_query, {
                            'tag_name': tag.strip(),
                            'memory_id': memory_id
                        })
                        counts['theme_nodes'] += 1
                        counts['relationships'] += 1
                
                # Create emotion nodes and relationships
                if emotions:
                    for emotion in emotions:
                        emotion_query = """
                        MERGE (e:Emotion {name: $emotion_name})
                        MERGE (m:Memory {id: $memory_id})
                        MERGE (m)-[:HAS_EMOTION]->(e)
                        """
                        session.run(emotion_query, {
                            'emotion_name': emotion.strip(),
                            'memory_id': memory_id
                        })
                        counts['emotion_nodes'] += 1
                        counts['relationships'] += 1
                
                # Create place nodes and relationships
                if places:
                    for place in places:
                        place_query = """
                        MERGE (p:Place {name: $place_name})
                        MERGE (m:Memory {id: $memory_id})
                        MERGE (m)-[:MENTIONS_PLACE]->(p)
                        """
                        session.run(place_query, {
                            'place_name': place.strip(),
                            'memory_id': memory_id
                        })
                        counts['place_nodes'] += 1
                        counts['relationships'] += 1
                
                # Create person nodes and relationships
                if people:
                    for person in people:
                        person_query = """
                        MERGE (p:Person {name: $person_name})
                        MERGE (m:Memory {id: $memory_id})
                        MERGE (m)-[:MENTIONS_PERSON]->(p)
                        """
                        session.run(person_query, {
                            'person_name': person.strip(),
                            'memory_id': memory_id
                        })
                        counts['person_nodes'] += 1
                        counts['relationships'] += 1
                
                logger.info(f"Created memory graph for {memory_id}: {counts}")
                return counts
                
        except Exception as e:
            logger.error(f"Failed to create memory graph: {e}")
            return {'error': str(e)}
    
    def get_patient_theme_map(self, patient_id: str) -> Dict[str, Any]:
        """
        Get theme map for a specific patient
        
        Args:
            patient_id: Patient identifier
            
        Returns:
            Dictionary with theme relationships and counts
        """
        if not self.driver:
            logger.warning("Neo4j driver not initialized - cannot get theme map")
            return {'error': 'Neo4j not available'}
        
        try:
            with self.driver.session(database=self.database) as session:
                # Get themes with memory counts
                theme_query = """
                MATCH (m:Memory {patientId: $patient_id})-[:HAS_THEME]->(t:Theme)
                RETURN t.name as theme, COUNT(m) as memory_count
                ORDER BY memory_count DESC
                """
                
                theme_results = session.run(theme_query, {'patient_id': patient_id})
                themes = [{'name': record['theme'], 'count': record['memory_count']} 
                         for record in theme_results]
                
                # Get emotions with memory counts
                emotion_query = """
                MATCH (m:Memory {patientId: $patient_id})-[:HAS_EMOTION]->(e:Emotion)
                RETURN e.name as emotion, COUNT(m) as memory_count
                ORDER BY memory_count DESC
                """
                
                emotion_results = session.run(emotion_query, {'patient_id': patient_id})
                emotions = [{'name': record['emotion'], 'count': record['memory_count']} 
                           for record in emotion_results]
                
                # Get places with memory counts
                place_query = """
                MATCH (m:Memory {patientId: $patient_id})-[:MENTIONS_PLACE]->(p:Place)
                RETURN p.name as place, COUNT(m) as memory_count
                ORDER BY memory_count DESC
                """
                
                place_results = session.run(place_query, {'patient_id': patient_id})
                places = [{'name': record['place'], 'count': record['memory_count']} 
                         for record in place_results]
                
                # Get people with memory counts
                person_query = """
                MATCH (m:Memory {patientId: $patient_id})-[:MENTIONS_PERSON]->(p:Person)
                RETURN p.name as person, COUNT(m) as memory_count
                ORDER BY memory_count DESC
                """
                
                person_results = session.run(person_query, {'patient_id': patient_id})
                people = [{'name': record['person'], 'count': record['memory_count']} 
                         for record in person_results]
                
                return {
                    'themes': themes,
                    'emotions': emotions,
                    'places': places,
                    'people': people
                }
                
        except Exception as e:
            logger.error(f"Failed to get theme map: {e}")
            return {'error': str(e)}
    
    def get_theme_relationships(self, patient_id: str, theme: str) -> Dict[str, Any]:
        """
        Get relationships for a specific theme
        
        Args:
            patient_id: Patient identifier
            theme: Theme name
            
        Returns:
            Dictionary with related themes, emotions, places, and people
        """
        if not self.driver:
            logger.warning("Neo4j driver not initialized - cannot get theme relationships")
            return {'error': 'Neo4j not available'}
        
        try:
            with self.driver.session(database=self.database) as session:
                # Get memories with this theme
                memories_query = """
                MATCH (m:Memory {patientId: $patient_id})-[:HAS_THEME]->(t:Theme {name: $theme})
                RETURN m.id as memory_id, m.text as text, m.createdAt as created_at
                ORDER BY m.createdAt DESC
                LIMIT 10
                """
                
                memory_results = session.run(memories_query, {
                    'patient_id': patient_id,
                    'theme': theme
                })
                memories = [{'id': record['memory_id'], 'text': record['text'], 
                           'created_at': record['created_at']} 
                          for record in memory_results]
                
                # Get related themes
                related_themes_query = """
                MATCH (m:Memory {patientId: $patient_id})-[:HAS_THEME]->(t1:Theme {name: $theme})
                MATCH (m)-[:HAS_THEME]->(t2:Theme)
                WHERE t2.name <> $theme
                RETURN t2.name as related_theme, COUNT(m) as co_occurrence
                ORDER BY co_occurrence DESC
                LIMIT 10
                """
                
                related_results = session.run(related_themes_query, {
                    'patient_id': patient_id,
                    'theme': theme
                })
                related_themes = [{'name': record['related_theme'], 
                                 'co_occurrence': record['co_occurrence']} 
                                for record in related_results]
                
                return {
                    'theme': theme,
                    'memories': memories,
                    'related_themes': related_themes
                }
                
        except Exception as e:
            logger.error(f"Failed to get theme relationships: {e}")
            return {'error': str(e)}
    
    def delete_patient_data(self, patient_id: str) -> bool:
        """
        Delete all data for a patient
        
        Args:
            patient_id: Patient identifier
            
        Returns:
            True if successful, False otherwise
        """
        if not self.driver:
            logger.warning("Neo4j driver not initialized - cannot delete data")
            return False
        
        try:
            with self.driver.session(database=self.database) as session:
                # Delete all memories and related nodes for the patient
                delete_query = """
                MATCH (m:Memory {patientId: $patient_id})
                DETACH DELETE m
                """
                
                session.run(delete_query, {'patient_id': patient_id})
                
                logger.info(f"Deleted all data for patient: {patient_id}")
                return True
                
        except Exception as e:
            logger.error(f"Failed to delete patient data: {e}")
            return False
    
    def health_check(self) -> Dict[str, Any]:
        """
        Check Neo4j service health
        
        Returns:
            Health status dictionary
        """
        status = {
            'neo4j_configured': self.driver is not None,
            'uri': self.uri,
            'database': self.database,
            'username': self.username
        }
        
        if self.driver:
            try:
                with self.driver.session(database=self.database) as session:
                    result = session.run("RETURN 1 as test")
                    record = result.single()
                    status['connection_test'] = record['test'] == 1
            except Exception as e:
                status['connection_error'] = str(e)
        
        return status

# Global instance
neo4j_service = Neo4jService()

def get_neo4j_service() -> Neo4jService:
    """Get the global Neo4j service instance"""
    return neo4j_service
