import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import type { MediaPurpose } from '../schemas/media.js';

// Server-only Cloudinary client: the API secret never leaves this process (slide 12).
cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
});

// HW1 layout: lab6-hw1/<firebase uid>/posts/... and lab6-hw1/<firebase uid>/stories/...
export const UPLOAD_ROOT = 'lab6-hw1';
export const userFolder = (uid: string) => `${UPLOAD_ROOT}/${uid}`;
export const purposeFolder = (uid: string, purpose: MediaPurpose) =>
  `${userFolder(uid)}/${purpose === 'post' ? 'posts' : 'stories'}`;

// Slide 30 contract: signatures live for 1 hour (Cloudinary rejects older timestamps).
export const SIGNATURE_TTL_SECONDS = 3600;

export { cloudinary };

// True only for an image delivered from OUR cloud, inside THIS user's folder for THIS purpose,
// with a one-time UUID name and an allowed format. Blocks foreign or someone else's URLs.
export function isOwnedMediaUrl(url: string, uid: string, purpose: MediaPurpose): boolean {
  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(
    `^https://res\\.cloudinary\\.com/${escape(env.CLOUDINARY_CLOUD_NAME)}/image/upload/` +
      `(?:v\\d+/)?${escape(purposeFolder(uid, purpose))}/[0-9a-f-]{36}\\.(?:jpg|png|webp)$`,
  );
  return pattern.test(url);
}