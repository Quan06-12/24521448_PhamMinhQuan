import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import messagesRouter from './routes/messages.js';
import { ROOM_IDS } from './data/rooms.js';
import { startRoomStreams, stopRoomStreams } from './roomStreams.js';

// CLIENT_ORIGIN may list several origins: "http://localhost:5173,https://<app>.vercel.app"
// Trailing slashes are stripped: browsers send Origin without one, and cors() compares exact strings.
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const app = express();
app.set('trust proxy', 1);
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '10kb' }));

// Health check for the hosting platform (no database access).
app.get('/healthz', (_req, res) => res.status(200).json({ ok: true, db: mongoose.connection.readyState === 1 }));
app.use(messagesRouter);

// Express 5 global error handler: async route errors land here.
app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.name === 'ValidationError' ? 400 : 500;
  res.status(status).json({ error: status === 400 ? err.message : 'Internal Server Error' });
});

const PORT = process.env.PORT || 5003;

await mongoose.connect(process.env.MONGODB_URI);
console.log('MongoDB connected (Mongoose 8)');
startRoomStreams(ROOM_IDS);

const server = app.listen(PORT, () => {
  console.log(`Lab 5 HW3 server listening on port ${PORT}`);
});

// Graceful shutdown (Render sends SIGTERM on redeploy).
process.on('SIGTERM', async () => {
  await stopRoomStreams();
  server.close(() => mongoose.disconnect().then(() => process.exit(0)));
});