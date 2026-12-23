// M2 – Event Catalogue (any logged-in user)
//   GET /api/events?search=&date=&category=&available=true   -> events with seatsLeft
//   GET /api/events/filters                                   -> { dates, categories }
import { Router } from 'express';
import Event from '../models/Event.js';
import { asyncHandler } from '../../../core/errors.js';
import { requireAuth } from '../../m1-auth/middleware/authMiddleware.js';
import { withSeats } from '../services/seats.js';

const router = Router();
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', requireAuth, asyncHandler(async (req, res) => {
  const { search, date, category, available } = req.query;
  const filter = {};
  if (date) filter.date = String(date);
  if (category) filter.category = String(category);
  if (search) {
    const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [{ name: rx }, { venue: rx }, { category: rx }, { eventId: rx }, { description: rx }];
  }
  let events = await withSeats(await Event.find(filter).sort({ date: 1, startTime: 1 }));
  if (available === 'true') events = events.filter((e) => e.seatsLeft > 0);
  res.json(events);
}));

router.get('/filters', requireAuth, asyncHandler(async (req, res) => {
  const [dates, categories] = await Promise.all([Event.distinct('date'), Event.distinct('category')]);
  res.json({ dates: dates.sort(), categories: categories.sort() });
}));

export default router;
