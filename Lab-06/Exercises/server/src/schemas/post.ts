import { z } from 'zod';

// POST /api/v2/posts body: caption + the CDN URL Cloudinary returned (no file bytes).
export const CreatePostSchema = z.object({
  caption: z.string().trim().min(1, 'Caption is required').max(500, 'Max 500 characters'),
  mediaUrl: z.url({ protocol: /^https$/, error: 'mediaUrl must be an https URL' }),
});

export type CreatePostInput = z.infer<typeof CreatePostSchema>;