import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { env } from '../config/env.js';
import { cloudinary, SIGNATURE_TTL_SECONDS, userFolder } from '../lib/cloudinary.js';
import { currentUser, verifyFirebaseToken } from '../middleware/auth.js';
import { SignRequestSchema } from '../schemas/media.js';

export const mediaRouter = Router();

// Cloudinary format names for the allowed MIME types.
const FORMAT_BY_MIME = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const;

// POST /api/v2/media/sign  (Sprint 2, slides 12 & 30)
// 401 without a valid Firebase token; 400 for a wrong MIME type or > 5 MB (Zod).
// Returns signed upload fields; the browser then sends the file straight to Cloudinary.
mediaRouter.post('/sign', verifyFirebaseToken, (req, res) => {
  const { mimeType } = SignRequestSchema.parse(req.body);
  const { uid } = currentUser(req);

  const timestamp = Math.round(Date.now() / 1000);
  // Every signed field is part of the signature: changing the folder, the name or the
  // allowed formats in the browser makes Cloudinary reject the upload ("Invalid Signature").
  const params = {
    timestamp,
    folder: userFolder(uid),
    public_id: randomUUID(), // one-time name: a replayed signature cannot add new files
    overwrite: false,
    allowed_formats: FORMAT_BY_MIME[mimeType],
  };
  const signature = cloudinary.utils.api_sign_request(params, env.CLOUDINARY_API_SECRET);

  res.json({
    uploadUrl: `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload`,
    fields: { ...params, api_key: env.CLOUDINARY_API_KEY, signature },
    expiresAt: new Date((timestamp + SIGNATURE_TTL_SECONDS) * 1000).toISOString(),
  });
});