// M5 – FestBot (participant AI assistant)
//   POST /api/ai/festbot  { message, history: [{ role: 'user'|'assistant', content }] }
//   -> { reply, suggestions: [up to 3 events] }
//
// Answers from LIVE data: every request reloads current seat counts (M2 seats.js) and the
// participant's registrations, and passes them to the LLM.
// Stretch: suggestions are computed IN CODE (seats left + no clash using core eventsOverlap),
// so the AI cannot suggest a clashing or full event.
import { Router } from 'express';
import Event from '../../m2-catalogue/models/Event.js';
import Registration from '../../m3-registration/models/Registration.js';
import { asyncHandler, AppError } from '../../../core/errors.js';
import { participantOnly } from '../../m1-auth/middleware/authMiddleware.js';
import { withSeats } from '../../m2-catalogue/services/seats.js';
import { eventsOverlap } from '../../../core/time.js';
import { askLLM } from '../../../core/llm.js';

const router = Router();

const brief = (e) => ({
  id: e.eventId, name: e.name, category: e.category, date: e.date, start: e.startTime, end: e.endTime,
  venue: e.venue, seatsLeft: e.seatsLeft, capacity: e.capacity, teamSize: `${e.teamSizeMin}-${e.teamSizeMax}`, feeInr: e.feeInr,
});

export async function suggestEvents(userId, limit = 3) {
  const events = await withSeats(await Event.find().sort({ date: 1, startTime: 1 }));
  const mine = await Registration.find({ memberIds: userId, status: 'CONFIRMED' });
  const mineIds = new Set(mine.map((r) => r.eventId));
  const myEvents = events.filter((e) => mineIds.has(e.eventId));
  const suggestions = events
    .filter((e) => !mineIds.has(e.eventId) && e.seatsLeft > 0)
    .filter((e) => !myEvents.some((m) => eventsOverlap(e, m)))
    .slice(0, limit);
  return { events, myEvents, mine, suggestions };
}

router.post('/festbot', ...participantOnly, asyncHandler(async (req, res) => {
  const message = String(req.body?.message || '').trim().slice(0, 1000);
  if (!message) throw new AppError(400, 'MESSAGE_REQUIRED', 'Please type a question.');

  const { events, myEvents, mine, suggestions } = await suggestEvents(req.user.userId);

  const system = [
    'You are FestBot, the assistant for a college fest held 12–14 Feb 2027.',
    'Answer ONLY from the live JSON data below. If the answer is not in the data, say you do not know.',
    'Always quote seatsLeft from the data; an event with seatsLeft 0 is FULL.',
    'Dates in the data are YYYY-MM-DD (13 Feb = 2027-02-13).',
    'You cannot register or cancel; point users to the Events or My Registrations pages.',
    'For recommendations use ONLY SUGGESTED_EVENTS (they have seats and do not clash with the user\'s registrations).',
    'Be concise: under 120 words, bullet points for lists.',
    `USER: ${req.user.name} (${req.user.userId})`,
    `MY_REGISTRATIONS: ${JSON.stringify(myEvents.map((e) => ({ ...brief(e), ticketId: mine.find((r) => r.eventId === e.eventId)?.ticketId })))}`,
    `SUGGESTED_EVENTS: ${JSON.stringify(suggestions.map(brief))}`,
    `ALL_EVENTS: ${JSON.stringify(events.map(brief))}`,
  ].join('\n');

  // Last 10 turns, must start with a user turn
  const history = (Array.isArray(req.body?.history) ? req.body.history : [])
    .filter((m) => ['user', 'assistant'].includes(m?.role) && m?.content)
    .slice(-10)
    .map((m) => ({ role: m.role, content: String(m.content).slice(0, 2000) }));
  while (history.length && history[0].role !== 'user') history.shift();

  // Merge consecutive turns from the same role (e.g. after a failed request) so roles alternate
  const messages = [];
  for (const m of [...history, { role: 'user', content: message }]) {
    const last = messages[messages.length - 1];
    if (last && last.role === m.role) last.content += `\n${m.content}`;
    else messages.push({ ...m });
  }

  const reply = await askLLM({ system, messages });
  res.json({ reply, suggestions: suggestions.map(brief) });
}));

export default router;
