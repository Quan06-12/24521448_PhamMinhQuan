# Lab 06 atomic commit history

## Exercise 0 (0.1, 0.2, Sprint 1)

| # | Commit | Change |
| --- | --- | --- |
| 1 | `4523d53` | chore(lab6-ex0): scaffold React 19 + TypeScript strict client with Vite |
| 2 | `e210b3a` | feat(lab6-ex0): enable TypeScript strict mode and type VITE_* client env |
| 3 | `5d03d3f` | feat(lab6-ex0): add Zod v4 schemas for posts, stories and auth payloads |
| 4 | `9bf2178` | feat(lab6-ex0): add Firebase v10 modular auth client with typed env |
| 5 | `94c9ac9` | fix(lab6-ex0): subscribe onAuthStateChanged once to stop keystroke auth storm |
| 6 | `477ba2e` | feat(lab6-ex0): add accessible native dialog auth form with useId labels and Zod |
| 7 | `2a2d1ae` | feat(lab6-ex0): mount app with React 19 createRoot and remove Vite boilerplate |
| 8 | `69f964f` | feat(lab6-ex0): add useSocialFeed with Zod-parsed Pusher delta merge and teardown |
| 9 | `16e4541` | feat(lab6-ex0): add typed StoriesStrip with accessible story buttons and seed data |
| 10 | `c33f584` | feat(lab6-ex0): add EvidencePostCard with aria-pressed actions and keyed PostStream |
| 11 | `2826e69` | feat(lab6-ex0): add EvidenceUploadForm shell with native FormData and 5MB MIME guard |
| 12 | `8c58eab` | feat(lab6-ex0): compose Sprint 1 feed layout with WCAG 2.2 AA global styles |
| 13 | `7935649` | docs(lab6): add readme, rules, task decomposition, AI audit and commit history for EX0 |

Notes:
- Commit 1's message says "TypeScript strict", but the current Vite template no longer enables `strict`;
  it was actually turned on in commit 2 (see AUD-01). History was not rewritten.
- The build check for commit 3 was first run from the repo root by mistake (AUD-03) and re-run inside
  `Exercises/client` afterwards; it passed.
## Exercise 1 (1.1, 1.2, Sprint 2)

| # | Commit | Change |
| --- | --- | --- |
| 1 | `6e1349c` | chore(lab6-ex1): scaffold Express 5 + TypeScript strict server with Mongoose 8 and Multer 2.5 |
| 2 | `bb64276` | feat(lab6-ex1): validate server env with Zod and fail fast without leaking values |
| 3 | `1137597` | feat(lab6-ex1): connect Mongoose 8 without legacy flags and add indexed Post model |
| 4 | `945c711` | feat(lab6-ex1): add modular firebase-admin and typed Bearer token guard returning 401 |
| 5–6 | `5bba5f7` | feat(lab6-ex1): add token-guarded Cloudinary signing route with Zod MIME and 5MB limits |
| 7 | `9349fef` | feat(lab6-ex1): add lean posts feed and token-guarded create that only accepts own Cloudinary URLs |
| 8 | `a39111f` | feat(lab6-ex1): add Multer 2.5 avatar upload with size limits, MIME filter and magic-byte check |
| 9 | `1321c7b` | feat(lab6-ex1): broadcast new posts as Pusher deltas from a resumable Change Stream |
| 10 | `dea72c1` | feat(lab6-ex1): add client media API with signed direct Cloudinary upload and XHR progress |
| 11 | `1552968` | feat(lab6-ex1): wire evidence form to signed upload pipeline with progress, cancel and optimistic merge |
| 12 | `6ec5944` | test(lab6-ex1): add Sprint 2 verification script for 401/400 guards, tampering and magic bytes |
| 13 | `9bcc547` | docs(lab6): record EX1 tasks, commits, slide drift and AI audit entries |

Notes:
- The planned commit 5 (Express 5 app, CORS allowlist, error handler: `app.ts`, `middleware/errors.ts`,
  final `server.ts`) was staged together with the signing route and landed in `5bba5f7`.
- Commit 10 first created `api.ts` under `server/src/lib/` by mistake; it was moved to `client/src/lib/`
  with `git mv` and the unpushed commit was amended (`dea72c1`).

## Exercise 2 (2.1, 2.2) and Exercise 3 (3.1, 3.2, Sprint 3)

