import './config/env.js';
import { initDb } from './config/initDb.js';
import { db } from './config/db.js';
import { createApp } from './app.js';
import { seedDatabase } from './seed.js';

const port = Number(process.env.PORT || 4000);

await initDb();
if (process.env.AUTO_SEED !== 'false') {
  await seedDatabase();
}

const server = createApp().listen(port, () => {
  console.log(`EduConnect API ready on http://localhost:${port} (database: ${db.kind})`);
});

async function shutdown() {
  server.close(async () => {
    await db.close();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
