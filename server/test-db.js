import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config();

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  console.error('ERROR: DATABASE_URL is not set in your .env file.');
  process.exit(1);
}

console.log('Testing connection to PostgreSQL database at URL:', process.env.DATABASE_URL.split('@')[1] || process.env.DATABASE_URL);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

try {
  const client = await pool.connect();
  console.log('SUCCESS: Successfully connected to the database!');
  
  const res = await client.query('SELECT NOW()');
  console.log('Database time:', res.rows[0].now);
  
  client.release();
  await pool.end();
  console.log('Connection test passed successfully!');
  process.exit(0);
} catch (err) {
  console.error('ERROR: Failed to connect to the database.', err.message);
  process.exit(1);
}
