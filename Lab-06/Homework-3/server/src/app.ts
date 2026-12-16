import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { matchesRouter } from './routes/matches.js';
import { reactionsRouter } from './routes/reactions.js';
import { trackerRouter } from './routes/tracker.js';

// Builds the Express 5 app without listening, so tests can import it.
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
      // sentry-trace + baggage: the client's Sentry tracing links browser spans to API calls (HW3).
      allowedHeaders: ['Content-Type', 'Authorization', 'sentry-trace', 'baggage'],
      methods: ['GET', 'POST', 'DELETE'],
    }),
  );

  // Behind the host's proxy (Render), so req.ip and req.protocol come from X-Forwarded-*.
  app.set('trust proxy', 1);

  // JSON bodies are a few fields only.
  app.use(express.json({ limit: '20kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, time: new Date().toISOString() });
  });

  app.use('/api/v3/tracker', trackerRouter);
  app.use('/api/v3/matches', matchesRouter);
  app.use('/api/v3/reactions', reactionsRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}