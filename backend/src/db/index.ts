import { drizzle } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';
import * as schema from './schema';
import path from 'path';

const sqlite = new Database(path.join(process.cwd(), 'sqlite.db'));
export const db = drizzle(sqlite, { schema });

// Initialize database
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reference_id TEXT NOT NULL UNIQUE,
    external_id TEXT,
    phone_number TEXT NOT NULL,
    amount REAL NOT NULL,
    currency TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING',
    type TEXT NOT NULL,
    target_environment TEXT NOT NULL,
    raw_response TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS momo_credentials (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    api_user TEXT NOT NULL,
    api_key TEXT NOT NULL,
    subscription_key TEXT NOT NULL,
    target_environment TEXT NOT NULL DEFAULT 'sandbox',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);
