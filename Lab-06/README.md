# Lab 06 – Media Social Architecture, AI Agents for Web Dev & 2026 Career Readiness

**Student:** Pham Minh Quan — **Student ID:** 24521448

## Overview
Lab 06 builds on Lab 05 (split-context reducer, reels, Change Streams, WebMCP) and moves the stack to
production standards: React 19 `createRoot` + TypeScript strict + Zod runtime schemas, signed direct media
uploads (Cloudinary) instead of GridFS, a custom MCP server v2 with a bounded ToolLoopAgent, and CI gates
(typecheck, ESLint, Vitest, Playwright). Repository-wide agent rules are in the root `AGENTS.md`.

## Project Structure

```text
Lab-06/
├── Exercises/            # One integrated app; each exercise extends the previous one
│   ├── client/           # React 19 + TypeScript strict + Vite (EX0, EX1 upload UI)
│   ├── server/           # Express 5 + Mongoose 8 + TypeScript (EX1)
│   ├── mcp-audit-server/ # Custom MCP server v2 (EX2, Sprint 3)
│   ├── agent/            # ToolLoopAgent + read-only Playwright MCP (EX2.2)
│   └── e2e/              # Playwright + axe-core tests (EX3)
├── Homework-1/            # Media social platform (stories, signed upload, verify)
├── Homework-2/            # mcp-dev-agent: MCP server v2 (3 tools) + bounded QA agent
├── Homework-3/            # Man Dan FC tracker: server (Express 5 + Mongoose 9) + client (React 19, Sentry, Playwright)
├── AGENTS.md
├── SKILLS_2026.md
├── .env.example
├── AI_FAILURE_AUDIT.md
├── COMMIT_HISTORY.md
├── README.md
├── TASK_DECOMPOSITION.md
└── project-rules.md
```

Same reason as Lab 05 for one app: Sprint 2 uploads into the Sprint 1 feed, and Sprint 3 audits that feed.
Folders marked for EX1–EX3 are created when those exercises start.

## Exercises

| Exercise | Topic | Main files | Status |
|---|---|---|---|
| 0.1 | React 19 `createRoot`, TS strict, auth hygiene, accessible `<dialog>` | `client/src/main.tsx`, `hooks/useAuth.ts`, `components/AuthDialog.tsx`, `types/auth.ts` | Completed |
| 0.2 | Native `FormData`, stable keys, Pusher delta sync with teardown | `hooks/useSocialFeed.ts`, `components/EvidenceUploadForm.tsx`, `components/PostStream.tsx` | Completed |
| Sprint 1 | Typed social evidence feed: Stories, upload form shell, post stream | `components/StoriesStrip.tsx`, `components/EvidencePostCard.tsx`, `App.tsx`, `styles/global.css` | Completed |
| 1.1 | Replace GridFS with signed direct upload (Cloudinary) | `server/src/routes/media.ts`, `server/src/lib/cloudinary.ts`, `client/src/lib/api.ts` | Completed |
| 1.2 | Express 5 signing API, Mongoose 8, Multer ≥ 2.3.0 guards | `server/src/app.ts`, `server/src/models/Post.ts`, `server/src/middleware/*.ts`, `server/src/routes/posts.ts` | Completed |
| Sprint 2 | End-to-end authenticated image upload | `client/src/components/EvidenceUploadForm.tsx`, `server/src/changeStream.ts`, `server/scripts/verify-sprint2.ts` | Completed |
| 2.1 | Custom MCP server (v2 SDK) | `mcp-audit-server/src/index.ts`, `src/audits.ts` | Completed |
| 2.2 | ToolLoopAgent with `stopWhen`, approval-gated `applyPatch`, read-only Playwright MCP | `agent/src/qaAgent.ts`, `agent/src/index.ts`, `agent/src/applyPatch.ts` | Completed |
| 3.1 | AGENTS.md + CI gates (5 jobs) | `AGENTS.md`, `.github/workflows/lab6-ci.yml`, `__tests__/`, `e2e/` | Completed |
| 3.2 | 2026 web developer skills | `SKILLS_2026.md` | Completed |
| Sprint 3 | Web-dev audit & QA agent | MCP tools run by the agent and by CI (`npm run audit`) | Completed |

