// Homework 1 verification: runs the HW1 contract checks against the running API (port 5001).
// Usage (server must be running):  npm run verify:hw1
// Needs in server/.env: FIREBASE_WEB_API_KEY, VERIFY_EMAIL, VERIFY_PASSWORD (test account A).
// Optional VERIFY_EMAIL_2 / VERIFY_PASSWORD_2 (test account B) adds the cross-user verify checks.
// Prints status codes and counts only - never tokens, keys or secrets.

const API = process.env.VERIFY_API_BASE ?? `http://localhost:${process.env.PORT ?? 5001}`;
const { FIREBASE_WEB_API_KEY, VERIFY_EMAIL, VERIFY_PASSWORD, VERIFY_EMAIL_2, VERIFY_PASSWORD_2 } = process.env;

type Row = { check: string; expected: number | string | boolean; actual: number | string | boolean; pass: boolean };
const rows: Row[] = [];

function record(check: string, expected: Row['expected'], actual: Row['actual']) {
  rows.push({ check, expected, actual, pass: actual === expected });
}

// 1x1 PNG used for every upload.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);
const UNKNOWN_ID = '0123456789abcdef01234567';

// --- Helpers ----------------------------------------------------------------------------
async function getIdToken(email?: string, password?: string): Promise<string> {
  if (!FIREBASE_WEB_API_KEY || !email || !password) {
    throw new Error('Set FIREBASE_WEB_API_KEY, VERIFY_EMAIL and VERIFY_PASSWORD in server/.env');
  }
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_WEB_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    },
  );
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

type Signed = { uploadUrl: string; fields: Record<string, string | number | boolean>; ttl: number };

// Sign for a purpose and upload the PNG straight to Cloudinary; returns the CDN URL.
async function uploadFor(purpose: 'post' | 'story', token: string): Promise<string> {
  const signRes = await api('/api/v2/media/sign', {
    method: 'POST',
    token,
    body: { mimeType: 'image/png', size: PNG.length, purpose },
  });
  if (signRes.status !== 200) throw new Error(`sign ${purpose} failed: HTTP ${signRes.status}`);
  const signed = (await signRes.json()) as Signed;
  const form = new FormData();
  for (const [k, v] of Object.entries(signed.fields)) form.append(k, String(v));
  form.append('file', new Blob([new Uint8Array(PNG)], { type: 'image/png' }), `${purpose}.png`);
  const up = await fetch(signed.uploadUrl, { method: 'POST', body: form });
  if (up.status !== 200) throw new Error(`Cloudinary upload (${purpose}) failed: HTTP ${up.status}`);
  return ((await up.json()) as { secure_url: string }).secure_url;
}

// --- Public reads and missing/forged tokens -------------------------------------------------
record('GET /api/health', 200, (await api('/api/health')).status);
record('GET stories (public)', 200, (await api('/api/v2/stories')).status);
record('POST story without token', 401, (await api('/api/v2/stories', { method: 'POST', body: {} })).status);
record('verify without token', 401, (await api(`/api/v2/posts/${UNKNOWN_ID}/verify`, { method: 'POST', body: { verified: true } })).status);
record('GET feed with forged token', 401, (await api('/api/v2/posts', { token: 'forged.token.value' })).status);

const tokenA = await getIdToken(VERIFY_EMAIL, VERIFY_PASSWORD);

// --- Signing contract ------------------------------------------------------------------------
record('sign unknown purpose', 400, (await api('/api/v2/media/sign', { method: 'POST', token: tokenA, body: { mimeType: 'image/png', size: 10, purpose: 'avatar' } })).status);
const ttlRes = await api('/api/v2/media/sign', { method: 'POST', token: tokenA, body: { mimeType: 'image/png', size: 10, purpose: 'story' } });
record('sign story', 200, ttlRes.status);
record('sign response ttl (s)', 3600, ((await ttlRes.json()) as Signed).ttl);

