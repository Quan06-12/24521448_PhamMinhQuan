# Lab 06 – Task Decomposition

How each exercise is split into tasks, files, commits and checks. Updated after each EX/HW is completed.

## Overview

| Part | Slides | Tasks | Commits | Status |
|---|---|---|---|---|
| EX0 (0.1, 0.2, Sprint 1) | 7, 8, 9, 23, 30 | 12 | 12 + docs | Completed |
| EX1 (1.1, 1.2, Sprint 2) | 10, 11, 12, 24, 25, 30 | – | – | Not started |
| EX2 (2.1, 2.2) | 13, 14, 26, 27 | – | – | Not started |
| EX3 (3.1, 3.2, Sprint 3) | 15, 16, 17, 27 | – | – | Not started |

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
| Delta hook prepends new posts and dedupes by `_id` | Implemented (`mergePost`); live test in EX1 once the API emits events |
| Zero missing-key / React warnings in Console | Pass – remaining entries are API-offline, StrictMode WS teardown and the Grammarly extension |

### Evidence
Report screenshots ex0-01 … ex0-13 (auth dialog, validation, Firebase errors, signed-in state, Sprint 1 layout,
stories, upload preview, mobile view with Console).