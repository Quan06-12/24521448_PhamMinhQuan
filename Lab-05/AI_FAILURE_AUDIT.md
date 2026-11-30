# Lab 05 – AI Failure Audit

- **Student:** Pham Minh Quan — **Student ID:** 24521448
- **Stack checked against:** React 19, Vite, Express 5, Mongoose 8, Pusher, Firebase v10+ modular SDK, W3C WebMCP
- **Rule (kept from Lab 04):** only mistakes an AI tool actually produced are logged. Slide 29's five
  patterns are a *watchlist*: each one has a check that can be re-run, and moves into the incident
  log only when an AI tool really generated it.

## 1. Watchlist – Slide 29 patterns + 2 added risks

| # | Pattern (risk) | How it is proven | Last result |
|---|---|---|---|
| W1 | Reactive-loop WebSocket: `messages` in the effect deps (High) | grep + DevTools Network → WS: 1 socket across 20 messages | Pass (Ex 2.1) – 1 open Pusher socket; the StrictMode mount socket is closed by cleanup |
| W2 | Firebase v8 namespaces (High) | grep | Pass (Ex 2.1) |
| W3 | Mongoose callbacks / removed connect flags (High) | grep | Pass (Ex 1.2) |
| W4 | Dead UI dependencies (Medium) | grep | Pass (Ex 1.1) |
| W5 | Mutating agent tool without consent gate (Critical) | Reject the consent prompt → no POST in Network | Not run yet (Ex 3.2) |
| W6 | *Added:* WebMCP API drift between slides and spec (Medium) | grep: tools use `inputSchema` + `annotations.readOnlyHint` | Not run yet (Ex 3.1) |
| W7 | *Added:* committed secrets, −20 pts (Critical) | grep on tracked files and history | Pass |

Run from `Lab-05/Exercises`; every command must print `0`:

```bash
grep -rnE "\[[^]]*messages[^]]*\]" client/src/hooks | wc -l                          # W1
grep -rnE "firebase\.(initializeApp|auth\(\))|firebase/compat" client/src | wc -l      # W2
grep -rnE "useNewUrlParser|useUnifiedTopology|\(err, ?[a-z]+\) =>" server \
  --include=*.js --exclude-dir=node_modules | wc -l                                     # W3
grep -E "react-ticker|@material-ui|styled-components|phosphor-react" client/package.json | wc -l  # W4
grep -rn "parameters:" client/src | wc -l                                               # W6
git ls-files | grep -E "\.env$|service-account" | wc -l                                 # W7
git log -p -- . | grep -cE "SECRET=.+|private_key"                                      # W7
```

Why W6 was added: the slides show three different shapes for the same API (`parameters` in Ex 3.1,
`requestUserInteraction({ type, prompt })` in Ex 3.2, `client.requestUserInteraction({ reason })` in
Slide 27). The WebMCP draft uses `inputSchema`, puts `readOnlyHint` under `annotations`, passes the
consent helper as the second argument of `execute`, and now exposes `document.modelContext`
(older drafts: `navigator.modelContext`). An LLM copying any one slide will produce code that the
spec ignores, so the check is about matching the spec, not the slide.

## 2. Incident log (observed)

| ID | Scope | Finding | Severity | Fix commit | Status |
|---|---|---|---|---|---|
| AUD-01 | Sprint 1 | Split Context did not stop `ThemeToggle` re-rendering on page change | High | `098a8ba` | Fixed |
| AUD-02 | Ex 0.1 | Hooks exported from `AppProvider.jsx` → 2 ESLint `react-refresh` errors | Low | `098a8ba` | Fixed |
| AUD-03 | Ex 0.1 | `AbortController` wrapped a synchronous `dispatch` (does nothing) | Low | `098a8ba` | Fixed |
| AUD-04 | Ex 1.2 | Malformed `:id` → Mongoose `CastError` → HTTP 500 | Medium | `c0b3e0c` | Fixed |
| AUD-05 | Ex 1.1 | Fetch ignored `res.ok`; endorse had no `catch` (unhandled rejection) | Medium | `b340d84` | Fixed |
| AUD-06 | Ex 1.2 | Seed points to `/videos/sample-N.mp4`, files never added → black reels | Medium | `b340d84` | Fixed |
| AUD-07 | Ex 2.1 | Chat error banner stayed after the API came back ("Failed to fetch") | Low | `77c3b79` | Fixed |
> Before submitting: keep only entries whose code came from an AI tool, and fill in the tool,
> prompt and commit. If you wrote a bug yourself, move it to `COMMIT_HISTORY.md` notes instead.

### AUD-01 – Split Context defeated by a re-rendering parent (High)
- **Tool / prompt:** `<Copilot | ChatGPT | Claude>` — "`<exact prompt>`"
- **AI output:** `ThemeToggle` read only `useAppDispatch()`, but was rendered inside `App`, which reads
  `useAppState()`. The AI claimed this alone makes `ThemeToggle` skip renders.
