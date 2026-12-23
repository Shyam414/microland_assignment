// M4 – Screen 4: Organiser Dashboard
// create/edit events · registrations per event · capacity chart · CSV export · AI event writer
// API: GET /api/organiser/stats, GET /api/events, GET /api/events/filters,
//      GET /api/events/:eventId/registrations, GET /api/events/:eventId/registrations/export
import { useEffect, useRef, useState } from 'react';
import { Plus, Download, Pencil, ListChecks, X, CalendarDays, Ticket, Gauge, Ban, UserCheck } from 'lucide-react';
import api, { errorMessage } from '../../../core/api/axios.js';
import Alert from '../../../core/components/Alert.jsx';
import { prettyDate } from '../../../core/utils/format.js';
import EventForm from '../components/EventForm.jsx';
import CapacityChart from '../components/CapacityChart.jsx';

function Stat({ icon: Icon, label, value }) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600"><Icon className="h-5 w-5" /></div>
      <div><div className="text-2xl font-bold">{value}</div><div className="text-xs text-slate-500">{label}</div></div>
    </div>
  );
}

export default function OrganiserDashboardPage() {
  const [stats, setStats] = useState(null);
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [formFor, setFormFor] = useState(null);   // null closed · {} new · event = edit
  const [selected, setSelected] = useState(null); // { event, registrations }
  const [msg, setMsg] = useState({});
  const regsRef = useRef(null);

  const load = () => Promise.all([
    api.get('/organiser/stats').then((r) => setStats(r.data)),
    api.get('/events').then((r) => setEvents(r.data)),
    api.get('/events/filters').then((r) => setCategories(r.data.categories)),
  ]).catch((err) => setMsg({ type: 'error', text: errorMessage(err) }));

  useEffect(() => { load(); }, []);

  async function viewRegistrations(eventId) {
    try {
      setSelected((await api.get(`/events/${eventId}/registrations`)).data);
      setTimeout(() => regsRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    } catch (err) { setMsg({ type: 'error', text: errorMessage(err) }); }
  }

  // The export needs the auth header, so download it as a blob
  async function exportCsv(eventId) {
    try {
      const res = await api.get(`/events/${eventId}/registrations/export`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = Object.assign(document.createElement('a'), { href: url, download: `${eventId}_registrations.csv` });
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) { setMsg({ type: 'error', text: errorMessage(err) }); }
  }

  function onSaved(event, edited) {
    setMsg({ type: 'success', text: `${edited ? 'Updated' : 'Created'} ${event.eventId}: ${event.name}. It is live in the participant catalogue.` });
    setFormFor(null);
    load();
    if (selected?.event.eventId === event.eventId) viewRegistrations(event.eventId);
  }

  const t = stats?.totals;

  return (
    <div className="page space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="h1">Organiser Dashboard</h1><p className="muted">Live registrations, capacity and attendance</p></div>
        <button className="btn" onClick={() => setFormFor({})}><Plus className="h-4 w-4" /> Create event</button>
      </div>

      <Alert type={msg.type} onClose={() => setMsg({})}>{msg.text}</Alert>

      {t && (
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <Stat icon={CalendarDays} label="Events" value={t.events} />
          <Stat icon={Ticket} label="Registrations" value={t.registered} />
          <Stat icon={Gauge} label="Total capacity" value={t.capacity} />
          <Stat icon={Ban} label="Full events" value={t.fullEvents} />
          <Stat icon={UserCheck} label="Checked in" value={t.checkedIn} />
        </div>
      )}

      {formFor && (
        <EventForm key={formFor.eventId || 'new'} initial={formFor.eventId ? formFor : null}
          categories={categories} onSaved={onSaved} onCancel={() => setFormFor(null)} />
      )}

      {stats && (
        <section className="card">
          <h2 className="h2 mb-3">Capacity per event</h2>
          <CapacityChart data={stats.perEvent} />
        </section>
      )}

      <section className="card overflow-x-auto p-0">
        <h2 className="h2 p-5 pb-3">All events</h2>
        <table className="w-full">
          <thead><tr><th className="th">ID</th><th className="th">Event</th><th className="th">When</th><th className="th">Venue</th><th className="th">Seats</th><th className="th text-right">Actions</th></tr></thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.eventId} className="hover:bg-slate-50">
                <td className="td font-mono text-xs">{e.eventId}</td>
                <td className="td"><div className="font-medium">{e.name}</div><div className="text-xs text-slate-500">{e.category}</div></td>
                <td className="td whitespace-nowrap">{prettyDate(e.date)}<div className="text-xs text-slate-500">{e.startTime}–{e.endTime}</div></td>
                <td className="td">{e.venue}</td>
                <td className="td whitespace-nowrap">{e.seatsUsed}/{e.capacity} {e.isFull && <span className="badge ml-1 bg-rose-100 text-rose-700">Full</span>}</td>
                <td className="td">
                  <div className="flex justify-end gap-1.5">
                    <button className="btn-ghost text-xs" onClick={() => viewRegistrations(e.eventId)}><ListChecks className="h-3.5 w-3.5" /> Registrations</button>
                    <button className="btn-ghost text-xs" onClick={() => setFormFor(e)}><Pencil className="h-3.5 w-3.5" /> Edit</button>
                    <button className="btn-ghost text-xs" onClick={() => exportCsv(e.eventId)}><Download className="h-3.5 w-3.5" /> CSV</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {selected && (
        <section ref={regsRef} className="card overflow-x-auto">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="h2">Registrations · {selected.event.name} ({selected.event.seatsUsed}/{selected.event.capacity})</h2>
            <div className="flex gap-2">
              <button className="btn-secondary" onClick={() => exportCsv(selected.event.eventId)}><Download className="h-4 w-4" /> Export CSV</button>
              <button className="btn-ghost" onClick={() => setSelected(null)}><X className="h-4 w-4" /></button>
            </div>
          </div>
          {selected.registrations.length ? (
            <table className="w-full">
              <thead><tr><th className="th">Ticket</th><th className="th">Leader</th><th className="th">Members</th><th className="th">Status</th><th className="th">Check-in</th></tr></thead>
              <tbody>
                {selected.registrations.map((r) => (
                  <tr key={r.ticketId}>
                    <td className="td font-mono">{r.ticketId}</td>
                    <td className="td">{r.leaderName}</td>
                    <td className="td">{r.teamName && <b>{r.teamName}: </b>}{r.members.map((m) => m.name).join(', ')}</td>
                    <td className="td"><span className={`badge ${r.status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{r.status.toLowerCase()}</span></td>
                    <td className="td">{r.checkedIn ? new Date(r.checkedInAt).toLocaleTimeString('en-IN') : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="muted">No registrations yet.</p>}
        </section>
      )}
    </div>
  );
}
