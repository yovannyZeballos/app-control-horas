async function up(client) {
  await client.query(`
    CREATE TYPE user_role AS ENUM ('administrator', 'user');

    CREATE TABLE users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255),
      role user_role NOT NULL DEFAULT 'administrator',
      google_id VARCHAR(255) UNIQUE,
      admin_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      refresh_token TEXT,
      is_active BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE INDEX idx_users_email ON users(email);
    CREATE INDEX idx_users_admin_id ON users(admin_id);
  `);
}

async function down(client) {
  await client.query(`
    DROP TABLE IF EXISTS users;
    DROP TYPE IF EXISTS user_role;
  `);
}

module.exports = { up, down };
