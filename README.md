# FestFlow: Campus Fest Event Manager

**P2 · Microland Campus Build Challenge · Team 2**

Participants discover events and register (alone or as a team). Organisers create and edit events, watch capacity, export registrations and run the check-in desk. Two AI features are built in: an event content writer for organisers and FestBot for participants.

**Stack:** React (Vite) · Tailwind CSS · React Router · Axios · Recharts · Lucide | Node.js (ES modules) · Express · Mongoose | MongoDB | bcrypt + JWT | Gemini or OpenAI

---

## Team and module ownership

Each member owns **one module folder on each side**: `backend/modules/mX-*` and `frontend/src/modules/mX-*`.
How the modules connect, and every endpoint, are in **[API_CONTRACT.md](API_CONTRACT.md)**.

| # | Member | Module | Backend folder | Frontend folder |
|---|---|---|---|---|
| M1 | Prince | Login / roles + My Registrations | `backend/modules/m1-auth` | `frontend/src/modules/m1-auth` |
| M2 | Shayam | Event Catalogue (+ CSV seeding) | `backend/modules/m2-catalogue` | `frontend/src/modules/m2-catalogue` |
| M3 | Abhishek | Event Detail & Register (capacity, clash, team-size rules) | `backend/modules/m3-registration` | `frontend/src/modules/m3-registration` |
| M4 | Diksha | Organiser Dashboard + AI event writer | `backend/modules/m4-organiser` | `frontend/src/modules/m4-organiser` |
| M5 | Khushi | Check-in Desk + FestBot (AI) | `backend/modules/m5-checkin-festbot` | `frontend/src/modules/m5-checkin-festbot` |
| all | shared | App shell, DB, errors, time, LLM client, theme | `backend/core`, `backend/server.js` | `frontend/src/core`, `App.jsx`, `index.css` |

Each module folder has its own `README.md` listing what it owns, what it provides and what it needs from the others.

## Project structure

```text
festflow/
├── README.md · API_CONTRACT.md · PROMPTS.md · .gitignore
├── backend/
│   ├── server.js                 # mounts every module's routes
│   ├── package.json · .env.example
│   ├── data/                     # users.csv, events.csv, registrations.csv (data pack)
│   ├── core/                     # db.js, errors.js, time.js, llm.js
│   └── modules/
│       ├── m1-auth/              # models/User.js, middleware/authMiddleware.js, routes/authRoutes.js, routes/myRegistrationRoutes.js
│       ├── m2-catalogue/         # models/Event.js, services/seats.js, routes/eventRoutes.js, seed/seedData.js
│       ├── m3-registration/      # models/Registration.js, utils/validation.js, routes/registrationRoutes.js
│       ├── m4-organiser/         # routes/organiserRoutes.js, routes/aiWriterRoutes.js, utils/csvExport.js
│       └── m5-checkin-festbot/   # routes/checkinRoutes.js, routes/festbotRoutes.js
└── frontend/
    ├── index.html · vite.config.js · package.json
    └── src/
        ├── main.jsx · App.jsx · index.css
        ├── core/                 # api/axios.js, components/Alert.jsx, utils/format.js
        └── modules/
            ├── m1-auth/          # context/AuthContext.jsx, components/{ProtectedRoute,Navbar}.jsx, pages/{LoginPage,MyRegistrationsPage}.jsx
            ├── m2-catalogue/     # components/EventCard.jsx, pages/EventCataloguePage.jsx
            ├── m3-registration/  # pages/EventDetailPage.jsx
            ├── m4-organiser/     # components/{EventForm,CapacityChart}.jsx, pages/OrganiserDashboardPage.jsx
            └── m5-checkin-festbot/ # components/FestBotWidget.jsx, pages/CheckInDeskPage.jsx
```

## Run it

Requirements: Node 18+ and MongoDB (local, or a MongoDB Atlas URI).

```bash
# Terminal 1: backend
cd backend
cp .env.example .env        # set JWT_SECRET, and GEMINI_API_KEY or OPENAI_API_KEY
npm install
npm run dev                 # http://localhost:5000 – loads data/*.csv on first run

# Terminal 2: frontend
cd frontend
npm install
npm run dev                 # open http://localhost:5173
```

**Logins:** every account in `users.csv` uses the password set in `SEED_DEFAULT_PASSWORD` in `backend/.env` (default `festflow123`).

| Role | Email |
|---|---|
| Organiser | `admin@festflow.test`, `desk@festflow.test` |
| Participant | `rahul14@student.test`, `meera5@student.test`, … (U03–U20 in `users.csv`) |

New participants can also sign up from the login page. Sign-up always creates a participant, never an organiser.

**Reset the data:** run `npm run seed:reset` in `backend/`. Seeding is idempotent: restarting only inserts missing records and never duplicates or overwrites them.

## Business rules: where each one is enforced

| Rule | Where |
|---|---|
| No registration once an event is full | `m3-registration/utils/validation.js` step 5, plus a last-seat race check in `registrationRoutes.js` |
| A participant can't hold two overlapping events | `core/time.js → eventsOverlap`, checked for **every team member** in `validation.js` step 6 |
| Team size min/max; every member must be a valid participant | `validation.js` steps 2–3 |
| Cancelling frees the seat | Seats are counted only from `CONFIRMED` registrations (`m2-catalogue/services/seats.js`) |
| A ticket can be checked in only once | Atomic `findOneAndUpdate({ checkedIn: false })` in `m5-checkin-festbot/routes/checkinRoutes.js` |
| Each role sees only its own screens | `requireRole()` on every API route + `<ProtectedRoute role>` in React |
| Passwords | bcrypt with cost factor 10; the hash is never returned (`select: false`) |

Capacity counts **registrations**: one solo participant or one whole team takes one slot. For example, "Battle of Bands, capacity 12" means 12 bands.

## Demo script (8 minutes)

1. Log in as **Rahul** (`rahul14@student.test`) and filter events by day, category and "Seats available".
2. Open **EV11 Cloud 101 Workshop** and click Register. You get **Event is full** (5/5).
3. Register for **EV13 Startup Pitch Fest** (14 Feb, 14:00–17:00) solo. You get a ticket ID.
4. Open **EV14 Tech & Pop Culture Quiz** (14 Feb, 15:00–16:30), add 1 teammate and register. You get a **Time clash** with EV13.
5. Log out and log in as **admin@festflow.test**. Click Create event, enter 3–4 bullets and click Generate. Edit the AI text and save. The event appears in the catalogue straight away.
6. On the Dashboard, open **Registrations** for EV13 to see Rahul's ticket, and look at the chart.
7. **Check-in Desk:** enter Rahul's ticket ID. The first time shows ✔ Checked in; the second time shows **Already checked in: entry blocked**.
8. Log in as Rahul again, open **FestBot** and ask "Which technical events on 13 Feb still have seats?"

## AI features

- The key is read from `backend/.env` at runtime (`GEMINI_API_KEY` or `OPENAI_API_KEY`). It never reaches the browser and never goes into git.
- If no key is set, the AI endpoints return a clear `503 AI_NOT_CONFIGURED` message. There are no fake or hardcoded AI replies.
- FestBot gets live data on every question: current seat counts and the participant's registrations. Its "no-clash" suggestions are computed in code, so the AI can't recommend a full or clashing event.
- How the prompts were written and reviewed: [PROMPTS.md](PROMPTS.md).

## Change request (12:15)

_Record here what changed, who changed it, and which files._
