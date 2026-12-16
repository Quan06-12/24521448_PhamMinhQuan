import { Router } from 'express';
import { isOwnedMediaUrl } from '../lib/cloudinary.js';
import { currentUser, verifyFirebaseToken } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import { Post } from '../models/Post.js';
import { CreatePostSchema } from '../schemas/post.js';

export const postsRouter = Router();

const PAGE_SIZE = 20;

// GET /api/v2/posts – newest first; uses the { createdAt: -1 } index, lean() returns plain
// objects (no Mongoose document overhead). Express 5 catches any rejected promise.
postsRouter.get('/', async (_req, res) => {
  const posts = await Post.find().sort({ createdAt: -1 }).limit(PAGE_SIZE).lean();
  res.json(posts);
});

// POST /api/v2/posts – 401 without a token, 400 for bad input or a URL the user does not own.
// authorUid and username come from the verified token, never from the request body.
postsRouter.post('/', verifyFirebaseToken, async (req, res) => {
  const { caption, mediaUrl } = CreatePostSchema.parse(req.body);
  const user = currentUser(req);

  if (!isOwnedMediaUrl(mediaUrl, user.uid, 'post')) {
    throw new HttpError(400, 'mediaUrl must be an image you uploaded through /api/v2/media/sign');
  }

  const username = user.name ?? user.email?.split('@')[0] ?? 'anonymous';
  const post = await Post.create({ authorUid: user.uid, username, caption, mediaUrl });
  res.status(201).json(post.toJSON());
});