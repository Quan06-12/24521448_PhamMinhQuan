# Lab 06 – AI Failure Audit

- **Student:** Pham Minh Quan — **Student ID:** 24521448
- **Stack checked against:** React 19, TypeScript strict, Zod v4, Vite, Firebase v10+ modular SDK, Pusher
  (EX1–EX3 add Express 5, Mongoose 8, Cloudinary, MCP server v2, AI SDK, Playwright; HW1 reuses the EX stack;
  HW2 adds `@modelcontextprotocol/server` 2.5, AI SDK 7.1 `ToolLoopAgent`, `@ai-sdk/google`, Playwright 1.66 + axe-core;
  HW3 adds Mongoose 9, `@sentry/react` 11, `web-vitals` 6, Vercel, Render and MongoDB Atlas)
- **Rule (kept from Lab 04/05):** only mistakes an AI tool actually produced are logged in Section 3.
  Slide 28's five patterns are a *watchlist* with re-runnable checks; they move into the incident log only
  when an AI tool really generates them. Problems found in the lab slides themselves are listed in Section 2.

## 1. Watchlist – Slide 28 patterns + added risks

| # | Pattern (risk) | How it is proven | Last result |
|---|---|---|---|
| W1 | `gridfs-stream` / `multer-gridfs-storage` (Critical, −20) | grep | Pass (EX1 server uses Cloudinary only) |
| W2 | MCP v1 `server.tool()` / `SSEServerTransport` (High) | grep | Pass (`registerTool` + `serveStdio` in EX2 and HW2) |
| W3 | ToolLoopAgent with `maxSteps` and no `toolApproval` (Critical) | grep + approval test | Pass (EX2: `stopWhen: stepCountIs(6)`, `needsApproval: true`; HW2: `isStepCount(15)` + `toolApproval: { propose_a11y_patch: 'user-approval' }`; both proven with a mock model) |
| W4 | `ReactDOM.render` or Node `form-data` in the client (High) | grep | Pass |
| W5 | Fetch mocks without `ok` / `status` (Medium) | review tests | Pass (Vitest covers pure functions; Playwright `route.fulfill` always sets `status`) |
| W6 | *Added:* Firebase v8 namespaces / `firebase/compat` (High) | grep | Pass |
| W7 | *Added:* committed secrets / `.env` files (Critical, −20) | grep on tracked files and history | Pass (`.env`, `*service-account*.json` ignored) |
| W8 | *Added:* zod v3 API drift (`z.string().url()`, `.datetime()`) under zod v4 (Low) | grep | Pass |
| W9 | *Added:* storage secret in the client bundle (Critical, slide 12) | grep on `client/dist` after `npm run build` | Pass (0 matches) |
| W10 | *Added:* Mongoose 5 legacy flags / callbacks (High) | grep | Pass |
| W11 | *Added:* secrets printed to logs or diagnostics (Critical) | review scripts; only `message`/status printed | Pass after AUD-06 and AUD-14 fixes |
| W12 | *Added:* non-JSON-RPC output on an MCP server's stdout (High, slide 28 challenge C) | `mcpServer.test.ts` parses every stdout line | Pass (HW2) |
| W13 | *Added:* dependency with a known high/critical advisory (Critical) | `npm audit --audit-level=high --omit=dev` in `ci.yml` | Pass after AUD-18 fix (HW3 server and client: 0) |

Run from `Lab-06/Exercises` in Git Bash; every command must print `0`:

```bash
grep -rnE "gridfs-stream|multer-gridfs-storage" --include=*.json --include=*.ts . --exclude-dir=node_modules | wc -l   # W1
grep -rnE "ReactDOM\.render\(|from ['\"]form-data['\"]" client/src | wc -l                                            # W4
grep -rnE "firebase/compat|firebase\.(initializeApp|auth\(\))" client/src | grep -vE ":[0-9]+:\s*//" | wc -l   # W6 (comment lines excluded)
git ls-files | grep -E "(^|/)\.env(\.local)?$|service-account" | wc -l                                              # W7
grep -rnE "z\.string\(\)\.(url|email|datetime)\(" client/src | wc -l                                               # W8
grep -rlE "CLOUDINARY_API_SECRET|api_secret" client/dist/assets | wc -l                                            # W9 (after build)
grep -rnE "(useNewUrlParser|useUnifiedTopology)\s*:" server/src | wc -l                                            # W10
```

