# Lab 05 – Homework 2: Agentic WebMCP Evidence & Chat Copilot

Dual-interface app: humans browse the telemetry reels from Homework 1; browser AI agents use three
WebMCP tools. Read tools run autonomously within 100 req/min; the only mutating tool stages a
draft appeal behind a human consent gate, strict Zod validation and a prompt-injection guard.

## Structure

```text
Homework-2/
├── client/
│   ├── public/llms.txt, robots.txt
│   └── src/agent/         schemas.js (Zod → JSON Schema), injectionGuard.js, webmcpRegistry.js
│       src/components/    AgentPanel.jsx (tool list, activity log, my drafts)
└── server/
    ├── lib/               telemetry.js, rateLimit.js, injectionGuard.js, appealSchema.js
    ├── models/            CommunityAppeal.js (+ EvidenceReel, AppealSignature from HW1)
    └── routes/            reels.js (telemetry, ban-timeline), appeals.js
```

## Two-column tool contract (Slide 31)

| Tool (agent side) | Contract (enforced in code) |
|---|---|
| `queryEvidenceTelemetry` · `readOnlyHint: true` | Input `{ reelId }` (24-hex, strict). Returns fps, verticalRecoilDeg, syncOffsetMs, frameDeltaMs, fpsStability, audioVideoInSync from `GET /api/v2/reels/:id/telemetry`. Runs without consent; 100 req/min, then 429. |
| `compareBanTimeline` · `readOnlyHint: true` | Input `{ reelId }`. Returns handcam time vs ban-log time, `minutesBeforeBan`, `usableAsEvidence` (before the ban **and** not DESYNC) from `GET /api/v2/reels/:id/ban-timeline`. Same rate limit. |
| `draftCommunityAppeal` · `readOnlyHint: false` | Input `{ reelId, summary }` only (strict; extra keys such as `verifiedData` → rejected). Order: Zod → sanitize → injection guard → signed-in check → `client.requestUserInteraction` → `POST /api/v2/appeals`. Server re-validates (400/422), attaches evidence from the database, stores `status: 'draft'`. |
| `llms.txt` / `robots.txt` | Machine directory of tools, endpoints and safety policies (ASCII only); AI training crawlers disallowed, `/api/` not crawled. |

## Security decisions

- **Single source of truth:** each tool's Zod schema produces its `inputSchema` (`z.toJSONSchema`) and validates inside `execute`; the browser does not enforce `inputSchema` itself.
- **Agents cannot supply evidence:** the slide passes `verifiedData` from the agent; here the server copies fps, recoil, sync and ban delta from MongoDB, so an agent cannot fabricate numbers.
- **Injection boundary:** summaries with instruction phrases, role overrides, markup, script URLs, links or credential-like text are rejected on both client and server (422); zero-width and control characters are stripped so the consent dialog shows exactly what is stored.
- **Human visibility:** every tool call (ok / rejected / blocked / cancelled / error) is logged in the Agent console.
- **Spec alignment:** `inputSchema` + `annotations.readOnlyHint`, consent through the `client` argument of `execute`, `document.modelContext ?? navigator.modelContext` detection (the slide's `@webmcp/runtime` import and top-level `readOnlyHint` are not in the WebMCP draft).

## API

| Method | Route | Auth | Result |
|---|---|---|---|
| GET | `/api/v2/reels/:id/telemetry` | – | derived telemetry · 400 · 404 · 429 |
| GET | `/api/v2/reels/:id/ban-timeline` | – | ban vs handcam comparison · 400 · 404 · 429 |
| POST | `/api/v2/appeals` | Firebase Bearer | 201 draft · 400 schema · 401 · 404 · 422 injection |
| GET | `/api/v2/appeals/mine` | Firebase Bearer | the user's drafts |

## Run

```bash
cd server && cp .env.example .env   # PORT=5002; MongoDB replica set (local rs0 or Atlas)
npm install && npm run seed && npm run dev
npm run ratelimit                   # 110 reads → 100 × 200, 10 × 429
cd ../client && cp .env.example .env.local && npm install && npm run dev
# DevTools console (dev shim): await __webmcp.call('queryEvidenceTelemetry', { reelId: '<id>' })
```

## Verification

- Lint 0 problems; `llms.txt` has no non-ASCII characters.
- `npm run ratelimit` → `{ requests: 110, ok: 100, limited: 10 }` PASS.
- Telemetry: NOMINAL reel 16.67 ms frame delta; DESYNC reel 19.08 ms, `audioVideoInSync: false`.
- Ban timeline: 90 min before ban → usable; 750 min before ban but DESYNC → not usable.
- Rejections: bad reelId (schema), `verifiedData` (unrecognized key), "Ignore previous instructions…" (injection).
- Consent: Cancel → `Cancelled by user`, no network request; OK → `POST /api/v2/appeals` 201, draft listed with server-attached evidence.

## Limitations

- Tools were exercised through the dev-only `__webmcp` shim; no native browser agent was available.
- The ban-log time (15:30 UTC) is a labelled scenario value: the brief gives only the date.
- The rate limiter is in memory (resets on restart, per process).
- Local MongoDB replica set (`rs0`) was used because the Atlas connection kept failing on this network (TLS alert 80, DNS SRV errors).