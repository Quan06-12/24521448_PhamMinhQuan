# AGENTS.md – Lab 06 (read this before changing code)

Instructions for AI coding agents (Claude Code, Copilot, Cursor, the Lab 6 ToolLoopAgent) working in `Lab-06/`.
Human rules live in `project-rules.md`; this file is the short, machine-oriented version (slide 15).

## Layout
| Path | What | Commands |
|---|---|---|
| `Exercises/client` | React 19 + Vite + TypeScript strict | `npm run dev`, `npm run build`, `npm run lint`, `npm test` |
| `Exercises/server` | Express 5 + Mongoose 8 API (TS strict) | `npm run dev`, `npm run typecheck`, `npm run verify:sprint2` |
| `Exercises/mcp-audit-server` | MCP server v2: `check_env_leaks`, `audit_wcag_buttons` | `npm start` (stdio), `npm test`, `npm run audit -- client/src` |
| `Exercises/agent` | ToolLoopAgent (Gemini) using the audit MCP + read-only Playwright MCP tools | `npm test`, `npm start` |
| `Exercises/e2e` | Playwright + axe-core against the production build (API mocked) | `npm test` |
| `Homework-1/server` | HW1 API on port 5001: sign (post/story, ttl), posts + verify, 24 h stories (TTL) | `npm run dev`, `npm run typecheck`, `npm run verify:hw1` |
| `Homework-1/client` | HW1 client: stories carousel, post/story upload, server-backed Verify | `npm run dev`, `npm run build`, `npm run lint`, `npm test` |
| `Homework-2/mcp-dev-agent` | HW2 MCP server (`scan_env_secrets`, `audit_wcag_route`, `propose_a11y_patch`) + bounded QA agent | `npm run typecheck`, `npm test`, `npm run scan`, `npm run server` (stdio), `npm run agent` |
| `Homework-3/server` | HW3 tracker API: streak/table logic, admin results, fan reactions, Change Streams → Pusher | `npm run dev`, `npm run typecheck`, `npm test`, `npm run seed`, `npm run verify:hw3` |
| `Homework-3/client` | HW3 tracker UI with Sentry RUM | `npm run dev`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run e2e` |

## Always
- Run the package's checks before finishing: client `npm run build && npm run lint && npm test`;
  server `npm run typecheck`; mcp-audit-server, agent and `Homework-2/mcp-dev-agent` `npm run typecheck && npm test`;
  e2e `npm test`; `Homework-3/server` `npm run typecheck && npm test`; `Homework-3/client`
  `npm run typecheck && npm run lint && npm test && npm run e2e`.
- Run `npm audit` after adding or upgrading a dependency; a high or critical advisory blocks the change (HW3 CI checks it).
- HW3: compute the table and streak from stored results (`league.ts`), never keep counters; every write carries a
  `clientRequestId` so a double-click or retry cannot create a second result.
- Keep TypeScript strict. No `any`, no `!` on DOM lookups, `import type` for types.
- Parse every network payload with Zod (`safeParse`) before it reaches state or the database.
- Use semantic, labelled elements: `<button>` with `aria-pressed`/`aria-label`, `<label htmlFor>` + `useId`.
- Media goes browser → Cloudinary with a server signature; MongoDB stores the CDN URL only.
- Take the user's uid and display name from the verified Firebase token, never from the request body.
- Conventional Commits, scope `lab6-exN` / `lab6-hwN`, one verified change per commit.

## Never
- Never import `gridfs-stream`, `multer-gridfs-storage`, `form-data` (browser), Firebase v8/compat,
  `ReactDOM.render`, MCP v1 `server.tool()` / `SSEServerTransport`.
- Never put a secret in `VITE_*` variables or client code; never commit `.env`, `.env.local`,
  `*service-account*.json`.
- Never print error objects from SDKs (they can contain credentials); log `message` and status only.
- Never let Sentry send events from CI or Playwright runs (leave `VITE_SENTRY_DSN` empty there) or attach trace
  headers to hosts other than our API.
- Never run an agent loop without `stopWhen` (HW2: `isStepCount(15)` across all approval rounds), and never give it a
  mutating tool without `needsApproval` / `toolApproval: 'user-approval'`.
- Never edit files outside `Exercises/client/src` from the EX2 agent (`applyPatch` refuses it), or outside
  `PATCH_ROOT` (default `.sandbox/broken-page`) from the HW2 agent; never patch `fixtures/` directly.
- Never let `audit_wcag_route` open an origin that is not in `AUDIT_ALLOWED_ORIGINS`.
- Never add an API key that is not public by design to `secret-allowlist.json`; every entry needs a reason.
- Never accept a media URL outside the caller's own Cloudinary folder for that purpose
  (`lab6-hw1/<uid>/posts/` or `lab6-hw1/<uid>/stories/`, checked by `isOwnedMediaUrl`).
- Never give the agent Playwright tools that run code or touch files (`browser_evaluate`, `browser_run_code_unsafe`,
  `browser_file_upload`); keep `BROWSER_TOOL_ALLOWLIST` read-only.

## Definition of done
Build, lint, tests and typecheck green in CI (`.github/workflows/lab6-ci.yml`; HW3 also `.github/workflows/ci.yml`), docs updated
(`TASK_DECOMPOSITION.md`, `COMMIT_HISTORY.md`, `AI_FAILURE_AUDIT.md`).