import express from 'express';
import { runDailyContentGeneration, runPublishingSweep } from '../services/schedulerService.js';
import { getOrCreateSettings } from '../services/social/publisherService.js';

const router = express.Router();

function verifyCronAuth(req, res, next) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({ error: 'Unauthorized cron invocation.' });
  }
  next();
}

router.get('/daily-gen', verifyCronAuth, async (_req, res, next) => {
  try {
    const result = await runDailyContentGeneration({ maxPostsPerRun: 3 });
    res.json({ ok: true, ...result });
  } catch (err) {
    next(err);
  }
});

router.get('/publish-sweep', verifyCronAuth, async (_req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    let genResult = null;

    // Generate at most 1 missing post per 5-min ping so cron-job.org (30s timeout) never times out
    if (!settings.isPaused) {
      genResult = await runDailyContentGeneration({ maxPostsPerRun: 1 });
    }

    await runPublishingSweep();
    res.json({ ok: true, generated: genResult?.createdCount || 0, ranAt: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
});

export default router;
