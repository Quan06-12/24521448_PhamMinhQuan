# Lab 06 – Task Decomposition

How each exercise is split into tasks, files, commits and checks. Updated after each EX/HW is completed.

## Overview

| Part | Slides | Tasks | Commits | Status |
|---|---|---|---|---|
| EX0 (0.1, 0.2, Sprint 1) | 7, 8, 9, 23, 30 | 12 | 12 + docs | Completed |
| EX1 (1.1, 1.2, Sprint 2) | 10, 11, 12, 18, 19, 24, 25, 27, 30 | 12 | 11 + docs | Completed |
| EX2 (2.1, 2.2) | 13, 14, 26, 27 | 4 | 4 | Completed |
| EX3 (3.1, 3.2, Sprint 3) | 15, 16, 17, 27, 39 | 7 | 7 + docs | Completed |
| HW1 (Media Social Platform) | 19, 30 | 11 | 11 + docs + CI | Completed |
| HW2 (Web-Dev MCP Server & QA Agent) | 20, 26, 27, 29, 31 | 12 | 16 + docs + CI | Completed |
| HW3 (Man Dan FC Tracker, CI/CD & Observability) | 21, 32 | 12 | 13 + docs | Completed |

---

## EX0 — Exercises 0.1 + 0.2 + Sprint 1

### Goal
Rebuild the legacy Lab 6 frontend as a React 19 + TypeScript strict app: fix the keystroke auth storm,
make forms accessible, replace the broken feed code with native `FormData` and Pusher delta sync, and
ship the Sprint 1 social evidence feed shell.

### Legacy bugs → fix

| Legacy bug (slide) | Fix | File |
|---|---|---|
| `ReactDOM.render` (p.18) | `createRoot` + `StrictMode`, checked `#root` lookup | `src/main.tsx` |
| `useEffect([user, username])` re-subscribes auth per keystroke (p.5) | Subscribe once with `[]`, return `unsubscribe` | `src/hooks/useAuth.ts` |
| Firebase v8 namespaced SDK | Firebase v10+ modular imports | `src/lib/firebase.ts` |
| `<center>`, unlabelled `<Input>`, button `onClick` submit | `<dialog>`, `useId` + `htmlFor`, form `onSubmit` | `src/components/AuthDialog.tsx` |
| Node `form-data` + manual boundary in browser | Native `new FormData(form)` | `src/components/EvidenceUploadForm.tsx` |
| `postDat` typo ReferenceError (p.27) | Strict TypeScript: undefined names fail `tsc -b` | whole client |
| Missing `key` in feed `.map()` (p.23) | `key={post._id}` on the mapped `<li>` | `src/components/PostStream.tsx` |
| Clickable `<div className="post__option">`, `console.log` in JSX | `<button aria-pressed aria-label>` | `src/components/EvidencePostCard.tsx` |
| Full `/posts` refetch on every Pusher event | Zod-parsed delta merge deduped by `_id` + teardown | `src/hooks/useSocialFeed.ts` |

### Tasks

| # | Task | Files | Check | Commit |
|---|---|---|---|---|
| 1 | Scaffold Vite `react-ts` client, add `firebase`, `pusher-js`, `zod` | `client/*` | `npm run build` passes | `4523d53` |
| 2 | Turn on strict mode (template ships without it) and type `VITE_*` env | `tsconfig.app.json`, `src/vite-env.d.ts`, `.env.example` | build passes; `.env.local` ignored | `e210b3a` |
| 3 | Zod v4 schemas: Post, PostList, NewPost, Story, SignIn, SignUp | `src/types/post.ts`, `src/types/auth.ts` | build passes | `5d03d3f` |
| 4 | Firebase v10 modular client + `getIdToken()` helper | `src/lib/firebase.ts` | build passes | `9bf2178` |
| 5 | `useAuth`: one `onAuthStateChanged` subscription, sign in/up/out | `src/hooks/useAuth.ts` | build passes | `94c9ac9` |
| 6 | Accessible `<dialog>` auth form with Zod field errors | `src/components/AuthDialog.tsx` | build passes | `477ba2e` |
| 7 | `createRoot` mount, temp App, remove Vite boilerplate | `src/main.tsx`, `src/App.tsx`, `index.html` | sign-up / sign-in / sign-out work (report screenshots) | `2a2d1ae` |
| 8 | `useSocialFeed`: Zod-parsed initial fetch with AbortController, Pusher delta merge, teardown | `src/hooks/useSocialFeed.ts` | build passes | `69f964f` |
| 9 | Typed `StoriesStrip` + seed data | `src/components/StoriesStrip.tsx`, `src/data/stories.ts` | build passes | `16e4541` |
| 10 | `EvidencePostCard` (Like/Verify/Share buttons) + keyed `PostStream` | `src/components/EvidencePostCard.tsx`, `src/components/PostStream.tsx` | build passes | `c33f584` |
| 11 | `EvidenceUploadForm` shell: native FormData, 5 MB + MIME guard, preview | `src/components/EvidenceUploadForm.tsx` | build passes | `2826e69` |
| 12 | Sprint 1 layout + WCAG 2.2 AA global CSS | `src/App.tsx`, `src/styles/global.css` | desktop + 420 px, stories aria-pressed, preview, no key warnings (report screenshots) | `8c58eab` |

