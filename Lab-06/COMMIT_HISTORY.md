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