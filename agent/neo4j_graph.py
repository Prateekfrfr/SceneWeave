import json
from neo4j import GraphDatabase

class Neo4jGraphClient:
    def __init__(self):
        self.driver = GraphDatabase.driver(
            "bolt://localhost:7687",
            auth=("neo4j", "password")  # CHANGE
        )

    def close(self):
        self.driver.close()

    def ingest(self, nodes: list, edges: list):
        with self.driver.session() as session:

            # ---- NODES ----
            for node in nodes:
               session.run(
                        f"""
                        MERGE (n:{node['type'].capitalize()} {{id: $id}})
                        SET
                        n.name = $name,
                        n.attributes_json = $attributes_json,
                        n.source_json = $source_json
                        """,
        id=node["id"],
    name=node["label"],
    attributes_json=json.dumps(node.get("attributes", {})),
    source_json=json.dumps(node.get("source", {})),
)


            # ---- EDGES ----
            for edge in edges:
                session.run(
                    f"""
                    MATCH (a {{id: $src}})
                    MATCH (b {{id: $tgt}})
                    MERGE (a)-[r:{edge['label']}]->(b)
                    SET
                        r.source_json = $source_json
                    """,
                    src=edge["source"],
                    tgt=edge["target"],
                    source_json=json.dumps(edge.get("source_meta", {})),
                )

    def get_graph(self):
        nodes = []
        edges = []
        with self.driver.session() as session:
            # Fetch all nodes
            result = session.run("MATCH (n) RETURN n, labels(n) as labels")
            for record in result:
                node = record["n"]
                labels = record["labels"]
                # Determine type from labels (assuming the first label that isn't generic is the type, or strictly using the capitalised type from ingest)
                # In ingest: MERGE (n:{node['type'].capitalize()} ...)
                # We can lowercase the first label to get type
                node_type = labels[0].lower() if labels else "unknown"
                
                nodes.append({
                    "id": node.get("id"),
                    "type": node_type,
                    "label": node.get("name"),
                    "attributes": json.loads(node.get("attributes_json", "{}")),
                    "source": json.loads(node.get("source_json", "{}"))
                })

            # Fetch all edges
            result = session.run("MATCH (a)-[r]->(b) RETURN a.id as source, b.id as target, type(r) as label, r")
            for record in result:
                rel = record["r"]
                edges.append({
                    "source": record["source"],
                    "target": record["target"],
                    "label": record["label"],
                    "source_meta": json.loads(rel.get("source_json", "{}"))
                })
        
        return {"nodes": nodes, "edges": edges}
