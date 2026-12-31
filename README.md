# Sceneweave

**A collaborative screenplay workspace with AI story analysis.**

Sceneweave brings script editing, live collaboration, and a visual story graph into one workspace. Writers can explore how characters, events, locations, and objects connect, ask questions about a script, and request inline writing suggestions.

## Features

- **Collaborative editing:** Work on scripts together with live updates and share links for viewers, commenters, and editors.
- **Story graph:** Extract narrative entities and relationships from script text and explore them on an interactive canvas. Switch between full story, timeline, and character views.
- **Script chat:** Ask questions about the story using relevant passages retrieved from the script.
- **Inline suggestions:** Get short AI continuations while writing.
- **Import and export:** Import TXT or EPUB drafts and export scripts in supported document formats.

## Architecture

| Component | Role |
| --- | --- |
| `web/` | React and Vite interface, including the editor, graph canvas, and chat |
| `server/` | Express API and Socket.IO collaboration service; MongoDB stores scripts and users |
| `agent/` | FastAPI service for graph extraction, retrieval, and AI suggestions |

The web app communicates with the Node server over HTTP and Socket.IO. The server forwards AI requests to the Python agent. The agent uses Gemini for graph extraction, Neo4j for graph storage, and Chroma for script retrieval. Hugging Face endpoints provide embeddings and language model inference.

## Getting started

### Prerequisites

- Node.js 20.19+ or 22.12+ and npm
- Python 3.13+ and [uv](https://docs.astral.sh/uv/)
- MongoDB and Neo4j
- Firebase project, Gemini API key, and Hugging Face token
- Cloudinary credentials for the server's upload integration

### 1. Configure environment variables

Create a `.env` file in each service directory as needed.

| Directory | Variables |
| --- | --- |
| `web/` | `VITE_API_BASE_URL` (defaults to `http://localhost:5000`), `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID` |
| `server/` | `MONGO_URI`, `PORT` (optional; defaults to 5000), `PYTHON_RAG_URL` (defaults to `http://localhost:8000`), Firebase Admin credentials, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| `agent/` | `GEMINI_API_KEY`, `HUGGINGFACE_API_TOKEN` |

The server accepts Firebase Admin credentials through `FIREBASE_SERVICE_ACCOUNT_JSON`, `GOOGLE_APPLICATION_CREDENTIALS`, or the combination of `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY`. Keep credential files and private values out of version control.

The Neo4j connection is currently set in `agent/neo4j_graph.py` to `bolt://localhost:7687`. Configure that file to match your local Neo4j instance before starting the agent.

### 2. Start the AI agent

From the repository root:

```sh
cd agent
uv sync
uv run uvicorn main:app --reload --port 8000
```

The FastAPI documentation is available at [http://localhost:8000/docs](http://localhost:8000/docs).

### 3. Start the collaboration server

In a new terminal, from the repository root:

```sh
cd server
npm ci
npm run dev
```

### 4. Start the web app

In another terminal, from the repository root:

```sh
cd web
npm ci
npm run dev
```

Open the local URL printed by Vite.

## Project layout

```text
agent/
  main.py             FastAPI routes and retrieval workflows
  gemini_graph.py     Narrative graph extraction
  neo4j_graph.py      Neo4j graph storage
  graph_schemas.py    Graph data models
server/
  index.js            HTTP and Socket.IO entry point
  src/                Routes, controllers, models, and services
web/
  src/scripts/        Script dashboard and editor
  src/GraphVis/       Interactive story graph
  src/AiChat.jsx      Script chat interface
  src/auth/           Account screens and authentication context
```
