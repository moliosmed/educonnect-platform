import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateBody } from '../utils/validate.js';
import {
  createBookingSchema, updateBookingSchema, createBooking, listBookings, updateBooking, cancelBooking,
} from '../controllers/bookingController.js';

const router = Router();
router.use(authenticate);
router.post('/', requireRole('student'), validateBody(createBookingSchema), createBooking);
router.get('/', listBookings);
router.patch('/:id', requireRole('tutor', 'admin'), validateBody(updateBookingSchema), updateBooking);
router.delete('/:id', requireRole('student'), cancelBooking);
export default router;
