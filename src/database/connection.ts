import Database from 'better-sqlite3';
import { mkdirSync, existsSync } from 'fs';
import { dirname } from 'path';
import { runMigrations } from './migrations.js';

let db: Database.Database | null = null;

const DEFAULT_DATABASE_PATH = './data/vibe-check.db';

export function initializeDatabase(): Database.Database {
  if (db) {
    return db;
  }

  const databasePath = process.env.DATABASE_PATH || DEFAULT_DATABASE_PATH;
  
  // Ensure directory exists
  const dir = dirname(databasePath);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }

  // Create/open database
  db = new Database(databasePath);
  
  // Enable WAL mode for better concurrency
  db.pragma('journal_mode = WAL');
  
  // Run migrations
  runMigrations(db);
  
  console.log(`📦 Database initialized at ${databasePath}`);
  
  return db;
}

export function getDatabase(): Database.Database {
  if (!db) {
    throw new Error('Database not initialized. Call initializeDatabase() first.');
  }
  return db;
}

export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
  }
}
