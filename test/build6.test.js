import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createAppServer } from '../server/src/server.js';
import { ErrorCodes } from '../src/domain/errors.js';

function requestJson(port, method, urlPath, payload = null) {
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

test('Build 6: SQLite waitlist FIFO promotion, seat release, and check-in workflow', async () => {
  const server = createAppServer({ dbPath: ':memory:' });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  try {
    // Create & publish event with 2-seat tier
    const evRes = await requestJson(port, 'POST', '/api/events', {
      title: 'Ibadan OR & Analytics Symposium',
      city: 'Ibadan',
      venue: 'UI Trenchard Hall',
      startsAt: '2026-12-19T09:00:00Z',
      published: true,
      tiers: [{ name: 'Symposium Pass', priceCents: 450000, capacity: 2 }],
    });
    assert.equal(evRes.status, 201);
    const event = evRes.json.event;
    const tierId = event.tiers[0].id;

    // Book all 2 seats
    const bookRes = await requestJson(port, 'POST', '/api/bookings', {
      eventId: event.id,
      tierId,
      attendeeName: 'Ada Okafor',
      attendeeEmail: 'ada@example.ng',
      quantity: 2,
    });
    assert.equal(bookRes.status, 201);
    const adaRef = bookRes.json.booking.reference;

    // Cannot check in while PENDING
    const earlyCheckin = await requestJson(port, 'POST', `/api/bookings/${adaRef}/checkin`);
    assert.equal(earlyCheckin.status, 422);
    assert.equal(earlyCheckin.json.code, ErrorCodes.INVALID_TRANSITION);

    // Pay mock -> CONFIRMED, then check in -> CHECKED_IN
    const payRes = await requestJson(port, 'POST', `/api/bookings/${adaRef}/pay`);
    assert.equal(payRes.json.booking.status, 'CONFIRMED');
    const checkinRes = await requestJson(port, 'POST', `/api/bookings/${adaRef}/checkin`);
    assert.equal(checkinRes.status, 200);
    assert.equal(checkinRes.json.booking.status, 'CHECKED_IN');

    // Queue two attendees in FIFO order on the sold-out tier
    const wl1 = await requestJson(port, 'POST', `/api/events/${event.id}/tiers/${tierId}/waitlist`, {
      attendeeName: 'First Waiter',
      attendeeEmail: 'first@example.ng',
      desiredQuantity: 1,
    });
    const wl2 = await requestJson(port, 'POST', `/api/events/${event.id}/tiers/${tierId}/waitlist`, {
      attendeeName: 'Second Waiter',
      attendeeEmail: 'second@example.ng',
      desiredQuantity: 1,
    });
    assert.equal(wl1.status, 201);
    assert.equal(wl1.json.position, 1);
    assert.equal(wl2.json.position, 2);

    // Release 1 seat and promote next in FIFO queue
    const releaseRes = await requestJson(
      port,
      'POST',
      `/api/events/${event.id}/tiers/${tierId}/release`,
      { seatsToRelease: 1, autoPromote: true }
    );
    assert.equal(releaseRes.status, 200);
    assert.equal(releaseRes.json.promoted.promotedEntry.attendeeName, 'First Waiter');
    assert.equal(releaseRes.json.promoted.booking.status, 'PENDING');

    // Second Waiter is now #1 in remaining queue
    const remainingWl = await requestJson(
      port,
      'GET',
      `/api/events/${event.id}/tiers/${tierId}/waitlist`
    );
    assert.equal(remainingWl.json.waitlist.length, 1);
    assert.equal(remainingWl.json.waitlist[0].attendeeName, 'Second Waiter');
    assert.equal(remainingWl.json.waitlist[0].position, 1);
  } finally {
    await new Promise((r) => server.close(r));
    server.closeDb();
  }
});
