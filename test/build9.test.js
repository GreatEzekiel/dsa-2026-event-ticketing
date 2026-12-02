import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createAppServer } from '../server/src/server.js';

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

test('Build 9: booking receipts, lifecycle timestamps, case-insensitive lookup, and 404', async () => {
  const server = createAppServer({ dbPath: ':memory:' });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const eventRes = await requestJson(port, 'POST', '/api/events', {
      title: 'Calabar Startup Demo Night',
      city: 'Calabar',
      venue: 'TransCorp Conference Hall',
      startsAt: '2026-12-28T18:00:00Z',
      published: true,
      tiers: [{ name: 'Demo Pass', priceCents: 275000, capacity: 10 }],
    });
    assert.equal(eventRes.status, 201);
    const event = eventRes.json.event;
    const tierId = event.tiers[0].id;

    const createBooking = async (name, email) =>
      requestJson(port, 'POST', '/api/bookings', {
        eventId: event.id,
        tierId,
        attendeeName: name,
        attendeeEmail: email,
        quantity: 1,
      });

    const pendingRes = await createBooking('Pending Attendee', 'pending@example.ng');
    const confirmedRes = await createBooking('Confirmed Attendee', 'confirmed@example.ng');
    const checkedRes = await createBooking('Checked Attendee', 'checked@example.ng');
    const cancelledRes = await createBooking('Cancelled Attendee', 'cancelled@example.ng');
    const refundedRes = await createBooking('Refunded Attendee', 'refunded@example.ng');

    const pendingRef = pendingRes.json.booking.reference;
    const confirmedRef = confirmedRes.json.booking.reference;
    const checkedRef = checkedRes.json.booking.reference;
    const cancelledRef = cancelledRes.json.booking.reference;
    const refundedRef = refundedRes.json.booking.reference;

    await requestJson(port, 'POST', `/api/bookings/${confirmedRef}/pay`);
    await requestJson(port, 'POST', `/api/bookings/${checkedRef}/pay`);
    await requestJson(port, 'POST', `/api/bookings/${checkedRef}/checkin`);
    await requestJson(port, 'POST', `/api/bookings/${cancelledRef}/cancel`);
    await requestJson(port, 'POST', `/api/bookings/${refundedRef}/cancel`);
    await requestJson(port, 'POST', `/api/bookings/${refundedRef}/refund`);

    const receipts = [
      [pendingRef, 'PENDING'],
      [confirmedRef, 'CONFIRMED'],
      [checkedRef, 'CHECKED_IN'],
      [cancelledRef, 'CANCELLED'],
      [refundedRef, 'REFUNDED'],
    ];

    for (const [reference, status] of receipts) {
      const receiptRes = await requestJson(
        port,
        'GET',
        `/api/bookings/${reference.toLowerCase()}/receipt`
      );
      assert.equal(receiptRes.status, 200);
      const receipt = receiptRes.json.receipt;
      assert.equal(receipt.reference, reference);
      assert.equal(receipt.eventTitle, 'Calabar Startup Demo Night');
      assert.equal(receipt.city, 'Calabar');
      assert.equal(receipt.venue, 'TransCorp Conference Hall');
      assert.equal(receipt.startsAt, '2026-12-28T18:00:00Z');
      assert.equal(receipt.tierName, 'Demo Pass');
      assert.equal(receipt.quantity, 1);
      assert.equal(receipt.unitPriceCents, 275000);
      assert.equal(receipt.totalCents, 275000);
      assert.equal(receipt.totalDisplay, '₦2,750.00');
      assert.equal(receipt.status, status);
      assert.ok(receipt.createdAt);

      if (status === 'CONFIRMED' || status === 'CHECKED_IN') {
        assert.ok(receipt.confirmedAt);
      }
      if (status === 'CHECKED_IN') {
        assert.ok(receipt.checkedInAt);
      }
      if (status === 'CANCELLED' || status === 'REFUNDED') {
        assert.ok(receipt.cancelledAt);
      }
      if (status === 'REFUNDED') {
        assert.ok(receipt.refundedAt);
      }
    }

    const lookupRes = await requestJson(
      port,
      'GET',
      `/api/bookings/${pendingRef.toLowerCase()}`
    );
    assert.equal(lookupRes.status, 200);
    assert.equal(lookupRes.json.booking.reference, pendingRef);

    const missingRes = await requestJson(
      port,
      'GET',
      '/api/bookings/UNKNOWN-REFERENCE/receipt'
    );
    assert.equal(missingRes.status, 404);
    assert.equal(missingRes.json.code, 'NOT_FOUND');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    server.closeDb();
  }
});
