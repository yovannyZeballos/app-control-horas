const pool = require('../config/database');
const fs = require('fs');
const path = require('path');

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');
const ROLLBACK = process.argv[2] === 'rollback';

async function ensureMigrationsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL UNIQUE,
      executed_at TIMESTAMP DEFAULT NOW()
    )
  `);
}

async function getExecutedMigrations() {
  const result = await pool.query('SELECT name FROM _migrations ORDER BY id ASC');
  return result.rows.map(r => r.name);
}

async function runMigrations() {
  await ensureMigrationsTable();
  const executed = await getExecutedMigrations();
  const files = fs.readdirSync(MIGRATIONS_DIR)
    .filter(f => f.endsWith('.js'))
    .sort();

  if (ROLLBACK) {
    const lastMigration = executed[executed.length - 1];
    if (!lastMigration) {
      console.log('Nothing to rollback.');
      return;
    }
    const migration = require(path.join(MIGRATIONS_DIR, lastMigration));
    console.log(`Rolling back: ${lastMigration}`);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await migration.down(client);
      await client.query('DELETE FROM _migrations WHERE name = $1', [lastMigration]);
      await client.query('COMMIT');
      console.log(`Rolled back: ${lastMigration}`);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
    return;
  }

  const pending = files.filter(f => !executed.includes(f));
  if (pending.length === 0) {
    console.log('All migrations are up to date.');
    return;
  }

  for (const file of pending) {
    const migration = require(path.join(MIGRATIONS_DIR, file));
    console.log(`Running migration: ${file}`);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await migration.up(client);
      await client.query('INSERT INTO _migrations (name) VALUES ($1)', [file]);
      await client.query('COMMIT');
      console.log(`Completed: ${file}`);
    } catch (err) {
      await client.query('ROLLBACK');
      console.error(`Failed migration: ${file}`, err);
      throw err;
    } finally {
      client.release();
    }
  }
}

runMigrations()
  .then(() => {
    console.log('Migration process completed.');
    process.exit(0);
  })
  .catch(err => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
