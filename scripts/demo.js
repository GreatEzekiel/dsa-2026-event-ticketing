import { createSeededService } from '../server/src/server.js';
import { formatMoney } from '../src/domain/inventory.js';

const service = await createSeededService();

console.log('=== EventPulse.ng — Combined Builds 1–4 REST Service Demo ===\n');

const created = await service.createEvent({
  title: 'Port Harcourt Energy & Cloud Summit',
  city: 'Port Harcourt',
  venue: 'Aztech Arcum',
  startsAt: '2026-12-22T10:00:00Z',
  published: false,
  tiers: [{ name: 'Pass', priceCents: 400000, capacity: 5 }],
});
console.log(`Created draft event: ${created.title} (published=${created.published})`);

const published = await service.publishEvent(created.id);
console.log(`Published event: ${published.title} (published=${published.published})`);

const sortedEvents = await service.searchEvents({ sort: 'priceAsc' });
console.log('\nPublished events sorted by starting price:');
for (const ev of sortedEvents) {
  console.log(` - ${ev.title} (${ev.city}) -> ${formatMoney(ev.tiers[0].priceCents)}`);
}

const tierId = published.tiers[0].id;
const booking = await service.createBooking({
  eventId: published.id,
  tierId,
  attendeeName: 'Ada Okafor',
  attendeeEmail: 'ada@example.ng',
  quantity: 2,
});
console.log(`\nBooked 2 seats -> Ref: ${booking.reference} | Status: ${booking.status}`);

const paid = await service.payBookingMock(booking.reference, { cardLast4: '4242' });
console.log(`Paid mock card -> Ref: ${paid.reference} | Status: ${paid.status}`);

const cancelled = await service.cancelBooking(booking.reference);
console.log(
  `Cancelled -> Status: ${cancelled.booking.status} | Seats restored in tier: ${cancelled.seatsRemaining}`
);
