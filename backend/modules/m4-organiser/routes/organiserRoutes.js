// M4 – Organiser Dashboard (organiser only)
//   POST /api/events                                  create event (appears in M2 catalogue immediately)
//   PUT  /api/events/:eventId                         edit event
//   GET  /api/organiser/stats                         registered vs capacity per event (chart)
//   GET  /api/events/:eventId/registrations           registrations table
//   GET  /api/events/:eventId/registrations/export    CSV download
// Mounted at /api, so the guard is added per route (router.use would block other modules).
import { Router } from 'express';
import Event from '../../m2-catalogue/models/Event.js';
import Registration from '../../m3-registration/models/Registration.js';
import User from '../../m1-auth/models/User.js';
import { asyncHandler, AppError } from '../../../core/errors.js';
import { organiserOnly } from '../../m1-auth/middleware/authMiddleware.js';
import { withSeats, getSeatsUsed } from '../../m2-catalogue/services/seats.js';
import { normalizeTime } from '../../../core/time.js';
import { toCsv } from '../utils/csvExport.js';

const router = Router();

const FIELDS = ['name', 'category', 'date', 'startTime', 'endTime', 'venue', 'capacity',
  'teamSizeMin', 'teamSizeMax', 'feeInr', 'description', 'socialPost'];

function pickEventFields(body = {}) {
  const data = {};
  for (const f of FIELDS) if (body[f] !== undefined) data[f] = body[f];
  if (data.startTime) data.startTime = normalizeTime(data.startTime);
  if (data.endTime) data.endTime = normalizeTime(data.endTime);
  for (const n of ['capacity', 'teamSizeMin', 'teamSizeMax', 'feeInr']) {
    if (data[n] !== undefined) {
      data[n] = Number(data[n]);
      if (!Number.isFinite(data[n])) throw new AppError(400, 'BAD_NUMBER', `${n} must be a number.`);
    }
  }
  return data;
}

async function nextEventId() {
  const all = await Event.find({}, { eventId: 1 });
  const max = all.reduce((m, e) => Math.max(m, Number(String(e.eventId).replace(/\D/g, '')) || 0), 0);
  return `EV${String(max + 1).padStart(2, '0')}`;
}

router.post('/events', ...organiserOnly, asyncHandler(async (req, res) => {
  const data = pickEventFields(req.body);
  for (const f of ['name', 'date', 'startTime', 'endTime', 'capacity']) {
    if (data[f] === undefined || data[f] === '') throw new AppError(400, 'MISSING_FIELD', `${f} is required.`);
  }
  const event = await Event.create({ ...data, eventId: await nextEventId(), createdBy: req.user.userId });
  res.status(201).json(event);
}));

router.put('/events/:eventId', ...organiserOnly, asyncHandler(async (req, res) => {
  const event = await Event.findOne({ eventId: req.params.eventId });
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', `Event ${req.params.eventId} not found.`);
  const data = pickEventFields(req.body);
  if (data.capacity !== undefined) {
    const used = await getSeatsUsed(event.eventId);
    if (data.capacity < used) throw new AppError(400, 'CAPACITY_TOO_LOW', `Capacity cannot go below current registrations (${used}).`);
  }
  Object.assign(event, data);
  await event.save();
  res.json(event);
}));

router.get('/organiser/stats', ...organiserOnly, asyncHandler(async (req, res) => {
  const events = await withSeats(await Event.find().sort({ date: 1, startTime: 1 }));
  const checked = await Registration.aggregate([
    { $match: { status: 'CONFIRMED', checkedIn: true } },
    { $group: { _id: '$eventId', n: { $sum: 1 } } },
  ]);
  const checkedOf = new Map(checked.map((c) => [c._id, c.n]));
  const perEvent = events.map((e) => ({
    eventId: e.eventId, name: e.name, category: e.category, date: e.date,
    capacity: e.capacity, registered: e.seatsUsed, seatsLeft: e.seatsLeft, checkedIn: checkedOf.get(e.eventId) || 0,
  }));
  const sum = (k) => perEvent.reduce((s, e) => s + e[k], 0);
  res.json({
    totals: { events: perEvent.length, registered: sum('registered'), capacity: sum('capacity'), checkedIn: sum('checkedIn'), fullEvents: perEvent.filter((e) => e.seatsLeft === 0).length },
    perEvent,
  });
}));

async function registrationsFor(eventId) {
  const regs = await Registration.find({ eventId }).sort({ createdAt: 1 });
  const users = await User.find({ userId: { $in: regs.flatMap((r) => r.memberIds) } });
  const userOf = new Map(users.map((u) => [u.userId, u]));
  return regs.map((r) => ({
    ticketId: r.ticketId,
    teamName: r.teamName,
    leaderId: r.leaderId,
    leaderName: userOf.get(r.leaderId)?.name || r.leaderId,
    members: r.memberIds.map((id) => ({ userId: id, name: userOf.get(id)?.name || id, email: userOf.get(id)?.email || '' })),
    status: r.status,
    checkedIn: r.checkedIn,
    checkedInAt: r.checkedInAt,
    registeredAt: r.createdAt,
  }));
}

router.get('/events/:eventId/registrations', ...organiserOnly, asyncHandler(async (req, res) => {
  const event = await Event.findOne({ eventId: req.params.eventId });
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', `Event ${req.params.eventId} not found.`);
  res.json({ event: (await withSeats([event]))[0], registrations: await registrationsFor(event.eventId) });
}));

router.get('/events/:eventId/registrations/export', ...organiserOnly, asyncHandler(async (req, res) => {
  const event = await Event.findOne({ eventId: req.params.eventId });
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', `Event ${req.params.eventId} not found.`);
  const rows = (await registrationsFor(event.eventId)).map((r) => [
    r.ticketId, event.eventId, event.name, r.teamName, r.leaderId, r.leaderName,
    r.members.map((m) => m.userId).join(';'), r.members.map((m) => m.name).join(';'), r.members.map((m) => m.email).join(';'),
    r.status, r.checkedIn ? 'yes' : 'no', r.checkedInAt ? new Date(r.checkedInAt).toISOString() : '', new Date(r.registeredAt).toISOString(),
  ]);
  const csvText = toCsv(['ticket_id', 'event_id', 'event_name', 'team_name', 'leader_id', 'leader_name', 'member_ids',
    'member_names', 'member_emails', 'status', 'checked_in', 'checked_in_at', 'registered_at'], rows);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${event.eventId}_registrations.csv"`);
  res.send(csvText);
}));

export default router;
