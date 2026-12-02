import { DomainError, ErrorCodes } from './errors.js';
import { WaitlistQueue } from './waitlistQueue.js';
import { BookingStates, transitionBookingState } from './bookingStateMachine.js';

export function formatMoney(amountInSmallestUnit, currencySymbol = '₦') {
  if (!Number.isInteger(amountInSmallestUnit)) {
    throw new DomainError(
      ErrorCodes.INVALID_AMOUNT,
      'Money must be a whole integer in the smallest unit (kobo/cents).'
    );
  }
  const major = (amountInSmallestUnit / 100).toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${currencySymbol}${major}`;
}

export class TicketTier {
  constructor({ id, name, priceCents, capacity, seatsRemaining }) {
    if (!Number.isInteger(priceCents) || priceCents < 0) {
      throw new DomainError(
        ErrorCodes.INVALID_AMOUNT,
        `Tier price must be a non-negative integer in kobo/cents. Received: ${priceCents}`
      );
    }
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new DomainError(
        ErrorCodes.INVALID_QTY,
        `Tier capacity must be a positive integer. Received: ${capacity}`
      );
    }

    this.id = id;
    this.name = name;
    this.priceCents = priceCents;
    this.capacity = capacity;
    this.seatsRemaining =
      typeof seatsRemaining === 'number' && Number.isInteger(seatsRemaining)
        ? seatsRemaining
        : capacity;
    this.waitlist = new WaitlistQueue();
  }

  get isSoldOut() {
    return this.seatsRemaining === 0;
  }
}

export class EventCatalog {
  constructor({ idGenerator, refGenerator }) {
    this.idGenerator = idGenerator;
    this.refGenerator = refGenerator;
    this.events = new Map();
    this.bookingsByRef = new Map();
  }

  createEvent({ title, city, venue, startsAt, published = true, tiers = [] }) {
    const eventId = this.idGenerator('evt');
    const tierMap = new Map();

    for (const t of tiers) {
      const tier = new TicketTier({
        id: t.id || this.idGenerator('tier'),
        name: t.name,
        priceCents: t.priceCents,
        capacity: t.capacity,
        seatsRemaining: t.seatsRemaining,
      });
      tierMap.set(tier.id, tier);
    }

    const event = {
      id: eventId,
      title,
      city,
      venue,
      startsAt,
      published: Boolean(published),
      tiers: tierMap,
    };

    this.events.set(eventId, event);
    return event;
  }

  listEvents() {
    return Array.from(this.events.values());
  }

  getEvent(eventId) {
    const event = this.events.get(eventId);
    if (!event) {
      throw new DomainError(ErrorCodes.NOT_FOUND, `Event not found: ${eventId}`);
    }
    return event;
  }

  getTier(eventId, tierId) {
    const event = this.getEvent(eventId);
    const tier = event.tiers.get(tierId);
    if (!tier) {
      throw new DomainError(ErrorCodes.NOT_FOUND, `Ticket tier not found: ${tierId}`);
    }
    return tier;
  }

  bookTickets({
    eventId,
    tierId,
    attendeeName,
    attendeeEmail,
    quantity,
    initialStatus = BookingStates.CONFIRMED,
  }) {
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new DomainError(
        ErrorCodes.INVALID_QTY,
        'Booking quantity must be a positive whole number.',
        { quantity }
      );
    }

    const event = this.getEvent(eventId);
    const tier = this.getTier(eventId, tierId);

    if (tier.seatsRemaining < quantity) {
      throw new DomainError(
        ErrorCodes.SOLD_OUT,
        tier.seatsRemaining === 0
          ? `${tier.name} is completely sold out.`
          : `Only ${tier.seatsRemaining} seat(s) left in ${tier.name}, but ${quantity} requested.`,
        {
          eventId,
          tierId,
          requested: quantity,
          seatsRemaining: tier.seatsRemaining,
        }
      );
    }

    tier.seatsRemaining -= quantity;
    const nowIso = new Date().toISOString();

    const booking = {
      id: this.idGenerator('bkg'),
      reference: this.refGenerator(),
      eventId: event.id,
      eventTitle: event.title,
      tierId: tier.id,
      tierName: tier.name,
      attendeeName,
      attendeeEmail,
      quantity,
      unitPriceCents: tier.priceCents,
      totalCents: tier.priceCents * quantity,
      status: initialStatus,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    this.bookingsByRef.set(booking.reference, booking);
    return booking;
  }

  transitionBooking(reference, nextState) {
    const booking = this.findBookingByReference(reference);
    const previousStatus = booking.status;

    if (
      (previousStatus === BookingStates.PENDING || previousStatus === BookingStates.CONFIRMED) &&
      (nextState === BookingStates.CANCELLED || nextState === BookingStates.EXPIRED)
    ) {
      const tier = this.getTier(booking.eventId, booking.tierId);
      tier.seatsRemaining += booking.quantity;
    }

    transitionBookingState(booking, nextState);
    return booking;
  }

  findBookingByReference(reference) {
    const booking = this.bookingsByRef.get(reference);
    if (!booking) {
      throw new DomainError(
        ErrorCodes.NOT_FOUND,
        `No booking found with reference: ${reference}`,
        { reference }
      );
    }
    return booking;
  }

  joinWaitlist({ eventId, tierId, attendeeName, attendeeEmail, desiredQuantity = 1 }) {
    if (!Number.isInteger(desiredQuantity) || desiredQuantity <= 0) {
      throw new DomainError(ErrorCodes.INVALID_QTY, 'Desired quantity must be at least 1.');
    }

    const tier = this.getTier(eventId, tierId);

    if (tier.waitlist.hasAttendee(attendeeEmail)) {
      throw new DomainError(
        ErrorCodes.DUPLICATE_WAITLIST,
        `${attendeeEmail} is already on the waitlist for ${tier.name}.`
      );
    }

    const entry = {
      id: this.idGenerator('wl'),
      eventId,
      tierId,
      attendeeName,
      attendeeEmail,
      desiredQuantity,
      joinedAt: new Date().toISOString(),
    };

    tier.waitlist.enqueue(entry);
    return {
      entry,
      position: tier.waitlist.size,
    };
  }

  cancelBooking(reference) {
    const booking = this.findBookingByReference(reference);

    if (booking.status === BookingStates.CANCELLED) {
      throw new DomainError(
        ErrorCodes.ALREADY_CANCELLED,
        `Booking ${reference} has already been cancelled.`
      );
    }

    const tier = this.getTier(booking.eventId, booking.tierId);
    transitionBookingState(booking, BookingStates.CANCELLED);
    tier.seatsRemaining += booking.quantity;

    const nextInWaitlist = tier.waitlist.peek();

    return {
      booking,
      seatsRemaining: tier.seatsRemaining,
      nextInWaitlist,
    };
  }
}
