// M1 – Authentication
//   POST /api/auth/login      { email, password }        -> { token, user }
//   POST /api/auth/register   { name, email, password }  -> { token, user }   (always a participant)
//   GET  /api/auth/me                                    -> { user }
//   GET  /api/users?role=participant                     -> list (used by M3 team picker)
import { Router } from 'express';
import bcrypt from 'bcrypt';
import User from '../models/User.js';
import { asyncHandler, AppError } from '../../../core/errors.js';
import { requireAuth, signToken } from '../middleware/authMiddleware.js';

const router = Router();
const BCRYPT_COST = 10;
const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/auth/login', asyncHandler(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!email || !password) throw new AppError(400, 'MISSING_FIELDS', 'Email and password are required.');

  const user = await User.findOne({ email }).select('+passwordHash');
  // Same message for "no user" and "wrong password" so emails can't be probed
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password.');
  }
  res.json({ token: signToken(user), user: user.toPublic() });
}));

router.post('/auth/register', asyncHandler(async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!name || !email || !password) throw new AppError(400, 'MISSING_FIELDS', 'Name, email and password are required.');
  if (!EMAIL_RX.test(email)) throw new AppError(400, 'BAD_EMAIL', 'Please enter a valid email address.');
  if (password.length < 6) throw new AppError(400, 'WEAK_PASSWORD', 'Password must be at least 6 characters.');
  if (await User.exists({ email })) throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists.');

  // Next id after the highest "Uxx"
  const ids = await User.find({}, { userId: 1 });
  const max = ids.reduce((m, u) => Math.max(m, Number(String(u.userId).replace(/\D/g, '')) || 0), 0);

  const user = await User.create({
    userId: `U${String(max + 1).padStart(2, '0')}`,
    name,
    email,
    role: 'participant', // sign-up can never create an organiser
    passwordHash: await bcrypt.hash(password, BCRYPT_COST),
  });
  res.status(201).json({ token: signToken(user), user: user.toPublic() });
}));

router.get('/auth/me', requireAuth, asyncHandler(async (req, res) => {
  const user = await User.findOne({ userId: req.user.userId });
  if (!user) throw new AppError(401, 'INVALID_TOKEN', 'Account no longer exists.');
  res.json({ user: user.toPublic() });
}));

router.get('/users', requireAuth, asyncHandler(async (req, res) => {
  const filter = req.query.role ? { role: req.query.role } : {};
  const users = await User.find(filter).sort({ name: 1 });
  res.json(users.map((u) => u.toPublic()));
}));

export default router;
