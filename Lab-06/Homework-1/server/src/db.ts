import mongoose from 'mongoose';
import { env } from './config/env.js';

// Mongoose 9 (patched MongoDB driver, see AUD-18): promise-based connect, no legacy flags (useNewUrlParser / useUnifiedTopology
// were removed) and no error-first callbacks. One shared connection for the whole app.
export async function connectDb(): Promise<void> {
  mongoose.set('strictQuery', true);

  mongoose.connection.on('disconnected', () => console.warn('[mongo] disconnected'));
  mongoose.connection.on('reconnected', () => console.log('[mongo] reconnected'));

  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 10_000 });
  console.log(`[mongo] connected to "${mongoose.connection.name}" (Mongoose ${mongoose.version})`);
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
}