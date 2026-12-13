import { z } from 'zod';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type AllowedMime = (typeof ALLOWED_MIME)[number];

// POST /api/v2/media/sign body (Sprint 2): only metadata, never the file itself.
export const SignRequestSchema = z.object({
  mimeType: z.enum(ALLOWED_MIME, { error: 'Only image/jpeg, image/png or image/webp' }),
  size: z.number().int().positive().max(MAX_UPLOAD_BYTES, { error: 'File must be 5 MB or smaller' }),
});

export type SignRequest = z.infer<typeof SignRequestSchema>;