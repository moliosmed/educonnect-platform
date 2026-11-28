import { z } from 'zod';
import { db } from '../config/db.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { serviceDto } from '../utils/serialize.js';

const SELECT = `SELECT s.id, s.tutor_id AS "tutorId", u.full_name AS "tutorName", s.title,
  s.description, s.category, s.level, s.hourly_rate_mad AS "hourlyRateMAD", s.created_at AS "createdAt"
  FROM services s JOIN users u ON u.id = s.tutor_id`;

export const serviceSchema = z.object({
  title: z.string().trim().min(3, 'Title is too short.').max(150),
  description: z.string().trim().min(10, 'Description must be at least 10 characters.').max(2000),
  category: z.string().trim().min(2).max(80),
  level: z.string().trim().max(80).optional().default(''),
  hourlyRateMAD: z.coerce.number().int().positive().max(100000),
});

export const listServices = asyncHandler(async (req, res) => {
  const where = [];
  const params = [];
  const q = String(req.query.q || '').trim();
  const category = String(req.query.category || req.query.subject || '').trim();
  const maxPrice = req.query.maxPrice === undefined || req.query.maxPrice === ''
    ? null : Number(req.query.maxPrice);
  const tutorId = req.query.tutorId ? Number(req.query.tutorId) : null;

  if (q) {
    params.push(`%${q}%`);
    where.push(`(s.title ILIKE $${params.length} OR s.description ILIKE $${params.length}
      OR u.full_name ILIKE $${params.length})`);
  }
  if (category) {
    params.push(`%${category}%`);
    where.push(`s.category ILIKE $${params.length}`);
  }
  if (maxPrice !== null && Number.isFinite(maxPrice) && maxPrice > 0) {
    params.push(maxPrice);
    where.push(`s.hourly_rate_mad <= $${params.length}`);
  }
  if (tutorId && Number.isInteger(tutorId)) {
    params.push(tutorId);
    where.push(`s.tutor_id = $${params.length}`);
  }

  const sql = `${SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY s.id DESC`;
  const { rows } = await db.query(sql, params);
  res.json({ services: rows.map(serviceDto), count: rows.length });
});

export const getService = asyncHandler(async (req, res) => {
  const { rows } = await db.query(`${SELECT} WHERE s.id = $1`, [req.params.id]);
  if (!rows.length) throw new AppError(404, 'Service not found.');
  res.json({ service: serviceDto(rows[0]) });
});

export const createService = asyncHandler(async (req, res) => {
  const { title, description, category, level, hourlyRateMAD } = req.body;
  const { rows } = await db.query(
    `INSERT INTO services (tutor_id, title, description, category, level, hourly_rate_mad)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, tutor_id AS "tutorId", title, description, category, level,
       hourly_rate_mad AS "hourlyRateMAD", created_at AS "createdAt"`,
    [req.user.id, title, description, category, level || null, hourlyRateMAD],
  );
  res.status(201).json({ service: serviceDto(rows[0]) });
});

export const deleteService = asyncHandler(async (req, res) => {
  const { rows } = await db.query('SELECT tutor_id FROM services WHERE id = $1', [req.params.id]);
  if (!rows.length) throw new AppError(404, 'Service not found.');
  if (rows[0].tutor_id !== req.user.id && req.user.role !== 'admin') {
    throw new AppError(403, 'Only the tutor who created this service can remove it.');
  }
  await db.query('DELETE FROM services WHERE id = $1', [req.params.id]);
  res.json({ message: 'Service removed.' });
});
