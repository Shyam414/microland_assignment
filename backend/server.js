// CORE – app entry. Each module (M1–M5) plugs its routers in here. Nothing else lives in this file.
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from './core/db.js';
import { errorHandler, notFound } from './core/errors.js';

// M1 – Auth + My Registrations
import authRoutes from './modules/m1-auth/routes/authRoutes.js';
import myRegistrationRoutes from './modules/m1-auth/routes/myRegistrationRoutes.js';
// M2 – Event Catalogue (+ data seeding)
import eventRoutes from './modules/m2-catalogue/routes/eventRoutes.js';
import { seedData } from './modules/m2-catalogue/seed/seedData.js';
// M3 – Event Detail & Register
import registrationRoutes from './modules/m3-registration/routes/registrationRoutes.js';
// M4 – Organiser Dashboard + AI writer
import organiserRoutes from './modules/m4-organiser/routes/organiserRoutes.js';
import aiWriterRoutes from './modules/m4-organiser/routes/aiWriterRoutes.js';
// M5 – Check-in Desk + FestBot
import checkinRoutes from './modules/m5-checkin-festbot/routes/checkinRoutes.js';
import festbotRoutes from './modules/m5-checkin-festbot/routes/festbotRoutes.js';

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => res.json({ ok: true }));

// Order matters for /api/events: the fixed paths (/ and /filters) come before /:eventId.
app.use('/api', authRoutes);                          // M1  /api/auth/*, /api/users
app.use('/api/registrations', myRegistrationRoutes);  // M1  GET /me, PATCH /:ticketId/cancel
app.use('/api/events', eventRoutes);                  // M2  GET /, GET /filters
app.use('/api', registrationRoutes);                  // M3  GET /events/:eventId, POST /registrations
app.use('/api', organiserRoutes);                     // M4  events create/edit, stats, registrations, export
app.use('/api/ai', aiWriterRoutes);                   // M4  POST /event-writer
app.use('/api/checkin', checkinRoutes);               // M5  check-in desk
app.use('/api/ai', festbotRoutes);                    // M5  POST /festbot

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
await connectDB();
await seedData();
app.listen(PORT, () => console.log(`FestFlow API running on http://localhost:${PORT}`));
