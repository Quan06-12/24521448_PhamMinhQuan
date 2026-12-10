# Homework 1 – Task Decomposition

## Setup
- [x] Copy the Exercises app into `Homework-1/` and remove chat, WebMCP and archive grid files.
- [x] Separate database `lab05_hw1`, port 5001, `SIGNATURE_SALT` in `.env` (gitignored).

## Backend
- [x] `EvidenceReel`: playerTag, stage, zone, recordedAt, telemetry { fps, verticalRecoilDeg, syncOffsetMs }.
- [x] `AppealSignature` with unique `{ reelId, voterHash }`; `syncIndexes()` on startup.
- [x] `voterHash(uid)` – salted SHA-256 of the verified Firebase uid.
- [x] `POST /signatures` + `PATCH /endorse`: transaction (`$inc` + insert); E11000 → 409; 404; 400; 401.
- [x] `GET /api/v2/reels?player=&stage=` with enum validation; `GET /api/v2/case`.
- [x] Seed: 6 reels across 2 players, 4 stages, 3 zones (NOMINAL / MARGINAL / DESYNC).
- [x] `scripts/stress-signatures.mjs` – 20 concurrent signatures from one voter.

## Frontend
- [x] Reducer: reels, filters { player, stage }, endorsedIds.
- [x] `ReelsFeed`: one fetch with AbortController, `useMemo` filtering, 201 / 409 handling, live region.
- [x] `RecoilTelemetryHud`: badge text + colour, zone Δ via `useMemo`.
- [x] `FilterBar`: two `aria-pressed` groups; `CaseTimeline` with `<ol>` + `<time>`.
- [x] `@container` layout: case panel beside reels ≥ 900 px, below on narrow screens.

## Verification
- [x] Lint 0 problems.
- [x] 201 then 409 in DevTools Network.
- [x] Stress: created 1, conflicts 19, counter 0 → 1, PASS.
- [x] Screenshots of NOMINAL / MARGINAL / DESYNC HUD and filtered "3 of 6 reels".