// M4 – Create / edit an event, with the AI content writer.
// API: POST /api/ai/event-writer, POST /api/events, PUT /api/events/:eventId
// The AI text goes INTO the editable fields; nothing is saved until the organiser clicks Save.
import { useState } from 'react';
import { Sparkles, Save, X } from 'lucide-react';
import api, { errorMessage } from '../../../core/api/axios.js';
import Alert from '../../../core/components/Alert.jsx';

const EMPTY = {
  name: '', category: 'Technical', date: '2027-02-12', startTime: '10:00', endTime: '12:00', venue: '',
  capacity: 50, teamSizeMin: 1, teamSizeMax: 1, feeInr: 0, description: '', socialPost: '',
};

export default function EventForm({ initial, categories = [], onSaved, onCancel }) {
  const editing = Boolean(initial?.eventId);
  const [form, setForm] = useState(() => {
    const base = { ...EMPTY };
    if (initial) Object.keys(EMPTY).forEach((k) => { if (initial[k] !== undefined) base[k] = initial[k]; });
    return base;
  });
  const [bullets, setBullets] = useState('');
  const [error, setError] = useState('');
  const [aiNote, setAiNote] = useState('');
  const [busy, setBusy] = useState('');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const bulletList = bullets.split('\n').map((b) => b.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);

  async function generate() {
    setBusy('ai');
    setError('');
    setAiNote('');
    try {
      const res = await api.post('/ai/event-writer', {
        name: form.name, category: form.category, date: form.date, venue: form.venue, bullets: bulletList,
      });
      setForm((f) => ({ ...f, description: res.data.description, socialPost: res.data.socialPost }));
      setAiNote('AI draft added below. Review and edit it before saving.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy('');
    }
  }

  async function save(e) {
    e.preventDefault();
    setBusy('save');
    setError('');
    try {
      const res = editing ? await api.put(`/events/${initial.eventId}`, form) : await api.post('/events', form);
      onSaved(res.data, editing);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy('');
    }
  }

  const field = (key, label, props = {}) => (
    <div>
      <label className="label" htmlFor={`f-${key}`}>{label}</label>
      <input id={`f-${key}`} className="input" value={form[key]} onChange={set(key)} {...props} />
    </div>
  );

  return (
    <form onSubmit={save} className="card space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="h2">{editing ? `Edit ${initial.eventId}: ${initial.name}` : 'Create a new event'}</h2>
        <button type="button" className="btn-ghost" onClick={onCancel}><X className="h-4 w-4" /> Close</button>
      </div>

      <Alert type="error" onClose={() => setError('')}>{error}</Alert>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">{field('name', 'Event name *', { required: true })}</div>
        <div>
          <label className="label" htmlFor="f-category">Category</label>
          <input id="f-category" list="cat-options" className="input" value={form.category} onChange={set('category')} />
          <datalist id="cat-options">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </div>
        {field('venue', 'Venue')}
        {field('date', 'Date *', { type: 'date', required: true, min: '2027-02-12', max: '2027-02-14' })}
        {field('startTime', 'Start *', { type: 'time', required: true })}
        {field('endTime', 'End *', { type: 'time', required: true })}
        {field('capacity', 'Capacity *', { type: 'number', min: 1, required: true })}
        {field('teamSizeMin', 'Min team size', { type: 'number', min: 1 })}
        {field('teamSizeMax', 'Max team size', { type: 'number', min: 1 })}
        {field('feeInr', 'Fee (₹)', { type: 'number', min: 0 })}
      </div>

      <div className="rounded-lg border border-indigo-100 bg-indigo-50/60 p-4">
        <label className="label" htmlFor="bullets">AI event writer: 3–4 bullet points, one per line</label>
        <textarea id="bullets" rows={4} className="input" value={bullets} onChange={(e) => setBullets(e.target.value)}
          placeholder={'Hands-on intro to cloud basics\nBring your own laptop\nCertificates for everyone\nLimited to 30 students'} />
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <button type="button" className="btn-secondary" onClick={generate}
            disabled={busy === 'ai' || bulletList.length < 3 || bulletList.length > 4 || !form.name.trim()}>
            <Sparkles className="h-4 w-4" /> {busy === 'ai' ? 'Writing…' : 'Generate description + social post'}
          </button>
          <span className="text-xs text-slate-500">{bulletList.length}/3–4 bullets{!form.name.trim() ? ' · enter the event name first' : ''}</span>
          {aiNote && <span className="text-sm font-medium text-indigo-700">{aiNote}</span>}
        </div>
      </div>

      <div>
        <label className="label" htmlFor="f-description">Description</label>
        <textarea id="f-description" rows={5} className="input" value={form.description} onChange={set('description')} />
      </div>
      <div>
        <label className="label" htmlFor="f-social">Social-media post</label>
        <textarea id="f-social" rows={3} className="input" value={form.socialPost} onChange={set('socialPost')} />
        <div className="mt-1 text-right text-xs text-slate-400">{form.socialPost.length} characters</div>
      </div>

      <button className="btn" disabled={busy === 'save'}>
        <Save className="h-4 w-4" /> {busy === 'save' ? 'Saving…' : editing ? 'Save changes' : 'Create event'}
      </button>
    </form>
  );
}
