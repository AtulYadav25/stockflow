import { Pool } from 'pg';

// Setup database connection via connection string
// For production, use environment variables to supply this config

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/stockflow',
});

// Helper query function for the raw SQL queries
export const query = async (text: string, params?: any[]) => {
  return await pool.query(text, params);
};
