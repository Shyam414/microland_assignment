# M1: Login / Roles + My Registrations

**Owner:** _name_

| Side | Files |
|---|---|
| Backend | `models/User.js`, `middleware/authMiddleware.js`, `routes/authRoutes.js`, `routes/myRegistrationRoutes.js` |
| Frontend (`frontend/src/modules/m1-auth`) | `context/AuthContext.jsx`, `components/ProtectedRoute.jsx`, `components/Navbar.jsx`, `pages/LoginPage.jsx`, `pages/MyRegistrationsPage.jsx` |

**Endpoints:** `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me`, `GET /api/users`, `GET /api/registrations/me`, `PATCH /api/registrations/:ticketId/cancel`

**Provides to the other modules:** `requireAuth`, `requireRole`, `organiserOnly`, `participantOnly` (every protected route) · `User` model · `useAuth()` and `homeFor()` · `<ProtectedRoute role>` · `GET /api/users?role=participant` (M3's team picker)

**Needs from the other modules:** M3's `Registration` model and M2's `Event` model (for My Registrations)

**Be ready to explain:**
- How a login works: bcrypt compares the password with the stored hash, then the server signs a JWT containing `{ userId, role }`.
- Why a participant can't open organiser screens: `ProtectedRoute` redirects in the browser, and `requireRole` returns 403 on the API.
- Why cancelling frees a seat: seats are counted from `CONFIRMED` registrations only.
- Why the error message is the same for an unknown email and a wrong password.
