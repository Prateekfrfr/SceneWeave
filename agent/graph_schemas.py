from pydantic import BaseModel, Field
from typing import Dict, List, Literal

NodeType = Literal["character", "object", "location", "event"]

class SourceMeta(BaseModel):
    chapter: str
    module: Literal["NLP", "INFERRED"]
    confidence: float = Field(ge=0, le=1)

class GraphNode(BaseModel):
    id: str
    type: NodeType
    label: str
    attributes: Dict[str, str] = {}
    source: SourceMeta

class GraphEdge(BaseModel):
    source: str
    target: str
    label: str
    source_meta: SourceMeta

class GraphResponse(BaseModel):
    nodes: List[dict]
    edges: List[dict]
