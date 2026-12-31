import express from 'express';
import { updateScript, chatWithAgent, getAutocomplete, getGraph } from '../controllers/rag.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';

const router = express.Router();

// Route to manually sync a script to RAG or update it
// Assuming we want to use this specific controller for RAG-related updates
router.post('/sync/:id', authMiddleware, updateScript);
router.post('/chat/:id', authMiddleware, chatWithAgent);
router.post('/autocomplete/:id', authMiddleware, getAutocomplete);
router.post('/graph/:id', authMiddleware, getGraph);

export default router;