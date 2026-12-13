# Lab 06 – AI Failure Audit

- **Student:** Pham Minh Quan — **Student ID:** 24521448
- **Stack checked against:** React 19, TypeScript strict, Zod v4, Vite, Firebase v10+ modular SDK, Pusher
  (EX1–EX3 add Express 5, Mongoose 8, Cloudinary, MCP server v2, AI SDK, Playwright)
- **Rule (kept from Lab 04/05):** only mistakes an AI tool actually produced are logged in Section 3.
  Slide 28's five patterns are a *watchlist* with re-runnable checks; they move into the incident log only
  when an AI tool really generates them. Problems found in the lab slides themselves are listed in Section 2.

## 1. Watchlist – Slide 28 patterns + added risks

| # | Pattern (risk) | How it is proven | Last result |
|---|---|---|---|
| W1 | `gridfs-stream` / `multer-gridfs-storage` (Critical, −20) | grep | Pass (EX0: no server yet) |
| W2 | MCP v1 `server.tool()` / `SSEServerTransport` (High) | grep | Not applicable yet (EX2) |
| W3 | ToolLoopAgent with `maxSteps` and no `toolApproval` (Critical) | grep + approval test | Not applicable yet (EX2) |
| W4 | `ReactDOM.render` or Node `form-data` in the client (High) | grep | Pass |
| W5 | Fetch mocks without `ok` / `status` (Medium) | review Vitest files | Not applicable yet (EX3) |
| W6 | *Added:* Firebase v8 namespaces / `firebase/compat` (High) | grep | Pass |
| W7 | *Added:* committed secrets / `.env` files (Critical, −20) | grep on tracked files and history | Pass |
| W8 | *Added:* zod v3 API drift (`z.string().url()`, `.datetime()`) under zod v4 (Low) | grep | Pass |

Run from `Lab-06/Exercises` in Git Bash; every command must print `0`:

```bash
grep -rnE "gridfs-stream|multer-gridfs-storage" --include=*.json --include=*.ts . --exclude-dir=node_modules | wc -l   # W1
grep -rnE "ReactDOM\.render\(|from ['\"]form-data['\"]" client/src | wc -l                                            # W4
grep -rnE "firebase/compat|firebase\.(initializeApp|auth\(\))" client/src | wc -l                                  # W6
git ls-files | grep -E "(^|/)\.env(\.local)?$|service-account" | wc -l                                              # W7
grep -rnE "z\.string\(\)\.(url|email|datetime)\(" client/src | wc -l                                               # W8
```

## 2. Slide / reference-code drift (not AI incidents)

| ID | Slide | Issue | What the code does instead |
|---|---|---|---|
| SD-01 | 23 | Post schema uses `z.string().url()` / `.datetime()` (zod v3 style, deprecated in v4) | `z.url()`, `z.iso.datetime()`, `z.email()` |
| SD-02 | 30 | `EvidencePostCard` puts `key={post._id}` on its own `<article>`; React ignores keys there and still warns in the parent list | `key` on the `<li>` returned by `.map()` in `PostStream` |
| SD-03 | 24 | Upload sample uses `alert()` and ignores `res.ok` before reading JSON | Inline `role="alert"` errors; `res.ok` checked in `useSocialFeed` (and in EX1 upload) |

## 3. Incident log (observed)

Tool for all entries: Claude (chat assistant).

| ID | Scope | Finding | Severity | Fix commit | Status |
|---|---|---|---|---|---|
| AUD-01 | EX0 commit 1 | Claimed the Vite `react-ts` template already sets `"strict": true`; it does not | Medium | `e210b3a` | Fixed |
| AUD-02 | EX0 commit 6 | Draft handler read `event.currentTarget` after `await` (null in React) to reset the form | Medium | `477ba2e` (fixed before commit) | Fixed |
| AUD-03 | EX0 commit 3 | Instructions put `npm run build` and `cd <repo root>` in one block without a `cd` into the client, so the build ran in the repo root (ENOENT) and the check was skipped | Low | process fix (explicit `cd` in every later step) | Fixed |
| AUD-04 | EX0 commit 12 | First CSS draft let the Stories strip widen the page on a 390 px screen (grid child `min-width: auto`) | Low | `8c58eab` (fixed before commit) | Fixed |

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
   (evidence `ex0-07-signed-in.png`).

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
   (evidence `ex0-13-mobile-420px-console.png`): only the strip scrolls.