# Lab 05 atomic commit history

## Exercises

| Scope | Commit | Change |
| --- | --- | --- |
| Exercise 0 | `89c0dbd` | feat(lab05-ex0): complete split context reducer and zero-effect derived pagination |
| Exercise 1 | `1e998c8` | feat(lab05-ex1): complete 60fps reels with IntersectionObserver and Mongoose 8 atomic |
| Lab 05 docs | `c998dee` | docs(lab5): fill readme, rules, env template and task decomposition |
| Exercise 0 | `098a8ba` | refactor(lab5-ex0): move context hooks to appContext.js, fixtures as initial state, memo ThemeToggle |
| Exercise 0 | `0484b6d` | style(lab5): move global tokens to global.css and remove vite boilerplate |
| Exercise 1 | `b340d84` | fix(lab5-ex1): handle fetch errors and add H.264 sample clips |
| Exercise 1 | `c0b3e0c` | fix(lab5-ex1): return 400 for malformed reel ids; add stress-endorse script |
| Lab 05 docs | `6e17c84` | docs(lab5): record step 0 commits and observed AI incidents |
| Exercise 2.2 | `bac62dd` | feat(lab5-ex2.2): add message model, firebase token guard and change stream broadcast |
| Exercise 2.1 | `2aba1a3` | feat(lab5-ex2.1): add leak-free useRealtimeRoom, firebase v10 auth and chat room |
| Exercise 2.1 | `77c3b79` | fix(lab5-ex2.1): clear stale chat error after successful history load |
| Lab 05 docs | `c459a8a` | docs(lab5): mark exercise 2 complete and log AUD-07 |
| Exercise 3 | `16346b9` | feat(lab5-ex3): add WebMCP read-only search and consent-gated chat tool, llms.txt, robots.txt |
| Exercise 3 | `e305c24` | fix(lab5-ex3): use ASCII in llms.txt to avoid mojibake without charset header |

Notes:
- `89c0dbd` also created `README.md`, `TASK_DECOMPOSITION.md`, `project-rules.md` and `.env.example`
  as empty files; they were filled in `c998dee`.
- The `git rm` of the Vite boilerplate (`App.css`, `index.css`, `assets/`, `client/README.md`) was
  already staged and landed in `c998dee` instead of `0484b6d`. History was not rewritten.

## Homework 1

| Commit | Change |
| --- | --- |
| `6de356e` | feat(lab5-hw1): add AppealSignature model and idempotent transactional endorse (409 on E11000) |
| `0bf742a` | feat(lab5-hw1): add telemetry HUD, player/stage derived filters and case timeline |
| `407fbc9` | docs(lab5-hw1): add README, task decomposition and AI failure audit |

## Homework 2

| Commit | Change |
| --- | --- |
| `21ef28a` | chore(lab5-hw2): scaffold homework 2 server from homework 1 (port 5002, zod) |
| `c8e728d` | feat(lab5-hw2): add telemetry and ban-timeline read endpoints with 100 req/min limit |
| `43a1c0e` | feat(lab5-hw2): add community appeal drafts with strict zod schema and injection guard |
| `e35e92a` | feat(lab5-hw2): register three zod-typed webmcp tools with consent gate |
| `4f16339` | feat(lab5-hw2): add agent console panel, llms.txt and robots.txt |
| `7d30e8a` | docs(lab5-hw2): add two-column tool contract, task decomposition and AI audit |

## Homework 3

| Commit | Change |
| --- | --- |
| `f85a8f3` | chore(hw3-server): scaffold Homework 3 server on port 5003 with hosting-safe env loading |
| `e5cbd49` | feat(hw3-server): add appeal-hub and hen-ho rooms with indexed message model |
| `492f8a2` | feat(hw3-server): guard room POST with Firebase token before any MongoDB write |
| `24dda41` | feat(hw3-server): per-room change streams to room-scoped Pusher channels |
| `68dea5a` | chore(hw3-client): scaffold chat client with room reducer and REST helpers |
| `002e04d` | feat(hw3-client): container-query room drawer workspace with WCAG 2.2 targets |
| `9255f42` | fix(hw3-server): read firebase service account from base64 env var on hosting |
| `0a86cf5` | fix(hw3-server): normalize CLIENT_ORIGIN trailing slashes before CORS match |
| `c9ad637` | docs(lab5-hw3): add readme with live urls, deploy settings and task decomposition |
| `2571ed6` | docs(lab5-hw3): add AI failure audit and mark homework 3 complete |

## Verification evidence (Word report)
- `npm run lint` → 0 problems; `npm run build` → built.
- React Profiler: `ThemeToggle (Memo)` "Did not render" on page change; target 54×44 px.
- `npm run stress` → 50/50 HTTP 200, endorsements 0 → 50, PASS.
- `PATCH /api/v2/reels/abc/endorse` → 400.
- API stopped → "Failed to fetch" alert, no uncaught error; API back → alert cleared.
- Ex 2.1: 1 open Pusher socket across 7+ messages; incognito window receives without reload.
- Ex 3.1 / 3.2: `__webmcp.list()` shows `readOnlyHint: true` / `false`; consent Cancel → `Cancelled by user`.
- Homework 3: 1 WebSocket across 20 messages (`npm run messages -- appeal-hub 20` → `created: 20`).
- Homework 3: deployed real-time chat on Vercel + Render.
