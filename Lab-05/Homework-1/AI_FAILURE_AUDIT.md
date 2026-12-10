# Homework 1 – AI Failure Audit

Only problems that actually happened are logged. Tool for all entries: Claude.

| ID | Finding | Severity | Fix | Status |
|---|---|---|---|---|
| HW1-AUD-01 | Non-breaking space (U+00A0) inside the ticker template literal → ESLint `no-irregular-whitespace` | Low | Removed the character; spacing moved to CSS | Fixed |
| HW1-AUD-02 | Ticker spacing relied on a trailing space, which collapses inside flex items → copies touched | Low | `.ticker-track span { padding-right: 2rem }` | Fixed |
| HW1-AUD-03 | Slide contract `voterHash = sha256(req.ip + uid)` is not identity-stable | Medium | Salted hash of the verified uid only | Fixed (deviation documented) |
| HW1-AUD-04 | Slide uses two routes for one action (`PATCH /endorse` vs `POST /signatures`) | Low | One shared handler mounted on both | Fixed |

### HW1-AUD-01 – Irregular whitespace (Low)
- **Prompt:** "Write ReelCard.jsx with a telemetry ticker for Homework 1."
- **Root cause:** the generated string ended with a literal U+00A0 to keep a gap between the two ticker copies;
  invisible in the editor, rejected by ESLint. The same class of bug appeared in Lab 04 Homework 3.
- **Proof:** `npm run lint` → 1 error before, 0 after.

### HW1-AUD-03 – IP in the voter fingerprint (Medium)
- **Root cause:** `req.ip` changes between Wi-Fi and 4G (or behind WARP/VPN, which rotated the IP many times
  during this homework), so the same user would get a new `voterHash` and could sign twice; users behind one
  NAT would collide.
- **Fix:** `sha256(SIGNATURE_SALT + ':' + uid)` – the uid comes from the verified Firebase token.
- **Proof:** `npm run stress` with one token → created 1, conflicts 19, counter 0 → 1.

## Watchlist re-run (Slide 29)
- W3 Mongoose callbacks / removed flags: 0 matches. W4 dead UI deps: 0 (`pusher-js` also removed).
- W7 secrets: `.env`, `.env.local`, `firebase-service-account.json` ignored (`git check-ignore`).

## Environment note (not an AI error)
Atlas returned `SSL alert number 80`, `ENOTFOUND` and `EACCES` while the IP rotated (Cloudflare WARP range
104.28.x.x). Fixed by a temporary `0.0.0.0/0` access-list entry (1 week) and a stable network.