### Sprint 1 verification (slide 9)

| Criterion | Result |
|---|---|
| React 19 `createRoot` + typed `PostProps` / `StoryProps` | Pass |
| Like / Verify / Share are `<button>` with `aria-pressed` + `aria-label` | Pass |
| Delta hook prepends new posts and dedupes by `_id` | Pass – verified in EX1 (optimistic `addPost` + Pusher copy merged into one card) |
| Zero missing-key / React warnings in Console | Pass – remaining entries are API-offline, StrictMode WS teardown and the Grammarly extension |

### Evidence
Report screenshots ex0-01 … ex0-13 (auth dialog, validation, Firebase errors, signed-in state, Sprint 1 layout,
stories, upload preview, mobile view with Console).
---

## EX1 — Exercises 1.1 + 1.2 + Sprint 2

### Goal
Replace the GridFS / Heroku media path with signed direct uploads to Cloudinary, rebuild the API on
Express 5 + Mongoose 8 (TypeScript strict), guard every mutation with a Firebase ID token, and stream new
posts to the Sprint 1 feed as Pusher deltas.

### Legacy anti-patterns → fix

| Legacy (slides 10–12) | Fix | File |
|---|---|---|
| `gridfs-stream`, `multer-gridfs-storage`, bytes through Express | Browser → Cloudinary signed direct upload; Mongo stores the CDN URL only | `server/src/routes/media.ts`, `client/src/lib/api.ts` |
| Hard-coded `*.herokuapp.com` base URL | `VITE_API_BASE_URL` + `CLIENT_ORIGIN` allowlist from env | `client/src/lib/api.ts`, `server/src/app.ts` |
| Mongoose 5 flags, `(err, data)` callbacks | `await mongoose.connect(uri)`; async handlers, Express 5 error forwarding | `server/src/db.ts`, `server/src/middleware/errors.ts` |
| Unauthenticated upload/post routes | `verifyFirebaseToken` (Bearer, revocation check) → 401 | `server/src/middleware/auth.ts` |
| Trusting client MIME type | Zod (sign) + Multer `fileFilter` + magic-byte check (avatar) → 400 | `server/src/schemas/media.ts`, `server/src/middleware/magicBytes.ts` |
| Storage secrets near the frontend | Cloudinary secret only in `server/.env`, validated by Zod; bundle grep = 0 | `server/src/config/env.ts`, `server/src/lib/cloudinary.ts` |

### Tasks

