import './config/env.js';
import express from 'express';
import cors from 'cors';
import { db } from './config/db.js';
import { errorHandler } from './utils/errors.js';
import authRoutes from './routes/auth.js';
import serviceRoutes from './routes/services.js';
import availabilityRoutes from './routes/availability.js';
import bookingRoutes from './routes/bookings.js';

export function createApp() {
  const app = express();
  app.use(cors({ origin: process.env.CLIENT_URL || true, credentials: true }));
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', database: db.kind, time: new Date().toISOString() });
  });
  app.use('/api/auth', authRoutes);
  app.use('/api/services', serviceRoutes);
  app.use('/api/availability', availabilityRoutes);
  app.use('/api/bookings', bookingRoutes);

  app.use((req, res) => res.status(404).json({ error: 'Endpoint not found.' }));
  app.use(errorHandler);
  return app;
}
