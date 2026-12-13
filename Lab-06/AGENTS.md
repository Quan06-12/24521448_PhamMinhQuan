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

## Always
- Run the package's checks before finishing: client `npm run build && npm run lint && npm test`;
  server `npm run typecheck`; mcp-audit-server and agent `npm run typecheck && npm test`; e2e `npm test`.
- Keep TypeScript strict. No `any`, no `!` on DOM lookups, `import type` for types.
- Parse every network payload with Zod (`safeParse`) before it reaches state or the database.
- Use semantic, labelled elements: `<button>` with `aria-pressed`/`aria-label`, `<label htmlFor>` + `useId`.
- Media goes browser → Cloudinary with a server signature; MongoDB stores the CDN URL only.
- Conventional Commits, scope `lab6-exN`, one verified change per commit.

## Never
- Never import `gridfs-stream`, `multer-gridfs-storage`, `form-data` (browser), Firebase v8/compat,
  `ReactDOM.render`, MCP v1 `server.tool()` / `SSEServerTransport`.
- Never put a secret in `VITE_*` variables or client code; never commit `.env`, `.env.local`,
  `*service-account*.json`.
- Never print error objects from SDKs (they can contain credentials); log `message` and status only.
- Never run an agent loop without `stopWhen`, and never give it a mutating tool without `needsApproval`.
- Never edit files outside `Exercises/client/src` from an agent (`applyPatch` refuses it).
- Never give the agent Playwright tools that run code or touch files (`browser_evaluate`, `browser_run_code_unsafe`,
  `browser_file_upload`); keep `BROWSER_TOOL_ALLOWLIST` read-only.

## Definition of done
Build, lint, tests and typecheck green in CI (`.github/workflows/lab6-ci.yml`), docs updated
(`TASK_DECOMPOSITION.md`, `COMMIT_HISTORY.md`, `AI_FAILURE_AUDIT.md`).
