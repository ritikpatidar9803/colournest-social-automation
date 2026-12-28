import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env, validateStartupEnv } from './config/env.js';
import { AdminUser } from './models/AdminUser.js';
import { ensureSeededCalendar } from './services/calendarService.js';
import { getOrCreateSettings } from './services/social/publisherService.js';
import { startSchedulers, stopSchedulers } from './services/schedulerService.js';

async function bootstrapInitialAdmin() {
  const count = await AdminUser.countDocuments();
  if (count === 0 && env.adminEmail && env.adminPassword) {
    const passwordHash = await AdminUser.hashPassword(env.adminPassword);
    await AdminUser.create({
      email: env.adminEmail.toLowerCase().trim(),
      passwordHash,
      name: 'ColourNest Admin',
    });
    console.log(`[Auth] Bootstrapped initial admin account (${env.adminEmail})`);
  }
}

async function start() {
  const warnings = validateStartupEnv();
  if (warnings.length) {
    console.warn('[Startup Warnings]');
    warnings.forEach((w) => console.warn(`  - ${w}`));
  }

  await connectDB();
  await bootstrapInitialAdmin();
  await ensureSeededCalendar();
  await getOrCreateSettings();

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`[Server] ColourNest Social Automation listening on port ${env.port}`);
  });

  startSchedulers();

  const shutdown = () => {
    console.log('[Server] Shutting down gracefully...');
    stopSchedulers();
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('[Fatal] Failed to start server:', err);
  process.exit(1);
});
