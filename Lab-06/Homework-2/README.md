# Lab 06 – Homework 2: Custom Web-Dev MCP Server & QA Agent

**Student:** Pham Minh Quan — **Student ID:** 24521448

A custom **MCP server v2** with three typed dev tools and a bounded **ToolLoopAgent** that uses them to audit
the Homework 1 app for leaked secrets and a local route for WCAG 2.2 AA problems, then proposes fixes that a
human must approve before any file changes. Spec: slide 20; code contracts: slides 26, 27 and 31.

## What the spec asks and where it is

| Spec item (slide 20 / 31) | Implementation | Proof |
|---|---|---|
| Tool 1 `scan_env_secrets`: read-only AST + regex scan for exposed keys, unmasked tokens, uncommitted `.env` | `src/tools/scanEnvSecrets.ts`: Babel AST over `.js/.ts/.jsx/.tsx` (string literals, `import.meta.env.VITE_*`), regex for `.json/.html`, provider key shapes, `.env` checked with `git ls-files` / `git check-ignore`; values always masked | 6 tests, `npm run scan`, hw2-01 |
| Tool 2 `audit_wcag_route`: Playwright accessibility tree, WCAG 2.2 AA | `src/tools/auditWcagRoute.ts`: headless Chromium, `page.ariaSnapshot()` (heading order, h1) + `@axe-core/playwright` with the WCAG 2.0/2.1 A/AA and 2.2 AA tags; only allow-listed local origins | 3 tests (one in a real browser), hw2-02 |
| Tool 3 `propose_a11y_patch` [MUTATING]: unified diff, explicit human approval | `src/tools/proposeA11yPatch.ts`: one exact find/replace in `.tsx/.jsx/.html/.css` inside `PATCH_ROOT`, unified diff via `diff`; the runner shows the diff before asking `y/N` | 7 tests, hw2-03 |
| `readOnlyHint` true / true / false (slide 31) | `annotations` on each `registerTool` (`destructiveHint: true` on the patch tool) | `mcpServer.test.ts` |
| `stopWhen: isStepCount(15)` | `src/agent/devAgent.ts` (`MAX_STEPS = 15`); the runner passes only the budget left after each approval pause, so one task never exceeds 15 steps in total | `devAgent.test.ts` (cap + "never above 15") |
| `toolApproval: { propose_a11y_patch: 'user-approval' }` | `createDevAgent`; approvals are HMAC-signed with a per-run secret (`experimental_toolApprovalSecret`) | approval pause / approve / reject / forged replay tests, hw2-03…06 |
| stdio logs only on stderr | every log uses `console.error`; stdout carries JSON-RPC only | `mcpServer.test.ts` "writes only JSON-RPC to stdout" |
| `outputSchema` + `structuredContent`; `isError: true` on recoverable failures (slides 26, 28-C) | `src/lib/toolResult.ts` (`ok` / `fail`) used by every tool | `mcpServer.test.ts` (path outside root → tool error, not crash) |
| AGENTS.md at repository root | `/AGENTS.md` (repo-wide rules, points to `Lab-06/AGENTS.md`) | – |

## Structure

```text
Homework-2/mcp-dev-agent/
├── src/
│   ├── server.ts                 stdio entry: loads config, serveStdio, logs to stderr
│   ├── mcpServer.ts              createDevServer(): registers the three tools
│   ├── config.ts                 SCAN_ROOT, PATCH_ROOT, AUDIT_ALLOWED_ORIGINS, CHROME_PATH, allowlist
│   ├── tools/
│   │   ├── scanEnvSecrets.ts     tool 1 (read-only)
│   │   ├── auditWcagRoute.ts     tool 2 (read-only)
│   │   └── proposeA11yPatch.ts   tool 3 (mutating, approval only)
│   ├── lib/                      paths.ts (resolveInside), mask.ts, toolResult.ts
│   ├── agent/
│   │   ├── devAgent.ts           ToolLoopAgent: instructions, isStepCount(15), toolApproval
│   │   ├── mcpClient.ts          @ai-sdk/mcp client that spawns the server over stdio
│   │   └── run.ts                CLI runner: approval prompt with diff, step budget across rounds
│   └── __tests__/                27 Vitest tests (mock model, real MCP stdio, real headless browser)
├── fixtures/broken-page/         page with 5 deliberate WCAG problems (never edited in place)
├── scripts/                      scan.ts, audit-route.ts, sandbox.ts, serve.ts
├── secret-allowlist.json         reviewed public keys, by SHA-256 fingerprint + reason
└── .env.example                  GOOGLE_GENERATIVE_AI_API_KEY, GEMINI_MODEL, roots, origins
```

## Tools

