import { z } from 'zod';

// One Zod schema per tool = single source of truth:
// z.toJSONSchema() gives the WebMCP inputSchema, safeParse() validates inside execute().
const reelId = z.string().regex(/^[a-f0-9]{24}$/).describe('EvidenceReel _id (24-char hex)');

export const reelIdInput = z.object({ reelId }).strict();

export const draftAppealInput = z
  .object({
    reelId,
    summary: z.string().min(20).max(600).describe('Plain-text appeal summary, no links or markup'),
  })
  .strict();

export const toInputSchema = (schema) => {
  const json = z.toJSONSchema(schema);
  delete json.$schema; // WebMCP expects a plain JSON Schema object
  return json;
};