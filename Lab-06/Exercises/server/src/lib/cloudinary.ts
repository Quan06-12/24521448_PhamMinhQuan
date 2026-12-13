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

// True only for an image delivered from OUR cloud, inside THIS user's folder, with one of
// the allowed formats. Stops clients from saving arbitrary or someone else's URLs.
export function isOwnedMediaUrl(url: string, uid: string): boolean {
  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(
    `^https://res\\.cloudinary\\.com/${escape(env.CLOUDINARY_CLOUD_NAME)}/image/upload/` +
      `(?:v\\d+/)?${escape(userFolder(uid))}/[0-9a-f-]{36}\\.(?:jpg|png|webp)$`,
  );
  return pattern.test(url);
}