## Homeworks

| Homework | Description | Status |
|---|---|---|
| Homework 1 | #JusticeForHimassTanVuu Media Social Platform – stories carousel (24 h TTL), signed post/story upload, server-backed Verify ([README](Homework-1/README.md)) | Completed |
| Homework 2 | Custom Web-Dev MCP Server & QA Agent – `scan_env_secrets`, `audit_wcag_route`, approval-gated `propose_a11y_patch`, ToolLoopAgent with `isStepCount(15)` ([README](Homework-2/README.md)) | Completed |
| Homework 3 | Man Dan FC Streak Tracker, CI/CD & Observability – live losing streak, 2nd-from-bottom gap, fan reaction stories, `ci.yml`, Sentry RUM, Lighthouse Accessibility 100 ([README](Homework-3/README.md), [live](https://24521448-pham-minh-quan-6vlh.vercel.app)) | Completed |

## Run

```bash
# Server (EX1) - Express 5 + Mongoose 8 on http://localhost:5000
cd Exercises/server
cp .env.example .env         # MongoDB Atlas, Firebase service account, Pusher, Cloudinary
npm install
npm run dev                  # connects Mongo, starts the Change Stream, then listens
npm run typecheck            # tsc --noEmit (strict)
npm run verify:sprint2       # 15 security checks against the running API (needs VERIFY_* in .env)

# Client (EX0 + EX1 upload UI)
cd Exercises/client
cp .env.example .env.local   # Firebase + Pusher public values, VITE_API_BASE_URL
npm install
npm run dev                  # http://localhost:5173
npm run build                # tsc -b (strict) + vite build
npm test                     # Vitest

# MCP audit server + agent (EX2)
cd Exercises/mcp-audit-server && npm install && npm test && npm run audit -- client/src client/dist
cd Exercises/agent && npm install && copy .env.example .env   # GOOGLE_GENERATIVE_AI_API_KEY
npm test                     # offline safety tests (approval gate, stopWhen, tool allowlist)
npm start                    # agent audits the client; every applyPatch asks "Approve? (y/N)"

# E2E (EX3) - builds the client and runs Playwright + axe on desktop and mobile
cd Exercises/e2e && npm ci && npx playwright install chromium && npm test

# Homework 1 - server on 5001, client on 5173 (see Homework-1/README.md)
cd Homework-1/server && npm install && npm run dev      # second terminal: npm run verify:hw1
cd Homework-1/client && npm install && npm run dev

# Homework 2 - MCP dev agent (see Homework-2/README.md)
cd Homework-2/mcp-dev-agent && npm install && npx playwright install chromium
npm test                     # 27 tests, no API key needed
npm run sandbox && npm run serve   # terminal A: broken page on http://127.0.0.1:5180
npm run agent                # terminal B: needs GOOGLE_GENERATIVE_AI_API_KEY in .env; y/N per patch
```

- Firebase: Email/Password sign-in must be enabled (Authentication → Sign-in method).
- MongoDB must be a replica set (Atlas) for Change Streams.
- The Cloudinary API key must be allowed to create assets in its product environment (see AI_FAILURE_AUDIT, OPS-01).

## Technologies
- React 19, TypeScript (strict), Vite, Zod v4
- Firebase v10+ modular SDK, pusher-js
- Express 5, Mongoose 8, firebase-admin (modular), Cloudinary signed upload, Multer 2.5, Pusher, tsx
- `@modelcontextprotocol/server` v2, AI SDK (`ToolLoopAgent`, `@ai-sdk/mcp`, Gemini), `@playwright/mcp`
- Vitest, Playwright + `@axe-core/playwright`, ESLint, GitHub Actions

## Development Guidelines
Follow `project-rules.md`, track progress in `TASK_DECOMPOSITION.md`, record real AI mistakes in
`AI_FAILURE_AUDIT.md`, and list commits in `COMMIT_HISTORY.md`. Secrets go in `.env` / `.env.local`
(never committed); see `.env.example`. Screenshots are kept in the lab report.