| # | Task | Files | Check | Commit |
|---|---|---|---|---|
| 1 | Scaffold server: Express 5, Mongoose 8, Multer 2.5, TS strict, gitignore, env template | `server/package.json`, `tsconfig.json`, `.gitignore`, `.env.example` | health 200; `.env` + service account ignored | `6e1349c` |
| 2 | Zod env contract, fail fast, print names not values | `src/config/env.ts` | invalid `.env` → exit 1 with list | `bb64276` |
| 3 | Mongoose 8 connection + `Post` model with `{createdAt:-1}` and `{authorUid:1,createdAt:-1}` | `src/db.ts`, `src/models/Post.ts` | `[mongo] connected to "lab06"` | `1137597` |
| 4 | Modular firebase-admin + typed Bearer guard | `src/lib/firebaseAdmin.ts`, `src/middleware/auth.ts`, `src/types/express.d.ts` | missing/forged token → 401 | `945c711` |
| 5 | Express 5 app: CORS allowlist, 100 kB JSON, nosniff, 404 JSON, typed error handler | `src/app.ts`, `src/middleware/errors.ts`, `src/server.ts` | 404 JSON, 400 bad JSON, 413 large body | `5bba5f7` |
| 6 | `POST /api/v2/media/sign`: Zod MIME/size, signature bound to user folder + one-time id | `src/routes/media.ts`, `src/lib/cloudinary.ts`, `src/schemas/media.ts` | 401 / 400 / 200 | `5bba5f7` |
| 7 | `GET/POST /api/v2/posts`: lean feed, owner-only Cloudinary URL | `src/routes/posts.ts`, `src/schemas/post.ts` | foreign URL 400, own 201 | `9349fef` |
| 8 | `POST /api/v2/media/avatar`: Multer memory, limits, MIME filter, magic bytes, `upload_stream` | `src/middleware/magicBytes.ts`, `src/routes/media.ts` | exe-as-jpg / gif / 6 MB → 400 | `a39111f` |
| 9 | Resumable Change Stream → Pusher `posts`/`inserted` delta | `src/changeStream.ts`, `src/lib/pusher.ts` | second tab receives the post | `1321c7b` |
| 10 | Client API: sign → XHR direct upload with progress → create post; `res.ok` + Zod on every response | `client/src/lib/api.ts` | build passes | `dea72c1` |
| 11 | Form wired to pipeline: `<progress>`, aria-live status, cancel (AbortController), optimistic `addPost` | `client/src/components/EvidenceUploadForm.tsx`, `App.tsx`, `styles/global.css` | sign 200 → upload 200 → posts 201 (report ex1-06) | `1552968` |
| 12 | Automated Sprint 2 checklist | `server/scripts/verify-sprint2.ts` | 15/15 PASS | `6ec5944` |

### Sprint 2 verification (slide 19)

