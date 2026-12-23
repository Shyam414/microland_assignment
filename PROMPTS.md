# PROMPTS.md: AI prompts and AI review log

## 1. Prompts used inside the app

### Event content writer (M4): `backend/modules/m4-organiser/routes/aiWriterRoutes.js`
**System prompt:**
> You write event copy for a college fest web app. Use ONLY the facts provided. Do not invent prizes, judges, sponsors, times or numbers. Return a JSON object with exactly two string fields: "description" and "socialPost". description: 80–120 words, friendly, clear, second person. socialPost: under 280 characters, 1–3 emojis, 2–3 hashtags.

**User message:** the event name, category, date and venue, plus the organiser's 3–4 bullet points.
**Safeguards:** JSON mode is on. The server checks that both fields are present. The text is put into editable form fields and **nothing is saved until the organiser clicks Save**.

### FestBot (M5): `backend/modules/m5-checkin-festbot/routes/festbotRoutes.js`
**System prompt (summary):** You are FestBot. Answer ONLY from the live JSON data. Quote `seatsLeft`, and treat 0 as FULL. Dates are in YYYY-MM-DD form. You cannot register or cancel. Recommend only from `SUGGESTED_EVENTS`. Keep answers under 120 words.
**Live data attached to every request:** `MY_REGISTRATIONS`, `SUGGESTED_EVENTS` (computed in code: has seats and doesn't clash), and `ALL_EVENTS` with current `seatsLeft`.
**Safeguards:** the last 10 turns of history are kept. The message is capped at 1000 characters. The route is participant-only.

## 2. AI review log: suggestions we rejected

Write each one down as it happens. Each team member should be able to explain one of these.

| # | Module | What the AI suggested | Why we rejected it | What we did instead |
|---|---|---|---|---|
| 1 | M3 | "Remove the clash check to make registration simpler / faster." | It breaks the rule *a participant cannot register for two events whose times overlap*. | Kept `findClash()` in `validation.js` and run it for every team member. |
| 2 | M3 | "Check capacity in the React page and disable the button." | The frontend can be bypassed with a direct API call, so the rule must live on the server. | The server enforces `EVENT_FULL`; the button stays clickable so the message shows. |
| 3 | M5 | "Use `find` then `save` to mark check-in." | Two quick scans could both pass, letting one ticket check in twice. | One atomic `findOneAndUpdate({ checkedIn: false })`. |
| 4 | M1 | "Let sign-up accept a `role` field." | Anyone could make themselves an organiser. | Sign-up always creates a participant. |
| 5 | _add yours_ | | | |

## 3. Prompts we used while building (for the panel)

_Record the main prompts each member gave their AI assistant, plus one where you changed or rejected the output._
