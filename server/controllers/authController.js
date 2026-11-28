import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { db } from '../config/db.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { signToken } from '../middleware/auth.js';
import { publicUser } from '../utils/serialize.js';

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Name is too short.').max(100),
  email: z.string().trim().email('Enter a valid email address.').max(150),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(100),
  role: z.enum(['student', 'tutor']).default('student'),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(150),
  password: z.string().min(1),
});

export const register = asyncHandler(async (req, res) => {
  const { fullName, email, password, role } = req.body;
  const normalizedEmail = email.toLowerCase();

  const existing = await db.query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
  if (existing.rows.length) throw new AppError(409, 'An account with this email already exists.');

  const passwordHash = await bcrypt.hash(password, 10);
  const { rows } = await db.query(
    `INSERT INTO users (full_name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, full_name, email, role, created_at`,
    [fullName, normalizedEmail, passwordHash, role],
  );

  const user = rows[0];
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const { rows } = await db.query(
    'SELECT id, full_name, email, password_hash, role, created_at FROM users WHERE email = $1',
    [email.toLowerCase()],
  );
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new AppError(401, 'Incorrect email or password.');
  }
  res.json({ token: signToken(user), user: publicUser(user) });
});

export const me = asyncHandler(async (req, res) => {
  const { rows } = await db.query(
    'SELECT id, full_name, email, role, created_at FROM users WHERE id = $1',
    [req.user.id],
  );
  if (!rows.length) throw new AppError(401, 'Account not found.');
  res.json({ user: publicUser(rows[0]) });
});
