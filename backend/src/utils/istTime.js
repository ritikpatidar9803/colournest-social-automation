const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/**
 * Returns current IST wall-clock components { year, month, day, hour, minute, second, dateStr, timeStr }.
 */
export function getNowIST(referenceDate = new Date()) {
  const istDate = new Date(referenceDate.getTime() + IST_OFFSET_MS);
  const year = istDate.getUTCFullYear();
  const month = istDate.getUTCMonth() + 1;
  const day = istDate.getUTCDate();
  const hour = istDate.getUTCHours();
  const minute = istDate.getUTCMinutes();
  const second = istDate.getUTCSeconds();

  const pad = (n) => String(n).padStart(2, '0');
  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    dateStr: `${year}-${pad(month)}-${pad(day)}`,
    timeStr: `${pad(hour)}:${pad(minute)}`,
  };
}

/**
 * Converts an IST date string (YYYY-MM-DD) and time string (HH:mm) to a real UTC Date object.
 */
export function istSlotToUtcDate(dateStr, timeStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const utcMs = Date.UTC(y, m - 1, d, hh, mm, 0, 0) - IST_OFFSET_MS;
  return new Date(utcMs);
}

/**
 * Returns start & end UTC Date objects for the current IST calendar day.
 */
export function getTodayISTBounds(referenceDate = new Date()) {
  const { dateStr } = getNowIST(referenceDate);
  const start = istSlotToUtcDate(dateStr, '00:00');
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
  return { dateStr, start, end };
}

/**
 * Formats a UTC Date into a readable IST string.
 */
export function formatIST(date) {
  if (!date) return '';
  return new Date(date).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  }) + ' IST';
}
