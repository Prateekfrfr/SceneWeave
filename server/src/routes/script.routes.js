import express from 'express';
import { scriptAccessById } from '../middlewares/scriptAccess.middleware.js';
import {
  createScript,
  getMyScripts,
  getScriptById,
  updateScript,
  deleteScript,
  createShareLink,
  exportScript,
} from '../controllers/script.controller.js';

const router = express.Router();

router.post('/', createScript);
router.get('/', getMyScripts);
router.get('/:id', scriptAccessById('read'), getScriptById);
router.put('/:id', scriptAccessById('edit'), updateScript);
router.delete('/:id', scriptAccessById('read'), deleteScript);
router.post('/:id/share', scriptAccessById('createShareLink'), createShareLink);
router.post('/:id/export', scriptAccessById('export'), exportScript);

export default router;