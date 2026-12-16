# Lab 06 – Homework 3: Man Dan FC Streak Tracker, CI/CD & Observability

**Student:** Pham Minh Quan — **Student ID:** 24521448

**Live app:** https://24521448-pham-minh-quan-6vlh.vercel.app
**Live API:** https://man-dan-tracker-api.onrender.com/api/v3/tracker (Render free tier: the first request after 15 idle minutes can take about a minute)

A real-time crisis dashboard for the fictional Man Dan FC: the consecutive losing-streak counter, the
league position and its change since the last match, the gap to the 2nd-from-bottom place, the full
table, the last five results and 24-hour post-match fan reaction stories. League admins record results;
every open page updates live. Spec: slide 21; code contract: slide 32.

## What the spec asks and where it is

| Spec item (slides 21 / 32) | Implementation | Proof |
|---|---|---|
| Real-time consecutive losing-streak counter | `server/src/lib/league.ts` (`currentLosingStreak`, `longestLosingStreak`) → `GET /api/v3/tracker`; Change Stream on `matches` rebuilds the summary and pushes it over Pusher (`hw3-tracker`) | 15 streak/table tests; recording a 0–0 on matchday 9 set the streak from 4 to 0 |
| 2nd-from-bottom standings delta | `trackerSummary()`: `secondFromBottom`, `pointsGapToSecondFromBottom`, `position`, `previousPosition`, `positionDelta` | tests + "Down 1 place since the last match" / "Man Dan FC is 2nd from bottom" on the live page |
| Post-match fan reaction stories | `Reaction` model (TTL 24 h, only for Man Dan FC matches), `POST/GET /api/v3/reactions`, Pusher `hw3-reactions` | a reaction posted in one window appeared in a signed-out incognito window |
| `.github/workflows/ci.yml`: tsc, ESLint, Vitest streak-edge tests, headless Playwright E2E on every PR | `ci.yml`: job `server` (audit, typecheck, 18 Vitest tests) and job `client` (audit, typecheck, lint, 10 Vitest tests, 10 Playwright E2E with axe) on push and pull_request | GitHub Actions |
| `@sentry/react` + `browserTracingIntegration()` + Core Web Vitals (LCP, INP, CLS) | `client/src/lib/observability.ts`, `client/src/main.tsx` (ErrorBoundary, React 19 root error hooks) | Sentry issue `MAN-DAN-TRACKER-1` with trace; pageload trace with LCP 376 ms, FCP 376 ms, CLS 0.1, TTFB 8 ms and 3 custom metrics |
| Live URL | Vercel (client) + Render (API) + MongoDB Atlas M0 (replica set for Change Streams) | links above |
| WCAG 2.2 AA, Lighthouse ≥ 95 | semantic table with caption and scoped headers, text for every colour cue, 44 px targets, visible focus, `aria-live` announcements, skip link | Lighthouse on the live URL: Performance 94, **Accessibility 100**, Best Practices 100, SEO 100; axe WCAG 2.2 AA: 0 violations (desktop + mobile) |
| Architecture README, `.env.example`, verified AI_FAILURE_AUDIT | this file, `server/.env.example`, `client/.env.example`, `Lab-06/AI_FAILURE_AUDIT.md` (AUD-18 … AUD-24, SD-14 … SD-19) | – |

## Architecture

```text
Browser (Vercel)                           API (Render, Node 24)                     MongoDB Atlas M0
React 19 + Zod ──GET /api/v3/tracker────▶ Express 5 ── loadTrackerSummary() ──▶ matches (40+ results)
  useTracker   ◀── JSON summary ───────── league.ts (pure, tested)              reactions (TTL 24 h)
  useReactions ──POST /reactions (token)▶ verifyFirebaseToken                          │
  Admin panel  ──POST/DELETE /matches───▶ requireAdmin (ADMIN_UIDS)                    │ Change Streams
       ▲                                  changeStream.ts ◀─────────────────────────────┘
       │ Pusher hw3-tracker "summary",    rebuild summary (debounced 300 ms) ──▶ Pusher Channels
       │ hw3-reactions "inserted"  ◀─────────────────────────────────────────────────┘
  Sentry (errors, traces, LCP/INP/CLS) ◀── @sentry/react + web-vitals
```

- **One source of truth:** the table, streak and gap are computed from the stored results by pure
  functions (`league.ts`), never stored as counters, so a late, deleted or corrected result can never
  leave a wrong streak. The REST response and every Pusher push are the same `TrackerSummary` shape.
- **Double-submit safe:** every write carries a `clientRequestId` (unique index). A repeated request
  returns the stored row with 200; the same key with different data is 409; a second result for a team
  on the same matchday is 409. `verify:hw3` fires 5 identical POSTs at once and expects one 201 + four 200.
- **Ordering:** results are ordered by kick-off time, then matchday, then id, so results entered late or
  out of order still give the right streak.
- **Resilience:** the client keeps the newest summary when REST and Pusher arrive out of order, refetches
  on tab focus and when the network returns, and validates every payload with Zod.

## Structure

