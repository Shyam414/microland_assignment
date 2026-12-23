// M5 – Check-in Desk (organiser only)
//   GET  /api/checkin/stats?eventId=EV11   live attendance
//   GET  /api/checkin/:ticketId            look up a ticket
//   POST /api/checkin  { ticketId }        mark attendance ONCE (second try -> 409 ALREADY_CHECKED_IN)
import { Router } from 'express';
import Registration from '../../m3-registration/models/Registration.js';
import Event from '../../m2-catalogue/models/Event.js';
import User from '../../m1-auth/models/User.js';
import { asyncHandler, AppError } from '../../../core/errors.js';
import { organiserOnly } from '../../m1-auth/middleware/authMiddleware.js';

const router = Router();

async function ticketView(reg) {
  const [event, users] = await Promise.all([
    Event.findOne({ eventId: reg.eventId }),
    User.find({ userId: { $in: reg.memberIds } }),
  ]);
  return {
    ticketId: reg.ticketId,
    status: reg.status,
    checkedIn: reg.checkedIn,
    checkedInAt: reg.checkedInAt,
    teamName: reg.teamName,
    event: event
      ? { eventId: event.eventId, name: event.name, date: event.date, startTime: event.startTime, venue: event.venue }
      : { eventId: reg.eventId, name: reg.eventId },
    members: users.map((u) => ({ userId: u.userId, name: u.name })),
  };
}

const normaliseTicket = (v) => String(v || '').trim().toUpperCase();

// /stats must be declared before /:ticketId
router.get('/stats', ...organiserOnly, asyncHandler(async (req, res) => {
  const match = { status: 'CONFIRMED' };
  if (req.query.eventId) match.eventId = String(req.query.eventId);
  const [registered, checkedIn, recent] = await Promise.all([
    Registration.countDocuments(match),
    Registration.countDocuments({ ...match, checkedIn: true }),
    Registration.find({ ...match, checkedIn: true }).sort({ checkedInAt: -1 }).limit(8),
  ]);
  res.json({ registered, checkedIn, pending: registered - checkedIn, recent: await Promise.all(recent.map(ticketView)) });
}));

router.get('/:ticketId', ...organiserOnly, asyncHandler(async (req, res) => {
  const reg = await Registration.findOne({ ticketId: normaliseTicket(req.params.ticketId) });
  if (!reg) throw new AppError(404, 'TICKET_NOT_FOUND', `No ticket with ID ${req.params.ticketId}.`);
  res.json(await ticketView(reg));
}));

router.post('/', ...organiserOnly, asyncHandler(async (req, res) => {
  const ticketId = normaliseTicket(req.body?.ticketId);
  if (!ticketId) throw new AppError(400, 'TICKET_REQUIRED', 'Please enter a ticket ID.');

  // ATOMIC: only matches a CONFIRMED ticket that is NOT checked in yet.
  // Two scans at the same moment -> only one update can match.
  const updated = await Registration.findOneAndUpdate(
    { ticketId, status: 'CONFIRMED', checkedIn: false },
    { $set: { checkedIn: true, checkedInAt: new Date(), checkedInBy: req.user.userId } },
    { new: true }
  );

  if (!updated) {
    const reg = await Registration.findOne({ ticketId });
    if (!reg) throw new AppError(404, 'TICKET_NOT_FOUND', `No ticket with ID ${ticketId}.`);
    if (reg.status === 'CANCELLED') throw new AppError(400, 'TICKET_CANCELLED', `Ticket ${ticketId} was cancelled and cannot be checked in.`);
    throw new AppError(409, 'ALREADY_CHECKED_IN',
      `Ticket ${ticketId} was already checked in at ${new Date(reg.checkedInAt).toLocaleString('en-IN')}.`,
      await ticketView(reg));
  }

  res.json({ message: `Checked in ${ticketId}`, ticket: await ticketView(updated) });
}));

export default router;
