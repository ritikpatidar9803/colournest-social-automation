import cron from 'node-cron';
import { Post } from '../models/Post.js';
import { getNowIST, getTodayISTBounds, istSlotToUtcDate } from '../utils/istTime.js';
import { logEvent } from '../utils/logger.js';
import { selectNextTopic } from './calendarService.js';
import { buildAndSavePost, getOrCreateSettings, publishPostNow } from './social/publisherService.js';

let generationTask = null;
let publishSweepTask = null;
let isSweepRunning = false;
let isGenerationRunning = false;

/**
 * Generates today's remaining scheduled posts for all enabled platforms.
 * Ensures each platform gets distinct topics at staggered IST times.
 */
export async function runDailyContentGeneration({ force = false, maxPostsPerRun = 20 } = {}) {
  if (isGenerationRunning) {
    return { skipped: true, reason: 'Generation already in progress' };
  }
  isGenerationRunning = true;

  try {
    const settings = await getOrCreateSettings();
    if (settings.isPaused && !force) {
      return { skipped: true, reason: 'Automation is paused' };
    }

    const { dateStr, start, end } = getTodayISTBounds();
    const now = new Date();
    const createdPosts = [];
    const errors = [];
    const usedTopicIdsToday = [];

    for (const platformName of ['instagram', 'facebook', 'pinterest']) {
      if (createdPosts.length >= maxPostsPerRun) break;
      const cfg = settings.platforms?.[platformName];
      if (!cfg || !cfg.enabled) continue;

      const slots = (cfg.slotsIST || ['09:00', '14:00', '19:00']).slice(0, cfg.postsPerDay || 2);

      for (const slot of slots) {
        if (createdPosts.length >= maxPostsPerRun) break;
        const existing = await Post.findOne({
          platform: platformName,
          scheduledSlotIST: slot,
          scheduledFor: { $gte: start, $lte: end },
          status: { $ne: 'failed' },
        });
        if (existing) continue;

        let scheduledDate = istSlotToUtcDate(dateStr, slot);
        if (scheduledDate.getTime() < now.getTime()) {
          // If slot time has already passed today when triggered manually, schedule 3 minutes from now
          scheduledDate = new Date(now.getTime() + 3 * 60 * 1000);
        }

        try {
          const topicItem = await selectNextTopic({ excludeIds: usedTopicIdsToday });
          if (topicItem) usedTopicIdsToday.push(topicItem._id);

          const post = await buildAndSavePost({
            platform: platformName,
            calendarItem: topicItem,
            scheduledFor: scheduledDate,
            scheduledSlotIST: slot,
            requireManualApproval: settings.requireManualApproval,
          });
          createdPosts.push(post);
        } catch (err) {
          errors.push({ platform: platformName, slot, error: err.message });
          await logEvent({
            level: 'error',
            service: 'scheduler',
            action: 'DAILY_GEN_ERROR',
            message: `Failed generating ${platformName} post for ${slot} IST: ${err.message}`,
          });
        }
      }
    }

    settings.lastAutoGenerationAt = new Date();
    await settings.save();

    return {
      dateIST: dateStr,
      createdCount: createdPosts.length,
      errors,
    };
  } finally {
    isGenerationRunning = false;
  }
}

/**
 * Checks for due scheduled/approved posts and retry-eligible failed posts.
 */
export async function runPublishingSweep() {
  if (isSweepRunning) return;
  isSweepRunning = true;

  try {
    const settings = await getOrCreateSettings();
    if (settings.isPaused) return;

    const now = new Date();
    const duePosts = await Post.find({
      $or: [
        { status: { $in: ['scheduled', 'approved'] }, scheduledFor: { $lte: now } },
        {
          status: 'failed',
          nextRetryAt: { $lte: now },
          retryCount: { $lte: settings.maxRetries || 3 },
        },
      ],
    })
      .sort({ scheduledFor: 1 })
      .limit(2);

    for (const post of duePosts) {
      try {
        await publishPostNow(post._id);
      } catch (err) {
        // Error already logged and retry scheduled inside publishPostNow
      }
    }
  } catch (err) {
    await logEvent({
      level: 'error',
      service: 'scheduler',
      action: 'SWEEP_ERROR',
      message: err.message,
    });
  } finally {
    isSweepRunning = false;
  }
}

export function startSchedulers() {
  if (generationTask || publishSweepTask) return;

  // Daily generation at 07:00 IST
  generationTask = cron.schedule(
    '0 7 * * *',
    async () => {
      const ist = getNowIST();
      await logEvent({
        level: 'info',
        service: 'scheduler',
        action: 'CRON_DAILY_GEN',
        message: `Running daily content generation for ${ist.dateStr} IST`,
      });
      await runDailyContentGeneration();
    },
    { timezone: 'Asia/Kolkata' }
  );

  // Publishing & retry sweep every 2 minutes
  publishSweepTask = cron.schedule(
    '*/2 * * * *',
    async () => {
      await runPublishingSweep();
    },
    { timezone: 'Asia/Kolkata' }
  );

  console.log('[Scheduler] Started IST cron jobs (Daily Gen: 07:00 IST, Publish Sweep: every 2 min)');
}

export function stopSchedulers() {
  if (generationTask) {
    generationTask.stop();
    generationTask = null;
  }
  if (publishSweepTask) {
    publishSweepTask.stop();
    publishSweepTask = null;
  }
}
