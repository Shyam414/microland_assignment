// M5 – Screen 5a: Check-in Desk (organiser)
// Enter a ticket ID -> mark attendance; a second check-in is blocked by the server (409).
// API: POST /api/checkin, GET /api/checkin/stats?eventId=, GET /api/events
import { useEffect, useRef, useState } from 'react';
import { ScanLine, CheckCircle2, XCircle, Users } from 'lucide-react';
import api, { errorMessage, errorCode } from '../../../core/api/axios.js';

export default function CheckInDeskPage() {
  const [ticketId, setTicketId] = useState('');
  const [result, setResult] = useState(null);   // { ok, title, text, ticket }
  const [stats, setStats] = useState(null);
  const [events, setEvents] = useState([]);
  const [eventId, setEventId] = useState('');
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);

  const loadStats = () =>
    api.get('/checkin/stats', { params: eventId ? { eventId } : {} }).then((r) => setStats(r.data)).catch(() => {});

  useEffect(() => { api.get('/events').then((r) => setEvents(r.data)).catch(() => {}); }, []);

  // Live attendance: refresh every 5 s
  useEffect(() => {
    loadStats();
    const t = setInterval(loadStats, 5000);
    return () => clearInterval(t);
  }, [eventId]);

  async function checkIn(e) {
    e.preventDefault();
    const id = ticketId.trim();
    if (!id) return;
    setBusy(true);
    try {
      const res = await api.post('/checkin', { ticketId: id });
      setResult({ ok: true, title: 'Checked in', text: res.data.message, ticket: res.data.ticket });
    } catch (err) {
      const code = errorCode(err);
      setResult({
        ok: false,
        title: code === 'ALREADY_CHECKED_IN' ? 'Already checked in: entry blocked' : 'Cannot check in',
        text: errorMessage(err),
        ticket: err.response?.data?.error?.details,
      });
    } finally {
      setBusy(false);
      setTicketId('');
      loadStats();
      inputRef.current?.focus();
    }
  }

  const pct = stats?.registered ? Math.round((stats.checkedIn / stats.registered) * 100) : 0;

  return (
    <div className="page space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="h1">Check-in Desk</h1><p className="muted">Type or scan a ticket ID and press Enter</p></div>
        <select className="input max-w-xs" value={eventId} onChange={(e) => setEventId(e.target.value)} aria-label="Filter by event">
          <option value="">All events</option>
          {events.map((e) => <option key={e.eventId} value={e.eventId}>{e.eventId} · {e.name}</option>)}
        </select>
      </div>

      {stats && (
        <div className="card">
          <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
            <div className="text-3xl font-bold">{stats.checkedIn}<span className="text-lg font-medium text-slate-400"> / {stats.registered} checked in</span></div>
            <div className="text-sm text-slate-500">{stats.pending} still to arrive · {pct}%</div>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} /></div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card space-y-4">
          <form onSubmit={checkIn} className="flex gap-2">
            <input ref={inputRef} autoFocus className="input font-mono text-lg uppercase tracking-wider" placeholder="e.g. R006 or TKT-7F3K9Q"
              value={ticketId} onChange={(e) => setTicketId(e.target.value)} aria-label="Ticket ID" />
            <button className="btn" disabled={busy || !ticketId.trim()}><ScanLine className="h-4 w-4" /> Check in</button>
          </form>

          {result && (
            <div className={`rounded-xl border p-4 ${result.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-800'}`}>
              <div className="flex items-center gap-2 text-lg font-bold">
                {result.ok ? <CheckCircle2 className="h-6 w-6" /> : <XCircle className="h-6 w-6" />} {result.title}
              </div>
              <p className="mt-1 text-sm">{result.text}</p>
              {result.ticket?.event && (
                <div className="mt-3 rounded-lg bg-white/70 p-3 text-sm text-slate-700">
                  <div className="font-semibold">{result.ticket.event.name}</div>
                  <div>{result.ticket.event.date} · {result.ticket.event.startTime} · {result.ticket.event.venue}</div>
                  <div className="mt-1 flex items-center gap-1.5"><Users className="h-3.5 w-3.5" />{result.ticket.members?.map((m) => m.name).join(', ')}</div>
                </div>
              )}
            </div>
          )}
        </section>

        <section className="card">
          <h2 className="h2 mb-3">Recent check-ins</h2>
          {stats?.recent?.length ? (
            <ul className="divide-y divide-slate-100">
              {stats.recent.map((r) => (
                <li key={r.ticketId} className="flex items-center justify-between py-2 text-sm">
                  <div>
                    <span className="font-mono font-semibold">{r.ticketId}</span> · {r.members.map((m) => m.name).join(', ')}
                    <div className="text-xs text-slate-500">{r.event.name}</div>
                  </div>
                  <span className="text-xs text-slate-500">{new Date(r.checkedInAt).toLocaleTimeString('en-IN')}</span>
                </li>
              ))}
            </ul>
          ) : <p className="muted">No check-ins yet.</p>}
        </section>
      </div>
    </div>
  );
}
