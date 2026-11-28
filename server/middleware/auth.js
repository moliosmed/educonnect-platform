import jwt from 'jsonwebtoken';
import { AppError } from '../utils/errors.js';

const secret = process.env.JWT_SECRET || 'dev-only-secret-change-me';

export function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, secret, { expiresIn: '7d' });
}

export function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new AppError(401, 'Authentication required.'));
  try {
    req.user = jwt.verify(token, secret);
    next();
  } catch {
    next(new AppError(401, 'Your session has expired. Please sign in again.'));
  }
}

export function requireRole(...roles) {
  return (req, res, next) =>
    roles.includes(req.user?.role)
      ? next()
      : next(new AppError(403, 'You do not have permission to perform this action.'));
}
