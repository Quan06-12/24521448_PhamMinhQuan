import { adminAuth } from '../lib/firebaseAdmin.js';

// Express 5 guard: requires "Authorization: Bearer <Firebase ID token>".
export async function verifyFirebaseToken(req, res, next) {
  if (!adminAuth) {
    return res.status(503).json({ error: 'Auth is not configured on the server' });
  }

  const header = req.headers.authorization ?? '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing token' });
  }

  try {
    // Verifies signature, expiry and audience (project id) of the ID token.
    req.user = await adminAuth.verifyIdToken(header.slice('Bearer '.length));
    next();
  } catch {
    return res.status(401).json({ error: 'Unauthorized' });
  }
}