| Criterion | Result |
|---|---|
| Authorization protection: no / forged token → 401 | Pass (verify #1, #2) |
| Validation: wrong MIME or > 5 MB → 400 (sign and avatar) | Pass (verify #3, #4, #13, #14) |
| Magic bytes: `.exe` renamed to `.jpg` → 400 | Pass (verify #12) |
| Signed fields cannot be tampered with | Pass – Cloudinary 401 *Invalid Signature* (verify #6) |
| Zero bundle leaks: no storage secret in `client/dist` | Pass (grep = 0) |
| MongoDB stores metadata only (caption, CDN URL, uid, username, timestamps) | Pass (Atlas `lab06.posts`) |
| Real-time: new post appears in other tabs without reload | Pass (Pusher delta, deduped by `_id`) |

### Evidence
Report screenshots ex1-01 … ex1-08 (Mongo connected, sign 200 + progress, Cloudinary errors during setup,
end-to-end 201, two tabs, Media Library) and the `verify:sprint2` table.

---

## EX2 — Exercises 2.1 + 2.2

| # | Task | Files | Check | Commit |
|---|---|---|---|---|
| 1 | MCP server on SDK v2: `McpServer.registerTool` with Zod v4 input/output schemas, read-only annotations, `serveStdio`; path-bounded scans (`resolveInside`) | `mcp-audit-server/src/index.ts`, `src/audits.ts`, `src/cli.ts` | typecheck, 3 Vitest tests, `npm run audit` = 0 findings on `client/src` and `client/dist` | `9b7aca0` |
| 2 | Bounded agent: `ToolLoopAgent` + Gemini, MCP tools over stdio via `@ai-sdk/mcp`, `stopWhen: stepCountIs(6)`, mutating `applyPatch` with `needsApproval: true` (human y/N), patch limited to one exact match in `client/src` | `agent/src/index.ts`, `agent/src/applyPatch.ts` | typecheck; MCP client lists both tools and calls `audit_wcag_buttons` | `c315808` |
| 3 | Playwright MCP (headless, isolated, `--allowed-origins` = app origin) with a 5-tool read-only allowlist; agent factory split out for testing | `agent/src/qaAgent.ts`, `agent/src/index.ts` | `browser_evaluate` / `run_code_unsafe` / `file_upload` never reach the model | `50b7d8a` |
| 4 | Offline safety tests with `MockLanguageModelV4`: approval request pauses and file stays unchanged; loop stops at 6 steps; allowlist | `agent/src/__tests__/qaAgent.test.ts` | 3/3 pass, CI job `agent` | `50b7d8a`, `79e04a3` |

Tools:
- `check_env_leaks(dir)`: storage secret names, `VITE_*SECRET*`, private key blocks, credentialed Mongo/Cloudinary URLs.
- `audit_wcag_buttons(dir)`: clickable `div/span/li`, self-closing buttons without `aria-label`, `img` without `alt`, `<center>`, positive `tabIndex`.

## EX3 — Exercises 3.1 + 3.2 + Sprint 3

| # | Task | Files | Check | Commit |
|---|---|---|---|---|
| 1 | Vitest: `mergePost` dedupe, `checkFile`, `PostSchema` | `client/src/__tests__/feed.test.ts` | 8/8 pass | `ce6400e` |
| 2 | `AGENTS.md` (always / never / definition of done) + GitHub Actions: client lint → test → build → bundle-leak grep; server typecheck; MCP typecheck → test → audit | `AGENTS.md`, `.github/workflows/lab6-ci.yml` | Actions run | `4be9ebc` |
| 3 | 2026 skills self-assessment mapped to repo evidence | `SKILLS_2026.md` | – | `8b93cb7` |
| 4 | Fix `react-refresh/only-export-components` lint error found by the CI gate | `client/src/lib/uploadGuard.ts` | `npm run lint` clean | `4237d18` |
| 5 | Playwright + axe-core e2e on desktop and Pixel 7 against the production build, API and CDN mocked: post card + `aria-pressed`, no serious WCAG 2.2 AA issues (page and open dialog), skip link first Tab stop, stories `aria-live`, dialog labels/`aria-invalid`/Escape, upload locked when signed out | `e2e/playwright.config.ts`, `e2e/tests/feed.spec.ts` | 12/12 pass (report ex3-01) | `d4ecaa7` |
| 6 | CI jobs `e2e` (installs Chromium, uploads report on failure) and `agent` | `.github/workflows/lab6-ci.yml` | 5 jobs green | `33e58db`, `79e04a3` |
| 7 | Bundle split: Firebase / React / vendor chunks; app chunk ~16 kB, no chunk over 500 kB | `client/vite.config.ts` | build without size warning, e2e still 12/12 | `4c90517` |

---

## HW1 — #JusticeForHimassTanVuu Media Social Platform

### Goal
Turn the EX0/EX1 app into the HW1 deliverable: a server-backed incident Stories carousel, the slide 30
signing contract (`ttl`), and a guarded Verify Evidence mutation, without regressing any EX guarantee.

### Spec gaps closed

| Spec / contract (slide) | Gap in EX0/EX1 | Fix | Files |
|---|---|---|---|
| Incident Stories carousel (19) | Seed data, no carousel | `Story` model + TTL index, `/api/v2/stories`, Pusher delta, `StoriesCarousel` + `<dialog>` viewer | `server/src/models/Story.ts`, `routes/stories.ts`, `client/src/components/StoriesCarousel.tsx`, `hooks/useStories.ts` |
| Signed upload `ttl: 3600` (30) | Only `expiresAt` | `ttl` in the response; `purpose` folder per post / story | `server/src/routes/media.ts`, `lib/cloudinary.ts`, `schemas/media.ts` |
| Protect all mutations, Verify button (19, 30) | Verify was local state | `POST /posts/:id/verify`, idempotent set, 403 own post, live count | `server/src/routes/posts.ts`, `lib/serialize.ts`, `client/src/components/EvidencePostCard.tsx`, `App.tsx` |
| Upload experience (19) | Posts only | One form: feed post or 24 h story | `client/src/components/EvidenceUploadForm.tsx` |

### Tasks

| # | Task | Files | Check | Commit |
|---|---|---|---|---|
| 1 | Copy EX0/EX1 client + server into `Homework-1`, port 5001, own DB `lab06_hw1` | `server/package.json`, `.env.example`, `config/env.ts`, client env + API base | typecheck + build pass; no `.env` / service account staged | `cd948ee` |
| 2 | `purpose` (post/story) in the sign request, per-purpose folder, `ttl: 3600` | `schemas/media.ts`, `lib/cloudinary.ts`, `routes/media.ts`, `routes/posts.ts` | typecheck; sign without token 401 | `b031f54` |
| 3 | `verifiedBy` set on Post, shared serializer, optional token on GET, verify route | `models/Post.ts`, `lib/serialize.ts`, `schemas/post.ts`, `middleware/auth.ts`, `routes/posts.ts` | typecheck; verify without token 401 | `4566a37` |
| 4 | Story model with TTL index, GET (filters `expiresAt > now`) / guarded POST | `models/Story.ts`, `schemas/story.ts`, `routes/stories.ts`, `app.ts` | GET 200 `[]`, POST without token 401 | `14886f2` |
| 5 | Resumable Change Streams: post insert + verify count, story insert → `hw1-*` channels | `lib/pusher.ts`, `changeStream.ts`, `server.ts` | log "watching posts / stories" | `fd3824f` |
| 6 | Client Zod contracts + API for stories, verify, purpose, token-aware feed fetch | `types/post.ts`, `types/story.ts`, `lib/api.ts` | build, lint, 8/8 tests | `313917a` |
| 7 | Pure merge helpers; feed hook refetches on sign-in and merges `verified` deltas; `useStories` with minute clock | `lib/feedState.ts`, `hooks/useSocialFeed.ts`, `hooks/useStories.ts` | build, lint, tests | `950816f` |
| 8 | Stories carousel + `<dialog>` viewer; remove seed strip | `components/StoriesCarousel.tsx`, `styles/stories.css`, `lib/time.ts`, `App.tsx` | story realtime in 2 windows (hw1-01) | `cd900d0` |
| 9 | Form publishes post or story; Verify synced with optimistic update + rollback | `EvidenceUploadForm.tsx`, `EvidencePostCard.tsx`, `PostStream.tsx`, `App.tsx`, `styles/upload.css` | own-post / signed-out guards, cross-user count (hw1-02, hw1-03) | `ed4493c` |
| 10 | Vitest for reconcile, verify delta, optimistic patch, story order + expiry, time left | `client/src/__tests__/feedState.test.ts` | 15/15 | `3939b00` |
| 11 | `verify:hw1` contract script | `server/scripts/verify-hw1.ts`, `package.json`, `.env.example` | 20/20 PASS | `fbfcaa4` |

### Verification against the HW1 spec (slide 19)

| Criterion | Result |
|---|---|
| React 19 `createRoot`, TS strict, Zod on every input and payload | Pass (build `tsc -b`, Zod on REST + Pusher + forms) |
| Stories carousel, WCAG 2.2 AA cards (`<button>`, `aria-pressed`, stable `_id` keys) | Pass (Console has no React warnings; dialog focus trap + Escape) |
| Native `FormData` upload with progress + optimistic update | Pass (post and story) |
| Pusher delta sync with cleanup and dedupe | Pass (insert + verify deltas, `_id` dedupe, teardown on unmount) |
| Express 5 + Mongoose 8, `{ createdAt: -1 }`, `timestamps: true` | Pass (Post and Story) |
| `POST /api/v2/media/sign` with Cloudinary signed params, `ttl` 3600 | Pass (`verify:hw1` #6–#7) |
| All mutations need a Firebase token, 401 otherwise | Pass (`verify:hw1` #2–#4) |
| Zero GridFS / Heroku | Pass (grep = 0) |

---

## HW2 — Custom Web-Dev MCP Server & QA Agent

### Goal
A new package `Homework-2/mcp-dev-agent`: an MCP server v2 with the three tools of slides 20/31 and a
bounded ToolLoopAgent that scans the Homework 1 app for secrets, audits a local route for WCAG 2.2 AA and
proposes fixes that only run after a human approves the diff.

### Tasks

| # | Task | Files | Check | Commit |
|---|---|---|---|---|
| 1 | Package: TS strict, MCP v2 server on stdio (logs on stderr), config with scan/patch roots | `package.json`, `tsconfig.json`, `src/server.ts`, `src/mcpServer.ts`, `src/config.ts`, `src/lib/*` | typecheck | `2c99c65` |
| 2 | `scan_env_secrets`: Babel AST + regex, masked values + fingerprint, `.env` committed / not-ignored checks | `src/tools/scanEnvSecrets.ts`, `scripts/scan.ts` | `npm run scan` on HW1 | `2c99c65` |
| 3 | Reviewed public keys as `info` (fingerprint + reason) | `secret-allowlist.json`, `scanEnvSecrets.ts` | Firebase web key in `client/dist` = info, exit 0 (hw2-01) | `f19021f` |
| 4 | Broken page fixture (5 WCAG problems), disposable sandbox copy, 127.0.0.1-only static server | `fixtures/broken-page/*`, `scripts/sandbox.ts`, `scripts/serve.ts` | page opens on `127.0.0.1:5180` | `954896e` |
| 5 | `audit_wcag_route`: headless Chromium, `page.ariaSnapshot()` heading checks + axe-core WCAG tags, origin allowlist | `src/tools/auditWcagRoute.ts`, `scripts/audit-route.ts` | 5 violations; `example.com` refused (hw2-02) | `3c8fe9e` |
| 6 | `propose_a11y_patch`: one exact match, markup files only, inside `PATCH_ROOT`, unified diff | `src/tools/proposeA11yPatch.ts` | unit tests | `85e05aa` |
| 7 | ToolLoopAgent: `isStepCount(15)`, `toolApproval` user-approval, signed approvals, tool allowlist | `src/agent/devAgent.ts` | unit tests | `a1af11d` |
| 8 | Runner: MCP stdio client, diff on every approval prompt, budget left passed to each round | `src/agent/run.ts`, `src/agent/mcpClient.ts` | live run | `288121e`, `bac8192` |
| 9 | Tests: tools, stdio hygiene, annotations, approval pause/approve/reject/replay, 15-step cap | `src/__tests__/*.test.ts` | 26 → 27/27 | `7848d66`, `6d83565` |
| 10 | Fixes from live runs: Gemini model + safe error output, batching rules, serialized writes, browser-serialised tags, tool results across approval rounds | `run.ts`, `devAgent.ts`, `proposeA11yPatch.ts` | all approved → 0 violations (hw2-03…05); one rejected → 1 left (hw2-06) | `f1f3e82`, `13ecf37`, `a475cd5`, `7d3c210`, `0348368`, `2e77386` |
| 11 | Root `AGENTS.md`, HW2 README, Lab docs | `/AGENTS.md`, `Homework-2/README.md`, `AGENTS.md`, this file | – | docs commit |
| 12 | CI job `hw2`: Chromium install, typecheck, 27 tests, scan of HW1 sources | `.github/workflows/lab6-ci.yml` | Actions green | ci commit |

### Verification against the HW2 spec (slide 20)

| Criterion | Result |
|---|---|
| 3 typed MCP tools with Zod input/output schemas and `structuredContent` | Pass (`mcpServer.test.ts` lists exactly 3 tools) |
| `scan_env_secrets` read-only AST + regex | Pass (`readOnlyHint: true`; finds keys in code, not in comments) |
| `audit_wcag_route` via Playwright accessibility tree, WCAG 2.2 AA | Pass (5 fixture violations found in a real browser) |
| `propose_a11y_patch` mutating, unified diff, explicit approval | Pass (diff shown before `y/N`; rejected patch never written, hw2-06) |
| `stopWhen: isStepCount(15)` | Pass (test: loop stops at 15; runner never exceeds 15 across rounds) |
| `toolApproval: { propose_a11y_patch: 'user-approval' }` | Pass (approval request instead of execution; file unchanged until approved) |
| stdio logs only on stderr | Pass (test parses every stdout line as JSON-RPC) |
| AGENTS.md at repository root | Pass (`/AGENTS.md`) |

---

## HW3 — Man Dan FC Streak Tracker, CI/CD & Observability

### Goal
A live dashboard for the fictional Man Dan FC: consecutive losing streak, position and its change, gap to the
2nd-from-bottom place, league table, recent results and 24 h fan reaction stories; a `ci.yml` quality gate;
Sentry error tracking and Core Web Vitals; a live URL with Lighthouse Accessibility ≥ 95.

### Decisions (asked before building)
- Reuse the HW1 stack (Express 5 + MongoDB + Pusher + Firebase Auth) instead of a client-only mock, so "real-time" is real.
- Client on Vercel, API on Render, database on MongoDB Atlas M0 (all free without a card).
- A separate `.github/workflows/ci.yml` (the spec's file name), next to `lab6-ci.yml`.

### Tasks

| # | Task | Files | Check | Commit |
|---|---|---|---|---|
| 1 | Server scaffold: env schema (`ADMIN_UIDS`, CORS list), port 5002, database `lab06_hw3`, Mongoose 9 | `server/package.json`, `src/config/env.ts`, `src/app.ts`, `src/server.ts`, `src/middleware/*` | typecheck, `npm audit` 0, `/api/health` | `b2d37cf` |
| 2 | Pure league logic: streak (current/longest), table order, 2nd-from-bottom gap, position change | `src/lib/league.ts`, `__tests__/league.test.ts` | 15 Vitest tests | `3803617` |
| 3 | Models with idempotency keys and TTL; deterministic demo season | `src/models/*`, `scripts/season.ts`, `scripts/seed.ts` | seed: 9th of 10, 4 defeats; 3 tests | `d8abc85` |
| 4 | API v3: tracker, admin results (idempotent, 409 clash, delete), reactions; contract script | `src/routes/*`, `src/schemas/*`, `scripts/verify-hw3.ts` | `npm run verify:hw3` | `617956f` |
| 5 | Change Streams → Pusher (whole summary, debounced; reaction deltas) | `src/changeStream.ts`, `src/server.ts` | Pusher debug console; live page update | `dddf14b` |
| 6 | Client scaffold from HW1 (auth, styles, Sentry/Playwright deps) | `client/*` config, `firebase.ts`, `useAuth.ts`, `AuthDialog.tsx` | typecheck, lint | `5b1aa9e` |
| 7 | Data layer: Zod schemas, API client, shared Pusher socket, refetch on focus, text helpers | `types/tracker.ts`, `lib/api.ts`, `lib/realtime.ts`, `lib/trackerText.ts`, `hooks/*` | 10 Vitest tests | `2f27f32` |
| 8 | UI: streak hero, accessible table, recent results, reaction stories + form, admin panel | `App.tsx`, `components/*`, `styles/tracker.css` | manual run: 4 → 0 after a 0–0 draw | `91b0d38` |
| 9 | Sentry: init, browser tracing, LCP/INP/CLS, ErrorBoundary | `lib/observability.ts`, `main.tsx`, `CrashScreen.tsx` | Sentry issue + pageload trace | `e9ef845` |
| 10 | Playwright E2E + axe on the production build with a mocked API | `playwright.config.ts`, `e2e/*` | 10/10 (desktop + mobile) | `b6e06a6` |
| 11 | `ci.yml`: server and client jobs on push and pull_request | `.github/workflows/ci.yml` | GitHub Actions | `a05f523` |
| 12 | Fixes from live runs: Pusher socket in StrictMode, stale reactions error | `lib/realtime.ts`, `hooks/useReactions.ts` | console clean; error gone after refocus | `e11e8e7`, `3426371` |
| 13 | Deploy: Atlas, Render, Vercel, Firebase authorized domain; Lighthouse | dashboards (no code) | live URL, Lighthouse | – |
| 14 | Docs | `Homework-3/README.md`, this file, `COMMIT_HISTORY.md`, `AI_FAILURE_AUDIT.md`, `AGENTS.md`, READMEs | – | docs commit |

### Verification against the HW3 spec (slides 21, 32)

| Criterion | Result |
|---|---|
| Real-time consecutive losing-streak counter | Pass (Change Stream → Pusher; streak 4 → 0 after a recorded draw) |
| 2nd-from-bottom standings delta | Pass (gap, position and change since the last match; unit-tested) |
| Post-match fan reaction stories | Pass (24 h TTL; appeared live in a second, signed-out window) |
| `ci.yml`: tsc, ESLint, Vitest streak-edge tests, headless Playwright E2E on every PR | Pass (`on: push, pull_request`) |
| `@sentry/react` + `browserTracingIntegration()` + LCP, INP, CLS | Pass (issue with trace; LCP 376 ms, CLS 0.1 on a pageload) |
| Live URL | Pass (Vercel + Render + Atlas) |
| WCAG 2.2 AA, Lighthouse ≥ 95 | Pass (Accessibility 100 on the live URL; axe 0 violations) |
| Architecture README, `.env.example`, verified AI_FAILURE_AUDIT | Pass |

