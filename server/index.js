import 'dotenv/config';
import http from 'http';
import app from './app.js';
import { initializeFirebase } from './src/config/firebase.js';
import connectCloudinary from './src/config/cloudinary.js';
import connectDB from './src/config/db.js';
import { initSocket } from './src/socket/index.js';

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    initializeFirebase();
    connectCloudinary();

    const server = http.createServer(app);
    initSocket(server);
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();