| # | Commit | Change |
| --- | --- | --- |
| 1 | `9b7aca0` | feat(lab6-ex2): add MCP v2 audit server with check_env_leaks and audit_wcag_buttons tools |
| 2 | `c315808` | feat(lab6-ex2): add bounded ToolLoopAgent with MCP tools, stopWhen and approval-gated applyPatch |
| 3 | `ce6400e` | test(lab6-ex3): add Vitest for delta merge, upload guard and Post schema |
| 4 | `4be9ebc` | ci(lab6-ex3): add AGENTS.md and GitHub Actions gates for client, server and MCP server |
| 5 | `8b93cb7` | docs(lab6-ex3): add 2026 web developer skills self-assessment |
| 6 | `4237d18` | fix(lab6-ex3): move upload guard out of the component file for react-refresh lint |
| 7 | `38b41e4` | docs(lab6): record EX2/EX3 status, commits and audit entries |
| 8 | `d4ecaa7` | test(lab6-ex3): add Playwright + axe-core e2e suite for feed, dialog and keyboard flow |
| 9 | `33e58db` | ci(lab6-ex3): run Playwright + axe e2e job on desktop and mobile in GitHub Actions |
| 10 | `50b7d8a` | feat(lab6-ex2): add read-only Playwright MCP tools and offline tests for approval gate and stopWhen |
| 11 | `79e04a3` | ci(lab6-ex2): run agent typecheck and safety tests in GitHub Actions |
| 12 | `4c90517` | perf(lab6-ex3): split Firebase, React and vendor code into cached chunks |
| 13 | `bd59f6b` | docs(lab6): final EX2/EX3 docs with e2e, Playwright MCP and bundle split |

Note: the first five EX2/EX3 commits were made close to the deadline and are larger than the EX0/EX1 ones.


## Homework 1 (Media Social Platform)

| # | Commit | Change |
| --- | --- | --- |
| 1 | `cd948ee` | chore(lab6-hw1): scaffold Homework-1 from EX0/EX1 client and server on port 5001 |
| 2 | `b031f54` | feat(lab6-hw1): sign uploads per purpose (post/story) and return 1-hour ttl |
| 3 | `4566a37` | feat(lab6-hw1): add idempotent token-guarded verify endpoint with per-user verifiedBy set |
| 4 | `14886f2` | feat(lab6-hw1): add 24h incident stories with TTL index and token-guarded create |
| 5 | `fd3824f` | feat(lab6-hw1): stream post inserts, verify counts and new stories as Pusher deltas |
| 6 | `313917a` | feat(lab6-hw1): add client contracts and API for stories, verify and signed upload purpose |
| 7 | `950816f` | feat(lab6-hw1): add pure feed state helpers, verify-count deltas and useStories with client expiry |
| 8 | `cd900d0` | feat(lab6-hw1): replace seed strip with server-backed stories carousel and native dialog viewer |
| 9 | `ed4493c` | feat(lab6-hw1): publish posts or 24h stories from one form and sync Verify with optimistic rollback |
| 10 | `3939b00` | test(lab6-hw1): cover feed reconcile, verify deltas, optimistic patch and story expiry |
| 11 | `fbfcaa4` | test(lab6-hw1): add verify:hw1 script for ttl, story TTL, cross-purpose URLs and idempotent verify |
| 12 | `afb212e` | docs(lab6-hw1): add Homework 1 readme and record tasks, commits, slide drift and audit entries |
| 13 | `09850cf` | ci(lab6-hw1): run Homework 1 client and server gates in GitHub Actions |

Notes:
- Between commits 5 and 7 the server published on `hw1-posts` while the client still listened on `posts`,
  so HW1 real-time was off for those two commits by design (each commit still built and typechecked).
- The server ran on port 5000 during the checks of commits 2–5 because `server/.env` still had `PORT=5000`
  (`.env` is not committed); the `curl` checks were re-run on 5001 afterwards and `verify:hw1` covers them.
## Homework 2 (Custom Web-Dev MCP Server & QA Agent)

| # | Commit | Change |
| --- | --- | --- |
| 1–2 | `2c99c65` | feat(lab6-hw2): scaffold MCP dev-agent package and add scan_env_secrets tool with Babel AST, masked output and .env git checks |
| 3 | `f19021f` | fix(lab6-hw2): allow-list reviewed public keys by SHA-256 fingerprint instead of failing on Firebase web key |
| 4 | `954896e` | feat(lab6-hw2): add broken-page fixture with sandbox copy and 127.0.0.1-only static server |
| 5 | `3c8fe9e` | feat(lab6-hw2): add audit_wcag_route with Playwright ariaSnapshot, axe-core WCAG 2.2 AA and origin allowlist |
| 6 | `85e05aa` | feat(lab6-hw2): add approval-only propose_a11y_patch tool with bounded exact-match edit and unified diff |
| 7 | `a1af11d` | feat(lab6-hw2): add ToolLoopAgent with isStepCount(15), user-approval gate and HMAC-signed approvals |
| 8 | `288121e` | feat(lab6-hw2): add agent runner with per-run step budget and diff preview on every approval prompt |
| 9 | `7848d66` | test(lab6-hw2): cover secret scan masking/allowlist/.env checks, bounded patch edits and real-browser WCAG audit |
| 10 | `6d83565` | test(lab6-hw2): prove stdio hygiene, tool annotations, approval pause/resume, signed approvals and 15-step cap |
| 11 | `bac8192` | fix(lab6-hw2): add missing MCP stdio client used by the agent runner and tests |
| 12 | `f1f3e82` | fix(lab6-hw2): default to gemini-3.5-flash-lite and print only status + message on model errors |
| 13 | `13ecf37` | fix(lab6-hw2): default to gemini-3.5-flash-lite and print only status + message on model errors |
| 14 | `a475cd5` | fix(lab6-hw2): make the agent batch patch proposals and skip repeated scans after an approval pause |
| 15 | `7d3c210` | fix(lab6-hw2): serialize approved patch writes to stop lost updates and hint exact source lines on no match |
| 16 | `0348368` | fix(lab6-hw2): match browser-serialised void/self-closing tags, allow one corrected retry and log refused find text |
| 17 | `2e77386` | fix(lab6-hw2): keep approved tool results across approval rounds (responseMessages) + regression test |
| 18 | `c33c03c` | docs(lab6-hw2): add Homework 2 readme, root AGENTS.md and record tasks, commits, slide drift and audit entries |
| 19 | `9c371b2` | ci(lab6-hw2): run Homework 2 typecheck, tests and secret scan in GitHub Actions |

