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
| 13 | *(this commit)* | docs(lab6): add readme, rules, task decomposition, AI audit and commit history for EX0 |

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
| 12 | *(next)* | perf(lab6-ex3): split Firebase, React and vendor code into cached chunks |
| 13 | *(next)* | docs(lab6): final EX2/EX3 docs |

Note: the first five EX2/EX3 commits were made close to the deadline and are larger than the EX0/EX1 ones.
