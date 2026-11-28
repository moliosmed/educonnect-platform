import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validateBody } from '../utils/validate.js';
import { registerSchema, loginSchema, register, login, me } from '../controllers/authController.js';

const router = Router();
router.post('/register', validateBody(registerSchema), register);
router.post('/login', validateBody(loginSchema), login);
router.get('/me', authenticate, me);
export default router;
