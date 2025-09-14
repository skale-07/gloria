# demo_presets.py
# Demo preset data and seeding functionality for Gloria

import json
import logging
from datetime import datetime, timedelta
from typing import Dict, Any, List
import uuid

logger = logging.getLogger(__name__)

DEMO_PRESETS = [
    {
        "name": "Demo Patient",
        "dateOfBirth": "1952-03-15",
        "pronouns": "she/her",
        "primaryLanguage": "English",
        "conditions": ["Alzheimer's (early stage)"],
        "preferences": ["classical music", "gardening", "family photos"],
        "triggers": ["loud noises", "crowded spaces"],
        "tags": ["family", "music", "nature", "nostalgic"],
        "notes": "Loves sharing stories about her childhood and family. Responds well to music and visual cues.",
        "memories": [
            {
                "text": "I remember camping at the Grand Canyon with my family when I was 12. The Milky Way was so bright that night, and we could hear wolves howling in the distance. My grandfather told us stories around the campfire, and the smell of pine trees filled the air.",
                "tags": ["childhood", "holiday", "grand canyon", "nature", "family"],
                "emotions": ["happy", "awe", "nostalgic"],
                "places": ["Grand Canyon", "campground"],
                "people": ["grandfather", "family"]
            },
            {
                "text": "My grandfather's kitchen on Sunday mornings was magical. He would make pancakes while listening to classical music on the radio. The smell of cardamom and cinnamon filled the house, and I would help him set the table while he told me stories about his childhood in Italy.",
                "tags": ["family", "cooking", "sunday", "spices", "grandfather"],
                "emotions": ["comfort", "nostalgia", "joy", "love"],
                "places": ["grandfather's kitchen", "home"],
                "people": ["grandfather"]
            },
            {
                "text": "My first pet was a golden retriever named Buddy. He would wait for me at the bus stop every day after school, and we'd play fetch in the backyard until dinner time. He was the best listener and never judged me when I had a bad day.",
                "tags": ["pet", "play", "backyard", "childhood", "companionship"],
                "emotions": ["joy", "love", "comfort"],
                "places": ["backyard", "bus stop"],
                "people": ["Buddy"]
            }
        ]
    }
]

def create_demo_patient(caregiver_id: str = "demo_caregiver") -> Dict[str, Any]:
    """
    Create a demo patient with seeded memories
    Returns the created patient data
    """
    preset = DEMO_PRESETS[0]  # Use first preset
    
    patient_id = str(uuid.uuid4())
    now = datetime.utcnow().isoformat() + 'Z'
    
    # Calculate age from date of birth
    birth_date = datetime.fromisoformat(preset["dateOfBirth"])
    age = (datetime.now() - birth_date).days // 365
    
    patient = {
        "id": patient_id,
        "caregiverId": caregiver_id,
        "createdAt": now,
        "updatedAt": now,
        "name": preset["name"],
        "dateOfBirth": preset["dateOfBirth"],
        "pronouns": preset["pronouns"],
        "primaryLanguage": preset["primaryLanguage"],
        "conditions": preset["conditions"],
        "preferences": preset["preferences"],
        "triggers": preset["triggers"],
        "tags": preset["tags"],
        "notes": preset["notes"],
        "archived": False,
        "age": age,
        "lastUpdated": now,
        "memoryCount": len(preset["memories"]),
        "status": "active"
    }
    
    return patient, preset["memories"]

def get_demo_memories_for_patient(patient_id: str) -> List[Dict[str, Any]]:
    """
    Get demo memories formatted for a specific patient
    """
    preset = DEMO_PRESETS[0]
    memories = []
    
    for i, memory_data in enumerate(preset["memories"]):
        memory_id = str(uuid.uuid4())
        created_at = (datetime.utcnow() - timedelta(days=i)).isoformat() + 'Z'
        
        memory = {
            "id": memory_id,
            "text": memory_data["text"],
            "tags": memory_data["tags"],
            "emotions": memory_data["emotions"],
            "createdAt": created_at,
            "importance": 8,  # High importance for demo
            "patientId": patient_id,
            "places": memory_data.get("places", []),
            "people": memory_data.get("people", [])
        }
        memories.append(memory)
    
    return memories

def get_theme_map_data(patient_id: str, memories: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Generate theme map data from memories for Neo4j visualization
    """
    nodes = []
    edges = []
    
    # Add patient node
    nodes.append({
        "id": f"patient_{patient_id}",
        "type": "Patient",
        "label": "Patient"
    })
    
    # Add memory nodes and their relationships
    for memory in memories:
        memory_id = memory["id"]
        
        # Memory node
        nodes.append({
            "id": memory_id,
            "type": "Memory",
            "label": memory["text"][:50] + "..." if len(memory["text"]) > 50 else memory["text"]
        })
        
        # Patient -> Memory edge
        edges.append({
            "source": f"patient_{patient_id}",
            "target": memory_id,
            "type": "HAS_MEMORY"
        })
        
        # Theme nodes and edges
        for tag in memory.get("tags", []):
            theme_id = f"theme_{tag}"
            if not any(node["id"] == theme_id for node in nodes):
                nodes.append({
                    "id": theme_id,
                    "type": "Theme",
                    "label": tag
                })
            edges.append({
                "source": memory_id,
                "target": theme_id,
                "type": "HAS_THEME"
            })
        
        # Emotion nodes and edges
        for emotion in memory.get("emotions", []):
            emotion_id = f"emotion_{emotion}"
            if not any(node["id"] == emotion_id for node in nodes):
                nodes.append({
                    "id": emotion_id,
                    "type": "Emotion",
                    "label": emotion
                })
            edges.append({
                "source": memory_id,
                "target": emotion_id,
                "type": "HAS_EMOTION"
            })
        
        # Place nodes and edges
        for place in memory.get("places", []):
            place_id = f"place_{place}"
            if not any(node["id"] == place_id for node in nodes):
                nodes.append({
                    "id": place_id,
                    "type": "Place",
                    "label": place
                })
            edges.append({
                "source": memory_id,
                "target": place_id,
                "type": "MENTIONS_PLACE"
            })
        
        # Person nodes and edges
        for person in memory.get("people", []):
            person_id = f"person_{person}"
            if not any(node["id"] == person_id for node in nodes):
                nodes.append({
                    "id": person_id,
                    "type": "Person",
                    "label": person
                })
            edges.append({
                "source": memory_id,
                "target": person_id,
                "type": "MENTIONS_PERSON"
            })
    
    return {
        "nodes": nodes,
        "edges": edges
    }
