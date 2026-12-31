import admin from '../config/firebase.js';
import User from '../models/user.model.js';

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Unauthorized: No token provided' });
    }

    const token = authHeader.split(' ')[1];
    const decodedToken = await admin.auth().verifyIdToken(token);

    const { uid, email, name, firebase } = decodedToken;
    const signInProvider = firebase?.sign_in_provider || 'password';
    const provider = signInProvider.includes('google') ? 'google' : 'password';

    let user = await User.findOne({ firebaseUid: uid });
    if (!user) {
      user = await User.create({
        firebaseUid: uid,
        email: email || `user-${uid}@example.com`,
        name: name || 'Anonymous',
        provider,
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Auth Error:', error.message);
    return res.status(401).json({ message: 'Unauthorized: Invalid token' });
  }
};

export default authMiddleware;