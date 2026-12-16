import { z } from 'zod';

// HW1: incident story from GET /api/v2/stories or the Pusher "hw1-stories"/"inserted" delta.
export const IncidentStorySchema = z.object({
  _id: z.string().min(1),
  username: z.string().min(1),
  label: z.string().min(1),
  mediaUrl: z.url(),
  createdAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
});

export type IncidentStory = z.infer<typeof IncidentStorySchema>;

export const IncidentStoryListSchema = z.array(IncidentStorySchema);

// Client-side check for a story label before anything is sent (server limit: 80).
export const NewStorySchema = z.object({
  label: z.string().trim().min(1, 'Label is required').max(80, 'Max 80 characters'),
});