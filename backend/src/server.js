require('dotenv').config();

// In development, allow self-signed / corporate-proxy SSL certificates.
// This is needed when a network proxy performs TLS inspection (MITM).
if (process.env.NODE_ENV !== 'production') {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}

const app = require('./app');
const pool = require('./config/database');

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    // Verify database connection
    await pool.query('SELECT 1');
    console.log('Database connection established.');

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT} (Node ${process.version})`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
