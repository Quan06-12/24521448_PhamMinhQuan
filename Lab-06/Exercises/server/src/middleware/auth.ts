import type { NextFunction, Request, Response } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebaseAdmin.js';

const BEARER = /^Bearer\s+(.+)$/i;

// Sprint 2 guard: every mutation needs "Authorization: Bearer <Firebase ID token>".
// Missing, malformed, expired or revoked tokens all get HTTP 401 before any handler runs.
export async function verifyFirebaseToken(req: Request, res: Response, next: NextFunction) {
  const match = BEARER.exec(req.headers.authorization ?? '');
  if (!match?.[1]) {
    res.status(401).json({ error: 'Missing bearer token' });
    return;
  }

  try {
    // Checks signature, expiry, issuer and audience (= our Firebase project id).
    req.user = await adminAuth.verifyIdToken(match[1], true);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Typed accessor for handlers mounted after verifyFirebaseToken.
export function currentUser(req: Request): DecodedIdToken {
  if (!req.user) throw new Error('verifyFirebaseToken must run before this handler');
  return req.user;
}