import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createAppServer } from '../server/src/server.js';
import { createSqliteService } from '../server/src/server.js';

function request(port, method, urlPath, payload = null, token = null) {
  return new Promise((resolve, reject) => {
    const bodyStr = payload ? JSON.stringify(payload) : '';
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: urlPath,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(bodyStr ? { 'Content-Length': Buffer.byteLength(bodyStr) } : {}),
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            json: raw ? JSON.parse(raw) : null,
          });
        });
      }
    );
    req.on('error', reject);
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

test('Authentication: hashed passwords, role login, and staff/organizer backend controls', async () => {
  const server = createAppServer({ dbPath: ':memory:' });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const attendeeLogin = await request(port, 'POST', '/api/auth/login', {
      email: 'attendee@eventpulse.ng',
      password: 'Attendee123!',
    });
    assert.equal(attendeeLogin.status, 200);
    assert.equal(attendeeLogin.json.user.role, 'ATTENDEE');

    const attendeeCreate = await request(
      port,
      'POST',
      '/api/events',
      {
        title: 'Unauthorized Event',
        city: 'Lagos',
        venue: 'Test Hall',
        startsAt: '2026-12-30T10:00:00Z',
        tiers: [{ name: 'General', priceCents: 100000, capacity: 10 }],
      },
      attendeeLogin.json.token
    );
    assert.equal(attendeeCreate.status, 403);

    const staffLogin = await request(port, 'POST', '/api/auth/login', {
      email: 'staff@eventpulse.ng',
      password: 'Staff123!',
    });
    assert.equal(staffLogin.status, 200);
    assert.equal(staffLogin.json.user.role, 'STAFF');

    const staffCreate = await request(
      port,
      'POST',
      '/api/events',
      {
        title: 'Staff Managed Event',
        city: 'Abuja',
        venue: 'Staff Hall',
        startsAt: '2026-12-31T10:00:00Z',
        tiers: [{ name: 'General', priceCents: 125000, capacity: 5 }],
      },
      staffLogin.json.token
    );
    assert.equal(staffCreate.status, 201);

    const invalidToken = await request(
      port,
      'PATCH',
      `/api/events/${staffCreate.json.event.id}/publish`,
      null,
      'not-a-valid-token'
    );
    assert.equal(invalidToken.status, 401);

    const organizerLogin = await request(port, 'POST', '/api/auth/login', {
      email: 'organizer@eventpulse.ng',
      password: 'Organizer123!',
    });
    assert.equal(organizerLogin.status, 200);

    const me = await request(
      port,
      'GET',
      '/api/auth/me',
      null,
      organizerLogin.json.token
    );
    assert.equal(me.status, 200);
    assert.equal(me.json.user.role, 'ORGANIZER');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    server.closeDb();
  }
});

test('Authentication: passwords are stored hashed in SQLite', async () => {
  const { db } = await createSqliteService(':memory:');
  try {
    const user = db
      .prepare(
        `SELECT password_hash, password_salt
         FROM users
         WHERE lower(email) = 'attendee@eventpulse.ng'`
      )
      .get();
    assert.ok(user);
    assert.equal(typeof user.password_hash, 'string');
    assert.notEqual(user.password_hash, 'Attendee123!');
    assert.ok(user.password_salt);
  } finally {
    db.close();
  }
});
