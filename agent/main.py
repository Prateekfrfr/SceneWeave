import os
import logging
import json
import shutil
import tempfile
from typing import Annotated, Literal
from fastapi import FastAPI, HTTPException, UploadFile, File
from pydantic import BaseModel
from dotenv import load_dotenv
from langchain_huggingface import HuggingFaceEndpoint, HuggingFaceEndpointEmbeddings, ChatHuggingFace
from langchain_chroma import Chroma
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_core.tools import tool
from langchain_core.messages import HumanMessage, SystemMessage, AIMessage
from langgraph.prebuilt import create_react_agent
from gemini_graph import extract_graph
from neo4j_graph import Neo4jGraphClient
from graph_schemas import GraphResponse


# For EPUB
import ebooklib
from ebooklib import epub
from bs4 import BeautifulSoup

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

load_dotenv(override=True)

app = FastAPI(title="Script Analysis Agent")

# --- Data Models ---
class QueryRequest(BaseModel):
    query: str
    k: int = 3
    filter: dict | None = None 

class QueryResponse(BaseModel):
    answer: str
    context: list[str]

class IngestRequest(BaseModel):
    script_id: str
    user_id: str
    text: str
    title: str

class ChatRequest(BaseModel):
    message: str
    script_id: str
    history: list[dict] = [] # list of {"role": "user"|"assistant", "content": "..."}
class GraphRequest(BaseModel):
    text: str


class AutocompleteRequest(BaseModel):
    text_so_far: str
    script_id: str
    k: int = 3

class AutocompleteResponse(BaseModel):
    suggestion: str

class DisplayGraphRequest(BaseModel):
    script_id: str
    graph_type: Literal["full_story", "timeline", "character_centric"] = "full_story"

# --- Helper Functions ---
def get_vector_store(collection_name: str = "script-helper") -> Chroma:
    base_dir = os.path.dirname(os.path.abspath(__file__))
    persist_dir = os.path.join(base_dir, "chroma_db")
    
    embeddings = HuggingFaceEndpointEmbeddings(
        huggingfacehub_api_token=os.getenv("HUGGINGFACE_API_TOKEN"),
        model="sentence-transformers/all-MiniLM-L6-v2",
    )
    
    return Chroma(
        persist_directory=persist_dir,
        embedding_function=embeddings,
        collection_name=collection_name
    )

def extract_text_from_epub(epub_path: str) -> str:
    """Helper to extract text from all chapters of an EPUB file."""
    book = epub.read_epub(epub_path)
    chapters = []
    for item in book.get_items():
        if item.get_type() == ebooklib.ITEM_DOCUMENT:
            chapters.append(item.get_content())
    
    text = []
    for html in chapters:
        soup = BeautifulSoup(html, 'html.parser')
        text.append(soup.get_text())
    
    return "\n\n".join(text)

# --- Routes ---

