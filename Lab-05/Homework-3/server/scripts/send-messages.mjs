// Sends N messages to one room so the "1 WebSocket across 20+ messages" proof can be recorded.
// Usage (PowerShell): $env:TOKEN="<Firebase ID token>"; npm run messages -- appeal-hub 20
const API = process.env.API_BASE_URL || 'http://localhost:5003';
const TOKEN = process.env.TOKEN;
const [roomId = 'appeal-hub', countArg = '20'] = process.argv.slice(2);
if (!TOKEN) throw new Error('Set TOKEN to a Firebase ID token.');

let created = 0;
for (let i = 1; i <= Number(countArg); i += 1) {
  const res = await fetch(`${API}/api/v2/rooms/${roomId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
    body: JSON.stringify({ text: `Load test message ${i} of ${countArg}` }),
  });
  if (res.status === 201) created += 1;
  await new Promise((r) => setTimeout(r, 250)); // spread out so each frame is visible in DevTools
}
console.log({ roomId, sent: Number(countArg), created });