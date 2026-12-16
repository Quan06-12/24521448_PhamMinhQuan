# Lab 06 – Homework 1: #JusticeForHimassTanVuu Media Social Platform

**Student:** Pham Minh Quan — **Student ID:** 24521448

Full-stack React 19 + TypeScript strict evidence feed with an incident **Stories carousel**, signed direct
media upload (Cloudinary) and server-backed **Verify Evidence**. Scaffolded from the EX0/EX1 app
(commit `cd948ee`), then extended with what the HW1 spec (slide 19) and contract (slide 30) ask for and
the exercises did not have yet.

## What HW1 adds on top of EX0/EX1

| Spec / contract item | EX0/EX1 | Homework 1 |
|---|---|---|
| Incident Stories carousel | Hard-coded seed strip | Stories stored in MongoDB with a **24 h TTL index**, signed upload, Pusher delta, scroll-snap carousel with Previous/Next and a native `<dialog>` viewer (←/→, Escape) |
| Signed upload contract (slide 30) | `expiresAt` only | `ttl: 3600` in the response; `purpose: post \| story` decides the folder, so a post signature cannot create a story |
| "Protect all mutations" + Verify button | Verify was local state | `POST /api/v2/posts/:id/verify` (token guard, idempotent `$addToSet`/`$pull`, 403 on own post), live count over Pusher, optimistic UI with rollback |
| Upload experience | Posts only | One form publishes a feed post or a 24 h story (radio group), same progress bar / cancel / optimistic merge |

## Structure

```text
Homework-1/
├── server/                     Express 5 + Mongoose 8 + TypeScript strict (port 5001)
│   ├── src/models/             Post.ts (verifiedBy set, {createdAt:-1}), Story.ts (TTL on expiresAt)
│   ├── src/routes/             media.ts (sign + avatar), posts.ts (feed, create, verify), stories.ts
│   ├── src/lib/                cloudinary.ts (purpose folders, owned-URL check), serialize.ts, pusher.ts
│   ├── src/middleware/         auth.ts (verifyFirebaseToken, optionalFirebaseToken), errors.ts, magicBytes.ts
│   ├── src/changeStream.ts     resumable streams: posts (insert + verify) and stories (insert)
│   └── scripts/                verify-sprint2.ts, verify-hw1.ts
└── client/                     React 19 + Vite + TypeScript strict
    ├── src/components/         StoriesCarousel, EvidenceUploadForm, EvidencePostCard, PostStream, AuthDialog
    ├── src/hooks/              useSocialFeed (posts + verify deltas), useStories (stories + expiry), useAuth
    ├── src/lib/                api.ts, feedState.ts (pure merge helpers), time.ts, uploadGuard.ts
    └── src/types/              post.ts, story.ts, auth.ts (Zod v4 schemas)
```

## API

| Method | Route | Auth | Result |
|---|---|---|---|
| POST | `/api/v2/media/sign` | Bearer | 200 `{ uploadUrl, fields, ttl: 3600, expiresAt }` · 400 MIME / size / purpose · 401 |
| GET | `/api/v2/posts` | optional Bearer | 20 newest posts `{ …, verifyCount, verifiedByMe }` · 401 for a bad token |
| POST | `/api/v2/posts` | Bearer | 201 · 400 caption or URL not in `lab6-hw1/<uid>/posts/` · 401 |
| POST | `/api/v2/posts/:id/verify` | Bearer | 200 `{ _id, verifyCount, verifiedByMe }` · 400 · 401 · 403 own post · 404 |
| GET | `/api/v2/stories` | – | stories with `expiresAt > now`, newest first |
| POST | `/api/v2/stories` | Bearer | 201 (expires in 24 h) · 400 label > 80 or URL not in `lab6-hw1/<uid>/stories/` · 401 |
| POST | `/api/v2/media/avatar` | Bearer | Multer 2.5 + magic bytes (unchanged from EX1) |

Real-time (Pusher, `hw1-` prefix so the EX app on the same Pusher app is not affected):
`hw1-posts` → `inserted` (full post), `verified` (`{ _id, verifyCount }` only, the uid list never leaves the
server); `hw1-stories` → `inserted`. Every payload is Zod-parsed on the client before it reaches state.

## Security decisions
- **Ownership + purpose:** a URL is accepted only if it is our Cloudinary cloud, the caller's uid folder, the
  right purpose folder, a one-time UUID name and an allowed format.
- **Who verifies:** the uid comes from the verified Firebase token; the body only says the desired state
  (`{ verified: boolean }`), so retries cannot double count; authors cannot verify their own evidence.
- **Story expiry:** MongoDB's TTL monitor deletes expired stories (about once a minute), and both the API
  (`expiresAt > now`) and the client (minute clock) hide them on time.
- **Secrets:** Cloudinary and Pusher secrets only in `server/.env` (Zod-validated); CI greps the client bundle.

## Run

```bash
# Server - http://localhost:5001 (MongoDB replica set; database lab06_hw1)
cd server && cp .env.example .env && npm install
npm run dev
npm run typecheck
npm run verify:hw1     # needs the server running in another terminal + VERIFY_* in .env

# Client - must be http://localhost:5173 (CORS allowlist)
cd client && cp .env.example .env.local && npm install
npm run dev
npm run build && npm run lint && npm test
```

## Verification
- `npm run verify:hw1`: **20/20 PASS** (public reads, 401 without / with forged token, unknown purpose 400,
  `ttl` = 3600, cross-purpose URLs 400, label > 80 → 400, story lifetime 24 h, verify own post 403,
  malformed id 400, unknown id 404, non-boolean body 400). With `VERIFY_EMAIL_2` set it adds 5
  cross-user checks (verify 200, count 1, repeat still 1, `verifiedByMe` in B's feed, unverify → 0).
- Vitest: 15/15 (delta merge, reconcile after sign-in, verify-count delta, optimistic patch, story order
  and expiry, time left, upload guard, Post schema). `tsc -b` and ESLint clean.
- Manual, two accounts in two browsers: story and post appear in the other window without reload; own
  post shows "You cannot verify your own evidence"; signed-out shows "Sign in to verify"; account B's
  Verify updates the count in both windows and survives reload. Console: no React warnings (remaining
  entries come from the Grammarly extension and StrictMode's dev-only Pusher socket teardown).
- Report screenshots hw1-01 … hw1-06 (stories realtime, verify guards, cross-user verify, Console,
  TTL index in Compass, Cloudinary `posts/` and `stories/` folders).