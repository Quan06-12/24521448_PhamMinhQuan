import { z } from 'zod';

// Runtime contract for a feed post. Every payload that crosses the network
// (REST response or Pusher event) is parsed with this before it reaches state.
export const PostSchema = z.object({
  _id: z.string().min(1),
  authorUid: z.string().min(1),
  username: z.string().min(1),
  caption: z.string(),
  mediaUrl: z.url(),
  createdAt: z.iso.datetime(),
  // HW1: server-side Verify Evidence state (count for everyone, flag for the signed-in viewer).
  verifyCount: z.number().int().nonnegative().default(0),
  verifiedByMe: z.boolean().default(false),
});

export type Post = z.infer<typeof PostSchema>;

// GET /api/v2/posts returns an array; parse it as a whole.
export const PostListSchema = z.array(PostSchema);

// Client-side check for the evidence form before anything is sent.
export const NewPostSchema = z.object({
  caption: z.string().trim().min(1, 'Caption is required').max(500, 'Max 500 characters'),
});

export type NewPostInput = z.infer<typeof NewPostSchema>;

// POST /api/v2/posts/:id/verify response.
export const VerifyResultSchema = z.object({
  _id: z.string().min(1),
  verifyCount: z.number().int().nonnegative(),
  verifiedByMe: z.boolean(),
});

export type VerifyResult = z.infer<typeof VerifyResultSchema>;

// Pusher "hw1-posts"/"verified" delta: only the new count (verifiedByMe is per viewer).
export const VerifiedDeltaSchema = z.object({
  _id: z.string().min(1),
  verifyCount: z.number().int().nonnegative(),
});

export type VerifiedDelta = z.infer<typeof VerifiedDeltaSchema>;

// Seed story items for the old Sprint 1 strip (removed when the server-backed carousel lands).
export const StorySchema = z.object({
  id: z.string().min(1),
  player: z.string().min(1),
  label: z.string().min(1),
  seen: z.boolean(),
});

export type Story = z.infer<typeof StorySchema>;