import { EventCatalog, formatMoney } from '../src/domain/inventory.js';
import { createId, createBookingReference } from '../src/domain/ids.js';
import { searchAndSortEvents } from '../src/domain/search.js';

const catalog = new EventCatalog({
  idGenerator: createId,
  refGenerator: createBookingReference,
});

const e1 = catalog.createEvent({
  title: 'Lagos Waterfront Jazz & Tech Mixer',
  city: 'Lagos',
  venue: 'Victoria Island Harbour Deck',
  startsAt: '2026-12-18T18:00:00Z',
  tiers: [{ name: 'VIP Front Row', priceCents: 1500000, capacity: 3 }],
});

const e2 = catalog.createEvent({
  title: 'Awka Innovation & SME Bootcamp',
  city: 'Awka',
  venue: 'Prof. Kenneth Dike E-Library Auditorium',
  startsAt: '2026-12-06T11:00:00Z',
  tiers: [{ name: 'Bootcamp', priceCents: 180000, capacity: 40 }],
});

const e3 = catalog.createEvent({
  title: 'Abuja Policy & Fintech Forum',
  city: 'Abuja',
  venue: 'Transcorp Hilton Congress Hall',
  startsAt: '2026-12-12T09:00:00Z',
  tiers: [{ name: 'Standard Pass', priceCents: 750000, capacity: 25 }],
});

console.log('=== EventPulse.ng — Combined Build 1 + Build 2 Demo ===\n');

const sorted = searchAndSortEvents(catalog.listEvents(), { onlyAvailable: true }, 'priceAsc');
console.log('Available events sorted by price (Merge Sort):');
for (const ev of sorted) {
  const [firstTier] = Array.from(ev.tiers.values());
  console.log(` - ${ev.title} (${ev.city}) -> ${formatMoney(firstTier.priceCents)}`);
}

const [vipTier] = Array.from(e1.tiers.values());
const adaBooking = catalog.bookTickets({
  eventId: e1.id,
  tierId: vipTier.id,
  attendeeName: 'Ada Okafor',
  attendeeEmail: 'ada@example.ng',
  quantity: 2,
});
console.log(`\nAda booked 2/3 VIP seats -> Ref: ${adaBooking.reference}, Seats left: ${vipTier.seatsRemaining}`);

try {
  catalog.bookTickets({
    eventId: e1.id,
    tierId: vipTier.id,
    attendeeName: 'Bayo Adeyemi',
    attendeeEmail: 'bayo@example.ng',
    quantity: 2,
  });
} catch (err) {
  console.log(`Bayo refused (${err.code}): ${err.message}`);
}

catalog.bookTickets({
  eventId: e1.id,
  tierId: vipTier.id,
  attendeeName: 'Chinedu Eze',
  attendeeEmail: 'chinedu@example.ng',
  quantity: 1,
});

catalog.joinWaitlist({
  eventId: e1.id,
  tierId: vipTier.id,
  attendeeName: 'Bayo Adeyemi',
  attendeeEmail: 'bayo@example.ng',
  desiredQuantity: 2,
});
catalog.joinWaitlist({
  eventId: e1.id,
  tierId: vipTier.id,
  attendeeName: 'Zainab Bello',
  attendeeEmail: 'zainab@example.ng',
  desiredQuantity: 1,
});

const cancelled = catalog.cancelBooking(adaBooking.reference);
console.log(
  `Ada cancelled -> Seats left: ${cancelled.seatsRemaining} | Next in FIFO waitlist: ${cancelled.nextInWaitlist.attendeeName}`
);
