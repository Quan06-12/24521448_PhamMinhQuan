import { createHash } from 'node:crypto';

// SHA-256 fingerprint of the verified Firebase uid plus a server-side salt.
// The slide contract also mixes in req.ip; that lets one user sign twice from two networks
// (Wi-Fi vs 4G) and blocks two users behind one NAT, so identity alone is used here.
export function voterHash(uid) {
  const salt = process.env.SIGNATURE_SALT || 'lab05-hw1-dev-salt';
  return createHash('sha256').update(`${salt}:${uid}`).digest('hex');
}