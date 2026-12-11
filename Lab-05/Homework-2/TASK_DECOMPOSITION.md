# Homework 2 – Task Decomposition

## Setup
- [x] Copy Homework 1 into `Homework-2/`; database `lab05_hw2`, port 5002; add `zod@4` to client and server.
- [x] Local MongoDB single-node replica set `rs0` (Atlas unreachable from this network).

## Server
- [x] `lib/telemetry.js`: `telemetryReport` (frameDeltaMs, fpsStability, audioVideoInSync), `banTimelineReport`.
- [x] `GET /reels/:id/telemetry`, `GET /reels/:id/ban-timeline` with ObjectId guard.
- [x] `lib/rateLimit.js`: 100 req/min per IP on read routes, 429 + Retry-After.
- [x] `CommunityAppeal` model (status `draft`, server-attached evidence).
- [x] `lib/appealSchema.js` (strict Zod) + `lib/injectionGuard.js`; `POST /api/v2/appeals` (400/401/404/422/201), `GET /appeals/mine`.
- [x] `scripts/rate-limit-check.mjs`.

## Client
- [x] `agent/schemas.js`: Zod schemas → `inputSchema` via `z.toJSONSchema`.
- [x] `agent/webmcpRegistry.js`: 3 tools, registered once, unregistered on unmount, every call logged.
- [x] `draftCommunityAppeal`: Zod → sanitize → injection guard → sign-in check → consent → POST.
- [x] `AgentPanel`: tool list with read-only / needs-consent badges, activity log (`aria-live`), my drafts.
- [x] `public/llms.txt` (ASCII), `public/robots.txt`.

## Verification
- [x] Lint 0; rate limit PASS (100/10).
- [x] Read tools on NOMINAL and DESYNC reels.
- [x] Rejections: bad id, `verifiedData`, prompt injection.
- [x] Consent Cancel (no request) and OK (201 + draft in panel).