import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { mkdirSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbDir = join(__dirname, 'db');
mkdirSync(dbDir, { recursive: true });
const db = new DatabaseSync(join(dbDir, 'proxy.db'));

db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    email               TEXT PRIMARY KEY,
    password_verifier   TEXT NOT NULL,
    created_at          TEXT NOT NULL,
    updated_at          TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS tokens (
    token_hash  TEXT PRIMARY KEY,
    email       TEXT NOT NULL,
    issued_at   TEXT NOT NULL,
    revoked_at  TEXT NULL
  );

  CREATE TABLE IF NOT EXISTS api_logs (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp       TEXT NOT NULL,
    email           TEXT NOT NULL,
    method          TEXT NOT NULL,
    upstream_path   TEXT NOT NULL,
    status_code     INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_api_logs_email_timestamp ON api_logs(email, timestamp);
  CREATE INDEX IF NOT EXISTS idx_api_logs_timestamp       ON api_logs(timestamp);
  CREATE INDEX IF NOT EXISTS idx_tokens_email_revoked     ON tokens(email, revoked_at);
`);

export default db;
