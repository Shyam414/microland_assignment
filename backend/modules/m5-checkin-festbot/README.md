# M5: Check-in Desk + FestBot (AI)

**Owner:** _name_

| Side | Files |
|---|---|
| Backend | `routes/checkinRoutes.js`, `routes/festbotRoutes.js` (also uses `core/llm.js`) |
| Frontend (`frontend/src/modules/m5-checkin-festbot`) | `pages/CheckInDeskPage.jsx`, `components/FestBotWidget.jsx` |

**Endpoints:** `GET /api/checkin/stats`, `GET /api/checkin/:ticketId`, `POST /api/checkin`, `POST /api/ai/festbot`

**Provides to the other modules:** check-in status (shown in M1's My Registrations and M4's dashboard) · the FestBot widget on every participant page

**Needs from the other modules:** M1's guards · M2's `Event` model and `withSeats()` · M3's `Registration` model · core `eventsOverlap()` and `askLLM()`

**Be ready to explain:**
- Why a second check-in is blocked: one atomic `findOneAndUpdate({ status: 'CONFIRMED', checkedIn: false })`. If nothing matches, the server works out why and returns 409 / 404 / 400.
- How FestBot uses live data: seat counts are reloaded from the DB on every question and passed to the LLM.
- Why suggestions are computed in code and not by the AI.
