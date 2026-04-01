const pool = require('../config/database');
const projectsService = require('./projects.service');

async function findByProject(projectId, requestingUser) {
  await projectsService.findById(projectId, requestingUser);

  const result = await pool.query(
    `SELECT r.*,
       COALESCE(SUM(d.hours_deducted), 0) as hours_deducted
     FROM requirements r
     LEFT JOIN hour_bag_deductions d ON d.requirement_id = r.id
     WHERE r.project_id = $1
     GROUP BY r.id
     ORDER BY r.created_at ASC`,
    [projectId]
  );
  return result.rows;
}

async function findById(id, requestingUser) {
  const result = await pool.query('SELECT * FROM requirements WHERE id = $1', [id]);
  if (result.rows.length === 0) {
    const err = new Error('Requirement not found');
    err.status = 404;
    throw err;
  }
  const req = result.rows[0];
  await projectsService.findById(req.project_id, requestingUser);
  return req;
}

async function create({ projectId, description, hours }, requestingUser) {
  await projectsService.findById(projectId, requestingUser);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Atomically increment counter and get generated code
    const counterResult = await client.query(
      `UPDATE projects
       SET requirement_counter = requirement_counter + 1, updated_at = NOW()
       WHERE id = $1
       RETURNING requirement_prefix, requirement_counter`,
      [projectId]
    );
    const { requirement_prefix, requirement_counter } = counterResult.rows[0];
    const code = `${requirement_prefix}-${String(requirement_counter).padStart(3, '0')}`;

    const result = await client.query(
      `INSERT INTO requirements (project_id, code, description, hours)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [projectId, code, description, hours]
    );
    const requirement = result.rows[0];

    // Deduct hours from bags oldest to newest
    await deductHoursFromBags(client, requirement.id, projectId, hours);

    await client.query('COMMIT');
    return requirement;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function update(id, { description, hours }, requestingUser) {
  const existing = await findById(id, requestingUser);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const newHours = hours ?? Number(existing.hours);
    const hoursChanged = hours !== undefined && hours !== Number(existing.hours);

    // Update requirement (code is immutable after creation)
    const result = await client.query(
      `UPDATE requirements SET description = $1, hours = $2, updated_at = NOW()
       WHERE id = $3 RETURNING *`,
      [description ?? existing.description, newHours, id]
    );

    // If hours changed, recalculate bag deductions
    if (hoursChanged) {
      await restoreHoursToBags(client, id, existing.project_id);
      await deductHoursFromBags(client, id, existing.project_id, newHours);
    }

    await client.query('COMMIT');
    return result.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function remove(id, requestingUser) {
  const req = await findById(id, requestingUser);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Restore hours to bags
    await restoreHoursToBags(client, id, req.project_id);
    await client.query('DELETE FROM requirements WHERE id = $1', [id]);

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function deductHoursFromBags(client, requirementId, projectId, hoursToDeduct) {
  // Get bags ordered by creation date (oldest first)
  const bags = await client.query(
    `SELECT * FROM hour_bags WHERE project_id = $1 AND remaining_hours > 0
     ORDER BY created_at ASC`,
    [projectId]
  );

  let remaining = Number(hoursToDeduct);

  for (const bag of bags.rows) {
    if (remaining <= 0) break;

    const available = Number(bag.remaining_hours);
    const toDeduct = Math.min(available, remaining);

    await client.query(
      `UPDATE hour_bags SET remaining_hours = remaining_hours - $1, updated_at = NOW()
       WHERE id = $2`,
      [toDeduct, bag.id]
    );

    await client.query(
      `INSERT INTO hour_bag_deductions (requirement_id, hour_bag_id, hours_deducted)
       VALUES ($1, $2, $3)`,
      [requirementId, bag.id, toDeduct]
    );

    remaining -= toDeduct;
  }

  // remaining > 0 means not enough hours in bags, but we allow it (negative balance warning)
}

async function restoreHoursToBags(client, requirementId, _projectId) {
  const deductions = await client.query(
    'SELECT * FROM hour_bag_deductions WHERE requirement_id = $1',
    [requirementId]
  );

  for (const d of deductions.rows) {
    await client.query(
      `UPDATE hour_bags SET remaining_hours = remaining_hours + $1, updated_at = NOW()
       WHERE id = $2`,
      [d.hours_deducted, d.hour_bag_id]
    );
  }

  await client.query('DELETE FROM hour_bag_deductions WHERE requirement_id = $1', [requirementId]);
}

module.exports = { findByProject, findById, create, update, remove };
