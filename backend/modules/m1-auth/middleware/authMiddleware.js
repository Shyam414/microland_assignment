// M1 – requireAuth + requireRole. Every other module imports these to protect its routes.
import jwt from 'jsonwebtoken';
import { AppError } from '../../../core/errors.js';

const secret = () => {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is missing in backend/.env');
  return process.env.JWT_SECRET;
};

export function signToken(user) {
  return jwt.sign(
    { userId: user.userId, role: user.role, name: user.name },
    secret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );
}

// Valid "Authorization: Bearer <token>" -> req.user = { userId, role, name }
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new AppError(401, 'UNAUTHENTICATED', 'Please log in first.'));
  try {
    req.user = jwt.verify(token, secret());
    next();
  } catch {
    next(new AppError(401, 'INVALID_TOKEN', 'Your session has expired. Please log in again.'));
  }
}

// requireRole('organiser') / requireRole('participant')
// This is the real role separation: hiding a page in React is not enough.
export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return next(new AppError(401, 'UNAUTHENTICATED', 'Please log in first.'));
  if (!roles.includes(req.user.role)) {
    return next(new AppError(403, 'FORBIDDEN', `Only ${roles.join(' / ')} accounts can do this.`));
  }
  next();
};

export const organiserOnly = [requireAuth, requireRole('organiser')];
export const participantOnly = [requireAuth, requireRole('participant')];
