// Vercel serverless entry point: the Express API handles every /api/* route.
import { initDb } from '../server/config/initDb.js';
import { createApp } from '../server/app.js';
import { seedDatabase } from '../server/seed.js';

await initDb();
if (process.env.AUTO_SEED !== 'false') {
  await seedDatabase();
}
export default createApp();
