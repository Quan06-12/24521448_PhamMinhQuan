# Lab 05 – Task Decomposition

## Setup
- [x] Create `Exercises/client` (Vite React 19) and `Exercises/server` (Express 5, Mongoose 8).
- [x] Fill README, project rules, `.env.example`, commit history; remove Vite boilerplate.
- [x] Commit: `docs(lab5): fill governance docs and audit watchlist`

## Exercise 0.1 – Pure useReducer + Split Context
- [x] Pure `appReducer` + `initialState` (fixtures as initial state, no load effect).
- [x] `AppStateContext` / `AppDispatchContext` in `appContext.js`; `AppProvider.jsx` exports only the provider.
- [x] `dataset.theme` synced in one effect `[state.theme]`.

## Exercise 0.2 – Zero-effect pagination + responsive
- [x] `EvidenceGrid`: `filtered`, `totalPages`, `safePage`, `paginated` derived during render.
- [x] Stable `key={item._id}`; `@container` grid 1 → 2 → 3 columns; 44×44 touch targets.

## Sprint 1 – Evidence dashboard shell
- [x] Integrate provider, grid, filters (`aria-pressed`) and theme toggle.
- [ ] Profiler proof: `ThemeToggle` "Did not render" on page change (screenshot → Word report).
- [x] At least 2 atomic commits.

## Exercise 1.1 – 60fps reels
- [x] Scroll-snap feed, `object-fit: cover`, `IntersectionObserver` 0.75, guarded `play().catch()`.
- [x] CSS `@keyframes marquee` with `translate3d`, stopped by `prefers-reduced-motion`.
- [ ] Add 3 clips to `client/public/videos/` (sample-1..3.mp4, < 5 MB each).

## Exercise 1.2 – Atomic `$inc`
- [x] `EvidenceReel` schema: numeric `endorsements` (min 0), timestamps, index.
- [x] `PATCH /api/v2/reels/:id/endorse` with `$inc`; 400 bad id, 404 missing.

## Sprint 2 – Reels + petition counter
- [x] Wire `ReelCard` to the endorse API; server document replaces local copy.
- [ ] `npm run stress` → PASS (50 concurrent PATCH, no lost updates) — screenshot.
- [ ] Rapid scroll: only one video playing (Network/Media panel) — screenshot.

## Exercise 2.1 – Leak-free WebSocket + Firebase v10+
- [x] Create Pusher app and Firebase project; fill `.env.local` / `.env` (gitignored, verified with `git check-ignore`).
- [x] `lib/firebase.js` (modular), `useAuth` (Google popup, `onAuthStateChanged` cleanup).
- [x] `hooks/useRealtimeRoom.js`: deps `[roomId, dispatch]`, full teardown.
- [x] Proof: 1 open Pusher socket across 7+ messages (second StrictMode socket closed by cleanup).

## Exercise 2.2 – Change Streams + token-verified API
- [x] MongoDB Atlas M0 (replica set).
- [x] `Message` model (roomId, senderUid, senderName, role, text, timestamps).
- [x] `middleware/verifyFirebaseToken.js` (401), `GET/POST /api/v2/rooms/:roomId/messages`.
- [x] `changeStream.js`: insert → `pusher.trigger(room-…, 'new-message', …)` + backoff reopen.
- [x] Proof: message sent in window A appears in an incognito window without reload.

## Exercise 3.1 / 3.2 – WebMCP
- [ ] `useEvidenceMcp`: read-only `searchEvidenceClips`, feature detect, unregister on unmount.
- [ ] `useWebMcpChatTools`: `sendSupportMessage` with consent gate + input validation.
- [ ] `public/llms.txt`, `public/robots.txt`.

## Sprint 3 – Real-time agentic chat
- [ ] Chat panel (`aria-live="polite"`), sign-in, room switcher.
- [ ] Proof: 1 WebSocket across 20 messages; reject consent → no POST.

## Homeworks
- [ ] Homework 1 – see `Homework-1/TASK_DECOMPOSITION.md`.
- [ ] Homework 2 – see `Homework-2/TASK_DECOMPOSITION.md`.
- [ ] Homework 3 – see `Homework-3/TASK_DECOMPOSITION.md`.
- [ ] Re-run the watchlist (W1–W7) before each submission.
