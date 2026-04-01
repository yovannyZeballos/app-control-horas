const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');

const SALT_ROUNDS = 12;

function generateAccessToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m' }
  );
}

function generateRefreshToken(user) {
  return jwt.sign(
    { id: user.id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
  );
}

async function register({ name, email, password }) {
  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    const err = new Error('Email already registered');
    err.status = 409;
    throw err;
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, 'administrator')
     RETURNING id, name, email, role, created_at`,
    [name, email, hashedPassword]
  );

  const user = result.rows[0];
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  await pool.query('UPDATE users SET refresh_token = $1 WHERE id = $2', [refreshToken, user.id]);

  return { user, accessToken, refreshToken };
}

async function login({ email, password }) {
  const result = await pool.query(
    'SELECT * FROM users WHERE email = $1 AND is_active = true',
    [email]
  );

  if (result.rows.length === 0) {
    const err = new Error('Invalid credentials');
    err.status = 401;
    throw err;
  }

  const user = result.rows[0];

  if (!user.password) {
    const err = new Error('This account uses Google login. Please sign in with Google.');
    err.status = 401;
    throw err;
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    const err = new Error('Invalid credentials');
    err.status = 401;
    throw err;
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  await pool.query('UPDATE users SET refresh_token = $1, updated_at = NOW() WHERE id = $2', [
    refreshToken,
    user.id,
  ]);

  const { password: _pw, refresh_token: _rt, ...safeUser } = user;
  return { user: safeUser, accessToken, refreshToken };
}

async function refreshTokens(token) {
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  } catch {
    const err = new Error('Invalid refresh token');
    err.status = 403;
    throw err;
  }

  const result = await pool.query(
    'SELECT * FROM users WHERE id = $1 AND refresh_token = $2 AND is_active = true',
    [decoded.id, token]
  );

  if (result.rows.length === 0) {
    const err = new Error('Refresh token revoked or invalid');
    err.status = 403;
    throw err;
  }

  const user = result.rows[0];
  const accessToken = generateAccessToken(user);
  const newRefreshToken = generateRefreshToken(user);

  await pool.query('UPDATE users SET refresh_token = $1, updated_at = NOW() WHERE id = $2', [
    newRefreshToken,
    user.id,
  ]);

  return { accessToken, refreshToken: newRefreshToken };
}

async function logout(userId) {
  await pool.query('UPDATE users SET refresh_token = NULL, updated_at = NOW() WHERE id = $1', [
    userId,
  ]);
}

async function handleGoogleUser(googleUser) {
  const accessToken = generateAccessToken(googleUser);
  const refreshToken = generateRefreshToken(googleUser);

  await pool.query('UPDATE users SET refresh_token = $1, updated_at = NOW() WHERE id = $2', [
    refreshToken,
    googleUser.id,
  ]);

  return { accessToken, refreshToken };
}

module.exports = { register, login, refreshTokens, logout, handleGoogleUser, generateAccessToken, generateRefreshToken };
