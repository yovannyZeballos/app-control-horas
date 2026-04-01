async function up(client) {
  await client.query(`
    CREATE TABLE hour_bag_deductions (
      id SERIAL PRIMARY KEY,
      requirement_id INTEGER NOT NULL REFERENCES requirements(id) ON DELETE CASCADE,
      hour_bag_id INTEGER NOT NULL REFERENCES hour_bags(id) ON DELETE CASCADE,
      hours_deducted NUMERIC(10, 2) NOT NULL CHECK (hours_deducted > 0),
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE INDEX idx_deductions_requirement_id ON hour_bag_deductions(requirement_id);
    CREATE INDEX idx_deductions_hour_bag_id ON hour_bag_deductions(hour_bag_id);
  `);
}

async function down(client) {
  await client.query(`DROP TABLE IF EXISTS hour_bag_deductions;`);
}

module.exports = { up, down };
