// Sprint 2 proof: fire N concurrent PATCH requests and check that none are lost.
// Usage: node scripts/stress-endorse.mjs [count]   (server must be running)
const API = process.env.API_BASE_URL || 'http://localhost:5000';
const COUNT = Number(process.argv[2] ?? 50);

const reels = await (await fetch(`${API}/api/v2/reels`)).json();
if (!reels.length) throw new Error('No reels found. Run npm run seed first.');
const { _id, endorsements: before } = reels[0];

// All requests start at the same time, like many users clicking together.
const results = await Promise.all(
  Array.from({ length: COUNT }, () =>
    fetch(`${API}/api/v2/reels/${_id}/endorse`, { method: 'PATCH' }).then((r) => r.status)
  )
);

const after = (await (await fetch(`${API}/api/v2/reels`)).json()).find((r) => r._id === _id).endorsements;
const ok = results.filter((s) => s === 200).length;

console.log({ reel: _id, before, requests: COUNT, http200: ok, after, expected: before + ok });
console.log(after === before + ok ? 'PASS: no lost updates' : 'FAIL: lost updates detected');
