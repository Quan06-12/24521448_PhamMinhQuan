import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

// Local dev: GOOGLE_APPLICATION_CREDENTIALS points to the service-account JSON (gitignored).
// Hosting (Render): FIREBASE_SERVICE_ACCOUNT_BASE64 holds the same JSON, base64-encoded, as a secret env var.
function credential() {
  const b64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  if (b64) return cert(JSON.parse(Buffer.from(b64, 'base64').toString('utf8')));
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) return applicationDefault();
  return null;
}

const cred = credential();
export const adminAuth = cred ? getAuth(getApps()[0] ?? initializeApp({ credential: cred })) : null;

if (!adminAuth) console.warn('[firebase-admin] no credentials – protected routes return 503');