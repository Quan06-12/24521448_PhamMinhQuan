import { adminAuth } from '../lib/firebaseAdmin.js';

// Express 5 guard (Slide 32). Order matters: a missing or malformed token is always 401,
// even when the server itself is misconfigured, so no unauthenticated request reaches MongoDB.
export async function verifyFirebaseToken(req, res, next) {
  const header = req.headers.authorization ?? '';
  if (!header.startsWith('Bearer ') || header.length <= 'Bearer '.length) {
    return res.status(401).json({ error: 'Missing token' });
  }
  if (!adminAuth) {
    return res.status(503).json({ error: 'Auth is not configured on the server' });
  }

  try {
    // Verifies signature, expiry and audience (Firebase project id).
    req.user = await adminAuth.verifyIdToken(header.slice('Bearer '.length));
    next();
  } catch {
    return res.status(401).json({ error: 'Unauthorized' });
  }
}