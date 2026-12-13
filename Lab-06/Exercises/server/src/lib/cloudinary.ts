import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';

// Server-only Cloudinary client: the API secret never leaves this process (slide 12).
cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
});

// Every evidence image lives under lab6-evidence/<firebase uid>/...
export const UPLOAD_ROOT = 'lab6-evidence';
export const userFolder = (uid: string) => `${UPLOAD_ROOT}/${uid}`;

// Cloudinary rejects a signed request whose timestamp is older than 1 hour.
export const SIGNATURE_TTL_SECONDS = 3600;

export { cloudinary };