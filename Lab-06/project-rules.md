# Lab 06 – Project Rules (AI Governance)

Lab 04 and Lab 05 rules still apply (semantic HTML, accessible forms, AbortController, derived state,
leak-free real-time, Conventional Commits). This file lists only what Lab 06 adds or tightens.

## 1. Stack
- Client: React 19 + Vite + **TypeScript strict**, Zod v4, Firebase v10+ modular SDK, `pusher-js`.
- Server (EX1): Express 5, Mongoose 8 (not 9), Cloudinary signed upload, Multer ≥ 2.3.0, `firebase-admin`.
- Agents (EX2): `@modelcontextprotocol/server` v2 + `zod/v4`, AI SDK `ToolLoopAgent`, `@playwright/mcp`.
- Banned: `ReactDOM.render`, Firebase v8 namespaces / `firebase/compat`, `gridfs-stream`,
  `multer-gridfs-storage`, Node `form-data` in browser code, `*.herokuapp.com` URLs, MUI v4 `makeStyles`,
  Create React App, MCP v1 `server.tool()` / `SSEServerTransport`, agent `maxSteps` without approval gates.

## 2. TypeScript & Runtime Contracts
- `strict: true` plus `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitReturns`.
- No `any`, no non-null `!` on DOM lookups (check and throw instead).
- Every network payload (REST response, Pusher event, form input) passes a Zod `safeParse` before it
  reaches state. Types come from `z.infer`, never written twice.
- Type-only imports use `import type` / `type` (required by `verbatimModuleSyntax`).

## 3. React 19
- Mount with `createRoot(container).render(<StrictMode>…)`.
- Subscriptions (`onAuthStateChanged`, Pusher) run in effects with `[]` deps and always return a cleanup.
- After an `await` in an event handler, never read `event.currentTarget`; capture the element first.
- Mapped lists use a stable `key={item._id}` on the element returned by `.map()`.

## 4. Accessibility (WCAG 2.2 AA)
- Interactive elements are `<button>` / links, never clickable `<div>`; toggles expose `aria-pressed`.
- Every input has a `<label htmlFor>` linked through `useId()`; errors use `aria-invalid` + `aria-describedby`.
- Modals use native `<dialog>` + `showModal()`.
- Targets ≥ 44×44 px, text contrast ≥ 4.5:1, visible `:focus-visible` ring, skip link, reduced motion respected.

## 5. Media & Forms
- Use the browser `FormData`; never set a manual multipart `Content-Type`/boundary.
- Client guard before any request: JPEG/PNG/WebP only, ≤ 5 MB. The server re-validates (two tiers).
- Object URLs for previews are revoked when replaced and on unmount.
- Media bytes never pass through Express memory for posts; only the CDN URL is stored (EX1).

## 6. Security
- Browser env values use `VITE_` and must be public by design (Firebase web config, Pusher key).
- Storage and admin secrets (Cloudinary API secret, Firebase private key) live only in the server `.env`.
- Commit `.env.example` only; a committed secret, Heroku URL, GridFS import or unguarded mutating
  agent tool costs −20 points.

## 7. Git, Docs & AI Audit
- Conventional Commits with scope `lab6-exN` / `lab6-hwN`, one verified slice per commit (~10 per exercise).
- Check every commit with `npm run build` run inside the package folder (not the repo root).
- After each EX/HW: update `TASK_DECOMPOSITION.md`, `COMMIT_HISTORY.md`, `AI_FAILURE_AUDIT.md`, README status.
- Log only AI mistakes that actually happened, with the 4-part post-mortem (prompt, faulty output,
  root cause, verified fix).