// --- Stories ---------------------------------------------------------------------------------
const storyUrl = await uploadFor('story', tokenA);
const postUrl = await uploadFor('post', tokenA);

record('story with a post-folder URL', 400, (await api('/api/v2/stories', { method: 'POST', token: tokenA, body: { label: 'x', mediaUrl: postUrl } })).status);
record('story label over 80 chars', 400, (await api('/api/v2/stories', { method: 'POST', token: tokenA, body: { label: 'x'.repeat(81), mediaUrl: storyUrl } })).status);
const storyRes = await api('/api/v2/stories', { method: 'POST', token: tokenA, body: { label: 'HW1 verification story', mediaUrl: storyUrl } });
record('story with own story URL', 201, storyRes.status);
const story = (await storyRes.json()) as { _id: string; createdAt: string; expiresAt: string };
const lifetimeH = Math.round((Date.parse(story.expiresAt) - Date.parse(story.createdAt)) / 3_600_000);
record('story lifetime (h)', 24, lifetimeH);
const listed = (await (await api('/api/v2/stories')).json()) as { _id: string }[];
record('new story listed', true, listed.some((s) => s._id === story._id));

// --- Posts and Verify ------------------------------------------------------------------------
record('post with a story-folder URL', 400, (await api('/api/v2/posts', { method: 'POST', token: tokenA, body: { caption: 'x', mediaUrl: storyUrl } })).status);
const postRes = await api('/api/v2/posts', { method: 'POST', token: tokenA, body: { caption: 'HW1 verification post', mediaUrl: postUrl } });
record('post with own post URL', 201, postRes.status);
const post = (await postRes.json()) as { _id: string; verifyCount: number };
record('new post verifyCount', 0, post.verifyCount);

record('verify own post', 403, (await api(`/api/v2/posts/${post._id}/verify`, { method: 'POST', token: tokenA, body: { verified: true } })).status);
record('verify malformed id', 400, (await api('/api/v2/posts/abc/verify', { method: 'POST', token: tokenA, body: { verified: true } })).status);
record('verify unknown id', 404, (await api(`/api/v2/posts/${UNKNOWN_ID}/verify`, { method: 'POST', token: tokenA, body: { verified: true } })).status);
record('verify body not boolean', 400, (await api(`/api/v2/posts/${post._id}/verify`, { method: 'POST', token: tokenA, body: { verified: 'yes' } })).status);

// --- Second account (optional): cross-user verify is idempotent -------------------------------
if (VERIFY_EMAIL_2 && VERIFY_PASSWORD_2) {
  const tokenB = await getIdToken(VERIFY_EMAIL_2, VERIFY_PASSWORD_2);
  const verify = async (verified: boolean) => {
    const res = await api(`/api/v2/posts/${post._id}/verify`, { method: 'POST', token: tokenB, body: { verified } });
    return { status: res.status, body: (await res.json()) as { verifyCount: number; verifiedByMe: boolean } };
  };
  const first = await verify(true);
  record('B verifies A post', 200, first.status);
  record('count after verify', 1, first.body.verifyCount);
  record('count after repeated verify (idempotent)', 1, (await verify(true)).body.verifyCount);

  const feedB = (await (await api('/api/v2/posts', { token: tokenB })).json()) as { _id: string; verifiedByMe: boolean }[];
  record('feed with B token: verifiedByMe', true, feedB.find((p) => p._id === post._id)?.verifiedByMe ?? false);

  record('count after unverify', 0, (await verify(false)).body.verifyCount);
} else {
  console.log('VERIFY_EMAIL_2 / VERIFY_PASSWORD_2 not set: skipping cross-user verify checks');
}

console.table(rows.map((r) => ({ ...r, pass: r.pass ? 'PASS' : 'FAIL' })));
const failed = rows.filter((r) => !r.pass).length;
console.log(failed === 0 ? `All ${rows.length} checks passed` : `${failed} of ${rows.length} checks FAILED`);
process.exitCode = failed === 0 ? 0 : 1;