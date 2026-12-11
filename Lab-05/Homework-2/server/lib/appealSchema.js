import { z } from 'zod';

// Server-side contract for POST /api/v2/appeals (never trust the client or the agent).
export const appealInput = z
  .object({
    reelId: z.string().regex(/^[a-f0-9]{24}$/, 'reelId must be a 24-char ObjectId'),
    summary: z.string().min(20, 'summary too short').max(600, 'summary too long'),
    createdBy: z.enum(['human', 'agent']).default('human'),
  })
  .strict(); // unknown fields (e.g. a forged "status" or "verifiedData") are rejected