import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { getNowIST, istSlotToUtcDate, getTodayISTBounds } from '../src/utils/istTime.js';
import { DEFAULT_30_DAY_CALENDAR, pickWeightedCategory } from '../src/services/calendarService.js';
import { composeBrandedCreative } from '../src/services/image/imageComposer.js';
import { extractJsonFromAI } from '../src/services/ai/aiProvider.js';
import { publishToFacebookPage, publishToInstagram } from '../src/services/social/metaService.js';
import { publishPin } from '../src/services/social/pinterestService.js';

test('IST time helpers convert 09:00 IST to 03:30 UTC accurately', () => {
  const utc = istSlotToUtcDate('2026-12-28', '09:00');
  assert.equal(utc.toISOString(), '2026-12-28T03:30:00.000Z');

  const ist = getNowIST(utc);
  assert.equal(ist.dateStr, '2026-12-28');
  assert.equal(ist.timeStr, '09:00');

  const bounds = getTodayISTBounds(utc);
  assert.equal(bounds.dateStr, '2026-12-28');
  assert.ok(bounds.end.getTime() > bounds.start.getTime());
});

test('30-Day Content Calendar has exact 40/30/20/10 category distribution', () => {
  assert.equal(DEFAULT_30_DAY_CALENDAR.length, 30);
  const counts = DEFAULT_30_DAY_CALENDAR.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + 1;
    return acc;
  }, {});
  assert.equal(counts.educational, 12);
  assert.equal(counts.fun_activities, 9);
  assert.equal(counts.product_promo, 6);
  assert.equal(counts.brand_awareness, 3);

  assert.equal(pickWeightedCategory(0.1), 'educational');
  assert.equal(pickWeightedCategory(0.5), 'fun_activities');
  assert.equal(pickWeightedCategory(0.8), 'product_promo');
  assert.equal(pickWeightedCategory(0.95), 'brand_awareness');
});

test('extractJsonFromAI parses markdown-fenced JSON cleanly', () => {
  const raw = '```json\n{"title":"ColourNest Fun","hashtags":["Kids"]}\n```';
  const parsed = extractJsonFromAI(raw);
  assert.equal(parsed.title, 'ColourNest Fun');
  assert.deepEqual(parsed.hashtags, ['Kids']);
});

test('composeBrandedCreative outputs exact platform dimensions with ColourNest branding', async () => {
  const sampleRaw = await sharp({
    create: { width: 512, height: 512, channels: 3, background: { r: 255, g: 230, b: 180 } },
  })
    .png()
    .toBuffer();

  for (const [platform, expected] of [
    ['instagram', { width: 1080, height: 1350 }],
    ['facebook', { width: 1200, height: 1200 }],
    ['pinterest', { width: 1000, height: 1500 }],
  ]) {
    const out = await composeBrandedCreative({
      rawBuffer: sampleRaw,
      platform,
      headline: 'Fun Colouring Sheets',
    });
    const meta = await sharp(out.buffer).metadata();
    assert.equal(meta.width, expected.width);
    assert.equal(meta.height, expected.height);
    assert.equal(meta.format, 'png');
  }
});

import { env } from '../src/config/env.js';

test('Social publishers reject missing credentials instead of faking success', async () => {
  const prevMeta = { ...env.meta };
  const prevPin = { ...env.pinterest };
  env.meta.pageId = '';
  env.meta.pageAccessToken = '';
  env.meta.igUserId = '';
  env.pinterest.accessToken = '';
  env.pinterest.defaultBoardId = '';

  try {
    await assert.rejects(
      () => publishToFacebookPage({ caption: 'Test', destinationUrl: 'https://www.colournest.in', imageUrl: 'https://example.com/a.png' }),
      /META_PAGE_ID|META_PAGE_ACCESS_TOKEN/
    );
    await assert.rejects(
      () => publishToInstagram({ caption: 'Test', images: [{ publicUrl: 'https://example.com/a.png' }] }),
      /META_IG_USER_ID|META_PAGE_ACCESS_TOKEN/
    );
    await assert.rejects(
      () => publishPin({ title: 'Test', description: 'Test', destinationUrl: 'https://www.colournest.in', boardId: '', imageUrl: 'https://example.com/a.png' }),
      /board ID|PINTEREST_ACCESS_TOKEN/i
    );
  } finally {
    Object.assign(env.meta, prevMeta);
    Object.assign(env.pinterest, prevPin);
  }
});