- **Root cause:** a dispatch-only subscription stops *context-triggered* renders, but a child still
  re-renders whenever its parent does. `App` re-renders on every `SET_PAGE` / `SET_FILTER`.
- **Fix:**
  ```diff
  - export function ThemeToggle() {
  + export const ThemeToggle = memo(function ThemeToggle() {
  ```
- **Proof:** React DevTools Profiler → record → Archive → Next page ×3 → `ThemeToggle` shows
  "Did not render" in every commit (screenshot in Word report).

### AUD-02 – Hooks and component in one `.jsx` file (Low)
- **Tool / prompt:** `<tool>` — "`<prompt>`"
- **Root cause:** Vite Fast Refresh needs `.jsx` modules to export components only; the AI put
  `useAppState` / `useAppDispatch` next to `AppProvider`.
- **Fix:** contexts + hooks moved to `context/appContext.js`; `AppProvider.jsx` exports only the provider.
- **Proof:** `npx eslint .` → 2 errors before, 0 after.

### AUD-03 – Cargo-cult `AbortController` (Low)
- **Tool / prompt:** `<tool>` — "`<prompt>`"
- **AI output:**
  ```js
  const controller = new AbortController();
  if (!controller.signal.aborted) dispatch({ type: 'SET_EVIDENCE', payload: SAMPLE_CLIPS });
  return () => controller.abort();
  ```
- **Root cause:** the AI copied the Lab 04 fetch pattern onto code with no async work. The signal is
  never passed to anything, so it can never abort anything. The effect itself was unnecessary.
- **Fix:** fixtures became `initialState.evidenceList`; the effect was deleted (zero-effect rule).
- **Proof:** `grep -n "useEffect" src/App.jsx` → 0 matches; Archive still shows 14 clips.

### AUD-04 – CastError reported as a server error (Medium)
- **Tool / prompt:** `<tool>` — "`<prompt>`"
- **Root cause:** `findByIdAndUpdate('abc', …)` throws `CastError` before querying; Express 5 sends it
  to the global handler, which answers 500 for a client mistake.
- **Fix:** `requireObjectId` middleware → `400 { error: 'Invalid reel id' }`.
- **Proof:** `curl -i -X PATCH localhost:5000/api/v2/reels/abc/endorse` → 500 before, 400 after;
  valid but unknown id → 404.

### AUD-05 – Happy-path-only fetch (Medium)
- **Tool / prompt:** `<tool>` — "`<prompt>`"
- **Root cause:** `fetch` only rejects on network failure, so a 500 response was parsed as data;
  `handleEndorse` had no `catch`, so stopping the API produced "Uncaught (in promise)".
- **Fix:** `if (!res.ok) throw …`, `try/catch` in both calls, loading / error / empty states with
  `role="status"` / `role="alert"`.
- **Proof:** stop the server → click endorse → alert shown, Console has no uncaught error.

### AUD-06 – Seed data pointing to missing media (Medium)
- **Tool / prompt:** `<tool>` — "`<prompt>`"
- **Root cause:** the AI invented `videoUrl` paths without adding the files. Vite answers a missing
  static file with the SPA `index.html` fallback instead of 404, so Chrome reported
  `MEDIA_ERR_SRC_NOT_SUPPORTED` / `DEMUXER_ERROR_COULD_NOT_OPEN` and `play()` was rejected silently.
- **Proof:** before: `video.error.code === 4`, 0.1 kB responses; after: `sample-N.mp4` → 206 Partial
  Content, `video.error === null`, `videoWidth === 720`, autoplay in view and pause off-screen.

### AUD-07 – Stale error banner in ChatRoom (Low)
- **Tool / prompt:** Claude — "Write ChatRoom.jsx for Ex 2.1"
- **AI output:** `setError(err.message)` on a failed history load, cleared only after a successful send.
- **Root cause:** the API was restarting when the tab mounted; the first `GET` failed and later successes never reset `error`,
  so "Failed to fetch" stayed on screen while messages were saved correctly (verified in Atlas).
- **Fix:** `setError('')` after a successful history load.
- **Proof:** stop API → banner; start API → switch room or reload → banner gone, history shown.

## 3. What changed in the rules
Each incident became a rule so the same mistake is caught next time:

| Incident | Rule added in `project-rules.md` |
|---|---|
| AUD-01 | §2 – dispatch-only children of state-reading parents are wrapped in `memo` |
| AUD-02 | §2 – contexts and hooks live in `.js` files |
| AUD-03 | §3 – effects only for external systems |
| AUD-04 | §5 – `isValidObjectId` → 400 / 404 / 409 |
| W6 | §7 – WebMCP uses spec names (`inputSchema`, `annotations`) |

## 4. Homework audits
- [Homework 1](Homework-1/AI_FAILURE_AUDIT.md)
- [Homework 2](Homework-2/AI_FAILURE_AUDIT.md)
- [Homework 3](Homework-3/AI_FAILURE_AUDIT.md)
