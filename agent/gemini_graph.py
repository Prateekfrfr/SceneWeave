import os
import json
import google.generativeai as genai
from graph_schemas import GraphNode, GraphEdge

genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

model = genai.GenerativeModel("gemini-2.5-flash")

SYSTEM_PROMPT = """
You are an information extraction engine.

Given a movie script, extract a semantic graph.

Return ONLY valid JSON with this shape:
{
  "nodes": [
    {
      "id": "char_sarah",
      "type": "character|object|location|event",
      "label": "Sarah",
      "attributes": { "key": "value" },
      "source": {
        "chapter": "Script",
        "module": "NLP",
        "confidence": 0.0
      }
    }
  ],
  "edges": [
    {
      "source": "char_sarah",
      "target": "evt_meeting",
      "label": "PARTICIPATES_IN",
      "source_meta": {
        "chapter": "Script",
        "module": "NLP",
        "confidence": 0.0
      }
    }
  ]
}

Rules:
- No hallucinations
- Snake_case IDs
- Confidence between 0 and 1
- Output JSON ONLY
"""

def extract_graph(script_text: str) -> dict:
    prompt = f"""
{SYSTEM_PROMPT}

SCRIPT:
{script_text}
"""

    response = model.generate_content(
        prompt,
        generation_config={
            "temperature": 0.1,
            "response_mime_type": "application/json"
        }
    )

    return json.loads(response.text)
