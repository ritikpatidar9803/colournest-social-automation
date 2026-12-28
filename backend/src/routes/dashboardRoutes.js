import express from 'express';
import { Post } from '../models/Post.js';
import { ApiLog } from '../models/ApiLog.js';
import { requireAuth } from '../middleware/auth.js';
import { getOrCreateSettings } from '../services/social/publisherService.js';
import { getNowIST } from '../utils/istTime.js';
import { env } from '../config/env.js';

const router = express.Router();
router.use(requireAuth);

router.get('/stats', async (_req, res, next) => {
  try {
    const [
      totalGenerated,
      totalPublished,
      totalFailed,
      totalScheduled,
      totalDrafts,
      platformAgg,
      upcomingPosts,
      recentFailed,
      settings,
    ] = await Promise.all([
      Post.countDocuments(),
      Post.countDocuments({ status: 'published' }),
      Post.countDocuments({ status: 'failed' }),
      Post.countDocuments({ status: { $in: ['scheduled', 'approved'] } }),
      Post.countDocuments({ status: 'draft' }),
      Post.aggregate([
        {
          $group: {
            _id: { platform: '$platform', status: '$status' },
            count: { $sum: 1 },
          },
        },
      ]),
      Post.find({ status: { $in: ['scheduled', 'approved', 'draft'] } })
        .sort({ scheduledFor: 1 })
        .limit(8),
      Post.find({ status: 'failed' }).sort({ updatedAt: -1 }).limit(6),
      getOrCreateSettings(),
    ]);

    const platforms = {
      instagram: { generated: 0, published: 0, scheduled: 0, failed: 0, configured: Boolean(env.meta.igUserId && env.meta.pageAccessToken) },
      facebook: { generated: 0, published: 0, scheduled: 0, failed: 0, configured: Boolean(env.meta.pageId && env.meta.pageAccessToken) },
      pinterest: { generated: 0, published: 0, scheduled: 0, failed: 0, configured: Boolean(env.pinterest.accessToken) },
    };

    for (const row of platformAgg) {
      const p = row._id.platform;
      const s = row._id.status;
      if (!platforms[p]) continue;
      platforms[p].generated += row.count;
      if (s === 'published') platforms[p].published += row.count;
      if (s === 'scheduled' || s === 'approved') platforms[p].scheduled += row.count;
      if (s === 'failed') platforms[p].failed += row.count;
    }

    res.json({
      istNow: getNowIST(),
      totals: {
        generated: totalGenerated,
        published: totalPublished,
        failed: totalFailed,
        scheduled: totalScheduled,
        drafts: totalDrafts,
      },
      platforms,
      automation: {
        isPaused: settings.isPaused,
        requireManualApproval: settings.requireManualApproval,
        lastAutoGenerationAt: settings.lastAutoGenerationAt,
      },
      upcomingPosts,
      recentFailed,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/logs', async (req, res, next) => {
  try {
    const { level, service, limit = 80 } = req.query;
    const filter = {};
    if (level) filter.level = level;
    if (service) filter.service = service;

    const logs = await ApiLog.find(filter)
      .sort({ createdAt: -1 })
      .limit(Math.min(Number(limit) || 80, 200));
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

export default router;
