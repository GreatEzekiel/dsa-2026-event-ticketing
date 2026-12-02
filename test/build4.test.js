import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createAppServer } from '../server/src/server.js';
import { InMemoryEventRepository, InMemoryBookingRepository } from '../server/src/repos/inMemoryRepositories.js';
import { TicketingService } from '../server/src/services/ticketingService.js';
import { createId, createBookingReference } from '../src/domain/ids.js';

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

test('Build 4: REST API supports create, publish, search, book, mock pay, and cancel', async () => {
  const service = new TicketingService({
    eventRepo: new InMemoryEventRepository(),
    bookingRepo: new InMemoryBookingRepository(),
    idGenerator: createId,
    refGenerator: createBookingReference,
  });
  const server = createAppServer({ service });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  try {
    // 1. Create draft event
    const createdRes = await requestJson(port, 'POST', '/api/events', {
      title: 'Awka Tech & Design Forum',
      city: 'Awka',
      venue: 'E-Library Hall',
      startsAt: '2026-12-10T10:00:00Z',
      tiers: [{ name: 'Regular', priceCents: 250000, capacity: 3 }],
    });
    assert.equal(createdRes.status, 201);
    const createdEvent = createdRes.json.event;
    assert.equal(createdEvent.published, false);

    // Unpublished event is not returned in public search
    const hiddenRes = await requestJson(port, 'GET', '/api/events?city=Awka');
    assert.equal(hiddenRes.json.events.length, 0);

    // 2. Publish event
    const pubRes = await requestJson(port, 'PATCH', `/api/events/${createdEvent.id}/publish`);
    assert.equal(pubRes.status, 200);
    assert.equal(pubRes.json.event.published, true);

    const listedRes = await requestJson(port, 'GET', '/api/events?city=Awka&sort=priceAsc');
    assert.equal(listedRes.json.events.length, 1);
    const tierId = listedRes.json.events[0].tiers[0].id;

    // 3. Book 2 of 3 seats (starts PENDING)
    const bookRes = await requestJson(port, 'POST', '/api/bookings', {
      eventId: createdEvent.id,
      tierId,
      attendeeName: 'Ada Okafor',
      attendeeEmail: 'ada@example.ng',
      quantity: 2,
    });
    assert.equal(bookRes.status, 201);
    const booking = bookRes.json.booking;
    assert.equal(booking.status, 'PENDING');
    assert.equal(booking.totalCents, 500000);

    // 4. Mock payment transitions PENDING -> CONFIRMED
    const payRes = await requestJson(port, 'POST', `/api/bookings/${booking.reference}/pay`, {
      method: 'MOCK_CARD',
      cardLast4: '4242',
    });
    assert.equal(payRes.status, 200);
    assert.equal(payRes.json.booking.status, 'CONFIRMED');

    // 5. Cancel booking transitions -> CANCELLED and restores 2 seats (back to 3)
    const cancelRes = await requestJson(port, 'POST', `/api/bookings/${booking.reference}/cancel`);
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.json.booking.status, 'CANCELLED');
    assert.equal(cancelRes.json.seatsRemaining, 3);
  } finally {
    await new Promise((r) => server.close(r));
  }
});
