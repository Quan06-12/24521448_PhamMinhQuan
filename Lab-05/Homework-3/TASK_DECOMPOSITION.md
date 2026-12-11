# Homework 3 – Task Decomposition

## Setup
- [x] Copy Exercises into `Homework-3/`, remove reels/archive/WebMCP files; port 5003, database `lab05_hw3`.

## Server
- [x] `data/rooms.js` and `Message` model (roomId enum, `{ roomId, createdAt }` index).
- [x] `verifyFirebaseToken` (401 before any write, 503 when auth is not configured); `lib/text.js` input cleaning.
- [x] `routes/messages.js`: rooms, history, guarded POST.
- [x] `roomStreams.js`: one change stream per room, resume token, exponential backoff.
- [x] `firebaseAdmin.js`: service-account file locally, base64 env var on hosting.
- [x] `CLIENT_ORIGIN` list with trailing slashes stripped.
- [x] `scripts/send-messages.mjs` (20-message proof).

## Client
- [x] Pure reducer (rooms, active room, messages, drawer), split contexts.
- [x] `ChatWorkspace`, `RoomDrawer`, `MessageList` (`aria-live`), `MessageComposer`, `AuthButton`.
- [x] `@container` drawer below 600px, `aria-expanded` / `aria-controls` on the toggle, 44×44 px targets.

## Verification
- [x] Real-time between two windows; room isolation.
- [x] 1 WebSocket across 20 messages.
- [x] Guard 401 / 401 / 400 / 404.
- [x] Lighthouse Accessibility 100 (Desktop and Mobile).

## Deploy
- [x] Atlas `lab05_hw3` seeded; Render web service; Vercel project; Firebase authorized domain.
- [x] Deployed real-time test on the Vercel URL.