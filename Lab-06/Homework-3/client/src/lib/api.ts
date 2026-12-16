import { z } from 'zod';
import {
  ReactionListSchema,
  ReactionSchema,
  RecordedMatchSchema,
  TrackerSummarySchema,
  type Mood,
  type Reaction,
  type RecordedMatch,
  type TrackerSummary,
} from '../types/tracker';
import { auth } from './firebase';

export const API = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5002').replace(/\/+$/, '');

const ErrorBodySchema = z.object({ error: z.string() });

// Error with the HTTP status, so the UI can say "only admins…" for 403 instead of a generic text.
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function bearer(): Promise<string> {
  const user = auth?.currentUser;
  if (!user) throw new ApiError(401, 'Please sign in first');
  return user.getIdToken();
}

// Checks res.ok BEFORE trusting the body, then parses the body with the expected schema.
async function readJson<T>(res: Response, schema: z.ZodType<T>): Promise<T> {
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const parsed = ErrorBodySchema.safeParse(body);
    throw new ApiError(res.status, parsed.success ? parsed.data.error : `Request failed (HTTP ${res.status})`);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new ApiError(res.status, 'Unexpected response from the server');
  return parsed.data;
}

async function send<T>(path: string, method: 'POST' | 'DELETE', schema: z.ZodType<T>, body?: unknown): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await bearer()}` },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return readJson(res, schema);
}

export async function fetchTracker(signal?: AbortSignal): Promise<TrackerSummary> {
  return readJson(await fetch(`${API}/api/v3/tracker`, signal ? { signal } : {}), TrackerSummarySchema);
}

export async function fetchReactions(signal?: AbortSignal): Promise<Reaction[]> {
  return readJson(await fetch(`${API}/api/v3/reactions`, signal ? { signal } : {}), ReactionListSchema);
}

export interface NewResult {
  clientRequestId: string;
  matchday: number;
  playedAt: string; // ISO with offset
  home: string;
  away: string;
  homeGoals: number;
  awayGoals: number;
}

export function recordResult(input: NewResult): Promise<RecordedMatch> {
  return send('/api/v3/matches', 'POST', RecordedMatchSchema, input);
}

export function deleteResult(id: string): Promise<{ deleted: string }> {
  return send(`/api/v3/matches/${encodeURIComponent(id)}`, 'DELETE', z.object({ deleted: z.string() }));
}

export function postReaction(input: { clientRequestId: string; matchId: string; mood: Mood; text: string }): Promise<Reaction> {
  return send('/api/v3/reactions', 'POST', ReactionSchema, input);
}
