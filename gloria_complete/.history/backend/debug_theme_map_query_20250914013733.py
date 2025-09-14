from neo4j import GraphDatabase
import os

neo4jUrl = os.getenv("NEO4J_URL", "bolt://localhost:7687")
neo4jUsername = os.getenv("NEO4J_USERNAME", "neo4j")
neo4jPassword = os.getenv("NEO4J_PASSWORD")

driver = GraphDatabase.driver(neo4jUrl, auth=(neo4jUsername, neo4jPassword))

try:
    with driver.session() as s:
        patientId = 'patient_001'
        
        # Test the exact query from theme_map.py
        print("=== TESTING THEME MAP QUERY ===")
        
        # 1) top themes by frequency
        top = s.run("""
            MATCH (:Patient {id:$pid})-[:HAS_MEMORY]->(m:Memory)-[r:HAS_THEME|TAGGED_WITH]->(t:Theme {patientId:$pid})
            RETURN t.name AS name, count(*) AS freq
            ORDER BY freq DESC
            LIMIT $limit
        """, pid=patientId, limit=10).data()
        
        print(f"Top themes query result: {top}")
        
        if not top:
            print("No themes found. Let's debug step by step...")
            
            # Check if Patient exists
            patient_check = s.run("MATCH (p:Patient {id: $pid}) RETURN p", pid=patientId).data()
            print(f"Patient exists: {len(patient_check) > 0}")
            
            # Check if Patient has memories
            memory_check = s.run("MATCH (p:Patient {id: $pid})-[:HAS_MEMORY]->(m:Memory) RETURN count(m) as count", pid=patientId).data()
            print(f"Patient has {memory_check[0]['count']} memories")
            
            # Check if memories have theme relationships
            theme_rel_check = s.run("""
                MATCH (p:Patient {id: $pid})-[:HAS_MEMORY]->(m:Memory)-[r:HAS_THEME|TAGGED_WITH]->(t:Theme)
                RETURN count(r) as count
            """, pid=patientId).data()
            print(f"Memories have {theme_rel_check[0]['count']} theme relationships")
            
            # Check what theme relationships exist
            all_theme_rels = s.run("""
                MATCH (m:Memory)-[r]->(t:Theme)
                RETURN type(r) as rel_type, count(*) as count
            """).data()
            print(f"All theme relationships: {all_theme_rels}")
            
            # Check what themes exist for this patient
            themes_for_patient = s.run("""
                MATCH (t:Theme {patientId: $pid})
                RETURN t.name as name
            """, pid=patientId).data()
            print(f"Themes for patient: {themes_for_patient}")
            
        else:
            whitelist = [r["name"] for r in top]
            print(f"Whitelist: {whitelist}")
            
except Exception as e:
    print(f"Error: {e}")
finally:
    driver.close()
