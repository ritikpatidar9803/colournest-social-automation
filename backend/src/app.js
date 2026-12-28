import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { CREATIVES_DIR } from './services/image/mediaStorage.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import postRoutes from './routes/postRoutes.js';
import calendarRoutes from './routes/calendarRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import cronRoutes from './routes/cronRoutes.js';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = [
    ...(env.frontendUrl ? env.frontendUrl.split(',').map((s) => s.trim()) : []),
    'http://localhost:5173',
    'http://localhost:5174',
  ].filter(Boolean);

  app.use(
    cors({
      origin: allowedOrigins.length ? allowedOrigins : '*',
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.get('/health', (_req, res) => {
    res.json({ ok: true, service: 'colournest-social-automation', timestamp: new Date().toISOString() });
  });

  // Publicly serve generated creatives for Meta/Pinterest fetch & dashboard preview
  app.use('/media/creatives', express.static(CREATIVES_DIR));

  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/posts', postRoutes);
  app.use('/api/calendar', calendarRoutes);
  app.use('/api/settings', settingsRoutes);
  app.use('/api/cron', cronRoutes);

  app.use(errorHandler);
  return app;
}
