import express from 'express';
import { env } from './config/env.js';

// Temporary health server (commit 2: now reads the validated env); replaced in commit 5.
const app = express();

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.listen(env.PORT, () => {
  console.log(`Lab 06 server listening on http://localhost:${env.PORT}`);
  console.log(`[env] CORS allowlist: ${env.CLIENT_ORIGIN.join(', ')}`);
});