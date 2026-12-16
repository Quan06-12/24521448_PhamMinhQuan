import Pusher from 'pusher';
import { env } from '../config/env.js';

// Server-side Pusher client. PUSHER_SECRET stays in server/.env; the browser only gets the key.
export const pusher = new Pusher({
  appId: env.PUSHER_APP_ID,
  key: env.PUSHER_KEY,
  secret: env.PUSHER_SECRET,
  cluster: env.PUSHER_CLUSTER,
  useTLS: true,
});

// Channel + event names shared with the client hooks (hw3- prefix: other Lab 6 apps on the same
// Pusher app keep their own channels, so they never see each other's events).
export const TRACKER_CHANNEL = 'hw3-tracker';
export const TRACKER_UPDATED = 'summary';
export const REACTIONS_CHANNEL = 'hw3-reactions';
export const REACTION_INSERTED = 'inserted';
