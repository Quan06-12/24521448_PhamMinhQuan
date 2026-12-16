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

// Channel + event names shared with the client hooks (hw1- prefix: the EX app on the same
// Pusher app keeps its own "posts" channel, so the two apps never see each other's events).
export const POSTS_CHANNEL = 'hw1-posts';
export const POST_INSERTED = 'inserted';
export const POST_VERIFIED = 'verified';
export const STORIES_CHANNEL = 'hw1-stories';
export const STORY_INSERTED = 'inserted';