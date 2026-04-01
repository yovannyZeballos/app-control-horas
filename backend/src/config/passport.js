const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const pool = require('./database');

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,
    },
    async (_accessToken, _refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value;
        if (!email) {
          return done(new Error('No email found in Google profile'), null);
        }

        // Check if user already exists by google_id
        let result = await pool.query(
          'SELECT * FROM users WHERE google_id = $1 OR email = $2',
          [profile.id, email]
        );

        if (result.rows.length > 0) {
          const user = result.rows[0];
          // Update google_id if not set
          if (!user.google_id) {
            await pool.query('UPDATE users SET google_id = $1, updated_at = NOW() WHERE id = $2', [
              profile.id,
              user.id,
            ]);
            user.google_id = profile.id;
          }
          return done(null, user);
        }

        // Create new user with administrator role
        const newUser = await pool.query(
          `INSERT INTO users (name, email, google_id, role)
           VALUES ($1, $2, $3, 'administrator')
           RETURNING *`,
          [profile.displayName || email, email, profile.id]
        );

        return done(null, newUser.rows[0]);
      } catch (err) {
        return done(err, null);
      }
    }
  )
);

module.exports = passport;
