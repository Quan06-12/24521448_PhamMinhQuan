# Homework 3 — Esports Fair-Play Appeal Tribunal

## Overview
Full-stack React + Express + MongoDB application for reviewing player fair-play dossiers (`/dossier/himass`, `/dossier/tanvuu`), computing a **Disproportionality Derived Matrix** during render (`useMemo`), submitting appeals through a Context-backed form (`FairPlayAppealPortal.jsx`), and tracking appeal SLAs with zero tab-drift (`useAppealSlaTimer.js` + Page Visibility API).

## Project Structure
- `server/`: Express REST API + Mongoose models (`Dossier.js`, `Appeal.js`), `seed.js`, and server-computed `serverNow` / `slaDeadline`.
- `client/`: Vite + React SPA with React Router (`/dossier/:playerId`), `Layout.jsx`, `DossierPage.jsx`, `FairPlayAppealPortal.jsx`, and `useAppealSlaTimer.js`.

## Getting Started

### 1. Backend (`server/`)
```bash
cd server
cp .env.example .env
npm install
npm run seed   # if seed script is configured
npm run dev
```

### 2. Frontend (`client/`)
```bash
cd client
npm install
npm run dev
```

## Key Architecture Decisions
1. **Multi-Route Dossiers**: Dynamic `/dossier/:playerId` route supporting Himass, TanVuu, and 404 handling.
2. **Derived State During Render**: Disproportionality metrics are computed via `useMemo` from `dossier` data without redundant `useState` + `useEffect` synchronization.
3. **Zero-Drift SLA Countdown**: `useAppealSlaTimer` tracks `slaDeadline` against server-offset absolute timestamps (`Date.now() + offset`) and resyncs via `visibilitychange` when the tab returns to `visible`.
