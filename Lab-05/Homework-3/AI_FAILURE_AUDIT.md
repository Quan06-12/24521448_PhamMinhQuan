# Homework 3 – AI Failure Audit

Only problems that actually happened are logged. Tool for all entries: Claude.

| ID | Finding | Severity | Fix | Status |
|---|---|---|---|---|
| HW3-AUD-01 | `.drawer-toggle { display: none }` lost to `.touch-btn { display: inline-flex }` from `global.css` (same specificity, loaded later) → toggle visible on wide screens | Low | Two-class selector `.workspace-header .drawer-toggle` | Fixed |
| HW3-AUD-02 | Deployed API returned 503 "Auth is not configured": `firebaseAdmin.js` was still the Exercises version that only reads a JSON file path | Medium | Read `FIREBASE_SERVICE_ACCOUNT_BASE64` first, then the file path (`9255f42`) | Fixed |
| HW3-AUD-03 | `CLIENT_ORIGIN` entered with a trailing slash → `cors()` exact match failed → "Failed to fetch" on Vercel | Medium | Strip trailing slashes when parsing the origin list | Fixed |
| HW3-AUD-04 | Slide puts `aria-expanded` on the drawer `div` (not allowed on a generic element) | Medium | `aria-expanded` + `aria-controls` on the toggle button; drawer uses `data-open` | Fixed (deviation) |
| HW3-AUD-05 | Slide middleware uses namespaced `admin.auth()` | Low | Modular `getAuth()` from `firebase-admin/auth` | Fixed (deviation) |

### HW3-AUD-02 – Hosting credential path never exercised (Medium)
- **Root cause:** the folder was scaffolded by copying Exercises; the replacement `firebaseAdmin.js` was planned but the old file was
  committed. Locally the old file worked because the JSON file exists, so the bug only showed on Render (no file there).
- **Proof:** Render log `GOOGLE_APPLICATION_CREDENTIALS missing` and POST 503 → after `9255f42`, no warning in the log and the
  message is saved and broadcast.
- **Prevention:** after scaffolding by copy, check that every planned file differs from its source (`git diff --no-index`).

### HW3-AUD-03 – Exact-match CORS origin (Medium)
- **Root cause:** the browser sends `Origin` without a trailing slash; the origin list was split but not normalised.
- **Proof:** with `https://<app>.vercel.app/` in `CLIENT_ORIGIN` the room list was empty and POST failed; after the fix the same
  value works.

## Environment notes (not AI errors)
- Render free tier sleeps; the first request after idle can fail while the instance starts.
- Firebase popup sign-in logs a COOP warning in the console.