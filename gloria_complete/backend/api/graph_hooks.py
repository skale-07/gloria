from flask import Blueprint, request, jsonify
from neo4j import GraphDatabase
import os, itertools, time

bp = Blueprint("graph_hooks", __name__, url_prefix="/api/hooks/graph")

neo4jUrl = os.getenv("NEO4J_URL") or os.getenv("NEO4JURI") or "neo4j://localhost:7687"
neo4jUsername = os.getenv("NEO4J_USERNAME", "neo4j")
neo4jPassword = os.getenv("NEO4J_PASSWORD", "gloria123")
neo4jDb = os.getenv("NEO4J_DATABASE", "neo4j")

def write_memory_themes(tx, patientId, memoryId, finalText, themes):
    # Ensure Patient and Memory
    tx.run("""
        MERGE (p:Patient {id:$patientId})
        MERGE (m:Memory  {id:$memoryId})
        ON CREATE SET m.patientId=$patientId, m.createdAt=timestamp()
        SET m.text=$finalText, m.patientId=$patientId, m.updatedAt=timestamp()
        MERGE (p)-[:HAS_MEMORY]->(m)
    """, patientId=patientId, memoryId=memoryId, finalText=finalText)

    # Link Themes & HAS_THEME edges
    tx.run("""
        UNWIND $themes AS theme
        WITH theme WHERE theme IS NOT NULL AND theme <> ""
        MERGE (t:Theme {patientId:$patientId, name:theme})
        ON CREATE SET t.createdAt=timestamp()
        SET t.updatedAt=timestamp()
        WITH t
        MATCH (m:Memory {id:$memoryId})
        MERGE (m)-[r:HAS_THEME]->(t)
        ON CREATE SET r.createdAt=timestamp()
        SET r.updatedAt=timestamp()
    """, patientId=patientId, memoryId=memoryId, themes=themes)

    # Co-occurrence: for every pair of themes on same memory, increment weight
    tx.run("""
        UNWIND $themes AS a
        UNWIND $themes AS b
        WITH a,b WHERE a < b AND a <> "" AND b <> ""
        MATCH (t1:Theme {patientId:$patientId, name:a})
        MATCH (t2:Theme {patientId:$patientId, name:b})
        MERGE (t1)-[r:CO_OCCURS_WITH {patientId:$patientId, a:a, b:b}]->(t2)
        ON CREATE SET r.weight = 1, r.firstSeen = timestamp()
        ON MATCH  SET r.weight = r.weight + 1, r.lastSeen  = timestamp()
    """, patientId=patientId, themes=sorted(list(set([t for t in themes if t]))))

@bp.post("/memory-themes")
def memory_themes():
    """
    Body: {
      "patientId": "p-123",
      "memoryId": "mem-abc",
      "finalText": "string...",
      "themes": ["family","holiday","nature"]
    }
    """
    data = request.get_json(force=True)
    patientId = data.get("patientId")
    memoryId  = data.get("memoryId")
    finalText = (data.get("finalText") or "")[:20000]
    themes    = data.get("themes") or []

    if not patientId or not memoryId:
        return jsonify({"ok": False, "error": "patientId and memoryId required"}), 400

    driver = GraphDatabase.driver(neo4jUrl, auth=(neo4jUsername, neo4jPassword))
    with driver.session(database=neo4jDb) as s:
        s.execute_write(write_memory_themes, patientId, memoryId, finalText, themes)

    return jsonify({"ok": True, "patientId": patientId, "memoryId": memoryId, "themes": themes})
