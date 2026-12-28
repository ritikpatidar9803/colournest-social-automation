import { connectDB } from '../backend/src/config/db.js';
import { createApp } from '../backend/src/app.js';
import { AdminUser } from '../backend/src/models/AdminUser.js';
import { env } from '../backend/src/config/env.js';
import { ensureSeededCalendar } from '../backend/src/services/calendarService.js';
import { getOrCreateSettings } from '../backend/src/services/social/publisherService.js';

const app = createApp();
let initialized = false;

async function ensureBootstrapped() {
  if (initialized) return;
  const count = await AdminUser.countDocuments();
  if (count === 0 && env.adminEmail && env.adminPassword) {
    const passwordHash = await AdminUser.hashPassword(env.adminPassword);
    await AdminUser.create({
      email: env.adminEmail.toLowerCase().trim(),
      passwordHash,
      name: 'ColourNest Admin',
    });
  }
  await ensureSeededCalendar();
  await getOrCreateSettings();
  initialized = true;
}

export default async function handler(req, res) {
  await connectDB();
  await ensureBootstrapped();
  return app(req, res);
}
