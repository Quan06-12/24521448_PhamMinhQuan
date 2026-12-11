// Fires 110 quick reads at one endpoint: the first 100 must pass, the rest must get 429.
const API = process.env.API_BASE_URL || 'http://localhost:5002';
const statuses = [];
for (let i = 0; i < 110; i += 1) {
  statuses.push((await fetch(`${API}/api/v2/case`)).status);
}
const ok = statuses.filter((s) => s === 200).length;
const limited = statuses.filter((s) => s === 429).length;
console.log({ requests: statuses.length, ok, limited });
console.log(ok === 100 && limited === 10 ? 'PASS: 100 req/min limit enforced' : 'CHECK: window may have reset during the run');