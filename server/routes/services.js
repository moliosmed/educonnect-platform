import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateBody } from '../utils/validate.js';
import { serviceSchema, listServices, getService, createService, deleteService } from '../controllers/serviceController.js';

const router = Router();
router.get('/', listServices);
router.get('/:id', getService);
router.post('/', authenticate, requireRole('tutor', 'admin'), validateBody(serviceSchema), createService);
router.delete('/:id', authenticate, requireRole('tutor', 'admin'), deleteService);
export default router;
