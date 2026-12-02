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
    const createdRes = await requestJson(port, 'POST', '/api/events', {
      title: 'Awka Tech & Design Forum',
      city: 'Awka',
      venue: 'E-Library Hall',
      startsAt: '2026-12-10T10:00:00Z',
      tiers: [{ name: 'Regular', priceCents: 250000, capacity: 3 }],
    });
    assert.equal(createdRes.status, 201);
    const createdEvent = createdRes.json.event;

    const pubRes = await requestJson(port, 'PATCH', `/api/events/${createdEvent.id}/publish`);
    assert.equal(pubRes.status, 200);

    const listedRes = await requestJson(port, 'GET', '/api/events?city=Awka&sort=priceAsc');
    const tierId = listedRes.json.events[0].tiers[0].id;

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

    const payRes = await requestJson(port, 'POST', `/api/bookings/${booking.reference}/pay`);
    assert.equal(payRes.status, 200);
    assert.equal(payRes.json.booking.status, 'CONFIRMED');

    const cancelRes = await requestJson(port, 'POST', `/api/bookings/${booking.reference}/cancel`);
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.json.booking.status, 'CANCELLED');
    assert.equal(cancelRes.json.seatsRemaining, 3);
  } finally {
    await new Promise((r) => server.close(r));
  }
});