| Tool | Input | Output (`structuredContent`) | Limits |
|---|---|---|---|
| `scan_env_secrets` | `dir` (relative to `SCAN_ROOT`) | `{ root, dir, filesScanned, count, findings[{ file, line, rule, severity, detail }] }` | reads only inside `SCAN_ROOT`; skips `node_modules`, `.git`, `coverage`, `.vite`, `.sandbox`, `test-results`; secret values masked + fingerprint |
| `audit_wcag_route` | `url` | `{ url, violationCount, violations[{ source: axe \| aria-snapshot, id, impact, help, targets }] }` | origin must be in `AUDIT_ALLOWED_ORIGINS` (no SSRF); nothing is clicked or typed |
| `propose_a11y_patch` | `file, find, replace, reason` | `{ file, diff }` (diff = what was written) | only inside `PATCH_ROOT`; markup/style files only; `find` must match exactly once; replacement ≤ 2000 chars; writes are serialized (one file write at a time) |

Severity rules of `scan_env_secrets`: **critical** = key shape or secret `VITE_*` in source or build output,
or a committed / not-ignored `.env`; **medium** = secret in a git-ignored local file; **info** = a key a
human reviewed and listed in `secret-allowlist.json` (the Firebase web API key in `client/dist`, which is
public by design). `npm run scan` exits 1 on any critical/high finding, so it can be a CI gate.

## Agent flow

1. `scan_env_secrets` on `client/src`, `server/src`, `client/dist` and `audit_wcag_route` on the sandbox page.
2. One `propose_a11y_patch` call per violation in the same step (parallel calls). The loop **pauses**: the
   SDK returns `tool-approval-request`s instead of running the tool.
3. The runner prints each unified diff and asks `Apply this patch? (y/N)`. Approved calls run, rejected ones
   go back to the model as `execution-denied`.
4. The agent re-runs `audit_wcag_route` once and writes a summary (findings, violations before/after,
   patches applied/rejected). Total steps across all rounds ≤ 15.

## Run

```powershell
cd Lab-06\Homework-2\mcp-dev-agent
npm install
npx playwright install chromium          # or set CHROME_PATH to an installed Chrome
copy .env.example .env                   # GOOGLE_GENERATIVE_AI_API_KEY (never commit .env)

npm run typecheck
npm test                                 # 27 tests, no API key needed (mock model)
npm run scan -- client/src server/src client/dist   # tool 1 without MCP (exit 1 on critical/high)

# Terminal A (keeps running): fresh copy of the broken page + static server on 127.0.0.1:5180
npm run sandbox
npm run serve
# Terminal B
npm run audit:route                      # tool 2 without MCP: 5 violations before the agent
npm run agent                            # the agent; every patch asks "Apply this patch? (y/N)"
npm run audit:route                      # after: 0 violations, or only the rejected ones
```

`npm run server` starts the MCP server alone on stdio (for an MCP client such as Claude Desktop or the
MCP Inspector); it never prints to stdout outside JSON-RPC.

## Results (real runs on Windows, `gemini-3.5-flash-lite`)

| Run | What happened | Evidence |
|---|---|---|
| Secret scan of Homework 1 | `client/src` 0, `server/src` 0 (21 files each), `client/dist` 1 info finding (Firebase web key, allow-listed) | hw2-01 |
| Route audit before | 5 violations: `button-name`, `color-contrast`, `html-has-lang`, `image-alt`, `heading-level-skipped`; `https://example.com` refused by the origin allowlist | hw2-02 |
| Agent, all approved | 5 diffs shown, 5 approved, 5 applied; agent summary "After: 0 violations"; 4 of 15 steps | hw2-03, hw2-04 |
| Independent audit after | `0 violation(s)` | hw2-05 |
| Agent, one rejected | `button-name` patch rejected → not written; 4 applied; audit after: 1 violation (`button-name`) | hw2-06 |

The two runs labelled the same icon button differently (`"Close dialog"`, then `"Delete evidence"`): the
page does not say what the button does, so the model can only guess. This is why the mutating tool is
behind human approval, and why the reviewer sees the exact diff.

## Security decisions
- **Least privilege:** the model only receives the three tools (`pickDevTools`); two are read-only and
  autonomous, the mutating one always needs `user-approval`.
- **Bounded file access:** `resolveInside` rejects `..` and absolute paths outside the root, for
  both the scan root and the patch root. The agent patches a disposable copy (`.sandbox/`), never `fixtures/`.
- **No SSRF:** `audit_wcag_route` opens only `AUDIT_ALLOWED_ORIGINS` (default `127.0.0.1:5180`, `localhost:5173`).
- **No secret output:** scan results show masked values + a SHA-256 fingerprint; the runner prints only
  `statusCode` and `message` on model errors, never the SDK error object (rule W11).
- **Signed approvals:** an approval replayed into another run (different secret) is rejected by the SDK.
- **Gemini key:** only in `.env` (git-ignored), never in the allowlist, chat or screenshots.

## Known limitations
- The model sometimes proposes a patch the human already rejected (seen once, in a run before the
  final fixes); the second proposal is still gated, so nothing is written without a new approval.
- `propose_a11y_patch` is a text edit, not an AST refactor; it is limited to one exact match per call.
- Playwright MCP (`@playwright/mcp`) is used by the EX2 agent; HW2 follows slide 31 and drives Playwright
  directly inside `audit_wcag_route`.
