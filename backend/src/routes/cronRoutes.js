import express from 'express';
import { runDailyContentGeneration, runPublishingSweep } from '../services/schedulerService.js';
import { getOrCreateSettings } from '../services/social/publisherService.js';
import { getNowIST } from '../utils/istTime.js';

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
    const result = await runDailyContentGeneration();
    res.json({ ok: true, ...result });
  } catch (err) {
    next(err);
  }
});

router.get('/publish-sweep', verifyCronAuth, async (_req, res, next) => {
  try {
    // Also ensure today's posts are generated if daily-gen hasn't run yet today (IST)
    const settings = await getOrCreateSettings();
    const todayIST = getNowIST().dateStr;
    const lastGenIST = settings.lastAutoGenerationAt
      ? getNowIST(new Date(settings.lastAutoGenerationAt)).dateStr
      : '';

    if (!settings.isPaused && lastGenIST !== todayIST) {
      await runDailyContentGeneration();
    }

    await runPublishingSweep();
    res.json({ ok: true, ranAt: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
});

export default router;
