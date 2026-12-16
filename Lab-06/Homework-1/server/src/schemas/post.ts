import { z } from 'zod';

// POST /api/v2/posts body: caption + the CDN URL Cloudinary returned (no file bytes).
export const CreatePostSchema = z.object({
  caption: z.string().trim().min(1, 'Caption is required').max(500, 'Max 500 characters'),
  mediaUrl: z.url({ protocol: /^https$/, error: 'mediaUrl must be an https URL' }),
});
export type CreatePostInput = z.infer<typeof CreatePostSchema>;

// Route param: a MongoDB ObjectId (24 hex chars) - anything else is 400, not a CastError.
export const ObjectIdParamSchema = z.object({
  id: z.string().regex(/^[0-9a-f]{24}$/i, 'id must be a 24-character hex ObjectId'),
});

// POST /api/v2/posts/:id/verify body: the desired state, not a toggle,
// so a retried or duplicated request cannot flip the result back.
export const VerifyPostSchema = z.object({ verified: z.boolean() });