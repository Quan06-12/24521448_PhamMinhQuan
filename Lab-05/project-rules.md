# Lab 05 – Project Rules (AI Governance)

Lab 04 rules still apply (semantic HTML, accessible forms, AbortController, Conventional Commits).
This file lists only what Lab 05 adds or tightens.

## 1. Stack
- Client: React 19 + Vite, `lucide-react`, `pusher-js`, `firebase` (v10+ modular imports only).
- Server: Express 5, Mongoose 8, `pusher`, `firebase-admin`. ES modules.
- Banned: MUI v4 (`@material-ui/*`), `react-ticker`, `styled-components`, `phosphor-react`,
  Firebase v8 namespaces (`firebase.initializeApp`, `firebase.auth()`), Mongoose callbacks,
  `useNewUrlParser` / `useUnifiedTopology`.

## 2. State Architecture
- One pure `appReducer(state, action)`: no fetch, no DOM, no timers, no `Date.now()` inside.
- State and dispatch live in separate contexts (`AppStateContext`, `AppDispatchContext`).
- Components that only send actions read `useAppDispatch()` and are wrapped in `memo`
  when their parent reads state (Sprint 1 Profiler check).
- Context objects and hooks live in `.js` files; `.jsx` files export components only (Fast Refresh).

## 3. Derived State (Zero Redundant Effects)
- Filtered lists, `totalPages`, page slices and badges are computed during render (`useMemo` if costly).
- Never copy props/state into another state through `useEffect`.
- Allowed effects: syncing with external systems only (DOM attribute, observer, socket, fetch, WebMCP).

## 4. Media & Reels
- Feed: `height: 100dvh` (or a `dvh` calc), `scroll-snap-type: y mandatory`, `object-fit: cover`.
- Autoplay via `IntersectionObserver({ threshold: 0.75 })`; `video.play().catch()` always guarded;
  pause when off-screen; `observer.disconnect()` in cleanup.
- Animations use `transform` only and stop under `prefers-reduced-motion: reduce`.

## 5. Backend
- Counters change only through atomic operators (`$inc`); no read-modify-write.
- Validate `:id` with `mongoose.isValidObjectId` → `400`; missing document → `404`; duplicate key → `409`.
- Express 5 forwards async errors; one global error handler returns JSON.

## 6. Real-Time
- `useRealtimeRoom(roomId)` dependencies are `[roomId, dispatch]` only — never a messages array.
- Cleanup calls `channel.unbind_all()`, `pusher.unsubscribe()`, `pusher.disconnect()`.
- Proof: DevTools → Network → WS shows exactly 1 socket across 20+ messages.
- Change Streams need a replica set (Atlas or `mongod --replSet`); stream errors are logged and the
  stream is reopened.
- Messages broadcast their Mongo `_id`; the reducer drops duplicate `_id`s.

## 7. Agentic Web (WebMCP)
- Feature-detect: `const mc = document.modelContext ?? navigator.modelContext; if (!mc) return;`
- Tools use `inputSchema` (JSON Schema) and `annotations: { readOnlyHint }` (spec names, not `parameters`).
- Every mutating tool asks for consent through `client.requestUserInteraction(...)` before any network write
  and validates its input inside `execute` (the browser does not).
- Unregister on unmount (`AbortController` signal or `unregisterTool`, whichever the runtime supports).
- Tool output that contains user chat text is treated as untrusted (`untrustedContentHint`).

## 8. Security
- Secrets only in `.env`; browser values use the `VITE_` prefix and must be public by design.
- Commit `.env.example` only. A committed secret costs −20 points.
- Server routes that write chat data require a valid Firebase ID token (`401` otherwise).

## 9. Git & AI Audit
- Conventional Commits, one verified slice per commit; record hashes in `COMMIT_HISTORY.md`.
- Log only AI mistakes that actually happened, with the prompt, root cause, fix and proof.
