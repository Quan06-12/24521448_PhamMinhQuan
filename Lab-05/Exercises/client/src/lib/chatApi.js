const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export async function fetchRoomMessages(roomId, signal) {
  const res = await fetch(`${API_BASE}/api/v2/rooms/${roomId}/messages`, { signal });
  if (!res.ok) throw new Error(`Load messages failed (${res.status})`);
  return res.json();
}

// Sends the Firebase ID token; the server derives the sender from it.
export async function postRoomMessage(roomId, text, idToken, role = 'member') {
  const res = await fetch(`${API_BASE}/api/v2/rooms/${roomId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({ text, role }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Send failed (${res.status})`);
  }
  return res.json();
}