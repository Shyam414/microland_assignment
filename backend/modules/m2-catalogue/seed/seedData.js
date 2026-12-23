// M2 – Idempotent CSV -> MongoDB seeding. Runs on every server start; only inserts what is missing,
// so restarting never duplicates data and never overwrites changes made in the app.
//   npm run seed         same as server start
//   npm run seed:reset   wipe all 3 collections and load the CSVs again
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import csv from 'csv-parser';
import bcrypt from 'bcrypt';
import User from '../../m1-auth/models/User.js';
import Event from '../models/Event.js';
import Registration from '../../m3-registration/models/Registration.js';
import { normalizeTime } from '../../../core/time.js';

const DATA_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data');

function readCsv(file) {
  const full = path.join(DATA_DIR, file);
  if (!fs.existsSync(full)) {
    console.warn(`[seed] ${file} not found in backend/data – skipped`);
    return Promise.resolve([]);
  }
  return new Promise((resolve, reject) => {
    const rows = [];
    fs.createReadStream(full)
      .pipe(csv({ mapHeaders: ({ header }) => header.trim().replace(/^\uFEFF/, '') }))
      .on('data', (row) => rows.push(Object.fromEntries(Object.entries(row).map(([k, v]) => [k, String(v).trim()]))))
      .on('end', () => resolve(rows))
      .on('error', reject);
  });
}

// Insert only documents whose key does not exist yet
async function insertMissing(Model, key, docs) {
  if (!docs.length) return 0;
  const existing = new Set((await Model.find({ [key]: { $in: docs.map((d) => d[key]) } }, { [key]: 1 })).map((d) => d[key]));
  const missing = docs.filter((d) => !existing.has(d[key]));
  if (missing.length) await Model.insertMany(missing);
  return missing.length;
}

export async function seedData({ reset = false } = {}) {
  if (reset) {
    await Promise.all([User.deleteMany({}), Event.deleteMany({}), Registration.deleteMany({})]);
    console.log('[seed] collections cleared');
  }

  // users.csv: user_id,role,name,email
  const userRows = await readCsv('users.csv');
  const existingUsers = new Set((await User.find({}, { userId: 1 })).map((u) => u.userId));
  const newUserRows = userRows.filter((r) => !existingUsers.has(r.user_id));
  const defaultPassword = process.env.SEED_DEFAULT_PASSWORD || 'festflow123';
  const users = await Promise.all(newUserRows.map(async (r) => ({
    userId: r.user_id,
    name: r.name,
    email: r.email.toLowerCase(),
    role: r.role.toLowerCase().startsWith('org') ? 'organiser' : 'participant',
    passwordHash: await bcrypt.hash(defaultPassword, 10),
  })));
  if (users.length) await User.insertMany(users);

  // events.csv: event_id,event_name,category,date,start_time,end_time,venue,capacity,team_size_min,team_size_max,fee_inr
  const events = (await readCsv('events.csv')).map((r) => ({
    eventId: r.event_id,
    name: r.event_name,
    category: r.category || 'General',
    date: r.date,
    startTime: normalizeTime(r.start_time),
    endTime: normalizeTime(r.end_time),
    venue: r.venue,
    capacity: Number(r.capacity),
    teamSizeMin: Number(r.team_size_min) || 1,
    teamSizeMax: Number(r.team_size_max) || 1,
    feeInr: Number(r.fee_inr) || 0,
  }));
  const eventsAdded = await insertMissing(Event, 'eventId', events);

  // registrations.csv: registration_id,event_id,user_id,team_name,team_member_ids,registered_on
  const registrations = (await readCsv('registrations.csv')).map((r) => {
    const team = (r.team_member_ids || '').split(';').map((s) => s.trim()).filter(Boolean);
    const registeredOn = r.registered_on ? new Date(`${r.registered_on}T09:00:00`) : new Date();
    return {
      ticketId: r.registration_id,
      eventId: r.event_id,
      leaderId: r.user_id,
      memberIds: [...new Set([r.user_id, ...team])],
      teamName: r.team_name || '',
      status: 'CONFIRMED',
      createdAt: registeredOn,
      updatedAt: registeredOn,
    };
  });
  const regsAdded = await insertMissing(Registration, 'ticketId', registrations);

  console.log(`[seed] added ${users.length} users, ${eventsAdded} events, ${regsAdded} registrations (existing data kept)`);
}

// `npm run seed` / `npm run seed:reset`
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  await import('dotenv/config');
  const { connectDB } = await import('../../../core/db.js');
  const mongoose = (await import('mongoose')).default;
  await connectDB();
  await seedData({ reset: process.argv.includes('--reset') });
  await mongoose.disconnect();
}
