import { z } from 'zod';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type AllowedMime = (typeof ALLOWED_MIME)[number];

// HW1: one signing route serves both feed posts and 24-hour stories.
// The purpose decides the Cloudinary folder, so a post signature cannot be reused for a story.
export const MEDIA_PURPOSES = ['post', 'story'] as const;
export type MediaPurpose = (typeof MEDIA_PURPOSES)[number];

// POST /api/v2/media/sign body: only metadata, never the file itself.
export const SignRequestSchema = z.object({
  mimeType: z.enum(ALLOWED_MIME, { error: 'Only image/jpeg, image/png or image/webp' }),
  size: z.number().int().positive().max(MAX_UPLOAD_BYTES, { error: 'File must be 5 MB or smaller' }),
  purpose: z.enum(MEDIA_PURPOSES).default('post'),
});

export type SignRequest = z.infer<typeof SignRequestSchema>;