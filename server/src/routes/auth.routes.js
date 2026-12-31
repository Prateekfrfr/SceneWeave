import express from 'express';
import admin from '../config/firebase.js';

const router = express.Router();

router.post('/logout', async (req, res) => {
  try {
    await admin.auth().revokeRefreshTokens(req.user.firebaseUid);
    res.status(200).json({ message: 'Logged out' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
