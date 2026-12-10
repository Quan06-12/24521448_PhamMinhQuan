# Lab 05 – Homework 1: #JusticeForHimassTanVuu Telemetry Reels Platform

60fps handcam POV archive with a recoil telemetry HUD, derived filtering by player and
tournament stage, and an idempotent endorsement pipeline (one signature per voter, HTTP 409
on duplicates).

## Structure

```text
Homework-1/
├── client/   React 19 + Vite – ReelsFeed, ReelCard, RecoilTelemetryHud, FilterBar, CaseTimeline
└── server/   Express 5 + Mongoose 8 – EvidenceReel, AppealSignature, routes/reels.js
```

## Features

| Requirement | Implementation |
|---|---|
| 100dvh scroll-snap reels, guarded `play().catch()` | `ReelCard.jsx` – `IntersectionObserver` 0.75, pause off-screen |
| Recoil Telemetry HUD + CSS marquee | `RecoilTelemetryHud.jsx` – fps, verticalRecoilDeg, syncOffsetMs, zone Δ; NOMINAL / MARGINAL / DESYNC badge with text |
| Zero-effect derived filtering | `ReelsFeed.jsx` – one fetch with `AbortController`, `useMemo` filter by player + stage |
| A11y | `<button>` + `aria-pressed`, stable `_id` keys, `role="status"` live region, 44×44 px targets |
| `AppealSignature` model | unique compound index `{ reelId, voterHash }` |
| Idempotent endorse | `POST /api/v2/reels/:id/signatures` (and `PATCH /endorse` alias): signature insert + `$inc` in one transaction; E11000 → 409, counter unchanged |
| Case data | `GET /api/v2/case` – 23 Sep 2026 timeline from the brief (course scenario) |

## API

| Method | Route | Auth | Result |
|---|---|---|---|
| GET | `/api/v2/reels?player=&stage=` | – | reels sorted by `recordedAt` (400 on unknown filter) |
| GET | `/api/v2/case` | – | case timeline and HUD thresholds |
| POST | `/api/v2/reels/:id/signatures` | Firebase Bearer | 201 updated reel · 409 already signed · 404 · 400 bad id · 401 |
| PATCH | `/api/v2/reels/:id/endorse` | Firebase Bearer | same handler as above |

## Run

```bash
cd server && cp .env.example .env   # Atlas URI (replica set needed for transactions), PORT=5001
npm install && npm run seed && npm run dev
cd ../client && cp .env.example .env.local && npm install && npm run dev
# Idempotency proof (Firebase ID token from DevTools → Request Headers → authorization)
cd ../server && TOKEN=<id token> npm run stress     # PowerShell: $env:TOKEN="..."; npm run stress
```

## Verification

- `npm run lint` (client): 0 problems.
- First endorse → 201, counter 0 → 1; reload + endorse again → 409, counter stays 1.
- `npm run stress`: 20 concurrent signatures from one voter → `created: 1, conflicts: 19, before: 0, after: 1` → PASS.
- HUD shows NOMINAL (59.9–60 fps), MARGINAL (57.2 fps) and DESYNC (52.4 fps) reels.

## Deviations from the slide contract

- `voterHash = sha256(salt + uid)` instead of `sha256(ip + uid)`: including the IP lets one user sign twice
  from two networks and blocks different users behind one NAT.
- Both routes from the brief (`PATCH /endorse`) and Slide 30 (`POST /signatures`) are served by one handler.
- The signature insert and `$inc` run in a MongoDB transaction so the counter can never drift from the
  number of signatures, even if one of the two writes fails.