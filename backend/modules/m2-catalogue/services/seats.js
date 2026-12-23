// M2 – seat counting, used by M2 (catalogue), M3 (capacity rule), M4 (dashboard) and M5 (FestBot).
// Seats are ALWAYS computed from CONFIRMED registrations, never stored, so they always match.
// One registration = one seat (a team takes one slot). EV06 "capacity 12, team 3–7" means 12 bands.
import Registration from '../../m3-registration/models/Registration.js';

export async function getSeatsUsedMap(eventIds) {
  const match = { status: 'CONFIRMED' };
  if (eventIds) match.eventId = { $in: eventIds };
  const rows = await Registration.aggregate([
    { $match: match },
    { $group: { _id: '$eventId', used: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [r._id, r.used]));
}

export async function getSeatsUsed(eventId) {
  return (await getSeatsUsedMap([eventId])).get(eventId) || 0;
}

// Adds seatsUsed / seatsLeft / isFull to each event
export async function withSeats(events) {
  const list = events.map((e) => (e.toObject ? e.toObject() : e));
  const used = await getSeatsUsedMap(list.map((e) => e.eventId));
  return list.map((e) => {
    const seatsUsed = used.get(e.eventId) || 0;
    const seatsLeft = Math.max(e.capacity - seatsUsed, 0);
    return { ...e, seatsUsed, seatsLeft, isFull: seatsLeft === 0 };
  });
}
