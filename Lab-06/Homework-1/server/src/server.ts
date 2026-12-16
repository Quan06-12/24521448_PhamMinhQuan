import { createApp } from './app.js';
import { startPostStream, stopPostStream } from './changeStream.js';
import { env } from './config/env.js';
import { connectDb, disconnectDb } from './db.js';

// Entry point: connect to MongoDB first, start the Change Stream, then accept HTTP traffic.
await connectDb();
startPostStream();

const server = createApp().listen(env.PORT, () => {
  console.log(`Lab 06 server listening on http://localhost:${env.PORT}`);
  console.log(`[cors] allowlist: ${env.CLIENT_ORIGIN.join(', ')}`);
});

// Graceful shutdown (Ctrl+C or host stop): stop accepting requests, close the stream, then Mongo.
async function shutdown(signal: string) {
  console.log(`[server] ${signal} received, shutting down`);
  server.close();
  await stopPostStream();
  await disconnectDb();
  process.exit(0);
}
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));