const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5003';

async function getJson(path, signal) {
  const res = await fetch(`${API_BASE}${path}`, { signal });
  if (!res.ok) throw new Error(`GET ${path} failed (${res.status})`);
  return res.json();
}

export const fetchRooms = (signal) => getJson('/api/v2/rooms', signal);
export const fetchRoomMessages = (roomId, signal) => getJson(`/api/v2/rooms/${roomId}/messages`, signal);

// Sends the Firebase ID token; the server derives the sender from it.
export async function postRoomMessage(roomId, text, idToken) {
  const res = await fetch(`${API_BASE}/api/v2/rooms/${roomId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Send failed (${res.status})`);
  }
  return res.json();
}