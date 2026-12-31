<div align="center">

# 🎬 Lore
### *Collaborative AI Screenplay Studio & Narrative Knowledge Graph*

[![React 19](https://img.shields.io/badge/React%2019-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS_v4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![ReactFlow](https://img.shields.io/badge/ReactFlow-FF0072?style=for-the-badge&logoColor=white)](https://reactflow.dev/)
[![Node.js](https://img.shields.io/badge/Node.js%2020+-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express 5](https://img.shields.io/badge/Express_5-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?style=for-the-badge&logo=socket.io&logoColor=white)](https://socket.io/)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Python 3.13+](https://img.shields.io/badge/Python_3.13+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![Neo4j](https://img.shields.io/badge/Neo4j-008CC1?style=for-the-badge&logo=neo4j&logoColor=white)](https://neo4j.com)
[![ChromaDB](https://img.shields.io/badge/ChromaDB-FF6F00?style=for-the-badge&logoColor=white)](https://www.trychroma.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini-8E75B2?style=for-the-badge&logo=google-gemini&logoColor=white)](https://ai.google.dev)
[![Hugging Face](https://img.shields.io/badge/LLaMA_3.1-FFD21E?style=for-the-badge&logo=huggingface&logoColor=black)](https://huggingface.co/)
[![Firebase](https://img.shields.io/badge/Firebase_Auth-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)

<p align="center">
  <strong>An intelligent, real-time collaborative screenplay studio and story intelligence engine that extracts semantic narrative knowledge graphs, offers context-grounded AI ghost autocomplete, and delivers multi-turn script analysis Q&A.</strong>
</p>

---

</div>

## 📖 Overview

**Lore** is an end-to-end collaborative writing environment and narrative intelligence platform tailored for screenwriters, storytellers, dramatists, and narrative designers.

As authors craft dialogues, scenes, and character interactions in the real-time editor, Lore continuously synchronizes the manuscript across a three-tier architecture:
1. **Real-Time Collaboration Engine (Node.js & Socket.IO)**: Synchronizes edits, cursor updates, and role-based permissions (`viewer`, `commenter`, `editor`) across collaborators in real time with MongoDB persistence.
2. **Semantic Knowledge Graph Engine (Python FastAPI & Neo4j)**: Deconstructs raw script text with **Google Gemini 2.5 Flash** into typed narrative entities (`Character`, `Location`, `Object`, `Event`) and directional relationships, rendered visually on an interactive **ReactFlow 2D Canvas**.
3. **Retrieval-Augmented Generation & Ghost Autocomplete Suite (LangChain, ChromaDB & LLaMA 3.1)**: Dynamically indexes script chunks in a local **ChromaDB** vector store using Sentence Transformers (`all-MiniLM-L6-v2`), powering predictive inline ghost completions (accepted via `Tab`) and a conversational screenplay consultant.

---

## 🌟 Key Highlights

- ✍️ **Real-Time Collaborative Screenplay Editor**: Seamless multi-author writing powered by Socket.IO WebSocket rooms, automated debounced saving, rich text formatting, and permission-managed share links.
- 🕸️ **Interactive Narrative Knowledge Graph**: Visualizes narrative structures with custom ReactFlow nodes for characters, scenes, locations, and props, complete with customizable view filtering (*Full Story*, *Timeline*, *Character-Centric*).
- ⚡ **Context-Aware AI Ghost Autocomplete**: Proactively predicts dialogue continuations and scene descriptions based on the preceding narrative context, instantly inserted with the `Tab` key.
- 🤖 **Conversational Script Analyst (RAG)**: In-app AI chat drawer capable of analyzing character arcs, verifying plot continuity, checking scene consistency, and offering creative brainstorming suggestions.
- 🔍 **Grammar & Spell Guardrails**: Built-in LanguageTool API integration providing real-time grammar highlighting and inline one-click correction chips.
- 📚 **Manuscript Ingestion & Publishing**: Upload existing drafts in `.txt` or `.epub` formats, and export polished screenplays directly to **PDF** (via jsPDF) or valid **EPUB** (via JSZip).
- 🌓 **Ambient Time-Phase Design System**: Dynamic Circadian theme slider with day/night ambient palettes designed to reduce eye strain during late-night writing sessions.

---

## 🏗️ System Architecture

The Lore ecosystem seamlessly connects web clients, real-time collaboration servers, and AI knowledge graph agents:

```mermaid
flowchart TB
    subgraph WebClient["💻 Lore Web Application (React 19 + Vite)"]
        Editor["Script Editor & Live Grammar\n(LanguageTool · Ghost Autocomplete)"]
        GraphViewer["Interactive Story Graph\n(ReactFlow · Character / Event / Object Nodes)"]
        ChatDrawer["AI Script Analyst Drawer\n(Multi-Turn Story Q&A)"]
        AuthModule["Firebase Authentication & Access Control"]
    end

    subgraph Server["⚡ Collaborative Server (Node.js + Express 5)"]
        SocketEngine["Socket.IO Server\n(join-script · script-update · script-state)"]
        RESTRouter["Express REST API\n(/api/scripts · /api/share · /api/rag)"]
        MongoPersistence[("MongoDB Database\n(Users · Scripts · Collaborators · ShareLinks)")]
        RAGGateway["RAG Service Proxy\n(Axios Bridge to Python Agent)"]

        SocketEngine <--> MongoPersistence
        RESTRouter <--> MongoPersistence
        RESTRouter --> RAGGateway
    end

    subgraph Agent["🧠 AI & Narrative Agent (FastAPI + Python 3.13)"]
        AgentAPI["FastAPI Routing Gateway\n(/ingest · /query · /autocomplete · /display_graph)"]
        GraphExtractor["Gemini Graph Extraction Engine\n(gemini-2.5-flash Semantic Parser)"]
        VectorEngine["ChromaDB Vector Store\n(sentence-transformers/all-MiniLM-L6-v2)"]
        LLMInference["LLaMA 3.1 8B Instruct\n(HuggingFace Inference Endpoint)"]
        EPUBParser["EBookLib Document Parser\n(EPUB & TXT Ingestion)"]

        AgentAPI --> GraphExtractor
        AgentAPI --> VectorEngine
        AgentAPI --> LLMInference
        AgentAPI --> EPUBParser
    end

    subgraph Storage["🗄️ Knowledge Graph Database"]
        NeoDB[("Neo4j Graph Database\n(bolt://localhost:7687)")]
    end

    %% Communications
    WebClient <-->|"WebSockets (Live Edits)"| SocketEngine
    WebClient <-->|"REST API Requests"| RESTRouter
    RAGGateway <-->|"HTTP JSON Bridge"| AgentAPI
    GraphExtractor <-->|"Cypher INGEST & MATCH"| NeoDB
    VectorEngine <-->|"Semantic Chunks"| LLMInference
```

---

## 🔬 Deep Dive: Narrative Graph Extraction Pipeline
Lore parses screenplay text to construct a live relational knowledge graph of the story:

```mermaid
sequenceDiagram
    autonumber
    actor Writer as ✍️ Screenwriter (Web UI)
    participant Server as ⚡ Express Server
    participant Agent as 🤖 FastAPI Agent
    participant Gemini as 🧠 Gemini 2.5 Flash
    participant Neo4j as 🕸️ Neo4j Database
    participant ReactFlow as 🎨 ReactFlow Canvas

    Writer->>Server: Edits script content & triggers graph sync
    Server->>Agent: POST /graph (script_text)
    Agent->>Gemini: Prompt with strict JSON schema (Characters, Events, Locations, Objects)
    Gemini-->>Agent: Semantic Graph JSON (Nodes & Typed Edges with Confidence)
    Agent->>Neo4j: UNWIND batches & MERGE entities with attributes
    Agent-->>Server: ReactFlow-formatted graph payload
    Server-->>Writer: Graph state delivered
    Writer->>ReactFlow: Renders customizable nodes with relational edges
```

### Entity & Relationship Classifications
- **Nodes**:
  - `Character`: Protagonists, antagonists, supporting characters, and background figures.
  - `Event`: Critical plot points, confrontations, discoveries, and scene climaxes.
  - `Location`: Internal/External scene settings, cities, landmarks, and rooms.
  - `Object`: Important props, weapons, vehicles, keys, and symbolic artifacts.
- **Edges**: `PARTICIPATES_IN`, `LOCATED_AT`, `POSSESSES`, `INFLUENCES`, `CAUSES`, `DISCOVERS`.

---

## ✍️ Deep Dive: Real-Time RAG & AI Ghost Autocomplete

```
[Screenplay Text] ──► [3s Inactivity Debounce] ──► [ChromaDB Similarity Search (top-k)]
                                                              │
                                                              ▼
                                               [Context-Augmented Prompt]
                                                              │
                                                              ▼
                                              [LLaMA 3.1 8B Instruct Model]
                                                              │
                                                              ▼
                                            [Ghost Suggestion: Gray Text]
                                                              │
                                                  [Press <Tab> to Accept]
```

1. **Sliding Context Window**: Transmits the most recent 500-1000 characters of the active scene to the Python RAG agent.
2. **Dense Vector Recall**: ChromaDB retrieves the top 3 semantically aligned script chunks across earlier scenes to maintain stylistic tone and character consistency.
3. **Ghost Text Insertion**: Renders non-intrusive gray placeholder text at the cursor position that merges into the document upon hitting <kbd>Tab</kbd>.

---

## 💻 Interactive Dashboard & Features

| Feature | Description |
| :--- | :--- |
| **📝 Collaborative Script Editor** | Real-time multi-user editor with live word count, rich text formatting, and WebSocket state sync. |
| **🕸️ ReactFlow Story Graph** | Force-laid interactive canvas with custom node cards for characters, events, locations, and objects. |
| **🎛️ Story Graph Filter Views** | One-click toggles between **Full Story**, **Timeline of Events**, and **Character-Centric** relational views. |
| **💡 AI Ghost Autocomplete** | Instant inline sentence continuations generated by LLaMA 3.1, accepted with <kbd>Tab</kbd>. |
| **💬 Script Analysis Chatbot** | Conversational assistant drawer answering complex plot queries, dialogue reviews, and lore questions. |
| **✨ Real-Time Grammar Check** | Integrated LanguageTool validation showing contextual red highlights and quick-fix suggestions. |
| **🔗 Role-Based Sharing** | Generate secure, tokenized invitation links with `viewer`, `commenter`, or `editor` access levels. |
| **📤 Universal Import & Export** | Import drafts via `.txt`/`.epub` files, or publish complete screenplays to **PDF** and **EPUB**. |
| **🌓 Circadian Theme Slider** | Ambient theme selector with multiple color segments for optimal contrast across day and night. |

---

## 🛠️ Tech Stack & Technologies

### Frontend & Graph Visualizer
- **Framework**: [React 19](https://react.dev) with [Vite](https://vitejs.dev)
- **Graph Visualization**: [ReactFlow](https://reactflow.dev/) (`reactflow`) with custom node & edge components
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com) with `@tailwindcss/vite`
- **Icons & UI**: [Lucide React](https://lucide.dev/)
- **Document Export**: [jsPDF](https://github.com/parallax/jsPDF) & [JSZip](https://stuk.github.io/jszip/)
- **Real-Time Client**: [Socket.IO Client](https://socket.io/docs/v4/client-api/)

### Collaborative Backend Server
- **Runtime & Framework**: [Node.js 20+](https://nodejs.org/) & [Express 5](https://expressjs.com/)
- **WebSockets**: [Socket.IO](https://socket.io/) (room-based collaboration & script state broadcast)
- **Database Driver**: [Mongoose](https://mongoosejs.com/) (MongoDB ODM)
- **Authentication**: [Firebase Admin SDK](https://firebase.google.com/docs/admin/setup)
- **Asset Storage**: [Cloudinary](https://cloudinary.com/) & [Multer](https://github.com/expressjs/multer)

### AI Agent & Knowledge Graph Engine
- **Framework**: [FastAPI](https://fastapi.tiangolo.com) with [Uvicorn](https://www.uvicorn.org)
- **Package Manager**: [uv](https://github.com/astral-sh/uv) (Python 3.13+)
- **LLM Orchestration**: [LangChain](https://www.langchain.com/) & [LangGraph](https://langchain-ai.github.io/langgraph/)
- **Graph Extraction**: Google Generative AI SDK (`gemini-2.5-flash`)
- **LLM Inference**: Hugging Face Inference Endpoints (`meta-llama/Llama-3.1-8B-Instruct`)
- **Embeddings**: `sentence-transformers/all-MiniLM-L6-v2` via HuggingFaceEndpointEmbeddings
- **Vector Database**: [ChromaDB](https://www.trychroma.com/) (persistent local collection)
- **Graph Database**: [Neo4j](https://neo4j.com) Python Driver

---

## 📂 Project Structure

```
Hacks-26/
├── agent/                                 # Python FastAPI AI & RAG Agent
│   ├── assets/                            # Sample manuscripts & reference PDFs
│   ├── chroma_db/                         # Persistent local Chroma vector database
│   ├── gemini_graph.py                    # Gemini 2.5 Flash narrative graph extractor
│   ├── graph_schemas.py                   # Pydantic schemas (GraphNode, GraphEdge, SourceMeta)
│   ├── neo4j_graph.py                     # Neo4j Cypher ingestion & query client
│   ├── main.py                            # FastAPI routes (/ingest, /query, /autocomplete, /display_graph)
│   ├── pyproject.toml                     # Python dependencies (managed via uv)
│   └── requirements.txt                   # Pip dependency lockfile
│
├── server/                                # Node.js Express 5 Collaborative Backend
│   ├── src/
│   │   ├── config/                        # Database, Firebase & Cloudinary configurations
│   │   ├── controllers/                   # Script, User, and RAG proxy controllers
│   │   ├── middlewares/                   # Authentication & script permission middlewares
│   │   ├── models/                        # Mongoose schemas (Script, User)
│   │   ├── routes/                        # API route declarations (/api/scripts, /api/rag, etc.)
│   │   ├── socket/                        # Socket.IO room management & event handlers
│   │   └── utils/                         # RAG HTTP service bridge & cloud upload utilities
│   ├── app.js                             # Express application & middleware setup
│   ├── index.js                           # HTTP & WebSocket server entry point
│   └── package.json                       # Node.js backend dependencies
│
├── web/                                   # React 19 + Vite Web Application
│   ├── src/
│   │   ├── auth/                          # Firebase client & authentication context
│   │   ├── GraphVis/                      # ReactFlow Story Graph Visualizer
│   │   │   ├── CharacterNode.jsx          # Custom card for Character entities
│   │   │   ├── EventNode.jsx              # Custom card for Plot Event entities
│   │   │   ├── LocationNode.jsx           # Custom card for Setting / Location entities
│   │   │   ├── ObjectNode.jsx             # Custom card for Prop / Item entities
│   │   │   ├── RelationalEdge.jsx         # Custom SVG directional relationship edges
│   │   │   ├── InspectorPanel.jsx         # Node attribute inspector & metadata sidebar
│   │   │   └── Graphvis.jsx               # Main ReactFlow graph canvas container
│   │   │
│   │   ├── scripts/                       # Screenplay management views
│   │   │   ├── ScriptEditor.jsx           # Collaborative screenplay editor view
│   │   │   ├── ScriptsHome.jsx            # User scripts dashboard & creator
│   │   │   └── ShareAccess.jsx            # Shared script permission receiver
│   │   │
│   │   ├── theme/                         # Ambient time-phase theme provider & slider
│   │   ├── AiChat.jsx                     # AI script analysis chat drawer
│   │   ├── Home.jsx                       # Master workspace (Editor + Graph + Chat)
│   │   ├── App.jsx                        # React Router configuration & route guards
│   │   ├── index.css                      # Tailwind CSS v4 styling & typography
│   │   └── main.jsx                       # React DOM entry point
│   ├── package.json                       # Frontend dependencies & build scripts
│   └── vite.config.js                     # Vite configuration & server proxy
│
└── README.md                              # Comprehensive project documentation
```

---

## ⚡ Database Schemas & Data Models

### 1. MongoDB Script Model (`server/src/models/script.model.js`)

```javascript
const scriptSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  content: { type: String, default: '' },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  collaborators: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['editor', 'commenter', 'viewer'], required: true }
  }],
  shareLinks: [{
    token: { type: String, required: true },
    role: { type: String, enum: ['editor', 'commenter', 'viewer'], required: true },
    expiresAt: { type: Date }
  }]
}, { timestamps: true });
```

### 2. Neo4j Graph Data Model (`agent/neo4j_graph.py`)

```cypher
// Character, Location, Object, or Event Nodes
MERGE (n:Character {id: $id})
SET n.name = $label,
    n.attributes_json = $attributes_json,
    n.source_json = $source_json

// Typed Relational Directed Edges
MATCH (a {id: $source_id})
MATCH (b {id: $target_id})
MERGE (a)-[r:PARTICIPATES_IN]->(b)
SET r.source_json = $source_meta_json
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js**: `v20.0.0+` & `npm`
- **Python**: `3.13+` with [uv](https://astral.sh/uv) installed
- **MongoDB**: Running instance or MongoDB Atlas URI
- **Neo4j**: Local instance (`bolt://localhost:7687`) or Neo4j Desktop / Aura
- **API Keys**: Google Gemini API key & Hugging Face user access token

---

### 1. Python AI & RAG Agent Setup

1. **Navigate to the `agent` directory:**
   ```bash
   cd agent
   ```

2. **Configure environment variables (`agent/.env`):**
   ```env
   GEMINI_API_KEY=your_google_gemini_api_key
   HUGGINGFACE_API_TOKEN=your_huggingface_access_token
   NEO4J_URI=bolt://localhost:7687
   NEO4J_USERNAME=neo4j
   NEO4J_PASSWORD=password
   ```

3. **Install dependencies and launch the server:**
   ```bash
   uv sync
   uv run uvicorn main:app --reload --port 8000
   ```
   *FastAPI docs will be available at `http://localhost:8000/docs`.*

---

### 2. Node.js Backend Server Setup

1. **Navigate to the `server` directory:**
   ```bash
   cd server
   ```

2. **Configure environment variables (`server/.env`):**
   ```env
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/lore
   PYTHON_RAG_URL=http://localhost:8000
   CLIENT_URL=http://localhost:5173
   FIREBASE_PROJECT_ID=your_project_id
   FIREBASE_CLIENT_EMAIL=your_client_email
   FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."
   ```

3. **Install dependencies and run the server:**
   ```bash
   npm install
   npm run dev
   ```
   *Server will start on `http://localhost:5000` with WebSocket support.*

---

### 3. React Frontend Setup

1. **Navigate to the `web` directory:**
   ```bash
   cd web
   ```

2. **Configure environment variables (`web/.env`):**
   ```env
   VITE_API_BASE_URL=http://localhost:5000
   VITE_FIREBASE_API_KEY=your_firebase_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   ```

3. **Install dependencies and launch Vite:**
   ```bash
   npm install
   npm run dev
   ```
   *Open `http://localhost:5173` in your browser.*

---

## 🎨 Design System & UI Philosophy

- **Focused Writing Ergonomics**: Clean canvas minimizing distractions while keeping powerful AI aids accessible within 1-click drawers and toolbars.
- **Visual Narrative Clarity**: Color-coded node badges (Emerald for Characters, Amber for Events, Purple for Locations, Blue for Objects) paired with directional relation arrows.
- **Low-Latency Feedback**: Instant visual confirmation for autosaving, WebSocket synchronization, and grammar corrections without full-page re-renders.
- **Accessible Time-Phase Themes**: Smooth transitions between sunlight, twilight, and midnight palettes to preserve visual comfort across extended writing sessions.

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">
  <sub>Developed with ❤️ for screenwriters, authors, dramatists, and narrative designers.</sub>
</div>