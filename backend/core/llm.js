// CORE – the only place that calls an LLM (used by M4 AI writer and M5 FestBot).
// Key comes from .env at runtime. Nothing here is hardcoded AI output.
import { AppError } from './errors.js';

function provider() {
  const forced = (process.env.AI_PROVIDER || '').toLowerCase();
  if (forced === 'openai' && process.env.OPENAI_API_KEY) return 'openai';
  if (forced === 'gemini' && process.env.GEMINI_API_KEY) return 'gemini';
  if (process.env.GEMINI_API_KEY) return 'gemini';
  if (process.env.OPENAI_API_KEY) return 'openai';
  return null;
}

async function callGemini(system, messages, json) {
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
      generationConfig: { temperature: 0.7, ...(json ? { responseMimeType: 'application/json' } : {}) },
    }),
    signal: AbortSignal.timeout(30000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
  return (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
}

async function callOpenAI(system, messages, json) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: [{ role: 'system', content: system }, ...messages],
      temperature: 0.7,
      ...(json ? { response_format: { type: 'json_object' } } : {}),
    }),
    signal: AbortSignal.timeout(30000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `OpenAI HTTP ${res.status}`);
  return (data.choices?.[0]?.message?.content || '').trim();
}

/**
 * askLLM({ system, messages: [{role:'user'|'assistant', content}], json })
 * Returns the model's text. Throws AppError 503 when no key is set, 502 when the provider fails.
 */
export async function askLLM({ system, messages, json = false }) {
  const p = provider();
  if (!p) {
    throw new AppError(503, 'AI_NOT_CONFIGURED', 'AI is not configured. Add GEMINI_API_KEY or OPENAI_API_KEY to backend/.env and restart the server.');
  }
  try {
    const text = p === 'gemini' ? await callGemini(system, messages, json) : await callOpenAI(system, messages, json);
    if (!text) throw new Error('Empty reply');
    return text;
  } catch (err) {
    console.error(`[AI:${p}]`, err.message);
    throw new AppError(502, 'AI_FAILED', `The AI service did not respond (${err.message}). Please try again.`);
  }
}

// Pull the first {...} object out of a reply
export function extractJson(text) {
  const match = String(text || '').match(/\{[\s\S]*\}/);
  if (!match) return null;
  try { return JSON.parse(match[0]); } catch { return null; }
}
