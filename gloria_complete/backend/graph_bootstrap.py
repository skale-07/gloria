from neo4j import GraphDatabase
import os

neo4jUrl = os.getenv("NEO4J_URL") or os.getenv("NEO4JURI") or "neo4j://localhost:7687"
neo4jUsername = os.getenv("NEO4J_USERNAME", "neo4j")
neo4jPassword = os.getenv("NEO4J_PASSWORD", "gloria123")
neo4jDb = os.getenv("NEO4J_DATABASE", "neo4j")

def bootstrap():
    stmts = [
        # Unique identity
        "CREATE CONSTRAINT IF NOT EXISTS FOR (p:Patient) REQUIRE p.id IS UNIQUE",
        "CREATE CONSTRAINT IF NOT EXISTS FOR (m:Memory)  REQUIRE m.id IS UNIQUE",
        # Theme uniqueness per patient (same theme name can exist in different patients)
        "CREATE CONSTRAINT IF NOT EXISTS FOR (t:Theme)   REQUIRE (t.patientId, t.name) IS UNIQUE",
        # Optional helpers
        "CREATE INDEX IF NOT EXISTS FOR (m:Memory)  ON (m.patientId)",
        "CREATE INDEX IF NOT EXISTS FOR (t:Theme)   ON (t.patientId)",
    ]
    driver = GraphDatabase.driver(neo4jUrl, auth=(neo4jUsername, neo4jPassword))
    with driver.session(database=neo4jDb) as s:
        for q in stmts: s.run(q)
    driver.close()

if __name__ == "__main__":
    bootstrap()
