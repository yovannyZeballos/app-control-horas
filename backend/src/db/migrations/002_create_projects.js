async function up(client) {
  await client.query(`
    CREATE TABLE projects (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      is_active BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE INDEX idx_projects_user_id ON projects(user_id);
  `);
}

async function down(client) {
  await client.query(`DROP TABLE IF EXISTS projects;`);
}

module.exports = { up, down };
