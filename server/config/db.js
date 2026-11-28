import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { PGlite } from '@electric-sql/pglite';

const databaseUrl = process.env.DATABASE_URL;

function createPostgresDriver() {
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : undefined,
  });
  return {
    kind: 'postgres',
    async query(text, params = []) { return pool.query(text, params); },
    async exec(sql) { return pool.query(sql); },
    async transaction(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await fn(client);
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
    async close() { await pool.end(); },
  };
}

async function createPGliteDriver() {
  const dataDir = process.env.PGLITE_DATA_DIR || path.join(process.cwd(), '.data', 'db');
  fs.mkdirSync(path.dirname(dataDir), { recursive: true });
  const instance = new PGlite(dataDir);
  await instance.waitReady;
  return {
    kind: 'pglite',
    async query(text, params = []) { return instance.query(text, params); },
    async exec(sql) { return instance.exec(sql); },
    async transaction(fn) { return instance.transaction((tx) => fn(tx)); },
    async close() { await instance.close(); },
  };
}

// DATABASE_URL -> hosted PostgreSQL; otherwise a real PostgreSQL engine in WASM.
export const db = databaseUrl ? createPostgresDriver() : await createPGliteDriver();
export const isExternalPostgres = Boolean(databaseUrl);
