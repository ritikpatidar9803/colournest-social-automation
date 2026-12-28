import { ApiLog } from '../models/ApiLog.js';

export async function logEvent({ level = 'info', service = 'system', action, message, postId, details }) {
  const prefix = `[${service.toUpperCase()}][${level.toUpperCase()}] ${action}: ${message}`;
  if (level === 'error') {
    console.error(prefix, details ? JSON.stringify(details).slice(0, 500) : '');
  } else if (level === 'warn') {
    console.warn(prefix);
  } else {
    console.log(prefix);
  }

  try {
    await ApiLog.create({
      level,
      service,
      action,
      message,
      postId: postId || undefined,
      details,
    });
  } catch (err) {
    // Do not crash caller if DB logging fails (e.g. before DB connects)
    console.error('[LOGGER] Failed to persist ApiLog:', err.message);
  }
}
