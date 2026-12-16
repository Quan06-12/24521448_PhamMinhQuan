import type { NextFunction, Request, Response } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebaseAdmin.js';

const BEARER = /^Bearer\s+(.+)$/i;

// Every mutation needs "Authorization: Bearer <Firebase ID token>".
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

// HW1: public reads (GET feed) may send a token to get per-user fields such as verifiedByMe.
// No header -> anonymous. A header that fails verification is still 401, so a broken client
// notices instead of silently showing the anonymous view.
export async function optionalFirebaseToken(req: Request, res: Response, next: NextFunction) {
  if (!req.headers.authorization) {
    next();
    return;
  }
  await verifyFirebaseToken(req, res, next);
}

// Typed accessor for handlers mounted after verifyFirebaseToken.
export function currentUser(req: Request): DecodedIdToken {
  if (!req.user) throw new Error('verifyFirebaseToken must run before this handler');
  return req.user;
}

// Display name from the verified token, never from the request body.
export function displayName(user: DecodedIdToken): string {
  const name: unknown = user['name'];
  if (typeof name === 'string' && name.trim()) return name.trim().slice(0, 60);
  return user.email?.split('@')[0] ?? 'anonymous';
}