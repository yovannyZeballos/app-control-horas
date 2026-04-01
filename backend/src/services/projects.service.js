const pool = require('../config/database');

async function findAll(userId, role) {
  // Admins see their own projects; users see projects assigned to admin
  let query;
  let params;

  if (role === 'administrator') {
    query = `SELECT p.*, u.name as owner_name,
               COALESCE(SUM(hb.total_hours), 0) as total_bag_hours,
               COALESCE(SUM(hb.remaining_hours), 0) as remaining_bag_hours
             FROM projects p
             JOIN users u ON u.id = p.user_id
             LEFT JOIN hour_bags hb ON hb.project_id = p.id
             WHERE p.user_id = $1
             GROUP BY p.id, u.name
             ORDER BY p.created_at DESC`;
    params = [userId];
  } else {
    // Users see projects that belong to them
    query = `SELECT p.*, u.name as owner_name,
               COALESCE(SUM(hb.total_hours), 0) as total_bag_hours,
               COALESCE(SUM(hb.remaining_hours), 0) as remaining_bag_hours
             FROM projects p
             JOIN users u ON u.id = p.user_id
             LEFT JOIN hour_bags hb ON hb.project_id = p.id
             WHERE p.user_id = $1
             GROUP BY p.id, u.name
             ORDER BY p.created_at DESC`;
    params = [userId];
  }

  const result = await pool.query(query, params);
  return result.rows;
}

async function findById(id, requestingUser) {
  const result = await pool.query(
    `SELECT p.*, u.name as owner_name,
       COALESCE(SUM(hb.total_hours), 0) as total_bag_hours,
       COALESCE(SUM(hb.remaining_hours), 0) as remaining_bag_hours
     FROM projects p
     JOIN users u ON u.id = p.user_id
     LEFT JOIN hour_bags hb ON hb.project_id = p.id
     WHERE p.id = $1
     GROUP BY p.id, u.name`,
    [id]
  );

  if (result.rows.length === 0) {
    const err = new Error('Project not found');
    err.status = 404;
    throw err;
  }

  const project = result.rows[0];
  await checkProjectAccess(project, requestingUser);

  return project;
}

async function create({ name, description, requirementPrefix }, userId) {
  const result = await pool.query(
    `INSERT INTO projects (name, description, user_id, requirement_prefix)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [name, description, userId, (requirementPrefix || 'RQ').toUpperCase().trim()]
  );
  return result.rows[0];
}

async function update(id, { name, description, isActive, requirementPrefix }, requestingUser) {
  const project = await findById(id, requestingUser);

  const result = await pool.query(
    `UPDATE projects SET name = $1, description = $2, is_active = $3, requirement_prefix = $4, updated_at = NOW()
     WHERE id = $5
     RETURNING *`,
    [
      name ?? project.name,
      description ?? project.description,
      isActive ?? project.is_active,
      requirementPrefix ? requirementPrefix.toUpperCase().trim() : project.requirement_prefix,
      id,
    ]
  );

  return result.rows[0];
}

async function remove(id, requestingUser) {
  await findById(id, requestingUser);
  await pool.query('DELETE FROM projects WHERE id = $1', [id]);
}

async function checkProjectAccess(project, requestingUser) {
  if (requestingUser.role === 'administrator' && project.user_id !== requestingUser.id) {
    const err = new Error('Access denied');
    err.status = 403;
    throw err;
  }
  if (requestingUser.role === 'user' && project.user_id !== requestingUser.id) {
    const err = new Error('Access denied');
    err.status = 403;
    throw err;
  }
}

module.exports = { findAll, findById, create, update, remove, checkProjectAccess };
