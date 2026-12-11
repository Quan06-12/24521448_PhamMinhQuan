// Idempotency proof: N concurrent signatures from ONE voter must give exactly one 201
// (or none if already signed) and the counter must grow by at most 1.
// Usage (PowerShell):  $env:TOKEN="<Firebase ID token>"; npm run stress
const API = process.env.API_BASE_URL || 'http://localhost:5002';
const TOKEN = process.env.TOKEN;
const COUNT = Number(process.argv[2] ?? 20);
if (!TOKEN) throw new Error('Set TOKEN to a Firebase ID token (see README).');

const reels = await (await fetch(`${API}/api/v2/reels`)).json();
if (!reels.length) throw new Error('No reels found. Run npm run seed first.');
const { _id, endorsements: before } = reels[0];

const statuses = await Promise.all(
  Array.from({ length: COUNT }, () =>
    fetch(`${API}/api/v2/reels/${_id}/signatures`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}` },
    }).then((r) => r.status)
  )
);

const after = (await (await fetch(`${API}/api/v2/reels`)).json()).find((r) => r._id === _id).endorsements;
const created = statuses.filter((s) => s === 201).length;
const conflicts = statuses.filter((s) => s === 409).length;

console.log({ reel: _id, requests: COUNT, created, conflicts, before, after });
console.log(created <= 1 && after === before + created && created + conflicts === COUNT
  ? 'PASS: exactly-once endorsement'
  : 'FAIL: idempotency violated');