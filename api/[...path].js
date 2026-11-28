// Vercel serverless entry point: the Express API handles every /api/* route.
import { initDb } from '../server/config/initDb.js';
import { createApp } from '../server/app.js';

await initDb();
export default createApp();
