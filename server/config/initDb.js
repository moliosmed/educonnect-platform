import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db } from './db.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const schema = fs.readFileSync(path.join(here, '..', 'models', 'schema.sql'), 'utf8');

export async function initDb() {
  await db.exec(schema);
  return db;
}
