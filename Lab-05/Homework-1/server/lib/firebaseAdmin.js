import { applicationDefault, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

// Modular firebase-admin. Credentials come from GOOGLE_APPLICATION_CREDENTIALS
// (path to the service-account JSON, kept outside Git).
let adminAuth = null;

if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  const app = getApps()[0] ?? initializeApp({ credential: applicationDefault() });
  adminAuth = getAuth(app);
} else {
  console.warn('[firebase-admin] GOOGLE_APPLICATION_CREDENTIALS missing – protected routes return 503');
}

export { adminAuth };