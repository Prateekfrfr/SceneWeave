import axios from 'axios';

const PYTHON_API_URL = process.env.PYTHON_RAG_URL || 'http://localhost:8000';

export const syncScriptToRAG = async (script) => {
  try {
    // We send the ID, User ID (owner), Content, and Title
    const payload = {
      script_id: script._id.toString(),
      user_id: script.owner.toString(),
      text: script.content,
      title: script.title
    };

    const response = await axios.post(`${PYTHON_API_URL}/ingest`, payload);
    console.log(`RAG Sync Success: ${response.data.message}`);
    return true;
  } catch (error) {
    console.error('RAG Sync Failed:', error.message);
    // Decide if you want to throw error or fail silently
    return false;
  }
};

export const chatWithRAG = async (message, scriptId, history = []) => {
  try {
    // Construct a context-rich query from history
    const historyText = history.map(h => `${h.role}: ${h.content}`).join('\n');
    const combinedQuery = `Chat History:\n${historyText}\n\nCurrent User Query: ${message}`;

    const payload = {
      query: combinedQuery,
      filter: { script_id: scriptId }
    };
    
    // We use the /query endpoint as requested
    const response = await axios.post(`${PYTHON_API_URL}/query`, payload);
    return { response: response.data.answer };
  } catch (error) {
    console.error('RAG Chat Failed:', error.message);
    throw error;
  }
};

export const autocompleteWithRAG = async (scriptId, textSoFar) => {
  try {
    const payload = {
      script_id: scriptId,
      text_so_far: textSoFar,
      k: 3 // Retrieve top 3 relevant chunks
    };
    const response = await axios.post(`${PYTHON_API_URL}/autocomplete`, payload);
    return response.data; // Expected { suggestion: "..." }
  } catch (error) {
    console.error('RAG Autocomplete Failed:', error.message);
    // Return empty suggestion on failure to not break UI
    return { suggestion: "" }; 
  }
};

export const fetchGraphFromRAG = async (scriptId, graphType = "full_story") => {
  try {
    const payload = {
      script_id: scriptId,
      graph_type: graphType
    };
    const response = await axios.post(`${PYTHON_API_URL}/display_graph`, payload);
    return response.data; // Expected { nodes: [...], edges: [...] }
  } catch (error) {
    console.error('RAG Graph Fetch Failed:', error.message);
    throw error;
  }
};