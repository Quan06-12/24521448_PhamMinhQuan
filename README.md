# Web Application Development — 2026

**Student ID:** 24521448  
**Student:** Pham Minh Quan

Exercises and homework for the Web Application Development course, one folder per lab.
From Lab 02 on, each lab keeps its own README, task decomposition, commit history, AI failure audit
and project rules next to the code.

## Repository Structure

```text
.
├── .github/workflows/      # GitHub Actions (Lab 06 CI gates)
├── AGENTS.md               # rules for AI coding agents (repository-wide)
├── Lab-01/                 # HTML, CSS, JavaScript
│   ├── Exercises/
│   └── Homeworks/          # homework-1 … homework-3 + docs
├── Lab-02/                 # Modern React, Virtual DOM & state machines
├── Lab-03/                 # React 19, Fiber hooks & concurrent UI (+ Bonus-Exercise)
├── Lab-04/                 # Multi-route SPA, context form engine & full-stack React 19
├── Lab-05/                 # Reducer architecture, reels, real-time & agentic web
└── Lab-06/                 # Media social architecture, AI agents for web dev & CI/CD
    # Lab-02 … Lab-06 each contain: Exercises/, Homework-1/2/3/, README.md,
    # TASK_DECOMPOSITION.md, COMMIT_HISTORY.md, AI_FAILURE_AUDIT.md, project-rules.md
```

## Labs

| Lab | Topic | Homeworks | Docs |
|---|---|---|---|
| [Lab 01](Lab-01) | HTML, CSS & JavaScript fundamentals | Production Portfolio · Drum Kit Engine · Resilient Event Hub | [Tasks](Lab-01/Homeworks/TASK_DECOMPOSITION.md) · [AI audit](Lab-01/Homeworks/AI_FAILURE_AUDIT.md) · [Rules](Lab-01/Homeworks/project-rules.md) |
| [Lab 02](Lab-02) | Modern React Architecture, Virtual DOM & State Machines | People directory · Concurrent FIFO audio queue · Midnight Market (11.11 flash sale) | [README](Lab-02/README.md) · [Tasks](Lab-02/TASK_DECOMPOSITION.md) · [AI audit](Lab-02/AI_FAILURE_AUDIT.md) |
| [Lab 03](Lab-03) | Production React 19, Fiber Hooks & Concurrent UI | Studio Drum Kit · 88-Key Piano & FIFO Sequencer · PUBG Championship & Airdrop Arena (+ Bonus state machine) | [README](Lab-03/README.md) · [Tasks](Lab-03/TASK_DECOMPOSITION.md) · [AI audit](Lab-03/AI_FAILURE_AUDIT.md) |
| [Lab 04](Lab-04) | Multi-Route SPA, Context Form Engine & Full-Stack React 19 | Photo & Evidence Gallery · Full-Stack Card-Swipe Deck · Fair-Play Appeal Tribunal | [README](Lab-04/README.md) · [Tasks](Lab-04/TASK_DECOMPOSITION.md) · [AI audit](Lab-04/AI_FAILURE_AUDIT.md) |
| [Lab 05](Lab-05) | Pure Reducer Architecture, Short-Video Reels, Real-Time & Agentic Web | Telemetry Reels Platform · Agentic WebMCP Copilot · Multi-Room Real-Time Chat & Deploy | [README](Lab-05/README.md) · [Tasks](Lab-05/TASK_DECOMPOSITION.md) · [AI audit](Lab-05/AI_FAILURE_AUDIT.md) |
| [Lab 06](Lab-06) | Media Social Architecture, AI Agents for Web Dev & 2026 Career Readiness | Media Social Platform ✅ · Web-Dev MCP Server & QA Agent ✅ · Man Dan FC Tracker, CI/CD & Observability ✅ | [README](Lab-06/README.md) · [Tasks](Lab-06/TASK_DECOMPOSITION.md) · [AI audit](Lab-06/AI_FAILURE_AUDIT.md) · [AGENTS.md](Lab-06/AGENTS.md) · [HW2](Lab-06/Homework-2/README.md) · [HW3](Lab-06/Homework-3/README.md) |

## Lab 06 at a glance

- **Exercises 0–3:** React 19 + TypeScript strict client, Express 5 + Mongoose 8 API, signed direct
  Cloudinary upload, Pusher delta feed, custom MCP server v2, bounded ToolLoopAgent, Playwright + axe e2e.
- **Homework 1 (completed):** incident Stories carousel with a 24 h TTL index, signed post/story upload
  (`ttl: 3600`), server-backed Verify Evidence — see [Lab-06/Homework-1](Lab-06/Homework-1/README.md).
- **Homework 2 (completed):** MCP server v2 with `scan_env_secrets`, `audit_wcag_route` and an approval-gated
  `propose_a11y_patch`, driven by a ToolLoopAgent with `isStepCount(15)` — see
  [Lab-06/Homework-2](Lab-06/Homework-2/README.md).
- **Homework 3 (completed):** live Man Dan FC losing-streak and 2nd-from-bottom tracker with fan reaction
  stories, `ci.yml` quality gate, Sentry errors + Core Web Vitals, deployed on Vercel + Render + Atlas —
  see [Lab-06/Homework-3](Lab-06/Homework-3/README.md) and the [live app](https://24521448-pham-minh-quan-6vlh.vercel.app).
- **CI:** [`.github/workflows/lab6-ci.yml`](.github/workflows/lab6-ci.yml) runs lint, typecheck, Vitest,
  Playwright, the HW2 agent safety tests and secret scans on every push touching `Lab-06/`;
  [`.github/workflows/ci.yml`](.github/workflows/ci.yml) is the HW3 quality gate (push and pull request).

## AI-Assisted Development

AI tools were used for task decomposition, implementation, debugging and code review. Every lab logs only
the AI mistakes that actually happened (prompt → faulty output → root cause → verified fix) in its
`AI_FAILURE_AUDIT.md`.

**AI Prompt History:** [Add shared chat link here]

## Screenshots

Screenshots and evidence for each lab are in the submitted lab reports (Word/PDF), not in this repository.