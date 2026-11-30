import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import reelsRouter from './routes/reels.js';
import messagesRouter from './routes/messages.js';
import { startMessageStream } from './changeStream.js';

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '10kb' }));
app.use(reelsRouter);
app.use(messagesRouter);

// Express 5 global error handler: async route errors land here.
app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.name === 'ValidationError' ? 400 : 500;
  res.status(status).json({ error: status === 400 ? err.message : 'Internal Server Error' });
});

const PORT = process.env.PORT || 5000;

await mongoose.connect(process.env.MONGODB_URI);
console.log('MongoDB connected (Mongoose 8)');
startMessageStream();

app.listen(PORT, () => {
  console.log(`Lab 5 Server listening on http://localhost:${PORT}`);
});