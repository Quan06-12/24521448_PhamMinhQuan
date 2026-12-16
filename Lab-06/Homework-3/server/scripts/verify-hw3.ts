// Homework 3 verification: runs the HW3 API contract checks against the running server.
// Usage (server must be running):  npm run verify:hw3      (or VERIFY_API_BASE=https://... for the live API)
// Needs in server/.env: FIREBASE_WEB_API_KEY, VERIFY_EMAIL, VERIFY_PASSWORD (account A, its uid in ADMIN_UIDS).
// Optional VERIFY_EMAIL_2 / VERIFY_PASSWORD_2 (account B, NOT an admin) adds the 403 check.
// The test result it records (matchday 38, two non-focus teams) is deleted again at the end.
// Prints status codes and counts only - never tokens, keys or secrets.
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile('.env');

const API = (process.env['VERIFY_API_BASE'] ?? `http://localhost:${process.env['PORT'] ?? 5002}`).replace(/\/+$/, '');
const KEY = process.env['FIREBASE_WEB_API_KEY'];

type Row = { check: string; expected: number | string | boolean; actual: number | string | boolean; pass: boolean };
const rows: Row[] = [];
const record = (check: string, expected: Row['expected'], actual: Row['actual']) =>
  rows.push({ check, expected, actual, pass: actual === expected });

async function getIdToken(email?: string, password?: string): Promise<string> {
  if (!KEY || !email || !password) throw new Error('Set FIREBASE_WEB_API_KEY, VERIFY_EMAIL and VERIFY_PASSWORD in server/.env');
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  const body = (await res.json()) as { idToken?: string; error?: { message?: string } };
  if (!res.ok || !body.idToken) throw new Error(`Firebase sign-in failed: ${body.error?.message ?? res.status}`);
  return body.idToken;
}

function api(path: string, init: { method?: string; body?: unknown; token?: string } = {}) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (init.token) headers['Authorization'] = `Bearer ${init.token}`;
  return fetch(`${API}${path}`, {
    method: init.method ?? 'GET',
    headers,
    ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  });
}

const past = new Date(Date.now() - 60 * 60_000).toISOString();
const testMatch = () => ({
  clientRequestId: randomUUID(),
  matchday: 38,
  playedAt: past,
  home: 'Nha Trang Coast',
  away: 'Vung Tau Mariners',
  homeGoals: 1,
  awayGoals: 0,
});

// --- Public reads and missing/forged tokens ---------------------------------------------------
record('GET /api/health', 200, (await api('/api/health')).status);
const trackerRes = await api('/api/v3/tracker');
record('GET tracker', 200, trackerRes.status);
const tracker = (await trackerRes.json()) as { standings: unknown[]; recent: Array<{ id: string }>; team: string };
record('tracker has 10 table rows', 10, tracker.standings.length);
record('GET reactions', 200, (await api('/api/v3/reactions')).status);
record('POST result without token', 401, (await api('/api/v3/matches', { method: 'POST', body: testMatch() })).status);
record('POST result with forged token', 401, (await api('/api/v3/matches', { method: 'POST', body: testMatch(), token: 'forged.token.value' })).status);
record('POST reaction without token', 401, (await api('/api/v3/reactions', { method: 'POST', body: {} })).status);

const admin = await getIdToken(process.env['VERIFY_EMAIL'], process.env['VERIFY_PASSWORD']);

// --- Validation ------------------------------------------------------------------------------------
const post = (body: unknown, token = admin) => api('/api/v3/matches', { method: 'POST', body, token });
record('same team home and away', 400, (await post({ ...testMatch(), away: 'Nha Trang Coast' })).status);
record('team outside the league', 400, (await post({ ...testMatch(), home: 'Real Madrid' })).status);
record('kick-off in the future', 400, (await post({ ...testMatch(), playedAt: new Date(Date.now() + 86_400_000).toISOString() })).status);
record('negative goals', 400, (await post({ ...testMatch(), homeGoals: -1 })).status);
record('unknown field (strict body)', 400, (await post({ ...testMatch(), createdBy: 'someone-else' })).status);

// --- Idempotency: 5 identical requests at once (double-click burst) -> one row ----------------------
const burst = testMatch();
const statuses = (await Promise.all(Array.from({ length: 5 }, () => post(burst)))).map((r) => r.status).sort();
record('burst of 5 identical POSTs: one 201', 1, statuses.filter((s) => s === 201).length);
record('burst of 5 identical POSTs: four 200 replays', 4, statuses.filter((s) => s === 200).length);
const replay = await post(burst);
const replayBody = (await replay.json()) as { match: { id: string }; replayed: boolean };
record('replay returns the stored result', true, replay.status === 200 && replayBody.replayed);
record('same key, different score', 409, (await post({ ...burst, homeGoals: 5 })).status);
record('new key, team already played that matchday', 409, (await post({ ...testMatch() })).status);

// --- Non-admin ----------------------------------------------------------------------------------------
if (process.env['VERIFY_EMAIL_2'] && process.env['VERIFY_PASSWORD_2']) {
  const fan = await getIdToken(process.env['VERIFY_EMAIL_2'], process.env['VERIFY_PASSWORD_2']);
  record('non-admin records a result', 403, (await post(testMatch(), fan)).status);
  record('non-admin deletes a result', 403, (await api(`/api/v3/matches/${replayBody.match.id}`, { method: 'DELETE', token: fan })).status);
}

// --- Reactions -------------------------------------------------------------------------------------------
const react = (body: unknown) => api('/api/v3/reactions', { method: 'POST', body, token: admin });
record('reaction to a match Man Dan FC did not play', 400, (await react({ clientRequestId: randomUUID(), matchId: replayBody.match.id, mood: 'hopeful', text: 'x' })).status);
record('reaction with an unknown mood', 400, (await react({ clientRequestId: randomUUID(), matchId: replayBody.match.id, mood: 'ecstatic', text: 'x' })).status);
record('reaction over 140 characters', 400, (await react({ clientRequestId: randomUUID(), matchId: replayBody.match.id, mood: 'furious', text: 'a'.repeat(141) })).status);
const focusMatch = tracker.recent[0]?.id;
if (focusMatch) {
  const reaction = { clientRequestId: randomUUID(), matchId: focusMatch, mood: 'sarcastic', text: '[verify:hw3] another week, another lesson' };
  record('reaction to the latest Man Dan FC match', 201, (await react(reaction)).status);
  record('same reaction again (replay)', 200, (await react(reaction)).status);
}

// --- Clean up the test result ------------------------------------------------------------------------------
const del = (id: string) => api(`/api/v3/matches/${id}`, { method: 'DELETE', token: admin });
record('admin deletes the test result', 200, (await del(replayBody.match.id)).status);
record('delete it again', 404, (await del(replayBody.match.id)).status);
record('delete with a malformed id', 400, (await del('not-an-id')).status);

console.table(rows);
const failed = rows.filter((r) => !r.pass).length;
console.log(`${rows.length - failed}/${rows.length} PASS against ${API}`);
process.exitCode = failed === 0 ? 0 : 1;
