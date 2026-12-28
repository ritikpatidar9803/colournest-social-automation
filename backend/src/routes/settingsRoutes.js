import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getOrCreateSettings } from '../services/social/publisherService.js';
import { verifyMetaHealth } from '../services/social/metaService.js';
import { verifyPinterestHealth } from '../services/social/pinterestService.js';
import { env } from '../config/env.js';
import { logEvent } from '../utils/logger.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', async (_req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    res.json({
      settings,
      providers: {
        ai: { provider: env.ai.provider, model: env.ai.model, configured: Boolean(env.ai.apiKey || env.ai.provider === 'ollama') },
        image: { provider: env.image.provider, model: env.image.model, configured: Boolean(env.image.apiKey) },
        imgbbConfigured: Boolean(env.image.imgbbApiKey),
        publicBaseUrl: env.publicBaseUrl,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.put('/', async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    const { isPaused, requireManualApproval, maxRetries, platforms, pinterestDefaultBoardId } = req.body;

    if (typeof isPaused === 'boolean') settings.isPaused = isPaused;
    if (typeof requireManualApproval === 'boolean') settings.requireManualApproval = requireManualApproval;
    if (typeof maxRetries === 'number') settings.maxRetries = maxRetries;
    if (typeof pinterestDefaultBoardId === 'string') settings.pinterestDefaultBoardId = pinterestDefaultBoardId;
    if (platforms) {
      for (const p of ['instagram', 'facebook', 'pinterest']) {
        if (platforms[p]) {
          settings.platforms[p] = {
            ...settings.platforms[p].toObject(),
            ...platforms[p],
          };
        }
      }
    }

    await settings.save();
    await logEvent({
      level: 'info',
      service: 'system',
      action: 'SETTINGS_UPDATED',
      message: `Automation settings updated (paused=${settings.isPaused})`,
    });

    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

router.post('/toggle-pause', async (_req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    settings.isPaused = !settings.isPaused;
    await settings.save();

    await logEvent({
      level: 'info',
      service: 'scheduler',
      action: settings.isPaused ? 'AUTOMATION_PAUSED' : 'AUTOMATION_RESUMED',
      message: settings.isPaused ? 'Automation paused by admin' : 'Automation resumed by admin',
    });

    res.json({ isPaused: settings.isPaused, settings });
  } catch (err) {
    next(err);
  }
});

router.get('/health/platforms', async (_req, res, next) => {
  try {
    const [meta, pinterest] = await Promise.all([verifyMetaHealth(), verifyPinterestHealth()]);
    res.json({ meta, pinterest });
  } catch (err) {
    next(err);
  }
});

export default router;
