import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import routes from './src/routes/index.js';
import authRoutes from './src/routes/auth.routes.js';
import authMiddleware from './src/middlewares/auth.middleware.js';
import shareRoutes from './src/routes/share.routes.js';

const app = express();

// Middleware
app.use(helmet());
app.use(
  cors({
    origin: [/^http:\/\/localhost:\d+$/,/^http:\/\/127\.0\.0\.1:\d+$/],
    credentials: true,
  })
);
app.options(/.*/, cors());
app.use(express.json());
app.use(morgan('dev'));

// Routes
app.use('/share', shareRoutes);
app.use('/api/v1', (req, res, next) => {
  if (req.method === 'OPTIONS') {
    return next();
  }
  if (req.path === '/auth/login' || req.path === '/auth/signup') {
    return next();
  }
  return authMiddleware(req, res, next);
});
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1', routes);

// 404 Handler
app.use((req, res, next) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal Server Error' });
});

export default app;