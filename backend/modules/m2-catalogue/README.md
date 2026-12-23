# M2: Event Catalogue (+ CSV seeding)

**Owner:** _name_

| Side | Files |
|---|---|
| Backend | `models/Event.js`, `services/seats.js`, `routes/eventRoutes.js`, `seed/seedData.js` |
| Frontend (`frontend/src/modules/m2-catalogue`) | `pages/EventCataloguePage.jsx`, `components/EventCard.jsx` |

**Endpoints:** `GET /api/events?search=&date=&category=&available=true`, `GET /api/events/filters`

**Provides to the other modules:** `Event` model · `withSeats()` and `getSeatsUsed()` (used by M3's capacity rule, M4's dashboard and M5's FestBot) · loads the data on first run

**Needs from the other modules:** M1's `requireAuth` · M3's `Registration` model (to count seats)

**Be ready to explain:**
- Why seat counts always match the registrations: `seatsLeft = capacity − count(CONFIRMED registrations)`, recomputed on every request and never stored.
- What "seats available" filters on.
- Why the seeding is idempotent: it inserts only records whose IDs don't exist yet.
- Why one team uses one seat.
