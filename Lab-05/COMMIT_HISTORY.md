# Lab 05 atomic commit history

| Scope | Commit | Change |
| --- | --- | --- |
| Exercise 0 | `89c0dbd` | feat(lab05-ex0): complete split context reducer and zero-effect derived pagination |
| Exercise 1 | `1e998c8` | feat(lab05-ex1): complete 60fps reels with IntersectionObserver and Mongoose 8 atomic |

Note: `89c0dbd` also created `README.md`, `TASK_DECOMPOSITION.md`, `project-rules.md` and
`.env.example` as empty files; they were filled in `c998dee`.

## Step 0 – alignment with Lab 04

| Scope | Commit | Change |
| --- | --- | --- |
| Lab 05 docs | `c998dee` | docs(lab5): fill readme, rules, env template and task decomposition |
| Exercise 0 | `098a8ba` | refactor(lab5-ex0): move context hooks to appContext.js, fixtures as initial state, memo ThemeToggle |
| Exercise 0 | `0484b6d` | style(lab5): move global tokens to global.css and remove vite boilerplate |
| Exercise 1 | `b340d84` | fix(lab5-ex1): handle fetch errors and add H.264 sample clips |
| Exercise 1 | `c0b3e0c` | fix(lab5-ex1): return 400 for malformed reel ids; add stress-endorse script |
| Lab 05 docs | (next commit) | docs(lab5): record step 0 commits and observed AI incidents |

Note: the `git rm` of the Vite boilerplate (`App.css`, `index.css`, `assets/`, `client/README.md`)
was already staged and landed in `c998dee` instead of `0484b6d`. History was not rewritten.

### Verification evidence (Word report)
- `npm run lint` → 0 problems; `npm run build` → built.
- React Profiler: `ThemeToggle (Memo)` "Did not client render" on page change; target 54×44 px.
- `npm run stress` → 50/50 HTTP 200, endorsements 0 → 50, PASS.
- `PATCH /api/v2/reels/abc/endorse` → 400.
- API stopped → "Failed