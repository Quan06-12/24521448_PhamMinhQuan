import { z } from 'zod';
import { StorySchema, type Story } from '../types/post';

// Seed incident logs for the Stories strip (Sprint 1). Parsed once at load,
// so a typo in this fixture fails loudly in dev instead of rendering bad data.
const rawStories: unknown = [
  { id: 's1', player: 'Himass', label: 'Match 1 — disputed round', seen: false },
  { id: 's2', player: 'TanVuu', label: 'Recoil telemetry clip', seen: false },
  { id: 's3', player: 'Himass', label: 'Handcam POV upload', seen: false },
  { id: 's4', player: 'Moderator', label: 'Evidence review started', seen: false },
  { id: 's5', player: 'TanVuu', label: 'Community statement', seen: false },
];

export const seedStories: Story[] = z.array(StorySchema).parse(rawStories);