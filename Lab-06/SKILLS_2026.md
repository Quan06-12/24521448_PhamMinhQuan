# Exercise 3.2 – Web developer skills for 2026 (self-assessment)

How Lab 06 maps to the skills slide 16 lists, with evidence from this repository.

| Skill | What I did in Lab 06 | Evidence | Next step |
|---|---|---|---|
| TypeScript + runtime validation | Strict TS everywhere, Zod v4 contracts shared by REST, Pusher and forms | `client/src/types`, `server/src/schemas` | Share schemas between client and server in one package |
| Modern React (19) | `createRoot`, hooks with clean subscriptions, AbortController, optimistic merge | `useAuth`, `useSocialFeed`, `EvidenceUploadForm` | Server Components / Actions in a Next.js project |
| Accessibility (WCAG 2.2 AA) | Native `<dialog>`, labelled inputs, `aria-pressed`, 44 px targets, skip link, `<progress>` | `AuthDialog.tsx`, `global.css`, MCP `audit_wcag_buttons` | Add axe-core checks to Playwright |
| Security by default | Firebase token guard, signed direct upload, magic bytes, Zod env, CORS allowlist, no secrets in bundle | `server/src/middleware`, `verify-sprint2.ts` (15/15) | Rate limiting, CSP headers |
| Cloud media & real-time | Cloudinary signed upload, Change Streams → Pusher deltas | `routes/media.ts`, `changeStream.ts` | Background image moderation webhook |
| AI-assisted development | Used AI with an audit trail: 6 real AI failures logged with root cause and fix | `AI_FAILURE_AUDIT.md` | Write AGENTS.md rules from each new failure |
| Building AI tools (MCP + agents) | Custom MCP server v2, bounded ToolLoopAgent with human approval for edits | `mcp-audit-server`, `agent` | Expose the server over Streamable HTTP with auth |
| Testing & CI | Vitest for pure logic, typecheck/lint/build gates in GitHub Actions | `__tests__`, `lab6-ci.yml` | Playwright end-to-end with a seeded test account |

## Reflection
The most valuable habit from this lab is verification over trust: every AI suggestion was compiled,
tested or run before committing, and the failures that slipped through (wrong template claim, secret printed
by a diagnostic script) became rules in `AGENTS.md` and `project-rules.md`.
