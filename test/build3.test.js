import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { BookingStates, canTransition, transitionBookingState } from '../src/domain/bookingStateMachine.js';
import { ErrorCodes } from '../src/domain/errors.js';
import { createAppServer } from '../server/src/server.js';
import { InMemoryEventRepository, InMemoryBookingRepository } from '../server/src/repos/inMemoryRepositories.js';
import { TicketingService } from '../server/src/services/ticketingService.js';
import { createId, createBookingReference } from '../src/domain/ids.js';

test('Build 3: booking state machine guards transitions', () => {
  assert.equal(canTransition(BookingStates.PENDING, BookingStates.CONFIRMED), true);
  assert.equal(canTransition(BookingStates.EXPIRED, BookingStates.CONFIRMED), false);

  const b = { id: 'bkg_1', reference: 'TKT-111111', status: BookingStates.PENDING };
  transitionBookingState(b, BookingStates.CONFIRMED);
  assert.equal(b.status, BookingStates.CONFIRMED);

  assert.throws(
    () => transitionBookingState(b, BookingStates.EXPIRED),
    (err) => err.code === ErrorCodes.INVALID_TRANSITION
  );
});

test('Build 3: /health returns 200 OK', async () => {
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
    const res = await new Promise((resolve, reject) => {
      http.get(`http://127.0.0.1:${port}/health`, (resp) => {
        let raw = '';
        resp.on('data', (c) => (raw += c));
        resp.on('end', () => resolve({ status: resp.statusCode, json: JSON.parse(raw) }));
      }).on('error', reject);
    });
    assert.equal(res.status, 200);
    assert.equal(res.json.status, 'ok');
  } finally {
    await new Promise((r) => server.close(r));
  }
});
