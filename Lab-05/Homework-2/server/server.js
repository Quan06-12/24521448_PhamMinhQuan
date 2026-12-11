import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import reelsRouter from './routes/reels.js';
import appealsRouter from './routes/appeals.js';
import { AppealSignature } from './models/AppealSignature.js';

const app = express();
app.set('trust proxy', 1); // correct req.ip behind a proxy when deployed
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '10kb' }));
app.use(reelsRouter);
app.use(appealsRouter);

// Express 5 global error handler: async route errors land here.
app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.name === 'ValidationError' ? 400 : 500;
  res.status(status).json({ error: status === 400 ? err.message : 'Internal Server Error' });
});

const PORT = process.env.PORT || 5002;

await mongoose.connect(process.env.MONGODB_URI);
await AppealSignature.syncIndexes(); // make sure the unique index exists before accepting votes
console.log('MongoDB connected (Mongoose 8) – AppealSignature index ready');

app.listen(PORT, () => {
  console.log(`Lab 5 HW2 server listening on http://localhost:${PORT}`);
});