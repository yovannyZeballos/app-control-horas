const pool = require('../config/database');
const projectsService = require('./projects.service');

async function findByProject(projectId, requestingUser) {
  await projectsService.findById(projectId, requestingUser);

  const result = await pool.query(
    `SELECT * FROM hour_bags WHERE project_id = $1 ORDER BY created_at ASC`,
    [projectId]
  );
  return result.rows;
}

async function findById(id, requestingUser) {
  const result = await pool.query('SELECT * FROM hour_bags WHERE id = $1', [id]);
  if (result.rows.length === 0) {
    const err = new Error('Hour bag not found');
    err.status = 404;
    throw err;
  }
  const bag = result.rows[0];
  await projectsService.findById(bag.project_id, requestingUser);
  return bag;
}

async function create({ projectId, totalHours, hourlyRate, description }, requestingUser) {
  await projectsService.findById(projectId, requestingUser);

  const result = await pool.query(
    `INSERT INTO hour_bags (project_id, total_hours, remaining_hours, hourly_rate, description)
     VALUES ($1, $2, $2, $3, $4)
     RETURNING *`,
    [projectId, totalHours, hourlyRate, description]
  );
  return result.rows[0];
}

async function update(id, { totalHours, hourlyRate, description }, requestingUser) {
  const existing = await findById(id, requestingUser);

  const newTotal = totalHours ?? Number(existing.total_hours);
  const usedHours = Number(existing.total_hours) - Number(existing.remaining_hours);
  const newRemaining = Math.max(0, newTotal - usedHours);

  const result = await pool.query(
    `UPDATE hour_bags
     SET total_hours = $1, remaining_hours = $2, hourly_rate = $3, description = $4, updated_at = NOW()
     WHERE id = $5
     RETURNING *`,
    [newTotal, newRemaining, hourlyRate ?? existing.hourly_rate, description ?? existing.description, id]
  );
  return result.rows[0];
}

async function remove(id, requestingUser) {
  await findById(id, requestingUser);

  const deductions = await pool.query(
    'SELECT id FROM hour_bag_deductions WHERE hour_bag_id = $1 LIMIT 1',
    [id]
  );
  if (deductions.rows.length > 0) {
    const err = new Error('Cannot delete a bag that has deductions. Remove requirements first.');
    err.status = 409;
    throw err;
  }

  await pool.query('DELETE FROM hour_bags WHERE id = $1', [id]);
}

module.exports = { findByProject, findById, create, update, remove };
