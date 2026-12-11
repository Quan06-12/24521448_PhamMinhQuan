# Lab 05 – Pure Reducer Architecture, Short-Video Reels, Real-Time & Agentic Web

## Overview
This lab builds on Lab 04 (React Router v7, FormContext, Mongoose 8 REST):
a pure `useReducer` state machine split across State/Dispatch contexts, zero-effect derived
pagination, a 60fps vertical reels feed with `IntersectionObserver`, atomic `$inc` counters
in Express 5 / Mongoose 8, leak-free Pusher WebSockets fed by MongoDB Change Streams,
Firebase v10+ modular auth, and WebMCP tools with a human consent gate.

## Project Structure

```text
Lab-05/
├── Exercises/            # One integrated app; each sprint extends the previous one
│   ├── client/           # React 19 + Vite
│   └── server/           # Express 5 + Mongoose 8
├── Homework-1/           # Telemetry Reels Platform (client/ + server/)
├── Homework-2/           # Agentic WebMCP Evidence & Chat Copilot
├── Homework-3/           # Multi-Room Real-Time Chat & Deploy
├── .env.example
├── AI_FAILURE_AUDIT.md
├── COMMIT_HISTORY.md
├── README.md
├── TASK_DECOMPOSITION.md
└── project-rules.md
```

Why one app for the exercises (unlike Lab 04's Exercise-1/2/3): in Lab 05 every sprint integrates
the previous one (Sprint 3 needs the reducer from Sprint 1 and the server from Sprint 2).
The table below maps each exercise to its files.

## Exercises

| Exercise | Topic | Main files | Status |
|---|---|---|---|
| 0.1 | Pure `useReducer` + Split Context | `client/src/context/` | Completed |
| 0.2 | Zero-effect pagination + `@container` | `client/src/components/EvidenceGrid.jsx` | Completed |
| Sprint 1 | Evidence dashboard shell | `client/src/App.jsx`, `ThemeToggle.jsx` | Completed |
| 1.1 | 60fps reels, `IntersectionObserver`, CSS marquee | `ReelCard.jsx`, `ReelsFeed.jsx`, `styles/Reels.css` | Completed |
| 1.2 | Express 5 + Mongoose 8 atomic `$inc` | `server/models/EvidenceReel.js`, `server/routes/reels.js` | Completed |
| Sprint 2 | Reels wired to endorse API + stress test | `server/scripts/stress-endorse.mjs` | Completed |
| 2.1 | Leak-free `useRealtimeRoom` + Firebase v10+ | `client/src/hooks/`, `client/src/lib/firebase.js` | Completed |
| 2.2 | Change Streams + token-verified API | `server/changeStream.js`, `server/middleware/` | Completed |
| 3.1 | WebMCP read-only tool | `client/src/hooks/useEvidenceMcp.js`, `client/src/lib/webmcp.js` | Completed |
| 3.2 | Consent gate, `llms.txt`, `robots.txt` | `client/src/hooks/useWebMcpChatTools.js`, `client/public/llms.txt` | Completed |
| Sprint 3 | Real-time agentic chat workspace | `client/src/components/ChatRoom.jsx` | Completed |

## Homeworks

| Homework | Description | Status |
|---|---|---|
| Homework 1 | #JusticeForHimassTanVuu Telemetry Reels — HUD, derived filtering, idempotent `$inc` (409 on E11000) | Completed |
| Homework 2 | Agentic WebMCP Copilot — 3 typed tools, consent gate, `llms.txt`, `robots.txt` | Completed |
| Homework 3 | Multi-room chat — scoped Change Streams, Firebase token guard, `@container` drawer, deployed on Render + Vercel | Completed |

Homework 3 live demo: https://24521448-pham-minh-quan.vercel.app (API on Render free tier, first request after idle takes about 50 s).

## Run

```bash
# API (needs MongoDB; Ex 2.2 needs a replica set, see server/.env.example)
cd Exercises/server && cp .env.example .env && npm install && npm run seed && npm run dev
# Client
cd Exercises/client && cp .env.example .env.local && npm install && npm run dev
# Sprint 2 concurrency proof (API running)
cd Exercises/server && npm run stress
```

WebMCP in browsers without native support (dev only): the page exposes `window.__webmcp`,
e.g. `__webmcp.list()` and `await __webmcp.call('searchEvidenceClips', { player: 'Himass' })`.

Each homework has its own README with run steps (ports 5001, 5002, 5003). Run one server at a time.

## Technologies
- React 19 + Vite, lucide-react, pusher-js, Firebase v10+ modular SDK
- Node.js, Express 5, Mongoose 8, Pusher, firebase-admin, Zod (Homework 2)
- W3C WebMCP (`modelContext.registerTool`)
- Hosting (Homework 3): Render, Vercel, MongoDB Atlas

## Development Guidelines
Follow `project-rules.md`, track progress in `TASK_DECOMPOSITION.md`, record real AI mistakes
in `AI_FAILURE_AUDIT.md`. Secrets go in `.env` (never committed); see `.env.example`.
