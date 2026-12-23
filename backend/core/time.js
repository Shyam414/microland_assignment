// CORE – date/time helpers (used by M3 clash rule, M4 event form, M5 FestBot suggestions)

// "09:30" / "9:30" / "2:00 PM" -> minutes since midnight
export function toMinutes(time) {
  const m = String(time || '').trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);
  if (!m) return NaN;
  let h = Number(m[1]);
  const ampm = m[3]?.toUpperCase();
  if (ampm === 'PM' && h !== 12) h += 12;
  if (ampm === 'AM' && h === 12) h = 0;
  return h * 60 + Number(m[2]);
}

// -> "HH:MM" (24h)
export function normalizeTime(time) {
  const mins = toMinutes(time);
  if (Number.isNaN(mins)) return String(time || '').trim();
  return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
}

export const isValidDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d)) && !Number.isNaN(new Date(d).getTime());

// THE CLASH RULE: same date AND time ranges overlap.
// Back-to-back (10:00–12:00 then 12:00–13:00) is NOT a clash.
export function eventsOverlap(a, b) {
  if (a.date !== b.date) return false;
  return toMinutes(a.startTime) < toMinutes(b.endTime) && toMinutes(b.startTime) < toMinutes(a.endTime);
}
