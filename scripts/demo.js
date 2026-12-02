import { createSqliteService } from '../server/src/server.js';
import { formatMoney } from '../src/domain/inventory.js';

const { service, db } = await createSqliteService(':memory:');

try {
  console.log('=== EventPulse.ng — Combined Builds 1–6 SQLite Demo ===\n');

  const draft = await service.createEvent({
    title: 'Port Harcourt Energy & Cloud Summit',
    city: 'Port Harcourt',
    venue: 'Aztech Arcum',
    startsAt: '2026-12-22T10:00:00Z',
    published: false,
    tiers: [{ name: 'Pass', priceCents: 400000, capacity: 2 }],
  });
  const pub = await service.publishEvent(draft.id);
  const tierId = pub.tiers[0].id;

  const sorted = await service.searchEvents({ sort: 'priceAsc' });
  console.log('Published events sorted by starting price (Merge Sort):');
  for (const ev of sorted) {
    console.log(` - ${ev.title} (${ev.city}) -> ${formatMoney(ev.tiers[0].priceCents)}`);
  }

  const booking = await service.createBooking({
    eventId: pub.id,
    tierId,
    attendeeName: 'Ada Okafor',
    attendeeEmail: 'ada@example.ng',
    quantity: 2,
  });
  console.log(`\nBooked all 2 seats -> ${booking.reference} (${booking.status})`);

  await service.joinWaitlist({
    eventId: pub.id,
    tierId,
    attendeeName: 'Bayo Adeyemi',
    attendeeEmail: 'bayo@example.ng',
    desiredQuantity: 1,
  });
  console.log('Bayo joined SQLite FIFO waitlist');

  const paid = await service.payBookingMock(booking.reference);
  const checkedIn = await service.checkInBooking(booking.reference);
  console.log(`Paid -> ${paid.status} | Checked in -> ${checkedIn.status}`);

  const released = await service.releaseSeats(pub.id, tierId, 1, { autoPromote: true });
  console.log(
    `Released 1 seat with autoPromote -> Promoted ${released.promoted?.promotedEntry?.attendeeName} to booking ${released.promoted?.booking?.reference}`
  );
} finally {
  db.close();
}
