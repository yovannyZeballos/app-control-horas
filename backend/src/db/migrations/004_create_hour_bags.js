async function up(client) {
  await client.query(`
    CREATE TABLE hour_bags (
      id SERIAL PRIMARY KEY,
      project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      total_hours NUMERIC(10, 2) NOT NULL CHECK (total_hours > 0),
      remaining_hours NUMERIC(10, 2) NOT NULL,
      hourly_rate NUMERIC(10, 2) NOT NULL CHECK (hourly_rate >= 0),
      description VARCHAR(255),
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE INDEX idx_hour_bags_project_id ON hour_bags(project_id);
  `);
}

async function down(client) {
  await client.query(`DROP TABLE IF EXISTS hour_bags;`);
}

module.exports = { up, down };
