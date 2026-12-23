# FestFlow: API contract and module connections

This file is the agreement between the 5 modules. If you change an endpoint's request or response shape, update this file and tell the modules listed under "Used by".

Base URL: `/api`. In development, Vite proxies it to `http://localhost:5000`.
Every route except login and register needs the header `Authorization: Bearer <token>`.

All errors use one shape: `{ "error": { "code": "EVENT_FULL", "message": "Cloud 101 Workshop is full (5/5)…" } }`

---

## How the modules connect

```
                    ┌─────────────────────────────────────────────┐
                    │ M1 Auth: User model, requireAuth/requireRole │◄── every module's routes
                    └──────────────┬──────────────────────────────┘
                                   │ JWT (role)
 ┌──────────────┐   Event model,   ▼                  Registration model,
 │ M2 Catalogue │── seats.js ──► M3 Registration ──── validation.js ─────┐
 │ (+ seeding)  │                (rules)                                 │
 └─────┬────────┘                                                        │
       │ withSeats()                                                     ▼
       ├──────────────► M4 Organiser (create/edit events, stats, CSV, AI writer)
       └──────────────► M5 Check-in + FestBot (attendance, live-data chatbot)
```

| Module | Provides to others | Uses from others |
|---|---|---|
| **M1** Auth + My Registrations | `User` model · `requireAuth`, `requireRole`, `organiserOnly`, `participantOnly` · `AuthContext` (`useAuth`, `homeFor`) · `ProtectedRoute` · `Navbar` | M3 `Registration` model, M2 `Event` model (My Registrations) |
| **M2** Catalogue | `Event` model · `seats.js` (`withSeats`, `getSeatsUsed`) · CSV seeding · `EventCard` | M1 auth guard · M3 `Registration` model (to count seats) |
| **M3** Registration | `Registration` model · `validation.js` (`validateRegistration`, `findClash`) | M1 `User` + guards · M2 `Event` + `getSeatsUsed` |
| **M4** Organiser | creates/edits events that M2 shows | M1 guards + `User` · M2 `Event` + `withSeats` · M3 `Registration` · core `llm.js` |
| **M5** Check-in + FestBot | `FestBotWidget` (shown on every participant page) | M1 guards · M2 `Event` + `withSeats` · M3 `Registration` · core `eventsOverlap`, `llm.js` |
| **core** (shared) | `db.js`, `errors.js` (`AppError`, `asyncHandler`), `time.js` (`eventsOverlap`), `llm.js` (`askLLM`) · frontend `axios.js`, `Alert`, `format.js`, `index.css` | none |

---

## Endpoints

### M1: Auth and My Registrations
| Method | Path | Role | Request | Response | Used by |
|---|---|---|---|---|---|
| POST | `/auth/login` | public | `{ email, password }` | `{ token, user }` | LoginPage |
| POST | `/auth/register` | public | `{ name, email, password }` | `201 { token, user }` (always a participant) | LoginPage |
| GET | `/auth/me` | any | none | `{ user }` | AuthContext on boot |
| GET | `/users?role=participant` | any | none | `[{ userId, name, email, role }]` | **M3** team picker |
| GET | `/registrations/me` | participant | none | `[{ ticketId, status, checkedIn, isLeader, teamName, members[], event{} }]` | MyRegistrationsPage |
| PATCH | `/registrations/:ticketId/cancel` | participant (leader) | none | `{ message, ticketId }` | MyRegistrationsPage |

`user` is `{ userId, name, email, role: "organiser" | "participant" }`.

### M2: Event Catalogue
| Method | Path | Role | Query | Response | Used by |
|---|---|---|---|---|---|
| GET | `/events` | any | `search, date (YYYY-MM-DD), category, available=true` | `[Event + seatsUsed, seatsLeft, isFull]` | Catalogue, **M4** table, **M5** event filter |
| GET | `/events/filters` | any | none | `{ dates[], categories[] }` | Catalogue, **M4** form |

The `Event` shape is `{ eventId, name, category, date, startTime, endTime, venue, capacity, teamSizeMin, teamSizeMax, feeInr, description, socialPost }`.

### M3: Event Detail and Register
| Method | Path | Role | Request | Response |
|---|---|---|---|---|
| GET | `/events/:eventId` | any | none | `Event + seats + myTicket` (`{ ticketId, checkedIn }` or `null`) |
| POST | `/registrations` | participant | `{ eventId, memberIds: ["U11","U12"], teamName? }` (leader = you, added automatically) | `201 { message, ticketId, eventId, eventName, memberIds }` |

Error codes from `POST /registrations`, checked in this order:

| Order | Code | HTTP |
|---|---|---|
| 1 | `EVENT_NOT_FOUND` | 404 |
| 2 | `INVALID_MEMBER` (not a participant) | 400 |
| 3 | `TEAM_SIZE` (outside min/max, leader included) | 400 |
| 4 | `ALREADY_REGISTERED` | 409 |
| 5 | `EVENT_FULL` | 409 |
| 6 | `TIME_CLASH` (any member, same date, overlapping times) | 409 |

### M4: Organiser Dashboard and AI writer (organiser only)
| Method | Path | Request | Response |
|---|---|---|---|
| POST | `/events` | Event fields (no `eventId`) | `201 Event` (gets the next `EVxx`) |
| PUT | `/events/:eventId` | any Event fields | `Event` (`CAPACITY_TOO_LOW` if capacity is set below the current registrations) |
| GET | `/organiser/stats` | none | `{ totals{events,registered,capacity,checkedIn,fullEvents}, perEvent[{eventId,name,capacity,registered,seatsLeft,checkedIn}] }` |
| GET | `/events/:eventId/registrations` | none | `{ event, registrations[{ticketId,teamName,leaderName,members[],status,checkedIn,checkedInAt}] }` |
| GET | `/events/:eventId/registrations/export` | none | `text/csv` file |
| POST | `/ai/event-writer` | `{ name, category, date, venue, bullets: [3–4 strings] }` | `{ description, socialPost }` |

### M5: Check-in Desk (organiser) and FestBot (participant)
| Method | Path | Role | Request | Response |
|---|---|---|---|---|
| GET | `/checkin/stats?eventId=` | organiser | none | `{ registered, checkedIn, pending, recent[] }` |
| GET | `/checkin/:ticketId` | organiser | none | ticket view |
| POST | `/checkin` | organiser | `{ ticketId }` | `{ message, ticket }`, or one of: **409 `ALREADY_CHECKED_IN`** · 404 `TICKET_NOT_FOUND` · 400 `TICKET_CANCELLED` |
| POST | `/ai/festbot` | participant | `{ message, history: [{role, content}] }` | `{ reply, suggestions: [≤3 events] }` |

AI errors: `503 AI_NOT_CONFIGURED` (no key in `.env`), `502 AI_FAILED` (the provider failed).
