import { createSqliteService } from '../server/src/server.js';
import { formatMoney } from '../src/domain/inventory.js';

const { service, db } = await createSqliteService(':memory:');

try {
  console.log('=== EventPulse.ng — Combined Builds 1–5 SQLite Demo ===\n');

  const draft = await service.createEvent({
    title: 'Port Harcourt Energy & Cloud Summit',
    city: 'Port Harcourt',
    venue: 'Aztech Arcum',
    startsAt: '2026-12-22T10:00:00Z',
    published: false,
    tiers: [{ name: 'Pass', priceCents: 400000, capacity: 4 }],
  });
  const pub = await service.publishEvent(draft.id);

  const sorted = await service.searchEvents({ sort: 'priceAsc' });
  console.log('Published events sorted by starting price (Merge Sort):');
  for (const ev of sorted) {
    console.log(` - ${ev.title} (${ev.city}) -> ${formatMoney(ev.tiers[0].priceCents)}`);
  }

  const booking = await service.createBooking({
    eventId: pub.id,
    tierId: pub.tiers[0].id,
    attendeeName: 'Ada Okafor',
    attendeeEmail: 'ada@example.ng',
    quantity: 2,
  });
  console.log(`\nTransactional booking created: ${booking.reference} (${booking.status})`);

  const paid = await service.payBookingMock(booking.reference);
  console.log(`Paid mock card -> ${paid.reference} (${paid.status})`);

  const cancelled = await service.cancelBooking(booking.reference);
  console.log(
    `Cancelled -> ${cancelled.booking.status} | Seats restored in SQLite: ${cancelled.seatsRemaining}`
  );
} finally {
  db.close();
}
