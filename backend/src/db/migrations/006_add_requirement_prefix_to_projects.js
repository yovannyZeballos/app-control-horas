async function up(client) {
  await client.query(`
    ALTER TABLE projects
      ADD COLUMN requirement_prefix VARCHAR(20) NOT NULL DEFAULT 'RQ',
      ADD COLUMN requirement_counter INTEGER NOT NULL DEFAULT 0;
  `);
}

async function down(client) {
  await client.query(`
    ALTER TABLE projects
      DROP COLUMN IF EXISTS requirement_prefix,
      DROP COLUMN IF EXISTS requirement_counter;
  `);
}

module.exports = { up, down };
