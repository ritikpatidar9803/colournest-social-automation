import express from 'express';
import { Post } from '../models/Post.js';
import { ContentCalendarItem } from '../models/ContentCalendarItem.js';
import { requireAuth } from '../middleware/auth.js';
import { selectNextTopic } from '../services/calendarService.js';
import {
  buildAndSavePost,
  getOrCreateSettings,
  publishPostNow,
  regeneratePostCaption,
  regeneratePostImages,
} from '../services/social/publisherService.js';
import { runDailyContentGeneration } from '../services/schedulerService.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const { platform, status, category, limit = 50 } = req.query;
    const filter = {};
    if (platform) filter.platform = platform;
    if (status) filter.status = status;
    if (category) filter.category = category;

    const posts = await Post.find(filter)
      .sort({ scheduledFor: -1, createdAt: -1 })
      .limit(Math.min(Number(limit) || 50, 150));

    res.json({ posts });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    res.json({ post });
  } catch (err) {
    next(err);
  }
});

router.post('/generate-single', async (req, res, next) => {
  try {
    const { platform = 'instagram', format, calendarItemId, scheduledFor, requireManualApproval = true } = req.body;
    const calendarItem = calendarItemId ? await ContentCalendarItem.findById(calendarItemId) : null;

    const post = await buildAndSavePost({
      platform,
      formatOverride: format,
      calendarItem,
      scheduledFor: scheduledFor ? new Date(scheduledFor) : new Date(Date.now() + 15 * 60 * 1000),
      requireManualApproval,
    });

    res.status(201).json({ post });
  } catch (err) {
    next(err);
  }
});

router.post('/generate-multi', async (req, res, next) => {
  try {
    const {
      platforms = ['instagram', 'facebook', 'pinterest'],
      calendarItemId,
      requireManualApproval = true,
    } = req.body;

    const settings = await getOrCreateSettings();
    const targetPlatforms = (Array.isArray(platforms) && platforms.length ? platforms : ['instagram', 'facebook', 'pinterest'])
      .filter((p) => ['instagram', 'facebook', 'pinterest'].includes(p));

    const calendarItem = calendarItemId
      ? await ContentCalendarItem.findById(calendarItemId)
      : await selectNextTopic();

    const posts = [];
    const errors = [];
    const baseTime = Date.now() + 10 * 60 * 1000;

    for (let i = 0; i < targetPlatforms.length; i++) {
      const p = targetPlatforms[i];
      if (settings.platforms?.[p]?.enabled === false) {
        continue;
      }
      try {
        // Stagger scheduled times by 20 mins across platforms
        const scheduledFor = new Date(baseTime + i * 20 * 60 * 1000);
        const post = await buildAndSavePost({
          platform: p,
          calendarItem,
          scheduledFor,
          requireManualApproval,
        });
        posts.push(post);
      } catch (err) {
        errors.push({ platform: p, error: err.message });
      }
    }

    res.status(201).json({ posts, errors });
  } catch (err) {
    next(err);
  }
});

router.post('/generate-daily-batch', async (_req, res, next) => {
  try {
    const result = await runDailyContentGeneration({ force: true });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const allowed = ['title', 'caption', 'hashtags', 'seoKeywords', 'destinationUrl', 'pinterestBoardId', 'scheduledFor', 'status'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const post = await Post.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    res.json({ post });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/approve', async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    post.status = 'approved';
    await post.save();
    res.json({ post });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/publish', async (req, res, next) => {
  try {
    const post = await publishPostNow(req.params.id);
    res.json({ post });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/:id/regenerate-caption', async (req, res, next) => {
  try {
    const post = await regeneratePostCaption(req.params.id);
    res.json({ post });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/regenerate-image', async (req, res, next) => {
  try {
    const post = await regeneratePostImages(req.params.id);
    res.json({ post });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await Post.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Post not found.' });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

export default router;
