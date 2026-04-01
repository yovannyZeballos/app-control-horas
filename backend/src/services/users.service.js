const bcrypt = require('bcryptjs');
const pool = require('../config/database');

const SALT_ROUNDS = 12;

async function findAll(adminId) {
  const result = await pool.query(
    `SELECT id, name, email, role, admin_id, is_active, created_at, updated_at
     FROM users
     WHERE admin_id = $1 AND role = 'user'
     ORDER BY created_at DESC`,
    [adminId]
  );
  return result.rows;
}

async function findById(id, requestingUser) {
  const result = await pool.query(
    `SELECT id, name, email, role, admin_id, is_active, created_at, updated_at
     FROM users WHERE id = $1`,
    [id]
  );

  if (result.rows.length === 0) {
    const err = new Error('User not found');
    err.status = 404;
    throw err;
  }

  const user = result.rows[0];

  // Admins can only access their own users
  if (requestingUser.role === 'administrator' && user.id !== requestingUser.id && user.admin_id !== requestingUser.id) {
    const err = new Error('Access denied');
    err.status = 403;
    throw err;
  }

  return user;
}

async function create({ name, email, password, adminId }) {
  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    const err = new Error('Email already registered');
    err.status = 409;
    throw err;
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  const result = await pool.query(
    `INSERT INTO users (name, email, password, role, admin_id)
     VALUES ($1, $2, $3, 'user', $4)
     RETURNING id, name, email, role, admin_id, is_active, created_at`,
    [name, email, hashedPassword, adminId]
  );

  return result.rows[0];
}

async function update(id, { name, email, password, isActive }, requestingUser) {
  const existing = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  if (existing.rows.length === 0) {
    const err = new Error('User not found');
    err.status = 404;
    throw err;
  }

  const user = existing.rows[0];

  // Only the admin that created the user can update it
  if (requestingUser.role === 'administrator' && user.admin_id !== requestingUser.id) {
    const err = new Error('Access denied');
    err.status = 403;
    throw err;
  }

  const updatedName = name ?? user.name;
  const updatedEmail = email ?? user.email;
  const updatedIsActive = isActive ?? user.is_active;

  let updatedPassword = user.password;
  if (password) {
    updatedPassword = await bcrypt.hash(password, SALT_ROUNDS);
  }

  const result = await pool.query(
    `UPDATE users SET name = $1, email = $2, password = $3, is_active = $4, updated_at = NOW()
     WHERE id = $5
     RETURNING id, name, email, role, admin_id, is_active, created_at, updated_at`,
    [updatedName, updatedEmail, updatedPassword, updatedIsActive, id]
  );

  return result.rows[0];
}

async function remove(id, requestingUser) {
  const existing = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  if (existing.rows.length === 0) {
    const err = new Error('User not found');
    err.status = 404;
    throw err;
  }

  const user = existing.rows[0];

  if (requestingUser.role === 'administrator' && user.admin_id !== requestingUser.id) {
    const err = new Error('Access denied');
    err.status = 403;
    throw err;
  }

  await pool.query('DELETE FROM users WHERE id = $1', [id]);
}

module.exports = { findAll, findById, create, update, remove };
