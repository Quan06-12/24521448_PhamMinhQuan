import { z } from 'zod';

// Runtime contract for a feed post (slide 23). Every payload that crosses the
// network (REST response or Pusher event) is parsed with this before it reaches state.
export const PostSchema = z.object({
  _id: z.string().min(1),
  authorUid: z.string().min(1),
  username: z.string().min(1),
  caption: z.string(),
  mediaUrl: z.url(),
  createdAt: z.iso.datetime(),
});

export type Post = z.infer<typeof PostSchema>;

// GET /api/v2/posts returns an array; parse it as a whole.
export const PostListSchema = z.array(PostSchema);

// Client-side check for the evidence form before anything is sent.
export const NewPostSchema = z.object({
  caption: z.string().trim().min(1, 'Caption is required').max(500, 'Max 500 characters'),
});

export type NewPostInput = z.infer<typeof NewPostSchema>;

// Story items for the incident Stories strip (Sprint 1).
export const StorySchema = z.object({
  id: z.string().min(1),
  player: z.string().min(1),
  label: z.string().min(1),
  seen: z.boolean(),
});

export type Story = z.infer<typeof StorySchema>;