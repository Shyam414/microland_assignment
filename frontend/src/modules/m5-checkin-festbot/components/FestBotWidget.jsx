// M5 – Screen 5b: FestBot, a floating chat on every participant screen.
// Answers come from live seat data on the server. Suggestions (stretch) are computed in code:
// events with seats that do not clash with the participant's registrations.
// API: POST /api/ai/festbot
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Send, X, MessageCircle } from 'lucide-react';
import api, { errorMessage } from '../../../core/api/axios.js';

const QUICK = [
  'Which technical events on 13 Feb still have seats?',
  'What am I registered for?',
  'Suggest 3 events that don\'t clash with mine',
];
const GREETING = { role: 'assistant', content: 'Hi! I\'m FestBot. Ask me about events, timings or seats left.' };

export default function FestBotWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([GREETING]);
  const [input, setInput] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, open]);

  async function send(text) {
    const message = (text ?? input).trim();
    if (!message || busy) return;
    const history = messages.filter((m) => m !== GREETING && !m.error);
    setMessages((m) => [...m, { role: 'user', content: message }]);
    setInput('');
    setBusy(true);
    try {
      const res = await api.post('/ai/festbot', { message, history });
      setMessages((m) => [...m, { role: 'assistant', content: res.data.reply }]);
      setSuggestions(res.data.suggestions || []);
    } catch (err) {
      setMessages((m) => [...m, { role: 'assistant', content: errorMessage(err), error: true }]);
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} aria-label="Open FestBot"
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-3 font-semibold text-white shadow-lg hover:bg-indigo-700">
        <MessageCircle className="h-5 w-5" /> Ask FestBot
      </button>
    );
  }

  return (
    <div className="fixed bottom-5 right-5 z-40 flex h-[560px] max-h-[85vh] w-[380px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
      <div className="flex items-center justify-between bg-indigo-600 px-4 py-3 text-white">
        <div className="flex items-center gap-2 font-semibold"><Bot className="h-5 w-5" /> FestBot <span className="text-xs font-normal text-indigo-200">live seat data</span></div>
        <button onClick={() => setOpen(false)} aria-label="Close FestBot"><X className="h-5 w-5" /></button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((m, i) => (
          <div key={i} className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
            m.role === 'user' ? 'ml-auto rounded-br-sm bg-indigo-600 text-white'
              : m.error ? 'rounded-bl-sm bg-rose-50 text-rose-700' : 'rounded-bl-sm bg-slate-100 text-slate-800'}`}>
            {m.content}
          </div>
        ))}
        {busy && <div className="w-fit rounded-2xl rounded-bl-sm bg-slate-100 px-3.5 py-2 text-sm text-slate-500">Thinking…</div>}

        {suggestions.length > 0 && !busy && (
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3">
            <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-indigo-700">No-clash picks with seats</div>
            {suggestions.map((s) => (
              <Link key={s.id} to={`/events/${s.id}`} onClick={() => setOpen(false)} className="block rounded-md px-2 py-1 text-sm hover:bg-white">
                <b>{s.name}</b> <span className="text-slate-500">· {s.date.slice(5)} {s.start} · {s.seatsLeft} left</span>
              </Link>
            ))}
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="border-t border-slate-100 p-3">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {QUICK.map((q) => (
            <button key={q} onClick={() => send(q)} disabled={busy}
              className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs text-indigo-700 hover:bg-indigo-100 disabled:opacity-50">{q}</button>
          ))}
        </div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <input className="input" placeholder="Ask about events, seats…" value={input} onChange={(e) => setInput(e.target.value)} aria-label="Message FestBot" />
          <button className="btn px-3" disabled={busy || !input.trim()} aria-label="Send"><Send className="h-4 w-4" /></button>
        </form>
      </div>
    </div>
  );
}