```text
Homework-3/
├── server/                      Express 5 + Mongoose 9 + Pusher, port 5002, database lab06_hw3
│   ├── src/lib/league.ts        streak, standings, 2nd-from-bottom summary (pure)
│   ├── src/lib/tracker.ts       loads results and builds the summary
│   ├── src/models/              Match (idempotency key, fixture uniqueness), Reaction (TTL)
│   ├── src/routes/              tracker, matches (admin, idempotent, delete), reactions
│   ├── src/changeStream.ts      resumable Change Streams → Pusher
│   ├── scripts/season.ts, seed.ts   deterministic demo season (npm run seed)
│   ├── scripts/verify-hw3.ts    HTTP contract checks (npm run verify:hw3)
│   └── src/__tests__/           18 Vitest tests
└── client/                      React 19 + Vite + Zod + Firebase Auth + Pusher + Sentry
    ├── src/lib/observability.ts Sentry init, browser tracing, LCP/INP/CLS
    ├── src/lib/realtime.ts      one shared Pusher socket (ref-counted)
    ├── src/hooks/               useTracker, useReactions, useAuth
    ├── src/components/          StreakHero, StandingsTable, RecentResults, ReactionStories,
    │                            ReactionForm, AdminResultPanel, AuthDialog, CrashScreen
    ├── src/__tests__/           10 Vitest tests
    └── e2e/                     Playwright: 5 scenarios × desktop + mobile, axe WCAG 2.2 AA
```

## API

| Method | Path | Auth | Result |
|---|---|---|---|
| GET | `/api/health` | – | `{ ok, time }` |
| GET | `/api/v3/tracker` | – | `TrackerSummary` |
| POST | `/api/v3/matches` | token + admin | 201 new, 200 replay, 400 invalid, 401, 403, 409 clash |
| DELETE | `/api/v3/matches/:id` | token + admin | 200, 400 bad id, 404 |
| GET | `/api/v3/reactions` | – | reactions not yet expired, newest first |
| POST | `/api/v3/reactions` | token | 201 new, 200 replay, 400 (not a Man Dan FC match, bad mood, > 140 chars), 401 |

## Run locally

```powershell
# API (terminal A)
cd Lab-06\Homework-3\server
copy .env.example .env          # Atlas URI with /lab06_hw3, Pusher, ADMIN_UIDS, service-account path
npm ci
npm run seed -- --reset         # 40 results: Man Dan FC 9th of 10, 4 defeats in a row
npm run dev                     # http://localhost:5002

# Client (terminal B)
cd Lab-06\Homework-3\client
copy .env.example .env.local    # VITE_API_BASE_URL=http://localhost:5002, Firebase, Pusher, Sentry DSN
npm ci
npm run dev                     # http://localhost:5173

# Checks
cd Lab-06\Homework-3\server; npm run typecheck; npm test; npm run verify:hw3
cd Lab-06\Homework-3\client; npm run typecheck; npm run lint; npm test; npm run e2e
```

## Deployment

| Part | Host | Settings |
|---|---|---|
| Client | Vercel (Hobby) | Root `Lab-06/Homework-3/client`, Vite preset, `VITE_*` variables from `client/.env.example` with `VITE_API_BASE_URL` = Render URL |
| API | Render (Free, Singapore) | Root `Lab-06/Homework-3/server`, build `npm ci`, start `npm start`, health check `/api/health`, `NODE_VERSION=24`, Secret File `firebase-service-account.json` at `/etc/secrets/`, `CLIENT_ORIGIN` = localhost + Vercel URL |
| Database | MongoDB Atlas M0 (Singapore) | database `lab06_hw3`, Network Access `0.0.0.0/0` (Render has no fixed IP; access is protected by the database user) |
| Auth | Firebase | Vercel domain added to Authorized domains |

## Observability (Sentry)

- `Sentry.init` runs before React renders; off when `VITE_SENTRY_DSN` is empty (CI, Playwright).
- `browserTracingIntegration()` traces page loads and fetches; `tracePropagationTargets` is only our API,
  and the API's CORS allowlist accepts the `sentry-trace` and `baggage` headers.
- LCP, INP and CLS come from `web-vitals` and are sent as `web_vital.*` distribution metrics tagged
  with the rating and the budget (LCP ≤ 2500 ms, INP ≤ 200 ms, CLS ≤ 0.1); browser tracing also attaches
  them to the page-load span.
- `Sentry.ErrorBoundary` shows a recovery screen; React 19 `onUncaughtError` / `onRecoverableError`
  report the rest, so a caught error is not reported twice.

## Results

| Check | Result |
|---|---|
| Server Vitest (streak edges, table order, 2nd-from-bottom, demo season) | 18/18 |
| Client Vitest (texts, ordinals, gap wording, live merge, expiry, schema) | 10/10 |
| Playwright E2E + axe (desktop + mobile) | 10/10, 0 WCAG 2.2 AA violations |
| `npm audit` server / client | 0 vulnerabilities |
| Lighthouse, live URL (Chrome DevTools) | Performance 94, Accessibility 100, Best Practices 100, SEO 100 |
| Sentry | unhandled test error captured with trace; pageload LCP 376 ms, CLS 0.1 |
| Live update | streak 4 → 0 after recording a 0–0 draw; reaction appeared in a second, signed-out window |

## Known limitations
- Render's free instance sleeps after 15 idle minutes; the first request then takes about a minute
  (the page shows an error and recovers on the next focus/refetch).
- CLS is 0.1 on the measured page load, exactly at the "good" limit: the table replaces the loading line
  when the data arrives.
- The league and its teams are fictional and seeded; results are entered by admins, not pulled from a
  real football data provider.
