# AGENTS.md – repository root

Rules for AI coding agents (Claude Code, Copilot, Cursor, the Lab 6 ToolLoopAgents) working anywhere in this
repository. Each lab folder can add stricter rules; for `Lab-06/` read [`Lab-06/AGENTS.md`](Lab-06/AGENTS.md)
before changing code there.

## Repository
- One folder per lab (`Lab-01` … `Lab-06`); each lab has its own README, `TASK_DECOMPOSITION.md`,
  `COMMIT_HISTORY.md`, `AI_FAILURE_AUDIT.md` and `project-rules.md`. Work only inside the lab you were asked about.
- CI: `.github/workflows/lab6-ci.yml` (Lab 06 packages, including `Lab-06/Homework-2/mcp-dev-agent`) and
  `.github/workflows/ci.yml` (Lab 06 Homework 3 server + client, on push and pull request).

## Approved stack (Lab 06)
- Frontend: React 19 (`createRoot`), TypeScript strict, Zod v4, Vite, Firebase v10+ modular SDK.
- Backend: Express 5, Mongoose 8 (Homework 3: Mongoose 9, see AUD-18), Cloudinary signed direct upload, Multer ≥ 2.3.0.
- Observability: `@sentry/react` with `browserTracingIntegration()`, off when `VITE_SENTRY_DSN` is empty.
- Agents: `@modelcontextprotocol/server` v2 (`registerTool`, stdio), AI SDK `ToolLoopAgent` with
  `stopWhen: isStepCount(15)` and `toolApproval: 'user-approval'` on every mutating tool.

## Mandatory verification before finishing
1. `npm run typecheck` (or `npm run build`, which runs `tsc -b`) with 0 errors in the package you changed.
2. `npm test` (Vitest) green.
3. `npm run lint` where the package has it; `npm test` in `Lab-06/Exercises/e2e` for UI changes (Playwright + axe).

## Forbidden
- Committing `.env`, `.env.local`, `*service-account*.json`, private keys or any API key.
- `gridfs-stream`, `multer-gridfs-storage`, `ReactDOM.render`, Firebase v8 / `firebase/compat`,
  Node `form-data` in browser code, `*.herokuapp.com` URLs.
- MCP v1 `server.tool()` / `SSEServerTransport`; writing anything but JSON-RPC to an MCP server's stdout.
- An agent loop without `stopWhen`, or a tool that writes files without human approval.
- Printing SDK error objects (they can contain credentials); log status and `message` only.
- Editing files outside the folder the task names, or rewriting pushed git history.

## Commits
Conventional Commits with a lab scope (`lab6-hw2`, `lab5-ex1`, …), one verified change per commit.
