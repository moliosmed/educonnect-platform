import { z } from 'zod';
import { db } from '../config/db.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { DATE_RE, SLOT_RE, isFutureDate } from '../utils/time.js';

export const availabilitySchema = z.object({
  date: z.string().trim(),
  timeSlots: z.array(z.string().trim()).min(1).max(24),
}).superRefine((data, ctx) => {
  if (!isFutureDate(data.date)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['date'], message: 'Pick a valid date from today onwards.' });
  }
  data.timeSlots.forEach((slot, i) => {
    if (!SLOT_RE.test(slot)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['timeSlots', i], message: 'Use HH:MM-HH:MM (e.g. 18:00-19:00).' });
    }
  });
});

const rowDto = (r) => ({
  id: r.id,
  date: r.date,
  timeSlot: r.time_slot ?? r.timeSlot,
  isBooked: Boolean(r.is_booked ?? r.isBooked),
});

export const listAvailability = asyncHandler(async (req, res) => {
  const tutorId = Number(req.params.tutorId);
  if (!Number.isInteger(tutorId)) throw new AppError(400, 'Invalid tutor id.');
  const params = [tutorId];
  let dateFilter = '';
  if (req.query.date !== undefined) {
    if (!DATE_RE.test(String(req.query.date))) throw new AppError(400, 'Invalid date.');
    params.push(req.query.date);
    dateFilter = `AND a.date = $${params.length}`;
  }
  const { rows } = await db.query(
    `SELECT a.id, a.date::text AS date, a.time_slot AS "timeSlot",
       EXISTS (SELECT 1 FROM bookings b WHERE b.tutor_id = a.tutor_id AND b.date = a.date
               AND b.time_slot = a.time_slot AND b.status IN ('pending','confirmed')) AS "isBooked"
     FROM availability a
     WHERE a.tutor_id = $1 ${dateFilter}
     ORDER BY a.date, a.time_slot`,
    params,
  );
  res.json({ slots: rows.map(rowDto), count: rows.length });
});

export const createAvailability = asyncHandler(async (req, res) => {
  const { date, timeSlots } = req.body;
  const { rows } = await db.query(
    `INSERT INTO availability (tutor_id, date, time_slot)
     SELECT $1, $2, unnest($3::text[]) ON CONFLICT (tutor_id, date, time_slot) DO NOTHING
     RETURNING id, date::text AS date, time_slot AS "timeSlot"`,
    [req.user.id, date, timeSlots],
  );
  res.status(201).json({ created: rows.length, slots: rows.map(rowDto) });
});

export const deleteAvailability = asyncHandler(async (req, res) => {
  const { rows } = await db.query('SELECT tutor_id FROM availability WHERE id = $1', [req.params.id]);
  if (!rows.length) throw new AppError(404, 'Slot not found.');
  if (rows[0].tutor_id !== req.user.id && req.user.role !== 'admin') {
    throw new AppError(403, 'You can only remove your own slots.');
  }
  await db.query('DELETE FROM availability WHERE id = $1', [req.params.id]);
  res.json({ message: 'Slot removed.' });
});
