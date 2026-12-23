// M3 – Screen 3: Event Detail & Register (alone or as a team) -> ticket ID
// API: GET /api/events/:eventId, GET /api/users?role=participant, POST /api/registrations
// The rules are decided by the backend (modules/m3-registration/utils/validation.js);
// this page only shows the server's answer. The button is never disabled for a full event,
// so the EVENT_FULL message can be shown in the demo (EV11).
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Clock, MapPin, Users, IndianRupee, Ticket, UserPlus, X } from 'lucide-react';
import api, { errorMessage, errorCode } from '../../../core/api/axios.js';
import Alert from '../../../core/components/Alert.jsx';
import { prettyDate, teamLabel, feeLabel, seatTone } from '../../../core/utils/format.js';
import { useAuth } from '../../m1-auth/context/AuthContext.jsx';

const ERROR_TITLES = {
  EVENT_FULL: 'Event is full',
  TIME_CLASH: 'Time clash',
  TEAM_SIZE: 'Team size not allowed',
  INVALID_MEMBER: 'Invalid team member',
  ALREADY_REGISTERED: 'Already registered',
};

export default function EventDetailPage() {
  const { eventId } = useParams();
  const { user } = useAuth();
  const [event, setEvent] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [team, setTeam] = useState([]);       // other members (the leader is added by the server)
  const [teamName, setTeamName] = useState('');
  const [pick, setPick] = useState('');
  const [error, setError] = useState(null);   // { title, text }
  const [ticket, setTicket] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => api.get(`/events/${eventId}`)
    .then((res) => setEvent(res.data))
    .catch((err) => setError({ text: errorMessage(err) }));

  useEffect(() => {
    load();
    api.get('/users', { params: { role: 'participant' } }).then((res) => setParticipants(res.data)).catch(() => {});
  }, [eventId]);

  if (!event) {
    return <div className="page">{error ? <Alert type="error">{error.text}</Alert> : <p className="muted">Loading…</p>}</div>;
  }

  const isTeam = event.teamSizeMax > 1;
  const size = team.length + 1;
  const tone = seatTone(event);
  const nameOf = (id) => participants.find((p) => p.userId === id)?.name || id;
  const options = participants.filter((p) => p.userId !== user.userId && !team.includes(p.userId));

  async function register() {
    setBusy(true);
    setError(null);
    setTicket(null);
    try {
      const res = await api.post('/registrations', { eventId, memberIds: team, teamName });
      setTicket(res.data);
      setTeam([]);
      setTeamName('');
      load();
    } catch (err) {
      setError({ title: ERROR_TITLES[errorCode(err)], text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <Link to="/events" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to events
      </Link>

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <section className="card">
          <div className="mb-3 flex items-center justify-between">
            <span className="badge bg-indigo-50 text-indigo-700">{event.category}</span>
            <span className={`badge ${tone.cls}`}>{tone.text}</span>
          </div>
          <h1 className="h1 mb-4">{event.name}</h1>
          <div className="grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
            <span className="flex items-center gap-2"><CalendarDays className="h-4 w-4" />{prettyDate(event.date)} ({event.date})</span>
            <span className="flex items-center gap-2"><Clock className="h-4 w-4" />{event.startTime}–{event.endTime}</span>
            <span className="flex items-center gap-2"><MapPin className="h-4 w-4" />{event.venue}</span>
            <span className="flex items-center gap-2"><Users className="h-4 w-4" />{teamLabel(event)}</span>
            <span className="flex items-center gap-2"><IndianRupee className="h-4 w-4" />{feeLabel(event.feeInr)}</span>
            <span className="flex items-center gap-2"><Ticket className="h-4 w-4" />{event.seatsUsed}/{event.capacity} taken · <b>{event.seatsLeft} left</b></span>
          </div>
          {event.description && <p className="mt-5 whitespace-pre-line leading-relaxed text-slate-700">{event.description}</p>}
        </section>

        <section className="card h-fit">
          <h2 className="h2 mb-4">Register</h2>

          {error && <Alert type="error" title={error.title} onClose={() => setError(null)}>{error.text}</Alert>}
          {ticket && (
            <Alert type="success" title={ticket.message}>
              Your ticket ID is <span className="font-mono font-bold">{ticket.ticketId}</span>.{' '}
              <Link to="/my-registrations" className="font-semibold underline">View my tickets</Link>
            </Alert>
          )}

          {event.myTicket ? (
            <Alert type="info" title="You're registered">
              Ticket <span className="font-mono font-bold">{event.myTicket.ticketId}</span>{event.myTicket.checkedIn ? ' · checked in' : ''}
            </Alert>
          ) : (
            <div className="space-y-4">
              {isTeam && (
                <>
                  <p className="muted">You are the team leader. Add {event.teamSizeMin - 1}–{event.teamSizeMax - 1} teammate(s).</p>
                  <div>
                    <label className="label" htmlFor="teamName">Team name (optional)</label>
                    <input id="teamName" className="input" value={teamName} onChange={(e) => setTeamName(e.target.value)} />
                  </div>
                  <div className="flex gap-2">
                    <select className="input" value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Add teammate">
                      <option value="">Select a participant…</option>
                      {options.map((p) => <option key={p.userId} value={p.userId}>{p.name} ({p.userId})</option>)}
                    </select>
                    <button className="btn-secondary" disabled={!pick} onClick={() => { setTeam([...team, pick]); setPick(''); }}>
                      <UserPlus className="h-4 w-4" /> Add
                    </button>
                  </div>
                  <ul className="space-y-1.5 text-sm">
                    <li className="rounded-md bg-slate-50 px-3 py-1.5"><b>{user.name}</b> (you, leader)</li>
                    {team.map((id) => (
                      <li key={id} className="flex items-center justify-between rounded-md bg-slate-50 px-3 py-1.5">
                        {nameOf(id)}
                        <button onClick={() => setTeam(team.filter((t) => t !== id))} aria-label={`Remove ${nameOf(id)}`}><X className="h-4 w-4 text-slate-400 hover:text-rose-600" /></button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <button className="btn w-full" onClick={register} disabled={busy}>
                <Ticket className="h-4 w-4" />
                {busy ? 'Registering…' : isTeam ? `Register team of ${size}` : 'Register'}
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
