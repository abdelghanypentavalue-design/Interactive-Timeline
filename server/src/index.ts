import express from 'express';
import type { Server } from 'http';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import { config, validateConfig } from './config.js';
import { isLocalMode } from './lib/supabase.js';
import { errorHandler } from './middleware/validate.js';
import { seedAdmin } from './services/auth.service.js';

import authRoutes from './routes/auth.routes.js';
import projectRoutes from './routes/project.routes.js';
import { eventRouter, categoryRouter, tagRouter } from './routes/event.routes.js';
import mediaRoutes from './routes/media.routes.js';
import publicRoutes from './routes/public.routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: config.nodeEnv === 'production' ? undefined : false,
  frameguard: false,
}));

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || config.nodeEnv !== 'production') {
      callback(null, true);
      return;
    }
    if (origin === config.clientUrl) {
      callback(null, true);
      return;
    }
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

if (isLocalMode()) {
  app.use('/uploads', express.static(config.storage.localPath));
  console.log('Running in LOCAL DATABASE mode (no Supabase required)');
  console.log(`Uploads served at ${config.storage.publicUrl}`);
}

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Too many login attempts, please try again later' },
});
app.use('/api/auth/login', authLimiter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/projects/:projectId/events', eventRouter);
app.use('/api/projects/:projectId/categories', categoryRouter);
app.use('/api/projects/:projectId/tags', tagRouter);
app.use('/api/media', mediaRoutes);
app.use('/api/timeline', publicRoutes);

if (config.nodeEnv === 'production') {
  const clientDist = path.join(__dirname, '../../client/dist');
  app.use(express.static(clientDist));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use(errorHandler);

async function start() {
  try {
    validateConfig();
    await seedAdmin();
    const server: Server = app.listen(config.port, '0.0.0.0', () => {
      console.log(`Shutter Studio Timeline API running on port ${config.port}`);
      console.log(`Health check: http://localhost:${config.port}/api/health`);
    });

    const shutdown = (signal: string) => {
      console.log(`${signal} received — closing server`);
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 2000).unref();
    };
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    server.on('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`Port ${config.port} is already in use. Stop the other process or set PORT in .env`);
      } else {
        console.error('Server error:', err.message);
      }
      process.exit(1);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();

export default app;
