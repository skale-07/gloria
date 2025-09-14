from flask import Blueprint, request, jsonify
from neo4j import GraphDatabase
import os

bp = Blueprint("theme_map", __name__, url_prefix="/api/patients")

neo4jUrl = os.getenv("NEO4J_URL") or os.getenv("NEO4JURI") or "neo4j://localhost:7687"
neo4jUsername = os.getenv("NEO4J_USERNAME", "neo4j")
neo4jPassword = os.getenv("NEO4J_PASSWORD", "gloria123")
neo4jDb = os.getenv("NEO4J_DATABASE", "neo4j")

@bp.get("/<patientId>/theme-map")
def get_theme_map(patientId):
    """
    Query params:
      topThemes: int (default 20) - limit to top-N themes by memory count
      minWeight: int (default 1)  - minimum co-occurrence weight to include
      includeMemories: bool (default true) - include Memory nodes and HAS_THEME edges
    """
    try:
        topThemes = int(request.args.get("topThemes", 20))
        minWeight = int(request.args.get("minWeight", 1))
        includeMemories = request.args.get("includeMemories", "true").lower() != "false"

        driver = GraphDatabase.driver(neo4jUrl, auth=(neo4jUsername, neo4jPassword))
        with driver.session(database=neo4jDb) as s:
            # 1) top themes by frequency (handle both HAS_THEME and TAGGED_WITH relationships)
            top = s.run("""
                MATCH (:Patient {id:$pid})-[:HAS_MEMORY]->(m:Memory)-[r:HAS_THEME|TAGGED_WITH]->(t:Theme {patientId:$pid})
                RETURN t.name AS name, count(*) AS freq
                ORDER BY freq DESC
                LIMIT $limit
            """, pid=patientId, limit=topThemes).data()
            whitelist = [r["name"] for r in top]

            # 2) theme nodes
            theme_nodes = s.run("""
                MATCH (t:Theme {patientId:$pid})
                WHERE t.name IN $names
                RETURN t.name AS name
            """, pid=patientId, names=whitelist).data()

            # 3) theme↔theme co-occurrence edges within top themes
            theme_edges = s.run("""
                MATCH (:Patient {id:$pid})-[:HAS_MEMORY]->(m:Memory)
                MATCH (m)-[:HAS_THEME|TAGGED_WITH]->(t1:Theme {patientId:$pid})
                MATCH (m)-[:HAS_THEME|TAGGED_WITH]->(t2:Theme {patientId:$pid})
                WHERE t1.name IN $names AND t2.name IN $names AND id(t1) < id(t2)
                WITH t1.name AS a, t2.name AS b, count(*) AS weight
                WHERE weight >= $minW
                RETURN a, b, weight
                ORDER BY weight DESC
            """, pid=patientId, names=whitelist, minW=minWeight).data()

            nodes = [{"id": f"Theme:{n['name']}", "type":"Theme", "label": n["name"]} for n in theme_nodes]
            edges = [{"source": f"Theme:{e['a']}", "target": f"Theme:{e['b']}", "type":"CO_OCCURS_WITH", "weight": int(e["weight"])} for e in theme_edges]

            # 4) optionally include Memory nodes and HAS_THEME edges
            if includeMemories:
                mem = s.run("""
                    MATCH (:Patient {id:$pid})-[:HAS_MEMORY]->(m:Memory)-[r:HAS_THEME|TAGGED_WITH]->(t:Theme {patientId:$pid})
                    WHERE t.name IN $names
                    RETURN m.id AS id, m.text AS text, m.createdAt AS createdAt, collect(distinct t.name) AS themes
                    LIMIT 500
                """, pid=patientId, names=whitelist).data()
                for r in mem:
                    # Format the date from timestamp
                    created_date = "Unknown"
                    if r.get("createdAt"):
                        try:
                            import datetime
                            # Convert Neo4j timestamp to readable date
                            timestamp = r["createdAt"] / 1000  # Neo4j timestamps are in milliseconds
                            created_date = datetime.datetime.fromtimestamp(timestamp).strftime("%m/%d/%Y")
                        except:
                            created_date = "Unknown"
                    
                    nodes.append({"id": f"Memory:{r['id']}", "type":"Memory",
                                  "label": created_date, "themes": r["themes"], "createdAt": r.get("createdAt")})
                    for t in r["themes"]:
                        edges.append({"source": f"Memory:{r['id']}", "target": f"Theme:{t}", "type":"HAS_THEME", "weight": 1})

        driver.close()
        return jsonify({"nodes": nodes, "edges": edges, "meta": {"patientId": patientId, "topThemes": topThemes, "minWeight": minWeight}})
    
    except Exception as e:
        print(f"Error in get_theme_map for patient {patientId}: {e}")
        return jsonify({"error": f"Internal server error: {str(e)}"}), 500
