// CORE – display helpers shared by modules
export const prettyDate = (d) =>
  d ? new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) : '';

export const teamLabel = (e) =>
  e.teamSizeMax > 1 ? (e.teamSizeMin === e.teamSizeMax ? `Team of ${e.teamSizeMin}` : `Team ${e.teamSizeMin}–${e.teamSizeMax}`) : 'Solo';

export const feeLabel = (fee) => (fee ? `₹${fee}` : 'Free');

export function seatTone(e) {
  if (e.seatsLeft === 0) return { text: 'Full', cls: 'bg-rose-100 text-rose-700', bar: 'bg-rose-500' };
  if (e.seatsLeft <= Math.max(3, Math.ceil(e.capacity * 0.2))) return { text: `${e.seatsLeft} left`, cls: 'bg-amber-100 text-amber-800', bar: 'bg-amber-500' };
  return { text: `${e.seatsLeft} left`, cls: 'bg-emerald-100 text-emerald-700', bar: 'bg-indigo-500' };
}
