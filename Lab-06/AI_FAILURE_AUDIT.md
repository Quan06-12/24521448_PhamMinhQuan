# Lab 06 – AI Failure Audit

- **Student:** Pham Minh Quan — **Student ID:** 24521448
- **Stack checked against:** React 19, TypeScript strict, Zod v4, Vite, Firebase v10+ modular SDK, Pusher
  (EX1–EX3 add Express 5, Mongoose 8, Cloudinary, MCP server v2, AI SDK, Playwright; HW1 reuses the EX stack)
- **Rule (kept from Lab 04/05):** only mistakes an AI tool actually produced are logged in Section 3.
  Slide 28's five patterns are a *watchlist* with re-runnable checks; they move into the incident log only
  when an AI tool really generates them. Problems found in the lab slides themselves are listed in Section 2.

## 1. Watchlist – Slide 28 patterns + added risks

| # | Pattern (risk) | How it is proven | Last result |
|---|---|---|---|
| W1 | `gridfs-stream` / `multer-gridfs-storage` (Critical, −20) | grep | Pass (EX1 server uses Cloudinary only) |
| W2 | MCP v1 `server.tool()` / `SSEServerTransport` (High) | grep | Pass (`registerTool` + `serveStdio`) |
| W3 | ToolLoopAgent with `maxSteps` and no `toolApproval` (Critical) | grep + approval test | Pass (`stopWhen: stepCountIs(6)`, `needsApproval: true`, proven by `agent` tests with a mock model) |
| W4 | `ReactDOM.render` or Node `form-data` in the client (High) | grep | Pass |
| W5 | Fetch mocks without `ok` / `status` (Medium) | review tests | Pass (Vitest covers pure functions; Playwright `route.fulfill` always sets `status`) |
| W6 | *Added:* Firebase v8 namespaces / `firebase/compat` (High) | grep | Pass |
| W7 | *Added:* committed secrets / `.env` files (Critical, −20) | grep on tracked files and history | Pass (`.env`, `*service-account*.json` ignored) |
| W8 | *Added:* zod v3 API drift (`z.string().url()`, `.datetime()`) under zod v4 (Low) | grep | Pass |
| W9 | *Added:* storage secret in the client bundle (Critical, slide 12) | grep on `client/dist` after `npm run build` | Pass (0 matches) |
| W10 | *Added:* Mongoose 5 legacy flags / callbacks (High) | grep | Pass |
| W11 | *Added:* secrets printed to logs or diagnostics (Critical) | review scripts; only `message`/status printed | Pass after AUD-06 fix |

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

## 4. Operational issue (not an AI incident)

### OPS-01 – Cloudinary product environment denied every action
- **Symptom:** Signed browser upload and server-side SDK upload both returned
  `403 … missing permissions (actions=["create"])`; `api.usage()` returned the same for `"read"`, even with
  the Root key. Only `api.ping()` worked.
- **Diagnosis:** Signature and cloud name were proven correct (a tampered field gives 401 *Invalid
  Signature*, not 403), so the block came from the product environment's role-based permissions.
- **Fix:** Switched `server/.env` to a Cloudinary product environment whose key can create assets. No code
  change; afterwards Sprint 2 passed end to end and `verify:sprint2` returned 15/15.