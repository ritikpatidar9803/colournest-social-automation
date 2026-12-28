import express from 'express';
import { ContentCalendarItem } from '../models/ContentCalendarItem.js';
import { requireAuth } from '../middleware/auth.js';
import { ensureSeededCalendar } from '../services/calendarService.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', async (_req, res, next) => {
  try {
    await ensureSeededCalendar();
    const items = await ContentCalendarItem.find().sort({ dayNumber: 1 });

    const counts = { educational: 0, fun_activities: 0, product_promo: 0, brand_awareness: 0 };
    for (const item of items) {
      if (counts[item.category] !== undefined) counts[item.category]++;
    }

    res.json({ items, distribution: counts, total: items.length });
  } catch (err) {
    next(err);
  }
});

router.post('/seed', async (_req, res, next) => {
  try {
    const result = await ensureSeededCalendar();
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const item = await ContentCalendarItem.create(req.body);
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const item = await ContentCalendarItem.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!item) return res.status(404).json({ error: 'Calendar item not found.' });
    res.json({ item });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await ContentCalendarItem.findByIdAndDelete(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

export default router;
