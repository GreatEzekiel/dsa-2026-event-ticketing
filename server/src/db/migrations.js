/**
 * Build 5 + Build 6 + Build 7 — Versioned SQLite Schema Migrations
 */

const MIGRATIONS = Object.freeze([
  {
    version: 1,
    name: 'create_initial_ticketing_tables',
    sql: `
      CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        city TEXT NOT NULL,
        venue TEXT NOT NULL,
        starts_at TEXT NOT NULL,
        published INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS ticket_tiers (
        id TEXT PRIMARY KEY,
        event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
        capacity INTEGER NOT NULL CHECK (capacity > 0),
        seats_remaining INTEGER NOT NULL CHECK (seats_remaining >= 0)
      );

      CREATE TABLE IF NOT EXISTS bookings (
        id TEXT PRIMARY KEY,
        reference TEXT NOT NULL UNIQUE,
        event_id TEXT NOT NULL REFERENCES events(id),
        event_title TEXT NOT NULL,
        tier_id TEXT NOT NULL REFERENCES ticket_tiers(id),
        tier_name TEXT NOT NULL,
        attendee_name TEXT NOT NULL,
        attendee_email TEXT NOT NULL,
        quantity INTEGER NOT NULL CHECK (quantity > 0),
        unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0),
        total_cents INTEGER NOT NULL CHECK (total_cents >= 0),
        status TEXT NOT NULL,
        payment_json TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        confirmed_at TEXT,
        cancelled_at TEXT
      );

      CREATE TABLE IF NOT EXISTS waitlist_entries (
        id TEXT PRIMARY KEY,
        event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        tier_id TEXT NOT NULL REFERENCES ticket_tiers(id) ON DELETE CASCADE,
        attendee_name TEXT NOT NULL,
        attendee_email TEXT NOT NULL,
        desired_quantity INTEGER NOT NULL CHECK (desired_quantity > 0),
        joined_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_tiers_event_id ON ticket_tiers(event_id);
      CREATE INDEX IF NOT EXISTS idx_bookings_reference ON bookings(reference);
      CREATE INDEX IF NOT EXISTS idx_waitlist_tier_joined ON waitlist_entries(tier_id, joined_at);
    `,
  },
  {
    version: 2,
    name: 'add_checkin_and_waitlist_promotion_columns',
    sql: `
      ALTER TABLE bookings ADD COLUMN checked_in_at TEXT;
      ALTER TABLE waitlist_entries ADD COLUMN status TEXT NOT NULL DEFAULT 'WAITING';
      ALTER TABLE waitlist_entries ADD COLUMN promoted_booking_ref TEXT;
      ALTER TABLE waitlist_entries ADD COLUMN promoted_at TEXT;
    `,
  },
  {
    version: 3,
    name: 'add_refund_and_waitlist_cancellation_columns',
    sql: `
      ALTER TABLE bookings ADD COLUMN refunded_at TEXT;
      ALTER TABLE bookings ADD COLUMN refund_json TEXT;
      ALTER TABLE waitlist_entries ADD COLUMN cancelled_at TEXT;
    `,
  },
  {
    version: 4,
    name: 'add_expired_at_to_bookings',
    sql: `
      ALTER TABLE bookings ADD COLUMN expired_at TEXT;
    `,
  },
  {
    version: 5,
    name: 'add_auth_users_and_sessions',
    sql: `
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        password_salt TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('ATTENDEE', 'ORGANIZER', 'STAFF')),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(lower(email));
      CREATE TABLE IF NOT EXISTS auth_sessions (
        token TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_auth_sessions_user ON auth_sessions(user_id);
    `,
  },
]);

export function runMigrations(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const appliedRows = db.prepare('SELECT version FROM schema_migrations').all();
  const appliedVersions = new Set(appliedRows.map((row) => Number(row.version)));

  for (const migration of MIGRATIONS) {
    if (appliedVersions.has(migration.version)) {
      continue;
    }
    db.exec('BEGIN IMMEDIATE');
    try {
      db.exec(migration.sql);
      db.prepare(
        'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)'
      ).run(migration.version, migration.name, new Date().toISOString());
      db.exec('COMMIT');
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore
      }
      throw err;
    }
  }
}
