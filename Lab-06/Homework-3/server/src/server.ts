import { createApp } from './app.js';
import { startChangeStreams, stopChangeStreams } from './changeStream.js';
import { env } from './config/env.js';
import { connectDb, disconnectDb } from './db.js';

// Entry point: connect to MongoDB first, start the Change Streams, then accept HTTP traffic.
await connectDb();
startChangeStreams();

const server = createApp().listen(env.PORT, () => {
  console.log(`Lab 06 HW3 server listening on http://localhost:${env.PORT}`);
  console.log(`[cors] allowlist: ${env.CLIENT_ORIGIN.join(', ')}`);
});

// Graceful shutdown (Ctrl+C or host stop): stop accepting requests, close the streams, then Mongo.
async function shutdown(signal: string) {
  console.log(`[server] ${signal} received, shutting down`);
  server.close();
  await stopChangeStreams();
  await disconnectDb();
  process.exit(0);
}
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));