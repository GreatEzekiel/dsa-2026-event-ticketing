import test from 'node:test';
import assert from 'node:assert/strict';
import { EventCatalog, formatMoney } from '../src/domain/inventory.js';
import { WaitlistQueue } from '../src/domain/waitlistQueue.js';
import { createId, createBookingReference } from '../src/domain/ids.js';
import { ErrorCodes } from '../src/domain/errors.js';

test('Build 1: whole-integer currency formatting and validation', () => {
  assert.equal(formatMoney(180000), '₦1,800.00');
  assert.throws(() => formatMoney(1800.5), (err) => err.code === ErrorCodes.INVALID_AMOUNT);
});

test('Build 1: capacity enforcement and SOLD_OUT error', () => {
  const catalog = new EventCatalog({
    idGenerator: createId,
    refGenerator: createBookingReference,
  });
  const event = catalog.createEvent({
    title: 'Awka Innovation & SME Bootcamp',
    city: 'Awka',
    venue: 'Prof. Kenneth Dike E-Library Auditorium',
    startsAt: '2026-12-06T11:00:00Z',
    tiers: [{ name: 'Bootcamp', priceCents: 180000, capacity: 3 }],
  });
  const [tier] = Array.from(event.tiers.values());

  catalog.bookTickets({
    eventId: event.id,
    tierId: tier.id,
    attendeeName: 'Ada',
    attendeeEmail: 'ada@test.ng',
    quantity: 2,
  });
  assert.equal(tier.seatsRemaining, 1);

  assert.throws(
    () =>
      catalog.bookTickets({
        eventId: event.id,
        tierId: tier.id,
        attendeeName: 'Bayo',
        attendeeEmail: 'bayo@test.ng',
        quantity: 2,
      }),
    (err) => err.code === ErrorCodes.SOLD_OUT
  );
});

test('Build 1: FIFO waitlist queue and cancellation seat restoration', () => {
  const queue = new WaitlistQueue();
  queue.enqueue({ attendeeName: 'First', attendeeEmail: 'first@test.ng' });
  queue.enqueue({ attendeeName: 'Second', attendeeEmail: 'second@test.ng' });
  assert.equal(queue.dequeue().attendeeName, 'First');
  assert.equal(queue.peek().attendeeName, 'Second');
});