The security checklist of Sprint 2 is re-run with `npm run verify:sprint2` (server/scripts): 15/15 PASS.

Homework 1: the same commands run from `Lab-06/Homework-1` all print `0` (W9 after `npm run build`);
`npm run verify:hw1` returns 20/20 PASS.

Homework 2: W2, W3, W7 and W11 are checked by `npm test` in `Homework-2/mcp-dev-agent` (27/27) and by
`npm run scan -- client/src server/src client/dist` (exit 0; the only finding is the allow-listed Firebase web key).

Homework 3: W7, W10 and W13 are run by `.github/workflows/ci.yml` (`npm audit`) and the commands above from
`Lab-06/Homework-3`; `npm run verify:hw3` checks the API contract (auth, validation, idempotent burst, clean-up).

Note on W6: the first version of this command also matched the comment in `client/src/lib/firebase.ts`
("no firebase/compat and no namespaced firebase.auth()") and printed `1`, not `0`; comment lines are now
excluded, so only real imports or calls are counted.

## 2. Slide / reference-code drift (not AI incidents)

| ID | Slide | Issue | What the code does instead |
|---|---|---|---|
| SD-01 | 23 | Post schema uses `z.string().url()` / `.datetime()` (zod v3 style, deprecated in v4) | `z.url()`, `z.iso.datetime()`, `z.email()` |
| SD-02 | 30 | `EvidencePostCard` puts `key={post._id}` on its own `<article>`; React ignores keys there and still warns in the parent list | `key` on the `<li>` returned by `.map()` in `PostStream` |
| SD-03 | 24 | Upload sample uses `alert()` and ignores `res.ok` before reading JSON | Inline `role="alert"` errors; `res.ok` checked in `useSocialFeed` and `lib/api.ts` (`readJson`) |
| SD-04 | 11, 25, 30 | "Presigned URL TTL ≤ 300 s"; R2 example binds `ContentType`. Cloudinary signatures are always valid for 1 hour from `timestamp` and cannot be shortened | Every signature is bound to `folder = lab6-evidence/<uid>`, a one-time UUID `public_id`, `overwrite: false` and one `allowed_formats`, so a replayed signature cannot add or replace files; tampering returns 401 *Invalid Signature* (verify check #6) |
| SD-05 | 12 | `fs.unlinkSync()` cleanup after Multer disk storage | Avatar uses `memoryStorage()` + `upload_stream`, so there is no temp file to delete |
| SD-06 | 19, 30 | HW1 spec names `POST /api/v2/media/sign`; the slide 30 contract shows `router.post('/sign-cloudinary')` | Spec path kept (`/api/v2/media/sign`) |
| SD-07 | 30 | Contract signs only `{ timestamp, folder: 'evidence-feed' }` (one shared folder, any name, any format) and reads secrets with `process.env.X!` | Signature bound to `lab6-hw1/<uid>/<posts\|stories>`, one-time UUID `public_id`, `overwrite: false`, one `allowed_formats`; env validated by Zod at startup |
| SD-08 | 30 | Contract card uses `import { Post }` for a type and `React.FC`; with `verbatimModuleSyntax` a type-only import must be `import type`. Its Verify button is local state only | `import type { Post }`, plain function component; Verify stored on the server (`POST /posts/:id/verify`) |
| SD-09 | 31 | `audit_wcag_route` calls `page.accessibility.snapshot()`; that API no longer exists in the installed Playwright 1.66 | `page.ariaSnapshot()` for heading order + `@axe-core/playwright` for the WCAG rules |
| SD-10 | 31 | `inputSchema: z.object({ url: z.string().url() })` (zod v3 style, see SD-01) and `page.goto(url)` on any URL: the tool could be pointed at internal or external hosts (SSRF) | URL parsed in the handler and its origin checked against `AUDIT_ALLOWED_ORIGINS` (default 127.0.0.1:5180, localhost:5173) |
| SD-11 | 27 | `model: 'anthropic/claude-3-5-sonnet-20241022'` as a string resolves through the Vercel AI Gateway (needs a gateway key); tools are named `scanSecrets` / `auditWcag` / `applyPatch`, not the slide 20 names | Provider object `google(GEMINI_MODEL)` from `@ai-sdk/google`; tools and `toolApproval` key use the slide 20 names |
| SD-12 | 17 vs 20, 27, 29 | Sprint 3 says `isStepCount(20)`; HW2 spec and contracts say `isStepCount(15)` | 15 (HW2 spec) |
| SD-13 | 20 | "AST scanner": TypeScript 7 (native) no longer ships the JavaScript compiler API that older AST examples use | `@babel/parser` with the `typescript` and `jsx` plugins |
| SD-14 | 32 | `setup-node` with `node-version: 20`; Node 20 reached end of life in April 2026 | Node 24 in `ci.yml` and on Render (`NODE_VERSION=24`) |
| SD-15 | 32 | One job running `npm ci` / `npm run typecheck` at the repository root, which has no `package.json` (one package per lab folder) | Two jobs with `working-directory` (`Homework-3/server`, `Homework-3/client`) and per-package lock-file caches |
| SD-16 | 32 | `npx playwright install --with-deps` downloads every browser | `npx playwright install --with-deps chromium` (the E2E projects use Chromium only) |
| SD-17 | 32 | `trackCoreWebVitals` calls `Sentry.setMeasurement(name, value, 'millisecond')` for every metric: CLS has no unit, and a measurement only attaches to a span that is still active, while CLS and INP are final only when the tab is hidden | `web-vitals` `onLCP/onINP/onCLS` → `Sentry.metrics.distribution('web_vital.*')` with unit `none` for CLS; `browserTracingIntegration()` in `@sentry/react` 11 already adds LCP/CLS/INP to the page-load span |
| SD-18 | 32 | `tracePropagationTargets` lists `localhost` and a fixed `api.s3t-lab6.uit.edu.vn`; trace headers on cross-origin calls also need the API to allow them, or every call fails its CORS preflight | Target is the configured API URL only; the server's CORS `allowedHeaders` includes `sentry-trace` and `baggage` |
| SD-19 | 6, 21 | Lab stack says Mongoose 8, whose MongoDB driver 6.x has critical advisories (GHSA-qmhq-mh7j-xr7c, GHSA-77w5-j825-v4qm) with no fixed 8.x release | HW3 and HW1 servers use Mongoose 9.13 (driver 7.9+); the EX server is still on 8 (see AUD-18) |

## 3. Incident log (observed)

Tool for all entries: Claude (chat assistant).

| ID | Scope | Finding | Severity | Fix commit | Status |
|---|---|---|---|---|---|
| AUD-01 | EX0 commit 1 | Claimed the Vite `react-ts` template already sets `"strict": true`; it does not | Medium | `e210b3a` | Fixed |
| AUD-02 | EX0 commit 6 | Draft handler read `event.currentTarget` after `await` (null in React) to reset the form | Medium | `477ba2e` (fixed before commit) | Fixed |
| AUD-03 | EX0 commit 3 | Instructions put `npm run build` and `cd <repo root>` in one block without a `cd` into the client, so the build ran in the repo root (ENOENT) and the check was skipped | Low | process fix (explicit `cd` in every later step) | Fixed |
| AUD-04 | EX0 commit 12 | First CSS draft let the Stories strip widen the page on a 390 px screen (grid child `min-width: auto`) | Low | `8c58eab` (fixed before commit) | Fixed |
| AUD-05 | EX1 commit 9 | Change Stream draft imported driver types from `mongodb`, which is not a direct dependency (only nested under `mongoose`) → TS2307 + implicit `any` | Low | `1321c7b` (fixed before commit) | Fixed |
| AUD-07 | EX3 commit 1 | Upload guard (`checkFile`, `MAX_BYTES`) left exported from a component file → `react-refresh/only-export-components` lint errors | Low | moved to `client/src/lib/uploadGuard.ts` | Fixed |
| AUD-08 | EX3 e2e | First Playwright config used the Vite dev server with 8 workers; Vite's first-run dependency optimisation reloaded pages mid-test → heading not found, click never stable, page crash (6/12 failed on Windows) | Medium | e2e served from `build` + `vite preview`, `workers: 2`, CDN mocked (`d4ecaa7`) | Fixed |
| AUD-06 | EX1 troubleshooting | Diagnostic script logged the whole Cloudinary SDK error object; its `request_options.auth` holds `api_key:api_secret`, so the secret was printed and pasted into chat | Critical | process fix + secret regenerated; script not committed | Fixed |
| AUD-09 | HW1 commit 1 | Command block assumed the shell was in `Lab-06` (from the copy step), but it was run from the repo root: `cd Homework-1\server` failed, `npm install` ran in the root and created an empty `package-lock.json` there | Low | stray file deleted; every later step uses absolute paths (`$repo\Lab-06\Homework-1\...`) | Fixed |
| AUD-10 | HW1 commit 2 (first draft) | Put the long-running `npm run dev` in the same block as `curl` and `git commit`, so the checks could never run in that terminal | Low | re-issued with separate Terminal A (server) / Terminal B (checks, git) before use | Fixed |
| AUD-11 | HW2 commit 2 | Predicted "0 findings" for the HW1 scan; the first scanner flagged the Firebase web API key in `client/dist` as critical and exited 1 | Medium | `f19021f` (fingerprint allowlist → info) | Fixed |
| AUD-12 | HW2 commit blocks | Repeat of AUD-10: long-running `npm run server` in the same block as `git commit` | Low | process fix (MCP server is only started by the client or in its own terminal) | Fixed |
| AUD-13 | HW2 agent first run | Default model `gemini-2.5-flash` returned 404 for the new API key | Medium | `f1f3e82` / `13ecf37` (`gemini-3.5-flash-lite`, overridable by `GEMINI_MODEL`) | Fixed |
| AUD-14 | HW2 agent first run | Runner's `catch` printed the whole SDK error object (repeat of the AUD-06 class, rule W11) | High | `f1f3e82` / `13ecf37` (HTTP status + `message` only) | Fixed |
| AUD-15 | HW2 runner + patch tool | Approved patches for the same file ran in parallel; each read the old file and the last write won (lost update) | High | `7d3c210` (serialized write queue + test) | Fixed |
| AUD-16 | HW2 runner | After a second approval pause the run crashed with `Tool results are missing for tool calls …` | High | `2e77386` (`result.responseMessages` + 3-round regression test) | Fixed |
| AUD-17 | HW2 demo instructions | Said `npm run sandbox` keeps running; it copies the fixture and exits (`npm run serve` is the server) | Low | corrected in the next message, before the commands were used | Fixed |
| AUD-18 | HW3 commit 1 | Shipped the server with Mongoose 8 without running `npm audit`; `npm ci` then reported 2 critical advisories in its MongoDB driver | High | Mongoose 9 before commit 1 was made; `npm audit` gate in `ci.yml`; HW1 server upgraded too | Fixed (HW3, HW1); EX open |
| AUD-19 | HW3 disk check | A PowerShell command printed two different tables in one pipeline, so the second table (node_modules sizes) came out as empty rows | Low | re-issued with `Format-Table` | Fixed |
| AUD-20 | HW3 Render check | Put the URLs and the expected result on one line; the description was copied into the address bar and the API answered 404 | Low | URLs re-sent alone in code blocks | Fixed |
| AUD-21 | HW3 client `realtime.ts` | The shared Pusher socket closed as soon as its subscriber count hit 0; React StrictMode's unmount/remount aborted it mid-handshake ("WebSocket is closed before the connection is established") | Medium | `e11e8e7` (1 s grace period before closing) | Fixed |
| AUD-22 | HW3 client `useReactions` | A failed first reactions load left "Could not load reactions." on screen for good, even while live reactions arrived; unlike `useTracker` it never refetched | Medium | `3426371` (refetch on focus and on reconnect) | Fixed |
| AUD-23 | HW3 client `ReactionStories` | Story cards said "MD 8 vs Hanoi Harbour" for an away match (the form said "at") | Low | fixed before commit 8 (`vs` / `at` by venue) | Fixed |
| AUD-24 | HW3 Sentry instructions | Sent the user to "Insights → Frontend"; this Sentry account's navigation has no Insights item (traces are under Explore) | Low | re-issued: open the trace from the issue, or Explore → Traces | Fixed |

### AUD-01 – Wrong claim about the Vite template
1. **Prompt:** "Scaffold the Lab 6 client with React 19 and TypeScript strict."
2. **Faulty output:** Step 0 said: *"Open `tsconfig.app.json`, it must contain `"strict": true` – the react-ts template has it."*
3. **Root cause:** The model relied on an older memory of the template. Current `create-vite` ships
   `noUnusedLocals`, `erasableSyntaxOnly`, etc. but no `strict`, so the "TS strict" requirement would have
   been silently unmet.
4. **Verified fix:** Generated the template again and read the file; added `strict`,
   `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitReturns` in `e210b3a`;
   `npm run build` (runs `tsc -b`) passes.

### AUD-02 – `event.currentTarget` after `await`
1. **Prompt:** "Write an accessible auth dialog with form onSubmit and Zod validation."
2. **Faulty output:** `await onSignUp(...); event.currentTarget?.reset();` plus a cast `parsed.data as SignUpInput`.
3. **Root cause:** React sets the synthetic event's `currentTarget` to `null` once the handler yields, so
   `reset()` never ran; the cast hid a union type instead of narrowing it.
4. **Verified fix:** Capture `const form = event.currentTarget` before any `await`; validate with the
   schema of the current mode in separate branches (no cast). Sign-up resets and closes the dialog
   (report screenshot ex0-07).

### AUD-03 – Build check run from the wrong folder
1. **Prompt:** "Give me the check and commit commands for commit 3."
2. **Faulty output:** One block: `npm run build` → `cd <repo root>` → `git add` → `git commit`, with no `cd`
   into `Exercises/client` first.
3. **Root cause:** The block assumed the shell was still in the client folder from an earlier step.
   `npm` failed with ENOENT but `git commit` still ran, so a commit landed without its build check.
4. **Verified fix:** Re-ran `npm run build` inside `Exercises/client` (pass). Every later step starts with an
   explicit `cd ...\Exercises\client` before `npm` and `cd <repo root>` before `git`.

### AUD-04 – Stories strip overflowing on mobile
1. **Prompt:** "Compose the Sprint 1 layout with WCAG 2.2 AA styles."
2. **Faulty output:** `.layout` grid without `min-width: 0` on its children; the horizontal `overflow-x: auto`
   list made the whole page 520 px wide on a 390 px viewport.
3. **Root cause:** Grid items default to `min-width: auto`, so the scroll container grew to fit its content
   instead of scrolling.
4. **Verified fix:** `.layout > *, .layout__grid > * { min-width: 0 }`; re-checked at 390 px and 420 px
   (report screenshot ex0-13): only the strip scrolls.

### AUD-05 – Importing types from a transitive dependency
1. **Prompt:** "Watch new posts with a Change Stream and push them to Pusher, typed."
2. **Faulty output:** `import type { ChangeStream, ChangeStreamInsertDocument, ResumeToken } from 'mongodb';`
3. **Root cause:** The model assumed `mongodb` is installed at the top level. It only exists under
   `node_modules/mongoose/node_modules`, so `tsc` could not resolve it and the `change` callback became `any`.
4. **Verified fix:** Use Mongoose's re-export: `import type { mongo } from 'mongoose'` and
   `mongo.ChangeStreamInsertDocument<...>`. `npm run typecheck` passes; no new dependency was added.

### AUD-06 – Secret printed by a diagnostic script
1. **Prompt:** "Write a quick script to check why Cloudinary returns 403."
2. **Faulty output:** `catch (err) { console.log('usage failed:', err); }` – the SDK error object contains
   `request_options.auth = "<api_key>:<api_secret>"`, which appeared in the terminal and was copied into chat.
3. **Root cause:** The script printed a library error object without checking what it contains. Third-party
   error objects can carry request headers and credentials.
4. **Verified fix:** The Root API secret was regenerated in Cloudinary. Diagnostics now print only
   `error.message` and `http_code` (see rule W11); the diagnostic script was never committed. The committed
   `verify-sprint2.ts` prints status codes only.

### AUD-09 – Relative `cd` from an assumed folder (repeat of AUD-03)
1. **Prompt:** "Guide me step by step through Homework 1" (commit 1: copy EX into Homework-1, install, commit).
2. **Faulty output:** The copy step started with `cd ...\Lab-06`, but the install/commit block used
   `cd Homework-1\server; npm install …` and `cd ..\..\..` as if that shell were still in `Lab-06`.
3. **Root cause:** Same class as AUD-03: relative paths that depend on where an earlier block left the
   shell. Run from the repo root, `cd` failed and `npm install` created an empty root `package-lock.json`;
   `git add Lab-06/Homework-1` then found nothing to commit, so no bad commit landed.
4. **Verified fix:** Deleted the stray lock; re-issued the block with `$repo = "C:\...\24521448_PhamMinhQuan"`
   and absolute `cd` targets; commit `cd948ee` checked (no `.env`, service account or `node_modules`).
   Rule kept for the rest of Lab 6: every command block starts with an absolute `cd`.

### AUD-10 – Blocking dev server inside a check block
1. **Prompt:** "Give me the commands for commit 2."
2. **Faulty output:** `npm run typecheck` → `npm run dev` → `git add .` → `git commit` in one block.
3. **Root cause:** `npm run dev` (tsx watch) never exits, so the following lines either never run or run
   only after the server is stopped, which makes any HTTP check meaningless.
4. **Verified fix:** Re-issued before it was used: Terminal A runs `npm run dev` and stays open; Terminal B
   runs typecheck, `curl`, `verify:hw1` and git. `verify:hw1` (20/20) was run this way.

### AUD-11 – Wrong "0 findings" prediction for the secret scan
1. **Prompt:** "Commit 2: add `scan_env_secrets` and run it on Homework 1."
2. **Faulty output:** Expected result given as "0 findings"; the scan reported `client/dist/assets/index-*.js`
   with a `hardcoded-google-api-key` (critical) and `npm run scan` exited 1.
3. **Root cause:** The scanner treated every `AIza…` key as a secret. The Firebase web API key is public by
   design (it identifies the project; access is controlled by Firebase rules), and Vite inlines it into the
   build. The prediction was made without running the scan on the real build output.
4. **Verified fix:** `secret-allowlist.json` lists reviewed keys by SHA-256 fingerprint with a reason; a match
   is reported as `info`, never hidden. The Gemini key is never allow-listed. `npm run scan` now exits 0 with one
   info finding (hw2-01); test "reports a reviewed, allow-listed public key as info".

### AUD-12 – Blocking server inside a commit block (repeat of AUD-10)
1. **Prompt:** "Give me the next commit commands."
2. **Faulty output:** `npm run server` (stdio MCP server, waits for input forever) followed by `git add` /
   `git commit` in one block.
3. **Root cause:** Same as AUD-10: a long-running process was treated like a check that returns.
4. **Verified fix:** The server is started only by the MCP client (`npm run agent`, tests) or alone in its own
   terminal; commit blocks contain only commands that exit.

### AUD-13 – Model that is not available to the API key
1. **Prompt:** "Add the Gemini agent runner."
2. **Faulty output:** `GEMINI_MODEL` defaulted to `gemini-2.5-flash`; the first live run returned HTTP 404
   (model not available to new users).
3. **Root cause:** Model availability was taken from memory, not checked against the API for a new key.
4. **Verified fix:** Default `gemini-3.5-flash-lite` (the model the API suggested), overridable in `.env`;
   all later runs used it.

### AUD-14 – SDK error object printed by the runner
1. **Prompt:** same as AUD-13.
2. **Faulty output:** The runner's `catch` printed the error object itself, so the full `APICallError`
   (request and response details) appeared in the terminal.
3. **Root cause:** Repeat of AUD-06: a library error object was printed without checking what it contains,
   breaking rule W11 that was already in `AGENTS.md`.
4. **Verified fix:** The runner prints `HTTP <statusCode>` and `message` only (`run.ts`). The key stays in
   `.env` and is never printed or shown in screenshots.

### AUD-15 – Lost update between parallel approved patches
1. **Prompt:** "Make the agent propose all fixes in one step."
2. **Faulty output:** After approving all patches, the diff context showed some fixes missing: `<html>` still
   had no `lang` although the heading patch was applied.
3. **Root cause:** The SDK runs approved tool calls concurrently. Each `propose_a11y_patch` call did
   read → replace → write on the same file, so later writes overwrote earlier ones. Reproduced 3/3 locally.
4. **Verified fix:** Writes go through a per-process queue (one read-modify-write at a time); test "applies
   parallel patches to the same file one after another (no lost update)". Later runs: 5/5 applied, audit 0 (hw2-05).

### AUD-16 – Tool results dropped between approval rounds
1. **Prompt:** "Fix the runner so it keeps going after the approval prompt."
2. **Faulty output:** The runner appended `result.response.messages` after each round. A run with a second
   approval pause failed with `AI_MissingToolResultsError: Tool results are missing for tool calls …`.
3. **Root cause:** `response.messages` holds only the last step. When a round starts by executing the approved
   calls, their `tool-result` messages are in `result.responseMessages` (initial results + every step), so
   the history sent to the next round had tool calls without results. Reproduced with a mock model.
4. **Verified fix:** The runner appends `result.responseMessages`; regression test "keeps every tool result
   across several approval pauses" fails with the old code and passes with the new one (27/27). Live runs
   with all-approved and one-rejected patches finished normally (hw2-04, hw2-06).

### AUD-17 – Wrong description of `npm run sandbox`
1. **Prompt:** "How do I run the demo again?"
2. **Faulty output:** "Terminal 1: `npm run sandbox` and leave it running."
3. **Root cause:** The script was described from its name instead of from `scripts/sandbox.ts`, which only
   copies `fixtures/broken-page` to `.sandbox/` and exits.
4. **Verified fix:** Corrected in the next message (`npm run sandbox` then `npm run serve`) before it was run.

### AUD-18 – Mongoose 8 with a vulnerable MongoDB driver
1. **Prompt:** "Commit 1: scaffold the HW3 server from HW1."
2. **Faulty output:** `package.json` with `mongoose ^8.24.13` and a lock file, sent without an audit; the user's
   `npm ci` printed `2 critical severity vulnerabilities`.
3. **Root cause:** The HW1 dependency set was reused as "known good" and `npm audit` was not part of the check
   list. Mongoose 8 pins the MongoDB driver to 6.x; GHSA-qmhq-mh7j-xr7c (SRV records can redirect a
   `mongodb+srv://` connection) and GHSA-77w5-j825-v4qm are fixed only in driver 7.8/7.9, which needs Mongoose 9.
4. **Verified fix:** `mongoose ^9.13.6` (typecheck, 18/18 tests and an HTTP smoke test unchanged), `npm audit`
   0 on the user's machine, and `npm audit --audit-level=high --omit=dev` added to both `ci.yml` jobs.
   The HW1 server was then upgraded the same way (`npm audit` 0, `{ new: true }` → `returnDocument: 'after'`);
   the exercises (`Exercises/server`) still use Mongoose 8.

### AUD-21 – Pusher socket aborted by StrictMode remounts
1. **Prompt:** "Share one Pusher connection between the tracker and the reactions hooks."
2. **Faulty output:** `subscribe()` disconnected the shared client the moment the last subscriber left. In
   development React mounts, unmounts and remounts every effect, so each page load opened a socket, closed it
   during the handshake and opened another; the console showed a WebSocket warning.
3. **Root cause:** Reference counting without considering an immediate re-subscribe.
4. **Verified fix:** Closing waits 1 s and is cancelled by a new subscriber; the warning is gone and live
   updates still arrive.

### AUD-22 – Stale error in fan reactions
1. **Prompt:** "Add the reactions hook like the tracker hook."
2. **Faulty output:** On the live site the first reactions request failed (API asleep / CORS not set yet);
   the card list showed "Could not load reactions." next to a reaction that had just arrived over Pusher.
3. **Root cause:** `useReactions` loaded once on mount; the refetch on focus and on `online` that `useTracker`
   has was left out.
4. **Verified fix:** Same refetch triggers as `useTracker`; a successful reload clears the error, and the message
   now says new reactions still appear live. Vitest 10/10 and Playwright 10/10; the error was gone on the live
   site after the next deploy.

## 4. Agent run findings (Gemini `gemini-3.5-flash-lite` inside the HW2 agent)

These came from the QA agent's own model during live runs, not from the coding assistant.

| ID | Finding | Fix | Status |
|---|---|---|---|
| RUN-01 | Proposed one patch per approval pause, stopped after one rejection and re-ran all scans after each pause (5 of 15 steps on repeated scans) | `a475cd5`: instructions ask for all patches in one step and no repeated scans; final runs used 4/15 steps | Fixed |
| RUN-02 | Copied `find` text from the browser-serialised audit output (`<img …>`, `<circle …></circle>`) while the source writes `<img … />`, so the patch matched 0 times | `7d3c210` shows the real source lines in the error; `0348368` also tries the self-closing form (diff shows the real source text) and allows one corrected retry | Fixed |
| RUN-03 | Proposed the `image-alt` patch again after the human rejected it (one run, before the final fixes) | Instructions say "never retry a rejected patch"; the repeat was still gated by approval. Not seen in the final runs | Watch |
| RUN-04 | Gave the same icon button different labels in two runs (`"Close dialog"`, `"Delete evidence"`) because the page does not say what it does | Not a bug: the reviewer sees the diff and decides | By design |

## 5. Operational issues (not AI incidents)

### OPS-01 – Cloudinary product environment denied every action
- **Symptom:** Signed browser upload and server-side SDK upload both returned
  `403 … missing permissions (actions=["create"])`; `api.usage()` returned the same for `"read"`, even with
  the Root key. Only `api.ping()` worked.
- **Diagnosis:** Signature and cloud name were proven correct (a tampered field gives 401 *Invalid
  Signature*, not 403), so the block came from the product environment's role-based permissions.
- **Fix:** Switched `server/.env` to a Cloudinary product environment whose key can create assets. No code
  change; afterwards Sprint 2 passed end to end and `verify:sprint2` returned 15/15.

### OPS-02 – Local MongoDB refused to build indexes (disk full)
- **Symptom:** `npm run seed` for HW3 failed with `OutOfDiskSpace` (code 14031): "available disk space of
  267657216 bytes is less than required minimum of 524288000".
- **Diagnosis:** The local MongoDB runs on drive C:, which had 0.24 GB free; MongoDB needs 500 MB free to build
  an index. Not a code problem.
- **Fix:** Removed `node_modules` of the submitted Lab 03–05 packages and the npm cache (5.31 GB free), then moved
  HW3 to MongoDB Atlas M0, which the Render deployment needs anyway. The seed then gave the expected table.

