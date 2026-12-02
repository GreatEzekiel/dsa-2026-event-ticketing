/**
 * Build 1 — Terminal Domain Core Demonstration
 * Run with: npm run demo
 */

import { EventCatalog, formatMoney } from '../src/domain/inventory.js';
import { createId, createBookingReference } from '../src/domain/ids.js';

const catalog = new EventCatalog({
  idGenerator: createId,
  refGenerator: createBookingReference,
});

console.log('=== EventPulse.ng — Build 1 Domain Core Demo ===\n');

// 1. Create event with limited 3-seat VIP tier (₦15,000.00 = 1,500,000 kobo)
const event = catalog.createEvent({
  title: 'Lagos Waterfront Jazz & Tech Mixer',
  city: 'Lagos',
  venue: 'Victoria Island Harbour Deck',
  startsAt: '2026-12-18T18:00:00Z',
  tiers: [{ name: 'VIP Front Row', priceCents: 1500000, capacity: 3 }],
});

const [vipTier] = Array.from(event.tiers.values());
console.log(`Created Event: "${event.title}"`);
console.log(
  `Tier: ${vipTier.name} | Price: ${formatMoney(vipTier.priceCents)} | Capacity: ${vipTier.capacity}\n`
);

// 2. Ada books 2 of 3 seats
const adaBooking = catalog.bookTickets({
  eventId: event.id,
  tierId: vipTier.id,
  attendeeName: 'Ada Okafor',
  attendeeEmail: 'ada@example.ng',
  quantity: 2,
});
console.log(
  `[1] Ada booked ${adaBooking.quantity} seats -> Ref: ${adaBooking.reference} | Total: ${formatMoney(
    adaBooking.totalCents
  )} | Seats left: ${vipTier.seatsRemaining}`
);

// 3. Bayo tries to book 2 seats when only 1 is left -> SOLD_OUT error
try {
  catalog.bookTickets({
    eventId: event.id,
    tierId: vipTier.id,
    attendeeName: 'Bayo Adeyemi',
    attendeeEmail: 'bayo@example.ng',
    quantity: 2,
  });
} catch (err) {
  console.log(`[2] Bayo refused (${err.code}): ${err.message}`);
}

// 4. Chinedu books the last 1 seat -> Event sells out
const chineduBooking = catalog.bookTickets({
  eventId: event.id,
  tierId: vipTier.id,
  attendeeName: 'Chinedu Eze',
  attendeeEmail: 'chinedu@example.ng',
  quantity: 1,
});
console.log(
  `[3] Chinedu booked ${chineduBooking.quantity} seat -> Ref: ${chineduBooking.reference} | Seats left: ${vipTier.seatsRemaining} (Sold Out: ${vipTier.isSoldOut})`
);

// 5. Two people join the FIFO waitlist
const w1 = catalog.joinWaitlist({
  eventId: event.id,
  tierId: vipTier.id,
  attendeeName: 'Bayo Adeyemi',
  attendeeEmail: 'bayo@example.ng',
  desiredQuantity: 2,
});
const w2 = catalog.joinWaitlist({
  eventId: event.id,
  tierId: vipTier.id,
  attendeeName: 'Zainab Bello',
  attendeeEmail: 'zainab@example.ng',
  desiredQuantity: 1,
});
console.log(
  `[4] Waitlist joined -> #${w1.position}: ${w1.entry.attendeeName}, #${w2.position}: ${w2.entry.attendeeName}`
);

// 6. Fast O(1) Map lookup by booking reference
const lookedUp = catalog.findBookingByReference(adaBooking.reference);
console.log(
  `[5] Lookup by reference (${lookedUp.reference}) -> Attendee: ${lookedUp.attendeeName}, Status: ${lookedUp.status}`
);

// 7. Ada cancels her booking -> seats free up and FIFO waitlist shows who is next
const cancelResult = catalog.cancelBooking(adaBooking.reference);
console.log(
  `[6] Ada cancelled (${cancelResult.booking.reference}) -> Seats left now: ${cancelResult.seatsRemaining}`
);
console.log(
  `[7] Next person in FIFO waitlist: ${cancelResult.nextInWaitlist.attendeeName} (${cancelResult.nextInWaitlist.attendeeEmail}) wanting ${cancelResult.nextInWaitlist.desiredQuantity} seat(s)`
);
