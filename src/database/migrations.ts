import type Database from 'better-sqlite3';

export function runMigrations(db: Database.Database): void {
  // Create feedbacks table
  db.exec(`
    CREATE TABLE IF NOT EXISTS feedbacks (
      id TEXT PRIMARY KEY,
      content TEXT NOT NULL,
      sentiment TEXT NOT NULL CHECK (sentiment IN ('POSITIVE', 'NEUTRAL', 'NEGATIVE')),
      created_at TEXT NOT NULL
    );
  `);

  // Create index for queries by date (future use)
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_feedbacks_created_at ON feedbacks(created_at);
  `);

  // Create index for queries by sentiment (future use)
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_feedbacks_sentiment ON feedbacks(sentiment);
  `);

  console.log('✅ Database migrations completed');
}
