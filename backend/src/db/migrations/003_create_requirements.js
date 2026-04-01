async function up(client) {
  await client.query(`
    CREATE TABLE requirements (
      id SERIAL PRIMARY KEY,
      project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      code VARCHAR(50) NOT NULL,
      description VARCHAR(500) NOT NULL,
      hours NUMERIC(10, 2) NOT NULL CHECK (hours > 0),
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
      UNIQUE(project_id, code)
    );

    CREATE INDEX idx_requirements_project_id ON requirements(project_id);
  `);
}

async function down(client) {
  await client.query(`DROP TABLE IF EXISTS requirements;`);
}

module.exports = { up, down };
