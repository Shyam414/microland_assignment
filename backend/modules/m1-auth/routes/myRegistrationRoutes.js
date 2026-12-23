// M1 – My Registrations (participant only)
//   GET   /api/registrations/me                 my tickets (leader or team member)
//   PATCH /api/registrations/:ticketId/cancel   cancel -> seat freed
//
// Why cancelling frees the seat: M2's seats.js counts only CONFIRMED registrations,
// so changing status to CANCELLED gives the seat back immediately.
import { Router } from 'express';
import Registration from '../../m3-registration/models/Registration.js';
import Event from '../../m2-catalogue/models/Event.js';
import User from '../models/User.js';
import { asyncHandler, AppError } from '../../../core/errors.js';
import { participantOnly } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/me', ...participantOnly, asyncHandler(async (req, res) => {
  const regs = await Registration.find({ memberIds: req.user.userId }).sort({ createdAt: -1 });
  const [events, users] = await Promise.all([
    Event.find({ eventId: { $in: regs.map((r) => r.eventId) } }),
    User.find({ userId: { $in: regs.flatMap((r) => r.memberIds) } }),
  ]);
  const eventOf = new Map(events.map((e) => [e.eventId, e]));
  const nameOf = new Map(users.map((u) => [u.userId, u.name]));

  res.json(regs.map((r) => {
    const e = eventOf.get(r.eventId);
    return {
      ticketId: r.ticketId,
      status: r.status,
      checkedIn: r.checkedIn,
      teamName: r.teamName,
      isLeader: r.leaderId === req.user.userId,
      members: r.memberIds.map((id) => ({ userId: id, name: nameOf.get(id) || id })),
      registeredAt: r.createdAt,
      event: e
        ? { eventId: e.eventId, name: e.name, category: e.category, date: e.date, startTime: e.startTime, endTime: e.endTime, venue: e.venue }
        : { eventId: r.eventId, name: '(event removed)' },
    };
  }));
}));

router.patch('/:ticketId/cancel', ...participantOnly, asyncHandler(async (req, res) => {
  const reg = await Registration.findOne({ ticketId: req.params.ticketId });
  if (!reg) throw new AppError(404, 'TICKET_NOT_FOUND', `Ticket ${req.params.ticketId} not found.`);
  if (!reg.memberIds.includes(req.user.userId)) throw new AppError(403, 'NOT_YOUR_TICKET', 'This is not your ticket.');
  if (reg.leaderId !== req.user.userId) throw new AppError(403, 'LEADER_ONLY', 'Only the team leader can cancel a team ticket.');
  if (reg.status === 'CANCELLED') throw new AppError(400, 'ALREADY_CANCELLED', 'This ticket is already cancelled.');
  if (reg.checkedIn) throw new AppError(400, 'ALREADY_CHECKED_IN', 'A ticket that has been checked in cannot be cancelled.');

  reg.status = 'CANCELLED';
  reg.cancelledAt = new Date();
  await reg.save();
  res.json({ message: `Ticket ${reg.ticketId} cancelled. Your seat has been released.`, ticketId: reg.ticketId });
}));

export default router;
