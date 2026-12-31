import Script from '../models/script.model.js';
import { syncScriptToRAG, chatWithRAG as chatService, autocompleteWithRAG, fetchGraphFromRAG } from '../utils/ragService.js';

// Example Controller for Updating a Script
export const updateScript = async (req, res) => {
  try {
    const { id } = req.params;
    const { content, title } = req.body;

    // 1. Update MongoDB
    const updatedScript = await Script.findByIdAndUpdate(
      id,
      { content, title },
      { new: true, runValidators: true }
    );

    if (!updatedScript) {
      return res.status(404).json({ error: 'Script not found' });
    }

    // 2. Trigger Async Sync to RAG (Python)
    // We don't await this if we want the UI to be fast, 
    // but for data consistency, awaiting is safer.
    await syncScriptToRAG(updatedScript);

    res.status(200).json(updatedScript);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const chatWithAgent = async (req, res) => {
  try {
    const { id } = req.params; // scriptId
    const { message, history } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const response = await chatService(message, id, history);
    res.status(200).json(response);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getAutocomplete = async (req, res) => {
  try {
    const { id } = req.params; // scriptId
    const { text_so_far } = req.body;

    const response = await autocompleteWithRAG(id, text_so_far || "");
    res.status(200).json(response);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getGraph = async (req, res) => {
  try {
    const { id } = req.params; // scriptId
    const { graph_type } = req.body;

    const response = await fetchGraphFromRAG(id, graph_type);
    res.status(200).json(response);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};