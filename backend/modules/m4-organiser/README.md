# M4: Organiser Dashboard + AI event writer

**Owner:** _name_

| Side | Files |
|---|---|
| Backend | `routes/organiserRoutes.js`, `routes/aiWriterRoutes.js`, `utils/csvExport.js` (also uses `core/llm.js`) |
| Frontend (`frontend/src/modules/m4-organiser`) | `pages/OrganiserDashboardPage.jsx`, `components/EventForm.jsx`, `components/CapacityChart.jsx` |

**Endpoints:** `POST /api/events`, `PUT /api/events/:eventId`, `GET /api/organiser/stats`, `GET /api/events/:eventId/registrations`, `GET /api/events/:eventId/registrations/export`, `POST /api/ai/event-writer`

**Provides to the other modules:** new and edited events. They show up in M2's catalogue straight away because both read the same collection.

**Needs from the other modules:** M1's `organiserOnly` and `User` model · M2's `Event` model and `withSeats()` · M3's `Registration` model · core `askLLM()`

**Be ready to explain:**
- The AI writer flow: 3–4 bullets → LLM → JSON `{ description, socialPost }` → editable fields → the organiser saves.
- Why the AI is told not to invent facts.
- Why capacity can't be lowered below the current registrations.
- How the CSV export downloads with the auth header (as a blob).