Notes:
- Planned commits 1 (scaffold) and 2 (`scan_env_secrets`) were run from `Homework-2` instead of
  `Homework-2/mcp-dev-agent`; both changes landed in one commit, which was amended with a message that
  covers both (`1ef5d1d` → `2c99c65`, before any push).
- Commits 8–10 import `src/agent/mcpClient.ts`, but that file was not on disk when they were made (the
  paste had not been saved), so `npm run agent` and the MCP tests could not run until commit 11 added it.
- Commits 12 and 13 have the same message: the model/error-output fix was committed in two parts.
  History was not rewritten.
- Commit 17 was first made with scope `hw2` and amended to `lab6-hw2` before pushing (`e6bfc10` → `2e77386`).
- Commits 14–17 were found by the live agent runs, not by the unit tests; each one adds a test for the case
  (batching rules are instructions, so they were checked in the next live run instead).

## Homework 3 (Man Dan FC Streak Tracker, CI/CD & Observability)

| # | Commit | Change |
| --- | --- | --- |
| 1 | `b2d37cf` | chore(lab6-hw3): scaffold Homework-3 server on port 5002 with lab06_hw3, admin uids and Mongoose 9 (patched MongoDB driver) |
| 2 | `3803617` | feat(lab6-hw3): add pure league logic for losing streak, standings and 2nd-from-bottom gap with streak-edge tests |
| 3 | `d8abc85` | feat(lab6-hw3): add Match and Reaction models with idempotency keys and TTL plus deterministic demo season seed |
| 4 | `617956f` | feat(lab6-hw3): add v3 tracker, admin result and fan reaction routes with idempotent writes and verify script |
| 5 | `dddf14b` | feat(lab6-hw3): push rebuilt tracker summary and reaction deltas from Change Streams over Pusher |
| 6 | `5b1aa9e` | chore(lab6-hw3): scaffold tracker client from HW1 with Firebase auth, Sentry and Playwright dependencies |
| 7 | `2f27f32` | feat(lab6-hw3): add Zod-validated tracker data layer with shared Pusher connection, refetch on focus and text helpers |
| 8 | `91b0d38` | feat(lab6-hw3): add live streak hero, accessible league table, recent results, fan reaction stories and admin result panel |
| 9 | `e9ef845` | feat(lab6-hw3): add Sentry error tracking, browser tracing and Core Web Vitals reporting with an error boundary |
| 10 | `b6e06a6` | test(lab6-hw3): add Playwright E2E for streak edges, live refetch, expiring reactions, API failure and axe WCAG 2.2 AA |
| 11 | `a05f523` | ci(lab6-hw3): add ci.yml running server streak tests and client typecheck, lint, Vitest and Playwright E2E |
| 12 | `e11e8e7` | fix(lab6-hw3): defer closing the shared Pusher socket so StrictMode remounts reuse it instead of aborting the handshake |
| 13 | `3426371` | fix(lab6-hw3): reload fan reactions on focus and reconnect so a failed first load does not leave a stale error |
| 14 | *(this commit)* | docs(lab6-hw3): add Homework 3 readme and record tasks, commits, slide drift and audit entries |

Notes:
- Commit 1 was first prepared with Mongoose 8; `npm ci` reported 2 critical advisories in the MongoDB driver, so
  Mongoose 9 went into the same commit before it was made (AUD-18).
- Commit 3 was made while `npm run seed` failed with `OutOfDiskSpace` on the local MongoDB (disk C: had 0.24 GB
  free); the code was unchanged, the seed ran after space was freed (operational issue, section 5).
- Commit 4 also changes `scripts/seed.ts` (committed in 3) to print one line instead of the driver's error object.
- Commits 12 and 13 fix bugs found in the live runs, not by the tests (AUD-21, AUD-22).
- Deployment is configuration on Vercel, Render and Atlas, so it has no commit; settings are in `Homework-3/README.md`.
