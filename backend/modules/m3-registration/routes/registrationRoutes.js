// M3 – Event Detail & Register
//   GET  /api/events/:eventId    any role  -> event + seatsLeft (+ myTicket for a participant)
//   POST /api/registrations      participant  { eventId, memberIds: ["U11"], teamName }
//        -> 201 { ticketId, ... }  or  EVENT_NOT_FOUND | INVALID_MEMBER | TEAM_SIZE |
//                                      ALREADY_REGISTERED | EVENT_FULL | TIME_CLASH
// The router is mounted at /api, so guards are added per route.
import { Router } from 'express';
import Event from '../../m2-catalogue/models/Event.js';
import Registration from '../models/Registration.js';
import { asyncHandler, AppError } from '../../../core/errors.js';
import { requireAuth, participantOnly } from '../../m1-auth/middleware/authMiddleware.js';
import { withSeats, getSeatsUsed } from '../../m2-catalogue/services/seats.js';
import { validateRegistration, generateTicketId } from '../utils/validation.js';

const router = Router();

router.get('/events/:eventId', requireAuth, asyncHandler(async (req, res) => {
  const event = await Event.findOne({ eventId: req.params.eventId });
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', `Event ${req.params.eventId} not found.`);
  const [detail] = await withSeats([event]);

  let myTicket = null;
  if (req.user.role === 'participant') {
    const reg = await Registration.findOne({ eventId: event.eventId, memberIds: req.user.userId, status: 'CONFIRMED' });
    if (reg) myTicket = { ticketId: reg.ticketId, checkedIn: reg.checkedIn };
  }
  res.json({ ...detail, myTicket });
}));

router.post('/registrations', ...participantOnly, asyncHandler(async (req, res) => {
  const { eventId, memberIds = [], teamName = '' } = req.body || {};
  if (!eventId) throw new AppError(400, 'EVENT_REQUIRED', 'eventId is required.');
  if (!Array.isArray(memberIds)) throw new AppError(400, 'BAD_MEMBERS', 'memberIds must be an array of user IDs.');

  const { event, team } = await validateRegistration({ eventId, leaderId: req.user.userId, memberIds });

  const reg = await Registration.create({
    ticketId: await generateTicketId(),
    eventId,
    leaderId: req.user.userId,
    memberIds: team,
    teamName: String(teamName).trim(),
  });

  // Last-seat race: if two people grabbed the last seat at the same moment, undo ours.
  if ((await getSeatsUsed(eventId)) > event.capacity) {
    await Registration.deleteOne({ _id: reg._id });
    throw new AppError(409, 'EVENT_FULL', `${event.name} just filled up. Please choose another event.`);
  }

  res.status(201).json({
    message: `You're registered for ${event.name}!`,
    ticketId: reg.ticketId,
    eventId: event.eventId,
    eventName: event.name,
    memberIds: reg.memberIds,
  });
}));

export default router;
