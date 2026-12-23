// M3 – ALL registration business rules (capacity, clash, team size, valid members).
// If the 12:15 change request touches a rule, it is changed here and only here.
//
// Order of checks (first failure wins):
//   1 EVENT_NOT_FOUND  2 INVALID_MEMBER  3 TEAM_SIZE  4 ALREADY_REGISTERED  5 EVENT_FULL  6 TIME_CLASH
import Event from '../../m2-catalogue/models/Event.js';
import User from '../../m1-auth/models/User.js';
import Registration from '../models/Registration.js';
import { AppError } from '../../../core/errors.js';
import { eventsOverlap } from '../../../core/time.js';
import { getSeatsUsed } from '../../m2-catalogue/services/seats.js';

// The confirmed event of `userId` that overlaps `event`, or null
export async function findClash(userId, event) {
  const regs = await Registration.find({ memberIds: userId, status: 'CONFIRMED', eventId: { $ne: event.eventId } });
  if (!regs.length) return null;
  const theirEvents = await Event.find({ eventId: { $in: regs.map((r) => r.eventId) } });
  return theirEvents.find((other) => eventsOverlap(event, other)) || null;
}

export async function validateRegistration({ eventId, leaderId, memberIds = [] }) {
  // 1. Event exists
  const event = await Event.findOne({ eventId });
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', `Event ${eventId} does not exist.`);

  // Leader is always on the team; remove blanks and duplicates
  const team = [...new Set([leaderId, ...memberIds.map((m) => String(m).trim()).filter(Boolean)])];

  // 2. Every member is a valid participant
  const users = await User.find({ userId: { $in: team } });
  const participants = new Set(users.filter((u) => u.role === 'participant').map((u) => u.userId));
  const invalid = team.filter((id) => !participants.has(id));
  if (invalid.length) throw new AppError(400, 'INVALID_MEMBER', `Not valid participants: ${invalid.join(', ')}.`);

  // 3. Team size within the event's min/max (leader counts)
  if (team.length < event.teamSizeMin || team.length > event.teamSizeMax) {
    const rule = event.teamSizeMin === event.teamSizeMax
      ? `exactly ${event.teamSizeMin}`
      : `${event.teamSizeMin} to ${event.teamSizeMax}`;
    throw new AppError(400, 'TEAM_SIZE', `${event.name} needs a team of ${rule} people (including you). You have ${team.length}.`);
  }

  // 4. Nobody on the team is already registered for this event
  const dup = await Registration.findOne({ eventId, status: 'CONFIRMED', memberIds: { $in: team } });
  if (dup) {
    const who = dup.memberIds.filter((m) => team.includes(m)).map((id) => users.find((u) => u.userId === id)?.name || id);
    throw new AppError(409, 'ALREADY_REGISTERED', `${who.join(', ')} already registered for ${event.name} (ticket ${dup.ticketId}).`);
  }

  // 5. Capacity: no registration once the event is full
  const used = await getSeatsUsed(eventId);
  if (used >= event.capacity) {
    throw new AppError(409, 'EVENT_FULL', `${event.name} is full (${used}/${event.capacity}). No more registrations.`);
  }

  // 6. No member may have another event at an overlapping time
  for (const id of team) {
    const clash = await findClash(id, event);
    if (clash) {
      const name = users.find((u) => u.userId === id)?.name || id;
      throw new AppError(409, 'TIME_CLASH',
        `${name} is already registered for ${clash.name} (${clash.date}, ${clash.startTime}–${clash.endTime}), which overlaps ${event.name} (${event.startTime}–${event.endTime}).`);
    }
  }

  return { event, team };
}

export async function generateTicketId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (;;) {
    let id = 'TKT-';
    for (let i = 0; i < 6; i++) id += chars[Math.floor(Math.random() * chars.length)];
    if (!(await Registration.exists({ ticketId: id }))) return id;
  }
}
