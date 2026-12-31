import express from 'express';
import { scriptAccessByShareToken } from '../middlewares/scriptAccess.middleware.js';
import { getSharedScriptByToken, updateSharedScriptByToken } from '../controllers/script.controller.js';

const router = express.Router();

router.get('/script/:token', scriptAccessByShareToken('read'), getSharedScriptByToken);
router.put('/script/:token', scriptAccessByShareToken('edit'), updateSharedScriptByToken);

export default router;
