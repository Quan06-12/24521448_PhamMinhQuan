import type { RequestHandler } from 'express';
import multer from 'multer';
import { ALLOWED_MIME, MAX_UPLOAD_BYTES, type AllowedMime } from '../schemas/media.js';
import { HttpError } from './errors.js';

// File signatures ("magic bytes") of the allowed image types (slide 39).
const SIGNATURES: Record<AllowedMime, (b: Buffer) => boolean> = {
  'image/jpeg': (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) =>
    b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (b) =>
    b.length >= 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP',
};

const isAllowedMime = (m: string): m is AllowedMime => (ALLOWED_MIME as readonly string[]).includes(m);

// Multer >= 2.3.0 (GHSA-qvfw-j98x-7q72 fixed): memory storage for small avatars only,
// hard limits so a huge or multi-file body is cut off early, synchronous fileFilter on MIME.
export const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1, fields: 0, parts: 2 },
  fileFilter: (_req, file, cb) => {
    if (isAllowedMime(file.mimetype)) cb(null, true);
    else cb(new HttpError(400, 'Only JPEG, PNG or WebP images are allowed'));
  },
});

// Second check after Multer: the client-declared MIME type can be spoofed, so compare it with
// the real first bytes. An .exe renamed to photo.jpg fails here with HTTP 400.
export const assertImageSignature: RequestHandler = (req, _res, next) => {
  const file = req.file;
  if (!file) throw new HttpError(400, 'Attach an image in the "avatar" field');
  if (!isAllowedMime(file.mimetype) || !SIGNATURES[file.mimetype](file.buffer)) {
    throw new HttpError(400, 'File content does not match its image type');
  }
  next();
};