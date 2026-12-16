import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { mediaRouter } from './routes/media.js';
import { postsRouter } from './routes/posts.js';

// Builds the Express 5 app without listening, so tests can import it (EX3).
export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  // CORS allowlist from env; any other browser origin gets no CORS headers.
  app.use(
    cors({
      origin: (origin, cb) => cb(null, !origin || env.CLIENT_ORIGIN.includes(origin)),
      allowedHeaders: ['Content-Type', 'Authorization'],
      methods: ['GET', 'POST'],
    }),
  );

  // JSON bodies are tiny metadata only: media bytes never pass through this server.
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, time: new Date().toISOString() });
  });

  app.use('/api/v2/media', mediaRouter);
  app.use('/api/v2/posts', postsRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}