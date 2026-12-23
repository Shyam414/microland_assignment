// M2 – one event tile in the catalogue
import { Link } from 'react-router-dom';
import { CalendarDays, Clock, MapPin, Users, IndianRupee } from 'lucide-react';
import { prettyDate, teamLabel, feeLabel, seatTone } from '../../../core/utils/format.js';

export default function EventCard({ event: e }) {
  const tone = seatTone(e);
  const pct = Math.min(100, Math.round((e.seatsUsed / e.capacity) * 100));
  return (
    <Link to={`/events/${e.eventId}`} className="card group flex flex-col gap-3 transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between">
        <span className="badge bg-indigo-50 text-indigo-700">{e.category}</span>
        <span className={`badge ${tone.cls}`}>{tone.text}</span>
      </div>
      <h3 className="text-base font-semibold text-slate-900 group-hover:text-indigo-700">{e.name}</h3>
      <div className="grid grid-cols-2 gap-1 text-sm text-slate-500">
        <span className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />{prettyDate(e.date)}</span>
        <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />{e.startTime}–{e.endTime}</span>
        <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{e.venue}</span>
        <span className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5" />{teamLabel(e)}</span>
        <span className="flex items-center gap-1.5"><IndianRupee className="h-3.5 w-3.5" />{feeLabel(e.feeInr)}</span>
      </div>
      <div className="mt-auto">
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div className={`h-full ${tone.bar}`} style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-1 text-xs text-slate-500">{e.seatsUsed}/{e.capacity} seats taken</div>
      </div>
    </Link>
  );
}
