import { getDatabase } from '../database/connection.js';
import type { Feedback } from '../types/feedback.js';

interface FeedbackRow {
  id: string;
  content: string;
  sentiment: string;
  created_at: string;
}

function rowToFeedback(row: FeedbackRow): Feedback {
  return {
    id: row.id,
    content: row.content,
    sentiment: row.sentiment as Feedback['sentiment'],
    createdAt: row.created_at,
  };
}

export const feedbackRepository = {
  create(feedback: Feedback): Feedback {
    const db = getDatabase();
    
    const stmt = db.prepare(`
      INSERT INTO feedbacks (id, content, sentiment, created_at)
      VALUES (?, ?, ?, ?)
    `);
    
    stmt.run(feedback.id, feedback.content, feedback.sentiment, feedback.createdAt);
    
    return feedback;
  },

  findById(id: string): Feedback | null {
    const db = getDatabase();
    
    const stmt = db.prepare(`
      SELECT id, content, sentiment, created_at
      FROM feedbacks
      WHERE id = ?
    `);
    
    const row = stmt.get(id) as FeedbackRow | undefined;
    
    return row ? rowToFeedback(row) : null;
  },

  findAll(): Feedback[] {
    const db = getDatabase();
    
    const stmt = db.prepare(`
      SELECT id, content, sentiment, created_at
      FROM feedbacks
      ORDER BY created_at DESC
    `);
    
    const rows = stmt.all() as FeedbackRow[];
    
    return rows.map(rowToFeedback);
  },

  count(): number {
    const db = getDatabase();
    
    const stmt = db.prepare(`SELECT COUNT(*) as count FROM feedbacks`);
    const result = stmt.get() as { count: number };
    
    return result.count;
  },
};
