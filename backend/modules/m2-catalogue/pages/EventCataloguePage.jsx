// M2 – Screen 2: Event Catalogue (search + filter by day, category, seats available)
// API: GET /api/events?search=&date=&category=&available=true, GET /api/events/filters
import { useEffect, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import api, { errorMessage } from '../../../core/api/axios.js';
import Alert from '../../../core/components/Alert.jsx';
import { prettyDate } from '../../../core/utils/format.js';
import EventCard from '../components/EventCard.jsx';

const EMPTY = { search: '', date: '', category: '', available: false };

export default function EventCataloguePage() {
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState({ dates: [], categories: [] });
  const [q, setQ] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/events/filters').then((res) => setFilters(res.data)).catch(() => {});
  }, []);

  // Re-query whenever a filter changes (short debounce for typing)
  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      const params = {};
      if (q.search.trim()) params.search = q.search.trim();
      if (q.date) params.date = q.date;
      if (q.category) params.category = q.category;
      if (q.available) params.available = 'true';
      api.get('/events', { params })
        .then((res) => { setEvents(res.data); setError(''); })
        .catch((err) => setError(errorMessage(err)))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  const set = (k) => (e) => setQ((prev) => ({ ...prev, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const filtered = q.search || q.date || q.category || q.available;

  return (
    <div className="page">
      <div className="mb-6">
        <h1 className="h1">Events</h1>
        <p className="muted">{events.length} event{events.length === 1 ? '' : 's'} · seat counts are live</p>
      </div>

      <Alert type="error">{error}</Alert>

      <div className="card mb-6 grid gap-3 md:grid-cols-[2fr_1fr_1fr_auto_auto] md:items-end">
        <div>
          <label className="label" htmlFor="search">Search</label>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input id="search" className="input pl-9" placeholder="Event, venue, category…" value={q.search} onChange={set('search')} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="day">Day</label>
          <select id="day" className="input" value={q.date} onChange={set('date')}>
            <option value="">All days</option>
            {filters.dates.map((d) => <option key={d} value={d}>{prettyDate(d)}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="cat">Category</label>
          <select id="cat" className="input" value={q.category} onChange={set('category')}>
            <option value="">All categories</option>
            {filters.categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <label className="flex cursor-pointer items-center gap-2 whitespace-nowrap py-2 text-sm font-medium">
          <input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={q.available} onChange={set('available')} />
          Seats available
        </label>
        <button className="btn-ghost" disabled={!filtered} onClick={() => setQ(EMPTY)}>
          <SlidersHorizontal className="h-4 w-4" /> Clear
        </button>
      </div>

      {loading && !events.length ? <p className="muted">Loading events…</p> : events.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((e) => <EventCard key={e.eventId} event={e} />)}
        </div>
      ) : <div className="card text-center text-slate-500">No events match these filters.</div>}
    </div>
  );
}
