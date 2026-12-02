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
          resolve({ status: res.statusCode, json: raw ? JSON.parse(raw) : null });
        });
      }
    );
    req.on('error', reject);
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

test('Build 7: refunds, booking search, waitlist cancellation, and summary', async () => {
  const server = createAppServer({ dbPath: ':memory:' });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const eventRes = await requestJson(port, 'POST', '/api/events', {
      title: 'Port Harcourt Product Summit',
      city: 'Port Harcourt',
      venue: 'Azikiwe Convention Centre',
      startsAt: '2026-12-24T10:00:00Z',
      published: true,
      tiers: [{ name: 'Summit Pass', priceCents: 250000, capacity: 3 }],
    });
    assert.equal(eventRes.status, 201);
    const event = eventRes.json.event;
    const tierId = event.tiers[0].id;

    const pendingRes = await requestJson(port, 'POST', '/api/bookings', {
      eventId: event.id,
      tierId,
      attendeeName: 'Ada Okafor',
      attendeeEmail: 'ada@example.ng',
      quantity: 1,
    });
    assert.equal(pendingRes.status, 201);
    const pendingRef = pendingRes.json.booking.reference;

    const refundGuard = await requestJson(
      port,
      'POST',
      `/api/bookings/${pendingRef}/refund`,
      { reason: 'Duplicate purchase' }
    );
    assert.equal(refundGuard.status, 422);
    assert.equal(refundGuard.json.code, ErrorCodes.INVALID_TRANSITION);

    await requestJson(port, 'POST', `/api/bookings/${pendingRef}/pay`);
    await requestJson(port, 'POST', `/api/bookings/${pendingRef}/cancel`);

    const refundRes = await requestJson(
      port,
      'POST',
      `/api/bookings/${pendingRef}/refund`,
      { reason: 'Duplicate purchase' }
    );
    assert.equal(refundRes.status, 200);
    assert.equal(refundRes.json.booking.status, 'REFUNDED');
    assert.equal(refundRes.json.booking.refund.reason, 'Duplicate purchase');
    assert.equal(refundRes.json.booking.refundedAt, refundRes.json.booking.refund.refundedAt);

    const searchRes = await requestJson(
      port,
      'GET',
      '/api/bookings?q=ada&status=REFUNDED'
    );
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.json.bookings.length, 1);
    assert.equal(searchRes.json.bookings[0].reference, pendingRef);

    const waiterOne = await requestJson(
      port,
      'POST',
      `/api/events/${event.id}/tiers/${tierId}/waitlist`,
      { attendeeName: 'First Waiter', attendeeEmail: 'first@example.ng', desiredQuantity: 1 }
    );
    const waiterTwo = await requestJson(
      port,
      'POST',
      `/api/events/${event.id}/tiers/${tierId}/waitlist`,
      { attendeeName: 'Second Waiter', attendeeEmail: 'second@example.ng', desiredQuantity: 1 }
    );
    assert.equal(waiterOne.json.position, 1);
    assert.equal(waiterTwo.json.position, 2);

    const cancelWaitlistRes = await requestJson(
      port,
      'POST',
      `/api/events/${event.id}/tiers/${tierId}/waitlist/${waiterOne.json.entry.id}/cancel`
    );
    assert.equal(cancelWaitlistRes.status, 200);
    assert.equal(cancelWaitlistRes.json.entry.status, 'CANCELLED');
    assert.ok(cancelWaitlistRes.json.entry.cancelledAt);
    assert.equal(cancelWaitlistRes.json.waitlist.length, 1);
    assert.equal(cancelWaitlistRes.json.waitlist[0].position, 1);
    assert.equal(cancelWaitlistRes.json.waitlist[0].attendeeName, 'Second Waiter');

    const summaryRes = await requestJson(port, 'GET', '/api/summary');
    assert.equal(summaryRes.status, 200);
    const summary = summaryRes.json.summary;
    assert.equal(summary.grossPaidCents, 250000);
    assert.equal(summary.refundedCents, 250000);
    assert.equal(summary.netRetainedCents, 0);
    assert.ok(summary.totalCapacity >= 3);
    assert.ok(summary.totalSeatsRemaining >= 3);
    assert.equal(summary.totalWaitlistWaiting, 1);
    assert.equal(summary.checkedInBookingsCount, 0);
    assert.equal(summary.bookingsCount, 1);
    assert.ok(summary.eventsCount >= 1);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    server.closeDb();
  }
});
