import { z } from 'zod';

// POST /api/v2/stories body: short label + the CDN URL from a purpose="story" signature.
export const CreateStorySchema = z.object({
  label: z.string().trim().min(1, 'Label is required').max(80, 'Max 80 characters'),
  mediaUrl: z.url({ protocol: /^https$/, error: 'mediaUrl must be an https URL' }),
});
export type CreateStoryInput = z.infer<typeof CreateStorySchema>;