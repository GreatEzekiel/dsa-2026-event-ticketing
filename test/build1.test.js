import test from 'node:test';
import assert from 'node:assert/strict';
import { EventCatalog, formatMoney } from '../src/domain/inventory.js';
import { WaitlistQueue } from '../src/domain/waitlistQueue.js';
import { createId, createBookingReference } from '../src/domain/ids.js';
import { ErrorCodes } from '../src/domain/errors.js';

test('Build 1: whole-integer currency formatting and SOLD_OUT capacity check', () => {
  assert.equal(formatMoney(180000), '₦1,800.00');
  const catalog = new EventCatalog({
    idGenerator: createId,
    refGenerator: createBookingReference,
  });
  const event = catalog.createEvent({
    title: 'Awka Bootcamp',
    city: 'Awka',
    venue: 'E-Library',
    startsAt: '2026-12-06T11:00:00Z',
    tiers: [{ name: 'Standard', priceCents: 180000, capacity: 2 }],
  });
  const [tier] = Array.from(event.tiers.values());
  catalog.bookTickets({
    eventId: event.id,
    tierId: tier.id,
    attendeeName: 'Ada',
    attendeeEmail: 'ada@test.ng',
    quantity: 2,
  });
  assert.throws(
    () =>
      catalog.bookTickets({
        eventId: event.id,
        tierId: tier.id,
        attendeeName: 'Bayo',
        attendeeEmail: 'bayo@test.ng',
        quantity: 1,
      }),
    (err) => err.code === ErrorCodes.SOLD_OUT
  );
});

test('Build 1: FIFO waitlist queue preserves arrival order', () => {
  const q = new WaitlistQueue();
  q.enqueue({ attendeeName: 'First', attendeeEmail: 'first@test.ng' });
  q.enqueue({ attendeeName: 'Second', attendeeEmail: 'second@test.ng' });
  assert.equal(q.dequeue().attendeeName, 'First');
  assert.equal(q.peek().attendeeName, 'Second');
});
