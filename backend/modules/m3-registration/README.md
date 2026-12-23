# M3: Event Detail & Register (capacity, clash, team-size rules)

**Owner:** _name_

| Side | Files |
|---|---|
| Backend | `models/Registration.js`, `utils/validation.js`, `routes/registrationRoutes.js` |
| Frontend (`frontend/src/modules/m3-registration`) | `pages/EventDetailPage.jsx` |

**Endpoints:** `GET /api/events/:eventId`, `POST /api/registrations`

**Rule order in `validateRegistration()`:** EVENT_NOT_FOUND → INVALID_MEMBER → TEAM_SIZE → ALREADY_REGISTERED → EVENT_FULL → TIME_CLASH

**Provides to the other modules:** `Registration` model (used by M1, M2, M4 and M5) · `validateRegistration()` and `findClash()`

**Needs from the other modules:** M1's `User` model and guards · M2's `Event` model and `getSeatsUsed()` · core `eventsOverlap()`

**Be ready to explain:**
- The clash formula: same date AND `startA < endB && startB < endA`. Back-to-back events don't clash.
- Why the clash check runs for every team member, not just the leader.
- The last-seat race check after the insert.
- What happens if a rule changes, for example if capacity started counting people: you'd edit only `validation.js` and `seats.js`.
