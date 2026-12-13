import express from 'express';

// Temporary health server so `npm run typecheck` has an input; replaced in commit 5.
const app = express();
const port = Number(process.env.PORT ?? 5000);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.listen(port, () => {
  console.log(`Lab 06 server listening on http://localhost:${port}`);
});