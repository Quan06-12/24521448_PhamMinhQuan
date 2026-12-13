// Sprint 2 verification (slide 19): runs the security checklist against the running API.
// Usage (server must be running):  npm run verify:sprint2
// Needs in server/.env: FIREBASE_WEB_API_KEY, VERIFY_EMAIL, VERIFY_PASSWORD (a test account).
// Prints status codes only - never tokens, keys or secrets.

const API = process.env.VERIFY_API_BASE ?? `http://localhost:${process.env.PORT ?? 5000}`;
const { FIREBASE_WEB_API_KEY, VERIFY_EMAIL, VERIFY_PASSWORD } = process.env;

type Row = { check: string; expected: number; actual: number | string; pass: boolean };
const rows: Row[] = [];

function record(check: string, expected: number, actual: number | string) {
  rows.push({ check, expected, actual, pass: actual === expected });
}

// --- Test files -------------------------------------------------------------------------
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);
const FAKE_EXE = Buffer.concat([Buffer.from('MZ'), Buffer.alloc(64, 0x90)]); // Windows PE header
const SIX_MB = 6 * 1024 * 1024;

// --- Helpers ----------------------------------------------------------------------------
async function getIdToken(): Promise<string> {
  if (!FIREBASE_WEB_API_KEY || !VERIFY_EMAIL || !VERIFY_PASSWORD) {
    throw new Error('Set FIREBASE_WEB_API_KEY, VERIFY_EMAIL and VERIFY_PASSWORD in server/.env');
  }
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_WEB_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: VERIFY_EMAIL, password: VERIFY_PASSWORD, returnSecureToken: true }),
    },
  );
  const body = (await res.json()) as { idToken?: string; error?: { message?: string } };
  if (!res.ok || !body.idToken) throw new Error(`Firebase sign-in failed: ${body.error?.message ?? res.status}`);
  return body.idToken;
}

function sign(body: unknown, token?: string) {
  return fetch(`${API}/api/v2/media/sign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
}

function createPost(body: unknown, token: string) {
  return fetch(`${API}/api/v2/posts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
}

function avatar(bytes: Buffer, type: string, name: string, token: string) {
  const form = new FormData();
  form.append('avatar', new Blob([new Uint8Array(bytes)], { type }), name);
  return fetch(`${API}/api/v2/media/avatar`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form });
}

type Signed = { uploadUrl: string; fields: Record<string, string | number | boolean> };

function uploadToCloudinary(signed: Signed, override: Record<string, string> = {}) {
  const form = new FormData();
  for (const [k, v] of Object.entries({ ...signed.fields, ...override })) form.append(k, String(v));
  form.append('file', new Blob([new Uint8Array(PNG)], { type: 'image/png' }), 'evidence.png');
  return fetch(signed.uploadUrl, { method: 'POST', body: form });
}

// --- Checks -----------------------------------------------------------------------------
record('GET /api/health', 200, (await fetch(`${API}/api/health`)).status);
record('sign without token', 401, (await sign({ mimeType: 'image/png', size: 100 })).status);
record('sign with forged token', 401, (await sign({ mimeType: 'image/png', size: 100 }, 'forged.token.value')).status);

const token = await getIdToken();

record('sign image/gif', 400, (await sign({ mimeType: 'image/gif', size: 100 }, token)).status);
record('sign 6 MB png', 400, (await sign({ mimeType: 'image/png', size: SIX_MB }, token)).status);

const signRes = await sign({ mimeType: 'image/png', size: PNG.length }, token);
record('sign valid png', 200, signRes.status);
const signed = (await signRes.json()) as Signed;

record('Cloudinary: tampered folder', 401, (await uploadToCloudinary(signed, { folder: 'someone-else' })).status);

const upRes = await uploadToCloudinary(signed);
record('Cloudinary: signed direct upload', 200, upRes.status);
const { secure_url: mediaUrl } = (await upRes.json()) as { secure_url: string };

record('post with foreign URL', 400, (await createPost({ caption: 'x', mediaUrl: 'https://example.com/a.png' }, token)).status);
record('post with empty caption', 400, (await createPost({ caption: ' ', mediaUrl }, token)).status);
record('post with own Cloudinary URL', 201, (await createPost({ caption: 'Sprint 2 verification', mediaUrl }, token)).status);

record('avatar: real png', 201, (await avatar(PNG, 'image/png', 'me.png', token)).status);
record('avatar: .exe renamed to .jpg', 400, (await avatar(FAKE_EXE, 'image/jpeg', 'photo.jpg', token)).status);
record('avatar: image/gif MIME', 400, (await avatar(PNG, 'image/gif', 'me.gif', token)).status);
record('avatar: 6 MB file', 400, (await avatar(Buffer.concat([PNG, Buffer.alloc(SIX_MB)]), 'image/png', 'big.png', token)).status);

console.table(rows.map((r) => ({ ...r, pass: r.pass ? 'PASS' : 'FAIL' })));
const failed = rows.filter((r) => !r.pass).length;
console.log(failed === 0 ? `All ${rows.length} checks passed` : `${failed} of ${rows.length} checks FAILED`);
process.exitCode = failed === 0 ? 0 : 1;