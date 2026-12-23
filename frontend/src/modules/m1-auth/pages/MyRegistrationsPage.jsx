// M1 – Screen 1b: My Registrations (view + cancel tickets)
// API: GET /api/registrations/me, PATCH /api/registrations/:ticketId/cancel
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ticket, CalendarDays, MapPin, Users, XCircle, CheckCircle2 } from 'lucide-react';
import api, { errorMessage } from '../../../core/api/axios.js';
import Alert from '../../../core/components/Alert.jsx';
import { prettyDate } from '../../../core/utils/format.js';

export default function MyRegistrationsPage() {
  const [regs, setRegs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({});
  const [busyId, setBusyId] = useState('');

  const load = () => api.get('/registrations/me')
    .then((res) => setRegs(res.data))
    .catch((err) => setMsg({ type: 'error', text: errorMessage(err) }))
    .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  async function cancel(r) {
    if (!window.confirm(`Cancel ticket ${r.ticketId} for ${r.event.name}? Your seat will be released.`)) return;
    setBusyId(r.ticketId);
    try {
      const res = await api.patch(`/registrations/${r.ticketId}/cancel`);
      setMsg({ type: 'success', text: res.data.message });
      await load();
    } catch (err) {
      setMsg({ type: 'error', text: errorMessage(err) });
    } finally {
      setBusyId('');
    }
  }

  const sorted = [...regs].sort((a, b) => (a.status === b.status ? 0 : a.status === 'CONFIRMED' ? -1 : 1));
  const activeCount = regs.filter((r) => r.status === 'CONFIRMED').length;

  return (
    <div className="page">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="h1">My Registrations</h1>
          <p className="muted">{activeCount} active ticket{activeCount === 1 ? '' : 's'}</p>
        </div>
        <Link to="/events" className="btn"><CalendarDays className="h-4 w-4" /> Browse events</Link>
      </div>

      <Alert type={msg.type} onClose={() => setMsg({})}>{msg.text}</Alert>

      {loading ? <p className="muted">Loading…</p> : !regs.length ? (
        <div className="card text-center">
          <Ticket className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          <p>You have no registrations yet.</p>
          <Link to="/events" className="mt-2 inline-block font-semibold text-indigo-600">Find an event →</Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((r) => (
            <div key={r.ticketId} className={`card flex flex-col gap-3 ${r.status === 'CANCELLED' ? 'opacity-60' : ''}`}>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-mono font-bold text-indigo-700"><Ticket className="h-4 w-4" />{r.ticketId}</span>
                <span className={`badge ${r.status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{r.status.toLowerCase()}</span>
              </div>
              <div>
                <Link to={`/events/${r.event.eventId}`} className="font-semibold text-slate-900 hover:text-indigo-600">{r.event.name}</Link>
                <div className="mt-1 space-y-0.5 text-sm text-slate-500">
                  <div className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />{prettyDate(r.event.date)} · {r.event.startTime}–{r.event.endTime}</div>
                  <div className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{r.event.venue}</div>
                  {r.members.length > 1 && (
                    <div className="flex items-start gap-1.5"><Users className="mt-0.5 h-3.5 w-3.5" />{r.teamName ? `${r.teamName}: ` : ''}{r.members.map((m) => m.name).join(', ')}</div>
                  )}
                </div>
              </div>
              <div className="mt-auto">
                {r.checkedIn ? (
                  <span className="badge bg-emerald-100 text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" /> Checked in</span>
                ) : r.status === 'CONFIRMED' && (r.isLeader ? (
                  <button className="btn-danger" disabled={busyId === r.ticketId} onClick={() => cancel(r)}>
                    <XCircle className="h-4 w-4" /> {busyId === r.ticketId ? 'Cancelling…' : 'Cancel ticket'}
                  </button>
                ) : <span className="muted">Only the team leader can cancel.</span>)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