@app.post("/display_graph")
async def create_display_graph(request: DisplayGraphRequest):
    print(f"\n--- DISPLAY GRAPH REQUEST ---")
    print(f"Script ID: {request.script_id}")
    print(f"Graph Type: {request.graph_type}")
    
    try:
        neo = Neo4jGraphClient()
        graph_data = neo.get_graph()
        neo.close()
        
        nodes = graph_data["nodes"]
        edges = graph_data["edges"]
        
        # --- Filtering Logic ---
        filtered_nodes = []
        filtered_edges = []
        
        if request.graph_type == "full_story":
            filtered_nodes = nodes
            filtered_edges = edges
            
        elif request.graph_type == "character_centric":
            # Keep only characters and nodes directly connected to them?
            # Or just characters? Let's do Characters and edges between them.
            char_ids = {n["id"] for n in nodes if n["type"] == "character"}
            filtered_nodes = [n for n in nodes if n["id"] in char_ids]
            filtered_edges = [e for e in edges if e["source"] in char_ids and e["target"] in char_ids]
            
        elif request.graph_type == "timeline":
            # Events only
            event_ids = {n["id"] for n in nodes if n["type"] == "event"}
            filtered_nodes = [n for n in nodes if n["id"] in event_ids]
            filtered_edges = [e for e in edges if e["source"] in event_ids and e["target"] in event_ids]

        # --- Formatting for ReactFlow ---
        import random
        rf_nodes = [
            {
                "id": n["id"],
                "type": n["type"],
                # Simple grid layout
                "position": {"x": (i % 5) * 200 + random.randint(-20, 20), "y": (i // 5) * 150 + random.randint(-20, 20)},
                "data": {
                    "label": n["label"],
                    "attributes": n.get("attributes", {}),
                    "source": n["source"],
                },
            }
            for i, n in enumerate(filtered_nodes)
        ]

        rf_edges = [
            {
                "id": f"e_{i}_{e['source']}_{e['target']}",
                "source": e["source"],
                "target": e["target"],
                "label": e["label"],
                "data": {"source": e.get("source_meta", {})}, # Match dummygraph structure
                "type": "relation", # Ensure type matches frontend expectation
                "markerEnd": { "type": "arrowclosed" } # Match dummygraph style
            }
            for i, e in enumerate(filtered_edges)
        ]

        return {"nodes": rf_nodes, "edges": rf_edges}

    except Exception as e:
        logger.error(f"Display graph failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/upload/txt")
async def upload_txt(file: UploadFile = File(...)):
    """Read and return text from a .txt file."""
    if not file.filename.endswith(".txt"):
        raise HTTPException(status_code=400, detail="File must be a .txt file")
    
    try:
        content = await file.read()
        text = content.decode("utf-8")
        return {"filename": file.filename, "text": text}
    except Exception as e:
        logger.error(f"Failed to read TXT: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to read TXT: {str(e)}")

@app.post("/upload/epub")
async def upload_epub(file: UploadFile = File(...)):
    """Read and return text from a .epub file."""
    if not file.filename.endswith(".epub"):
        raise HTTPException(status_code=400, detail="File must be a .epub file")
    
    # Save to temp file
    with tempfile.NamedTemporaryFile(delete=False, suffix=".epub") as tmp:
        shutil.copyfileobj(file.file, tmp)
        tmp_path = tmp.name
    
    try:
        text = extract_text_from_epub(tmp_path)
        return {"filename": file.filename, "text": text}
    except Exception as e:
        logger.error(f"Failed to read EPUB: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to read EPUB: {str(e)}")
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)

@app.post("/ingest")
async def ingest_script(request: IngestRequest):
    print(f"\n--- INGEST REQUEST ---")
    print(f"Script ID: {request.script_id}")
    print(f"Title: {request.title}")
    print(f"Text Length: {len(request.text)} chars")
    try:
        vectorstore = get_vector_store()
        
        try:
            print(f"Attempting to delete old vectors for: {request.script_id}")
            vectorstore.delete(where={"script_id": request.script_id})
        except Exception as e:
            print(f"Info: No existing vectors to delete or delete failed: {e}")

        metadata = {"script_id": request.script_id, "user_id": request.user_id, "title": request.title}
        doc = Document(page_content=request.text, metadata=metadata)
        splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
        splits = splitter.split_documents([doc])
        print(f"Splitting content into {len(splits)} chunks")
        
        vectorstore.add_documents(documents=splits)
        print(f"Successfully added documents to ChromaDB")
        return {"message": f"Successfully synced script {request.script_id} with {len(splits)} chunks."}
    
    except Exception as e:
        print(f"INGESTION ERROR: {str(e)}")
        logger.error(f"Ingestion failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
    
@app.post("/graph", response_model=GraphResponse)
async def create_graph(request: GraphRequest):
    """
    Takes raw script text (current screen content),
    extracts a relational graph using Gemini,
    stores it in Neo4j, and returns graph JSON.
    """
    try:
        graph = extract_graph(request.text)

        nodes = graph.get("nodes", [])
        edges = graph.get("edges", [])

        neo = Neo4jGraphClient()
        neo.ingest(nodes, edges)
        neo.close()

        # ReactFlow-friendly response
        rf_nodes = [
            {
                "id": n["id"],
                "type": n["type"],
                "position": {"x": i * 180, "y": 100},
                "data": {
                    "label": n["label"],
                    "attributes": n.get("attributes", {}),
                    "source": n["source"],
                },
            }
            for i, n in enumerate(nodes)
        ]

        rf_edges = [
            {
                "id": f"e{i}",
                "source": e["source"],
                "target": e["target"],
                "label": e["label"],
                "data": e["source_meta"],
            }
            for i, e in enumerate(edges)
        ]

        return {"nodes": rf_nodes, "edges": rf_edges}

    except Exception as e:
        logger.error(f"Graph generation failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/query", response_model=QueryResponse)
async def query_script(request: QueryRequest):
    print(f"\n--- QUERY REQUEST (DIRECT) ---")
    print(f"Query: {request.query}")
    print(f"Filter: {request.filter}")
    try:
        store = get_vector_store()
        search_kwargs = {"filter": request.filter} if request.filter else {}
        results = store.similarity_search(request.query, k=request.k, **search_kwargs)
        
        if not results:
            print("Query Result: No context found")
            return QueryResponse(answer="I couldn't find any relevant information.", context=[])

        print(f"Query Result: Found {len(results)} chunks")
        context_text = "\n\n".join([f"[Source: {doc.metadata.get('title', 'Unknown')}]\n{doc.page_content}" for doc in results])
        
        repo_id = "meta-llama/Llama-3.1-8B-Instruct"
        llm = HuggingFaceEndpoint(
            repo_id=repo_id,
            huggingfacehub_api_token=os.getenv("HUGGINGFACE_API_TOKEN"),
            task="text-generation",
            max_new_tokens=1024,
            do_sample=False,
            repetition_penalty=1.03,
        )
        chat_model = ChatHuggingFace(llm=llm)
        
        prompt = ChatPromptTemplate.from_messages([
            ("system", "You are an expert script analyst. Answer based ONLY on the provided context. Also act as a chatbot. You are designed to help the writer answer questions about their script, provide insights, and assist with writing. If the context does not contain the answer, say you don't know. Be concise in your answers."),
            ("user", "Context:\n{context}\n\nQuestion: {question}")
        ])
        chain = prompt | chat_model | StrOutputParser()
        answer = chain.invoke({"context": context_text, "question": request.query})
        
        return QueryResponse(answer=answer, context=[doc.page_content for doc in results])
        
    except Exception as e:
        print(f"QUERY ERROR: {str(e)}")
        logger.error(f"Query failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/autocomplete", response_model=AutocompleteResponse)
async def autocomplete_script(request: AutocompleteRequest):
    print(f"\n--- AUTOCOMPLETE REQUEST ---")
    print(f"Script ID: {request.script_id}")
    try:
        store = get_vector_store()
        # Use the last few sentences as the query to find relevant previous context
        query_text = request.text_so_far[-500:] if len(request.text_so_far) > 500 else request.text_so_far
        
        results = store.similarity_search(query_text, k=request.k, filter={"script_id": request.script_id})
        
        context_text = ""
        if results:
            context_text = "\n\n".join([doc.page_content for doc in results])
            print(f"Autocomplete: Found {len(results)} context chunks")
        else:
            print("Autocomplete: No context found")

        repo_id = "meta-llama/Llama-3.1-8B-Instruct"
        llm = HuggingFaceEndpoint(
            repo_id=repo_id,
            huggingfacehub_api_token=os.getenv("HUGGINGFACE_API_TOKEN"),
            task="text-generation",
            max_new_tokens=50, # Keep it short for autocomplete
            do_sample=False,
            repetition_penalty=1.2,
        )
        chat_model = ChatHuggingFace(llm=llm)
        
        prompt = ChatPromptTemplate.from_messages([
            ("system", "You are an intelligent writing assistant. Your task is to provide a short, continuation of the user's text based on the style and context of the script provided. Do not repeat the user's text. Just provide the next few words or a sentence."),
            ("user", "Context from previous parts of script:\n{context}\n\nCurrent Text:\n{current_text}\n\nContinue the text:")
        ])
        
        chain = prompt | chat_model | StrOutputParser()
        suggestion = chain.invoke({"context": context_text, "current_text": request.text_so_far[-1000:]}) # Pass recent text window
        
        return AutocompleteResponse(suggestion=suggestion.strip())

    except Exception as e:
        print(f"AUTOCOMPLETE ERROR: {str(e)}")
        logger.error(f"Autocomplete failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/debug")
async def debug_store():
    print(f"\n--- DEBUG STORE REQUEST ---")
    try:
        store = get_vector_store()
        collection_data = store.get() 
        print(f"Store Count: {len(collection_data['ids'])}")
        return {
            "count": len(collection_data['ids']),
            "metadatas": collection_data['metadatas'][:10],
            "ids": collection_data['ids'][:10]
        }
    except Exception as e:
        print(f"DEBUG ERROR: {str(e)}")
        return {"error": str(e)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
