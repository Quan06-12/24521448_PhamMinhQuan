import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import type { UploadApiResponse } from 'cloudinary';
import { env } from '../config/env.js';
import { cloudinary, purposeFolder, SIGNATURE_TTL_SECONDS, userFolder } from '../lib/cloudinary.js';
import { currentUser, verifyFirebaseToken } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import { assertImageSignature, avatarUpload } from '../middleware/magicBytes.js';
import { SignRequestSchema } from '../schemas/media.js';

export const mediaRouter = Router();

// Cloudinary format names for the allowed MIME types.
const FORMAT_BY_MIME = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const;

// POST /api/v2/media/sign  (HW1 contract, slide 30)
// 401 without a valid Firebase token; 400 for a wrong MIME type, > 5 MB or unknown purpose (Zod).
// Returns signed upload fields + ttl; the browser then sends the file straight to Cloudinary.
mediaRouter.post('/sign', verifyFirebaseToken, (req, res) => {
  const { mimeType, purpose } = SignRequestSchema.parse(req.body);
  const { uid } = currentUser(req);

  const timestamp = Math.round(Date.now() / 1000);
  // Every signed field is part of the signature: changing the folder, the name or the
  // allowed formats in the browser makes Cloudinary reject the upload ("Invalid Signature").
  const params = {
    timestamp,
    folder: purposeFolder(uid, purpose),
    public_id: randomUUID(), // one-time name: a replayed signature cannot add new files
    overwrite: false,
    allowed_formats: FORMAT_BY_MIME[mimeType],
  };
  const signature = cloudinary.utils.api_sign_request(params, env.CLOUDINARY_API_SECRET);

  res.json({
    uploadUrl: `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload`,
    fields: { ...params, api_key: env.CLOUDINARY_API_KEY, signature },
    ttl: SIGNATURE_TTL_SECONDS,
    expiresAt: new Date((timestamp + SIGNATURE_TTL_SECONDS) * 1000).toISOString(),
  });
});

// Streams an in-memory buffer to Cloudinary (no temp file on disk).
function uploadBuffer(buffer: Buffer, folder: string): Promise<UploadApiResponse> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, public_id: 'avatar', overwrite: true, resource_type: 'image' },
      (err, result) => (err || !result ? reject(err ?? new Error('Empty Cloudinary response')) : resolve(result)),
    );
    stream.end(buffer);
  });
}

// POST /api/v2/media/avatar  (Ex 1.2: the one small file proxied through the server)
// Order matters: token (401) -> Multer limits + MIME filter (400) -> magic bytes (400) -> upload.
mediaRouter.post('/avatar', verifyFirebaseToken, avatarUpload.single('avatar'), assertImageSignature, async (req, res) => {
  const { uid } = currentUser(req);
  const file = req.file;
  if (!file) throw new HttpError(400, 'Attach an image in the "avatar" field');
  const result = await uploadBuffer(file.buffer, `${userFolder(uid)}/profile`);
  res.status(201).json({ avatarUrl: result.secure_url, bytes: result.bytes });
});