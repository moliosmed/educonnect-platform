import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateBody } from '../utils/validate.js';
import { availabilitySchema, listAvailability, createAvailability, deleteAvailability } from '../controllers/availabilityController.js';

const router = Router();
router.get('/:tutorId', listAvailability);
router.post('/', authenticate, requireRole('tutor', 'admin'), validateBody(availabilitySchema), createAvailability);
router.delete('/:id', authenticate, requireRole('tutor', 'admin'), deleteAvailability);
export default router;
