import express from 'express';
import scriptRoutes from './script.routes.js';
import userRoutes from './user.routes.js';
import ragRoutes from './rag.routes.js';

const router = express.Router();

router.use('/scripts', scriptRoutes);
router.use('/users', userRoutes);
router.use('/rag', ragRoutes);

export default router;