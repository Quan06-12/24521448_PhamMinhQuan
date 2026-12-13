import express from 'express';
import { env } from './config/env.js';
import { connectDb } from './db.js';

// Temporary entry (commit 3: connects to MongoDB before listening); replaced in commit 5.
const app = express();

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

await connectDb();

app.listen(env.PORT, () => {
  console.log(`Lab 06 server listening on http://localhost:${env.PORT}`);
});