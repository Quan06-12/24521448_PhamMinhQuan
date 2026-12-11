const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5002';

async function getJson(path, signal) {
  const res = await fetch(`${API_BASE}${path}`, { signal });
  if (!res.ok) throw new Error(`GET ${path} failed (${res.status})`);
  return res.json();
}

export const fetchReels = (signal) => getJson('/api/v2/reels', signal);
export const fetchCase = (signal) => getJson('/api/v2/case', signal);
export const fetchTelemetry = (reelId) => getJson(`/api/v2/reels/${reelId}/telemetry`);
export const fetchBanTimeline = (reelId) => getJson(`/api/v2/reels/${reelId}/ban-timeline`);

async function authJson(path, idToken, init = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}`, ...init.headers },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `${path} failed (${res.status})`);
  return body;
}

export const postAppeal = (payload, idToken) =>
  authJson('/api/v2/appeals', idToken, { method: 'POST', body: JSON.stringify(payload) });
export const fetchMyAppeals = (idToken, signal) => authJson('/api/v2/appeals/mine', idToken, { signal });

// Returns { status, body } so the caller can treat 409 as "already signed", not as a crash.
export async function postSignature(reelId, idToken) {
  const res = await fetch(`${API_BASE}/api/v2/reels/${reelId}/signatures`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${idToken}` },
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}