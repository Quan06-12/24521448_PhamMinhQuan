# Homework 2 – AI Failure Audit

Only problems that actually happened are logged. Tool for all entries: Claude.

| ID | Finding | Severity | Fix | Status |
|---|---|---|---|---|
| HW2-AUD-01 | Regex with control-character ranges and literal zero-width characters → ESLint `no-control-regex` + `no-irregular-whitespace` | Low | Code-point filter (`codePointAt`) with an explicit invisible-character set | Fixed |
| HW2-AUD-02 | `llms.txt` generated with en dashes again (same as Ex AUD-08) → mojibake without charset | Low | ASCII-only file; `Select-String '[^\x00-\x7F]'` check added to the workflow | Fixed (recurring) |
| HW2-AUD-03 | Unused destructured variable (`$schema: _ignored`) → `no-unused-vars` | Low | `delete json.$schema` | Fixed |
| HW2-AUD-04 | Slide contract lets the agent pass `verifiedData` to the mutating tool | High | Strict schema `{ reelId, summary }`; evidence attached server-side from MongoDB | Fixed (deviation) |
| HW2-AUD-05 | Slide uses `import { client } from '@webmcp/runtime'` and top-level `readOnlyHint` (not in the WebMCP draft) | Medium | `client` from `execute(input, client)`, `annotations.readOnlyHint` (watchlist W6) | Fixed |

### HW2-AUD-04 – Agent-supplied evidence (High)
- **Root cause:** `stageAppealPayload(reelId, verifiedData)` trusts numbers chosen by the agent. An agent that read
  manipulated chat text could stage an appeal claiming 60 fps for a DESYNC clip.
- **Fix:** `.strict()` Zod schema on client and server; the server computes evidence with `telemetryReport` and
  `banTimelineReport` from the stored reel.
- **Proof:** `draftCommunityAppeal({ ..., verifiedData: { fps: 60 } })` → `Unrecognized key: "verifiedData"`;
  approved draft shows `NOMINAL · 90 min before ban` taken from the database.

### HW2-AUD-02 – Recurring en dash in llms.txt (Low)
- **Root cause:** the same Unicode punctuation habit as Exercises AUD-08; Vite serves `.txt` without a charset.
- **Prevention:** the check `Select-String -Path public\llms.txt -Pattern '[^\x00-\x7F]'` must print nothing before commit.

## Environment notes (not AI errors)
- Atlas: round-trip 1.2–3.6 s, unreachable primary, `querySrv ESERVFAIL` → switched to a local replica set `rs0`.
- One `POST /appeals` returned "Failed to fetch" while the API was restarting; the retry returned 201.