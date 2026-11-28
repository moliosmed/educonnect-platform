import { z } from 'zod';
import { db } from '../config/db.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { SLOT_RE, isFutureDate } from '../utils/time.js';
import { bookingDto } from '../utils/serialize.js';

export const createBookingSchema = z.object({
  serviceId: z.coerce.number().int().positive(),
  date: z.string().trim(),
  timeSlot: z.string().trim(),
}).superRefine((data, ctx) => {
  if (!isFutureDate(data.date)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['date'], message: 'Choose a date from today onwards.' });
  }
  if (!SLOT_RE.test(data.timeSlot)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['timeSlot'], message: 'Use HH:MM-HH:MM (e.g. 18:00-19:00).' });
  }
});

export const updateBookingSchema = z.object({
  status: z.enum(['confirmed', 'cancelled']),
  meetingLink: z.union([z.string().url().max(500), z.literal('')]).optional().default(''),
});

export const createBooking = asyncHandler(async (req, res) => {
  const { serviceId, date, timeSlot } = req.body;
  let booking;
  try {
    booking = await db.transaction(async (tx) => {
      const service = await tx.query('SELECT id, tutor_id FROM services WHERE id = $1', [serviceId]);
      if (!service.rows.length) throw new AppError(404, 'Service not found.');
      const tutorId = service.rows[0].tutor_id;

      const offered = await tx.query(
        'SELECT id FROM availability WHERE tutor_id = $1 AND date = $2 AND time_slot = $3',
        [tutorId, date, timeSlot],
      );
      if (!offered.rows.length) {
        throw new AppError(409, 'The tutor does not offer this time slot.');
      }

      const conflict = await tx.query(
        `SELECT id FROM bookings WHERE tutor_id = $1 AND date = $2 AND time_slot = $3
         AND status IN ('pending','confirmed')`,
        [tutorId, date, timeSlot],
      );
      if (conflict.rows.length) {
        throw new AppError(409, 'Sorry, this time slot has already been booked.');
      }

      const { rows } = await tx.query(
        `INSERT INTO bookings (student_id, service_id, tutor_id, date, time_slot, status)
         VALUES ($1, $2, $3, $4, $5, 'pending')
         RETURNING id, student_id AS "studentId", service_id AS "serviceId", tutor_id AS "tutorId",
           date::text AS date, time_slot AS "timeSlot", status, meeting_link AS "meetingLink",
           created_at AS "createdAt"`,
        [req.user.id, serviceId, tutorId, date, timeSlot],
      );
      return rows[0];
    });
  } catch (err) {
    if (err?.code === '23505') throw new AppError(409, 'Sorry, this time slot has already been booked.');
    throw err;
  }
  res.status(201).json({ booking: bookingDto(booking) });
});

const BOOKING_SELECT = `SELECT b.id, b.student_id AS "studentId", b.service_id AS "serviceId",
  b.tutor_id AS "tutorId", b.date::text AS date, b.time_slot AS "timeSlot", b.status,
  b.meeting_link AS "meetingLink", b.created_at AS "createdAt",
  s.title AS "serviceTitle", st.full_name AS "studentName", st.email AS "studentEmail",
  t.full_name AS "tutorName"
  FROM bookings b
  JOIN services s ON s.id = b.service_id
  JOIN users st ON st.id = b.student_id
  JOIN users t ON t.id = b.tutor_id`;

export const listBookings = asyncHandler(async (req, res) => {
  const params = [req.user.id];
  let where = req.user.role === 'tutor'
    ? 'WHERE b.tutor_id = $1'
    : req.user.role === 'admin' ? 'WHERE TRUE' : 'WHERE b.student_id = $1';
  if (req.query.status) {
    params.push(String(req.query.status));
    where += ` AND b.status = $${params.length}`;
  }
  const { rows } = await db.query(
    `${BOOKING_SELECT} ${where} ORDER BY b.date DESC, b.time_slot DESC, b.id DESC`, params,
  );
  res.json({ bookings: rows.map(bookingDto), count: rows.length });
});

export const updateBooking = asyncHandler(async (req, res) => {
  const { status, meetingLink } = req.body;
  const found = await db.query('SELECT tutor_id FROM bookings WHERE id = $1', [req.params.id]);
  if (!found.rows.length) throw new AppError(404, 'Booking not found.');
  if (found.rows[0].tutor_id !== req.user.id && req.user.role !== 'admin') {
    throw new AppError(403, 'You can only manage bookings for your own services.');
  }
  const { rows } = await db.query(
    `UPDATE bookings SET status = $1, meeting_link = $2, updated_at = NOW()
     WHERE id = $3
     RETURNING id, student_id AS "studentId", service_id AS "serviceId", tutor_id AS "tutorId",
       date::text AS date, time_slot AS "timeSlot", status, meeting_link AS "meetingLink",
       created_at AS "createdAt"`,
    [status, meetingLink || null, req.params.id],
  );
  res.json({ booking: bookingDto(rows[0]) });
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const found = await db.query('SELECT student_id, status FROM bookings WHERE id = $1', [req.params.id]);
  if (!found.rows.length) throw new AppError(404, 'Booking not found.');
  if (found.rows[0].student_id !== req.user.id) {
    throw new AppError(403, 'You can only cancel your own bookings.');
  }
  if (found.rows[0].status === 'cancelled') throw new AppError(400, 'This booking is already cancelled.');
  const { rows } = await db.query(
    `UPDATE bookings SET status = 'cancelled', updated_at = NOW() WHERE id = $1
     RETURNING id, student_id AS "studentId", service_id AS "serviceId", tutor_id AS "tutorId",
       date::text AS date, time_slot AS "timeSlot", status, meeting_link AS "meetingLink",
       created_at AS "createdAt"`,
    [req.params.id],
  );
  res.json({ booking: bookingDto(rows[0]) });
});
