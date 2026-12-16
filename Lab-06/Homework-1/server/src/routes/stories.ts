import { Router } from 'express';
import { isOwnedMediaUrl } from '../lib/cloudinary.js';
import { toStoryJson } from '../lib/serialize.js';
import { currentUser, displayName, verifyFirebaseToken } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import { STORY_LIFETIME_MS, Story } from '../models/Story.js';
import { CreateStorySchema } from '../schemas/story.js';

export const storiesRouter = Router();

const MAX_STORIES = 30;

// GET /api/v2/stories - stories that have not expired yet, newest first.
// The filter matters: MongoDB's TTL monitor deletes expired documents only about once a minute.
storiesRouter.get('/', async (_req, res) => {
  const stories = await Story.find({ expiresAt: { $gt: new Date() } })
    .sort({ createdAt: -1 })
    .limit(MAX_STORIES)
    .lean();
  res.json(stories.map(toStoryJson));
});

// POST /api/v2/stories - 401 without a token; 400 for bad input or a URL that is not
// this user's purpose="story" upload. Expires 24 hours after creation.
storiesRouter.post('/', verifyFirebaseToken, async (req, res) => {
  const { label, mediaUrl } = CreateStorySchema.parse(req.body);
  const user = currentUser(req);

  if (!isOwnedMediaUrl(mediaUrl, user.uid, 'story')) {
    throw new HttpError(400, 'mediaUrl must be a story image you uploaded through /api/v2/media/sign');
  }

  const story = await Story.create({
    authorUid: user.uid,
    username: displayName(user),
    label,
    mediaUrl,
    expiresAt: new Date(Date.now() + STORY_LIFETIME_MS),
  });
  res.status(201).json(toStoryJson(story));
});