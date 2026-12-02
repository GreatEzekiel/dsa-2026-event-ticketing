import test from 'node:test';
import assert from 'node:assert/strict';
import { EventCatalog, formatMoney } from '../src/domain/inventory.js';
import { WaitlistQueue } from '../src/domain/waitlistQueue.js';
import { createId, createBookingReference } from '../src/domain/ids.js';
import { ErrorCodes } from '../src/domain/errors.js';

test('Build 1: money is stored as whole integers and formatted cleanly', () => {
  assert.equal(formatMoney(1500000), '₦15,000.00');
  assert.throws(() => formatMoney(150.5), (err) => err.code === ErrorCodes.INVALID_AMOUNT);
});

test('Build 1: enforces capacity rules and throws SOLD_OUT when insufficient seats remain', () => {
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

  const b1 = catalog.bookTickets({
    eventId: event.id,
    tierId: tier.id,
    attendeeName: 'Ada',
    attendeeEmail: 'ada@test.ng',
    quantity: 2,
  });
  assert.equal(b1.totalCents, 360000);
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

test('Build 1: FIFO linked-list waitlist preserves strict arrival order', () => {
  const queue = new WaitlistQueue();
  queue.enqueue({ attendeeName: 'First', attendeeEmail: 'first@test.ng' });
  queue.enqueue({ attendeeName: 'Second', attendeeEmail: 'second@test.ng' });
  queue.enqueue({ attendeeName: 'Third', attendeeEmail: 'third@test.ng' });

  assert.equal(queue.size, 3);
  assert.equal(queue.peek().attendeeName, 'First');
  assert.equal(queue.dequeue().attendeeName, 'First');
  assert.equal(queue.dequeue().attendeeName, 'Second');
  assert.equal(queue.size, 1);
});

test('Build 1: cancellation restores seats and surfaces next waitlist person', () => {
  const catalog = new EventCatalog({
    idGenerator: createId,
    refGenerator: createBookingReference,
  });

  const event = catalog.createEvent({
    title: 'Abuja Venture Summit',
    city: 'Abuja',
    venue: 'ICC Abuja',
    startsAt: '2026-12-20T09:00:00Z',
    tiers: [{ name: 'Delegate', priceCents: 500000, capacity: 2 }],
  });
  const [tier] = Array.from(event.tiers.values());

  const booking = catalog.bookTickets({
    eventId: event.id,
    tierId: tier.id,
    attendeeName: 'Ngozi',
    attendeeEmail: 'ngozi@test.ng',
    quantity: 2,
  });

  catalog.joinWaitlist({
    eventId: event.id,
    tierId: tier.id,
    attendeeName: 'Tunde',
    attendeeEmail: 'tunde@test.ng',
    desiredQuantity: 1,
  });

  const found = catalog.findBookingByReference(booking.reference);
  assert.equal(found.attendeeName, 'Ngozi');

  const result = catalog.cancelBooking(booking.reference);
  assert.equal(result.seatsRemaining, 2);
  assert.equal(result.nextInWaitlist.attendeeName, 'Tunde');
});
