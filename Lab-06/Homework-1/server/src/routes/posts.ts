import { Router } from 'express';
import { isOwnedMediaUrl } from '../lib/cloudinary.js';
import { toPostJson } from '../lib/serialize.js';
import { currentUser, displayName, optionalFirebaseToken, verifyFirebaseToken } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import { Post } from '../models/Post.js';
import { CreatePostSchema, ObjectIdParamSchema, VerifyPostSchema } from '../schemas/post.js';

export const postsRouter = Router();

const PAGE_SIZE = 20;

// GET /api/v2/posts - newest first on the { createdAt: -1 } index, lean() plain objects.
// Public; with a valid token each post also says whether this user verified it.
postsRouter.get('/', optionalFirebaseToken, async (req, res) => {
  const posts = await Post.find().sort({ createdAt: -1 }).limit(PAGE_SIZE).lean();
  res.json(posts.map((p) => toPostJson(p, req.user?.uid)));
});

// POST /api/v2/posts - 401 without a token, 400 for bad input or a URL the user does not own.
// authorUid and username come from the verified token, never from the request body.
postsRouter.post('/', verifyFirebaseToken, async (req, res) => {
  const { caption, mediaUrl } = CreatePostSchema.parse(req.body);
  const user = currentUser(req);

  if (!isOwnedMediaUrl(mediaUrl, user.uid, 'post')) {
    throw new HttpError(400, 'mediaUrl must be an image you uploaded through /api/v2/media/sign');
  }

  const post = await Post.create({ authorUid: user.uid, username: displayName(user), caption, mediaUrl });
  res.status(201).json(toPostJson(post, user.uid));
});

// POST /api/v2/posts/:id/verify  { verified: boolean }  (HW1 "Verify Evidence")
// 401 no token · 400 bad id/body · 404 unknown post · 403 own post.
// Idempotent: $addToSet / $pull set the state, so retries cannot double count.
postsRouter.post('/:id/verify', verifyFirebaseToken, async (req, res) => {
  const { id } = ObjectIdParamSchema.parse(req.params);
  const { verified } = VerifyPostSchema.parse(req.body);
  const { uid } = currentUser(req);

  const existing = await Post.findById(id, { authorUid: 1 }).lean();
  if (!existing) throw new HttpError(404, 'Post not found');
  if (existing.authorUid === uid) throw new HttpError(403, 'You cannot verify your own evidence');

  const update = verified ? { $addToSet: { verifiedBy: uid } } : { $pull: { verifiedBy: uid } };
  const post = await Post.findByIdAndUpdate(id, update, { returnDocument: 'after' }).lean();
  if (!post) throw new HttpError(404, 'Post not found');

  // Other tabs get the new count from the Change Stream ("verified" delta).
  const json = toPostJson(post, uid);
  res.json({ _id: json._id, verifyCount: json.verifyCount, verifiedByMe: json.verifiedByMe });
});