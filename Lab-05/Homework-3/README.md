# Lab 05 – Homework 3: Multi-Room Real-Time Chat & Production Deploy

Two isolated chat rooms (*Community Appeal Hub* and *Hẹn Hò Nhưng Không Yêu*) with room-scoped
MongoDB Change Streams, a leak-free Pusher hook, a Firebase ID-token guard in front of every write,
and a container-query drawer. Deployed: API on Render, client on Vercel, database on MongoDB Atlas.

## Live deployment

| Part | URL |
|---|---|
| Client (Vercel) | https://24521448-pham-minh-quan.vercel.app |
| API (Render, free tier) | https://s3t-lab05-hw3-api.onrender.com/api/v2/rooms |
| Health check | https://s3t-lab05-hw3-api.onrender.com/healthz |

The free Render instance sleeps after 15 minutes idle; the first request then takes about 50 s.

## Structure

```text
Homework-3/
├── client/                     React 19 + Vite
│   └── src/
│       ├── components/         ChatWorkspace, RoomDrawer, MessageList, MessageComposer, AuthButton, ThemeToggle
│       ├── context/            appReducer (pure), split State/Dispatch contexts
│       ├── hooks/              useRealtimeRoom (one Pusher socket, deps [roomId, dispatch]), useAuth
│       └── lib/                chatApi.js, firebase.js (modular v10+)
└── server/                     Express 5 + Mongoose 8
    ├── data/rooms.js           the two room ids
    ├── lib/                    firebaseAdmin.js (file locally, base64 env on hosting), pusher.js, text.js
    ├── middleware/             verifyFirebaseToken.js
    ├── models/Message.js       roomId enum, index { roomId, createdAt }
    ├── routes/messages.js      rooms, history, guarded POST
    ├── roomStreams.js          one change stream per room, resume token + backoff
    └── scripts/send-messages.mjs
```

## Requirements (Slide 32)

| Requirement | Implementation |
|---|---|
| Two isolated rooms | `ROOM_IDS` enum on the model; unknown room → 404 |
| Scoped Change Streams | `Message.watch([{ $match: { operationType: 'insert', 'fullDocument.roomId': roomId } }])`, one stream per room → Pusher channel `room-<id>` |
| Leak-free WebSocket | `useRealtimeRoom` deps `[roomId, dispatch]`; cleanup unbinds, unsubscribes, disconnects |
| Zero-leak boundary | `verifyFirebaseToken` runs before any MongoDB write; sender identity comes from the verified token |
| No hardcoded secrets | `.env` / `.env.local` / service-account JSON gitignored; Render and Vercel env vars |
| `@container` drawer | `.chat-workspace-container { container-type: inline-size }`; below 600px the room list becomes a drawer |
| ARIA | `aria-expanded` + `aria-controls` on the toggle button, `aria-current` on the active room, `aria-live="polite"` message list |
| WCAG 2.2 AA | 44×44 px targets; bubble contrast 15.9:1 and 9.4:1 |

## API

| Method | Route | Auth | Result |
|---|---|---|---|
| GET | `/api/v2/rooms` | – | both rooms |
| GET | `/api/v2/rooms/:roomId/messages` | – | last 50 messages · 404 unknown room |
| POST | `/api/v2/rooms/:roomId/messages` | Firebase Bearer | 201 · 400 empty/too long · 401 missing/forged token · 404 · 503 auth not configured |
| GET | `/healthz` | – | `{ ok, db }` |

## Run locally

```bash
cd server && cp .env.example .env    # PORT=5003, MongoDB replica set (local rs0 or Atlas)
npm install && npm run seed && npm run dev
cd ../client && cp .env.example .env.local && npm install && npm run dev
# 20-message WebSocket proof (Firebase ID token from DevTools):
TOKEN=<id token> npm run messages -- appeal-hub 20
```

## Deploy

| Service | Settings |
|---|---|
| Render | Root `Lab-05/Homework-3/server`, build `npm install`, start `npm start`, health check `/healthz`; env `MONGODB_URI`, `CLIENT_ORIGIN`, `PUSHER_*`, `FIREBASE_SERVICE_ACCOUNT_BASE64`, `NODE_VERSION=22` |
| Vercel | Root `Lab-05/Homework-3/client`, preset Vite; env `VITE_API_BASE_URL` (Render URL, no trailing slash), `VITE_PUSHER_*`, `VITE_FIREBASE_*` |
| Firebase | Vercel domain added to Authentication → Authorized domains |
| Atlas | database `lab05_hw3`, Network Access `0.0.0.0/0` (Render has no fixed IP) |

## Verification

- Server log: two streams (`[changeStream:appeal-hub] watching`, `[changeStream:hen-ho] watching`).
- Guard: no token 401, forged token 401, blank text 400, unknown room 404.
- `npm run messages -- appeal-hub 20` → `created: 20`; window B received all 20 over one open Pusher socket.
- Room isolation: a message sent to Appeal Hub does not appear while B is in Hẹn Hò.
- Drawer at 420px: `aria-expanded="false"` / `"true"` on the toggle; sidebar on wide containers.
- Lighthouse (production build): Desktop 98 / 100 / 100 / 100, Mobile 98 / 100 / 100 / 100.
- Deployed: message sent on the Vercel URL appears instantly in a second, signed-out window.

## Limitations

- Dev mode shows one finished and one open Pusher socket (React StrictMode mounts effects twice); production shows one.
- The Google sign-in popup logs a `Cross-Origin-Opener-Policy` warning from the Firebase SDK; sign-in still works.
- Render free tier cold start (~50 s) can make the first request fail with "Failed to fetch"; reload after it wakes.