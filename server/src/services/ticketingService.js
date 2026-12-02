/**
 * Build 4 + Build 5 + Build 6 + Build 7 — Application Service Layer (async/await + Dependency Injection)
 */

import { DomainError, ErrorCodes } from '../../../src/domain/errors.js';
import { TicketTier, formatMoney } from '../../../src/domain/inventory.js';
import { BookingStates, transitionBookingState } from '../../../src/domain/bookingStateMachine.js';
import { searchAndSortEvents } from '../../../src/domain/search.js';
import { serializeEvent } from '../repos/inMemoryRepositories.js';

function escapeCsvValue(value) {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function serializeCsv(rows) {
  return rows.map((row) => row.map(escapeCsvValue).join(',')).join('\r\n') + '\r\n';
}

export function formatNairaForCsv(cents) {
  const whole = Number(cents);
  if (!Number.isInteger(whole)) return '₦0.00';
  return `₦${(whole / 100).toFixed(2)}`;
}

export class TicketingService {
  constructor({
    eventRepo,
    bookingRepo,
    waitlistRepo = null,
    idGenerator,
    refGenerator,
    clock = () => new Date(),
  }) {
    if (!eventRepo || !bookingRepo) {
      throw new Error('TicketingService requires eventRepo and bookingRepo dependencies.');
    }
    this.eventRepo = eventRepo;
    this.bookingRepo = bookingRepo;
    this.waitlistRepo = waitlistRepo;
    this.idGenerator = idGenerator;
    this.refGenerator = refGenerator;
    this.clock = clock;
  }

  async createEvent({ title, city, venue, startsAt, published = false, tiers = [] }) {
    if (!title || !city || !venue || !startsAt) {
      throw new DomainError(
        ErrorCodes.VALIDATION_ERROR,
        'Event requires title, city, venue, and startsAt.'
      );
    }
    if (!Array.isArray(tiers) || tiers.length === 0) {
      throw new DomainError(
        ErrorCodes.VALIDATION_ERROR,
        'Event requires at least one ticket tier.'
      );
    }

    const tierMap = new Map();
    for (const t of tiers) {
      const tier = new TicketTier({
        id: this.idGenerator('tier'),
        name: t.name,
        priceCents: Number(t.priceCents),
        capacity: Number(t.capacity),
      });
      tierMap.set(tier.id, tier);
    }

    const event = {
      id: this.idGenerator('evt'),
      title: String(title).trim(),
      city: String(city).trim(),
      venue: String(venue).trim(),
      startsAt: String(startsAt),
      published: Boolean(published),
      createdAt: this.clock().toISOString(),
      tiers: tierMap,
    };

    const saved = await this.eventRepo.save(event);
    return serializeEvent(saved);
  }

  async publishEvent(eventId) {
    const event = await this.eventRepo.findById(eventId);
    event.published = true;
    const saved = await this.eventRepo.save(event);
    return serializeEvent(saved);
  }

  async searchEvents({
    q = '',
    city = 'ALL',
    maxPriceCents = null,
    onlyAvailable = false,
    sort = 'dateAsc',
    includeUnpublished = false,
  } = {}) {
    const allEvents = await this.eventRepo.listAll();
    const parsedMaxPrice =
      maxPriceCents === null || maxPriceCents === undefined || maxPriceCents === ''
        ? null
        : Number(maxPriceCents);

    const sorted = searchAndSortEvents(
      allEvents,
      {
        query: q,
        city,
        maxPriceCents: parsedMaxPrice,
        onlyAvailable: Boolean(onlyAvailable),
        onlyPublished: !Boolean(includeUnpublished),
      },
      sort
    );

    return sorted.map(serializeEvent);
  }

  async createBooking({ eventId, tierId, attendeeName, attendeeEmail, quantity }) {
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
      throw new DomainError(
        ErrorCodes.INVALID_QTY,
        'Booking quantity must be a positive whole integer.',
        { quantity }
      );
    }
    if (!attendeeName || !attendeeEmail) {
      throw new DomainError(
        ErrorCodes.VALIDATION_ERROR,
        'Attendee name and email are required.'
      );
    }

    const nowIso = this.clock().toISOString();
    const bookingId = this.idGenerator('bkg');
    const reference = this.refGenerator();

    if (typeof this.bookingRepo.createBookingTransactional === 'function') {
      return this.bookingRepo.createBookingTransactional({
        bookingId,
        reference,
        eventId,
        tierId,
        attendeeName: String(attendeeName).trim(),
        attendeeEmail: String(attendeeEmail).trim(),
        quantity: qty,
        nowIso,
      });
    }

    const event = await this.eventRepo.findById(eventId);
    if (!event.published) {
      throw new DomainError(
        ErrorCodes.VALIDATION_ERROR,
        'Cannot book tickets for an unpublished event.'
      );
    }

    const tier = event.tiers.get(tierId);
    if (!tier) {
      throw new DomainError(ErrorCodes.NOT_FOUND, `Ticket tier not found: ${tierId}`, {
        eventId,
        tierId,
      });
    }

    if (tier.seatsRemaining < qty) {
      throw new DomainError(
        ErrorCodes.SOLD_OUT,
        tier.seatsRemaining === 0
          ? `${tier.name} is sold out.`
          : `Only ${tier.seatsRemaining} seat(s) left in ${tier.name}, requested ${qty}.`,
        { eventId, tierId, requested: qty, seatsRemaining: tier.seatsRemaining }
      );
    }

    tier.seatsRemaining -= qty;
    const booking = {
      id: bookingId,
      reference,
      eventId: event.id,
      eventTitle: event.title,
      tierId: tier.id,
      tierName: tier.name,
      attendeeName: String(attendeeName).trim(),
      attendeeEmail: String(attendeeEmail).trim(),
      quantity: qty,
      unitPriceCents: tier.priceCents,
      totalCents: tier.priceCents * qty,
      status: BookingStates.PENDING,
      payment: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await this.eventRepo.save(event);
    await this.bookingRepo.save(booking);
    return booking;
  }

  async getBooking(reference) {
    const normalized = String(reference || '').trim().toUpperCase();
    if (!normalized) {
      throw new DomainError(
        ErrorCodes.NOT_FOUND,
        'Booking reference is required.',
        { reference }
      );
    }
    const booking = await this.bookingRepo.findByReference(normalized);
    if (!booking) {
      throw new DomainError(
        ErrorCodes.NOT_FOUND,
        `Booking not found for reference: ${normalized}`,
        { reference: normalized }
      );
    }
    return booking;
  }

  async getBookingReceipt(reference) {
    const booking = await this.getBooking(reference);
    let event = null;
    try {
      event = await this.eventRepo.findById(booking.eventId);
    } catch (err) {
      if (err.code !== ErrorCodes.NOT_FOUND) throw err;
    }

    const unitPriceCents = Number(booking.unitPriceCents);
    const totalCents = Number(booking.totalCents);
    return {
      reference: booking.reference,
      eventTitle: booking.eventTitle || event?.title || '',
      city: event?.city || '',
      venue: event?.venue || '',
      startsAt: event?.startsAt || '',
      tierName: booking.tierName || '',
      attendeeName: booking.attendeeName,
      attendeeEmail: booking.attendeeEmail,
      quantity: Number(booking.quantity),
      unitPriceCents,
      totalCents,
      unitPriceDisplay: formatMoney(unitPriceCents),
      totalDisplay: formatMoney(totalCents),
      status: booking.status,
      createdAt: booking.createdAt,
      confirmedAt: booking.confirmedAt || null,
      checkedInAt: booking.checkedInAt || null,
      cancelledAt: booking.cancelledAt || null,
      refundedAt: booking.refundedAt || null,
      expiredAt: booking.expiredAt || null,
    };
  }

  async listBookings() {
    if (typeof this.bookingRepo.listAll === 'function') {
      return this.bookingRepo.listAll();
    }
    return [];
  }

  async searchBookings({ q = '', status = 'ALL' } = {}) {
    if (typeof this.bookingRepo.searchBookings === 'function') {
      return this.bookingRepo.searchBookings({ q, status });
    }
    const keyword = String(q || '').trim().toLowerCase();
    const normalizedStatus = String(status || 'ALL').trim().toUpperCase();
    const all = await this.listBookings();
    return all.filter((booking) => {
      const statusMatches =
        normalizedStatus === 'ALL' || booking.status === normalizedStatus;
      if (!statusMatches) return false;
      if (!keyword) return true;
      return [
        booking.reference,
        booking.attendeeName,
        booking.attendeeEmail,
        booking.eventTitle,
        booking.tierName,
      ].some((value) => String(value || '').toLowerCase().includes(keyword));
    });
  }

  async expirePendingBookings({ olderThanMinutes = 15 } = {}) {
    const minutes = Number(olderThanMinutes);
    if (!Number.isInteger(minutes) || minutes < 0) {
      throw new DomainError(
        ErrorCodes.VALIDATION_ERROR,
        'Hold expiration minutes must be a non-negative whole integer.'
      );
    }
    const now = this.clock();
    const cutoff = new Date(now.getTime() - minutes * 60_000).toISOString();
    const nowIso = now.toISOString();

    if (
      typeof this.bookingRepo.expirePendingBookingsTransactional === 'function'
    ) {
      return this.bookingRepo.expirePendingBookingsTransactional({
        cutoffIso: cutoff,
        nowIso,
      });
    }

    const bookings = await this.bookingRepo.listAll();
    const expiredBookings = [];
    let seatsRestored = 0;
    for (const booking of bookings) {
      if (
        booking.status === BookingStates.PENDING &&
        new Date(booking.createdAt).getTime() <= new Date(cutoff).getTime()
      ) {
        transitionBookingState(booking, BookingStates.EXPIRED, nowIso);
        const event = await this.eventRepo.findById(booking.eventId);
        const tier = event.tiers.get(booking.tierId);
        if (tier) {
          const restored = Math.min(
            booking.quantity,
            Math.max(0, tier.capacity - tier.seatsRemaining)
          );
          if (restored > 0) {
            tier.seatsRemaining = Math.min(
              tier.capacity,
              tier.seatsRemaining + restored
            );
            seatsRestored += restored;
          }
          await this.eventRepo.save(event);
        }
        expiredBookings.push(await this.bookingRepo.save(booking));
      }
    }
    return {
      expiredCount: expiredBookings.length,
      expiredBookings,
      seatsRestored,
    };
  }

  async updateTicketTier(eventId, tierId, { name, priceCents, capacity } = {}) {
    if (
      typeof this.eventRepo.updateTicketTierTransactional === 'function'
    ) {
      return this.eventRepo.updateTicketTierTransactional(
        eventId,
        tierId,
        { name, priceCents, capacity }
      );
    }

    const event = await this.eventRepo.findById(eventId);
    const tier = event.tiers.get(tierId);
    if (!tier) {
      throw new DomainError(
        ErrorCodes.NOT_FOUND,
        `Ticket tier not found: ${tierId}`,
        { eventId, tierId }
      );
    }

    const oldCapacity = Number(tier.capacity);
    const oldRemaining = Number(tier.seatsRemaining);
    const soldSeats = oldCapacity - oldRemaining;
    const newCapacity =
      capacity === undefined ? oldCapacity : Number(capacity);
    if (!Number.isInteger(newCapacity) || newCapacity <= 0) {
      throw new DomainError(
        ErrorCodes.VALIDATION_ERROR,
        'Ticket tier capacity must be a positive whole integer.'
      );
    }
    if (newCapacity < soldSeats) {
      throw new DomainError(
        ErrorCodes.VALIDATION_ERROR,
        `Capacity cannot be below ${soldSeats} already-sold seat(s).`,
        { soldSeats, capacity: newCapacity }
      );
    }

    const newPrice =
      priceCents === undefined ? Number(tier.priceCents) : Number(priceCents);
    if (!Number.isInteger(newPrice) || newPrice < 0) {
      throw new DomainError(
        ErrorCodes.VALIDATION_ERROR,
        'Ticket tier price must be a whole-integer kobo/cents value of zero or more.'
      );
    }

    const newName =
      name === undefined ? tier.name : String(name).trim();
    if (!newName) {
      throw new DomainError(
        ErrorCodes.VALIDATION_ERROR,
        'Ticket tier name cannot be empty.'
      );
    }

    tier.name = newName;
    tier.priceCents = newPrice;
    tier.capacity = newCapacity;
    tier.seatsRemaining = newCapacity - soldSeats;
    return serializeEvent(await this.eventRepo.save(event));
  }

  async payBookingMock(reference, { method = 'MOCK_CARD', cardLast4 = '4242' } = {}) {
    const booking = await this.bookingRepo.findByReference(reference);
    if (booking.status !== BookingStates.PENDING) {
      throw new DomainError(
        ErrorCodes.INVALID_TRANSITION,
        `Cannot pay booking in ${booking.status} state; expected ${BookingStates.PENDING}.`,
        { reference: booking.reference, currentStatus: booking.status }
      );
    }

    const nowIso = this.clock().toISOString();
    booking.status = BookingStates.CONFIRMED;
    booking.confirmedAt = nowIso;
    booking.updatedAt = nowIso;
    booking.payment = {
      provider: 'MOCK_GATEWAY',
      method,
      cardLast4: String(cardLast4).slice(-4),
      amountCents: booking.totalCents,
      paidAt: nowIso,
    };

    return this.bookingRepo.save(booking);
  }

  /**
   * Build 6 — Checks in a CONFIRMED booking (CONFIRMED -> CHECKED_IN).
   */
  async checkInBooking(reference) {
    const booking = await this.bookingRepo.findByReference(reference);
    const nowIso = this.clock().toISOString();
    transitionBookingState(booking, BookingStates.CHECKED_IN, nowIso);
    return this.bookingRepo.save(booking);
  }

  async cancelBooking(reference) {
    const nowIso = this.clock().toISOString();
    if (typeof this.bookingRepo.cancelBookingTransactional === 'function') {
      return this.bookingRepo.cancelBookingTransactional(reference, nowIso);
    }

    const booking = await this.bookingRepo.findByReference(reference);
    if (booking.status === BookingStates.CANCELLED) {
      throw new DomainError(
        ErrorCodes.ALREADY_CANCELLED,
        `Booking ${reference} is already cancelled.`
      );
    }
    if (
      booking.status !== BookingStates.PENDING &&
      booking.status !== BookingStates.CONFIRMED
    ) {
      throw new DomainError(
        ErrorCodes.INVALID_TRANSITION,
        `Cannot cancel booking in ${booking.status} state.`
      );
    }

    const event = await this.eventRepo.findById(booking.eventId);
    const tier = event.tiers.get(booking.tierId);
    if (tier) {
      tier.seatsRemaining += booking.quantity;
    }

    booking.status = BookingStates.CANCELLED;
    booking.cancelledAt = nowIso;
    booking.updatedAt = nowIso;

    await this.eventRepo.save(event);
    await this.bookingRepo.save(booking);

    return {
      booking,
      seatsRemaining: tier ? tier.seatsRemaining : null,
    };
  }

  async refundBooking(reference, { reason = 'Organizer refund' } = {}) {
    const booking = await this.bookingRepo.findByReference(reference);
    const nowIso = this.clock().toISOString();
    transitionBookingState(booking, BookingStates.REFUNDED, nowIso);
    const refundReason = String(reason || '').trim() || 'Organizer refund';
    booking.refund = {
      reason: refundReason,
      amountCents: booking.totalCents,
      refundedAt: nowIso,
    };
    return this.bookingRepo.save(booking);
  }

  /**
   * Build 6 — Join FIFO waitlist in SQLite.
   */
  async joinWaitlist({ eventId, tierId, attendeeName, attendeeEmail, desiredQuantity = 1 }) {
    const qty = Number(desiredQuantity);
    if (!Number.isInteger(qty) || qty <= 0) {
      throw new DomainError(ErrorCodes.INVALID_QTY, 'Desired quantity must be at least 1.');
    }
    if (!attendeeName || !attendeeEmail) {
      throw new DomainError(
        ErrorCodes.VALIDATION_ERROR,
        'Attendee name and email are required for waitlist.'
      );
    }
    if (!this.waitlistRepo) {
      throw new DomainError(
        ErrorCodes.VALIDATION_ERROR,
        'Waitlist repository is not configured on TicketingService.'
      );
    }

    return this.waitlistRepo.enqueueWaitlist({
      id: this.idGenerator('wl'),
      eventId,
      tierId,
      attendeeName: String(attendeeName).trim(),
      attendeeEmail: String(attendeeEmail).trim(),
      desiredQuantity: qty,
      joinedAt: this.clock().toISOString(),
    });
  }

  async listWaitlist(eventId, tierId) {
    if (!this.waitlistRepo) return [];
    return this.waitlistRepo.listWaitlist(eventId, tierId);
  }

  async cancelWaitlistEntry(eventId, tierId, entryId) {
    if (
      this.waitlistRepo &&
      typeof this.waitlistRepo.cancelWaitlistEntry === 'function'
    ) {
      return this.waitlistRepo.cancelWaitlistEntry(
        eventId,
        tierId,
        entryId,
        this.clock().toISOString()
      );
    }
    throw new DomainError(
      ErrorCodes.VALIDATION_ERROR,
      'Waitlist cancellation requires a waitlist repository.'
    );
  }

  /**
   * Build 6 — Release seats into a tier (optionally auto-promoting next waiting attendee).
   */
  async releaseSeats(eventId, tierId, seatsToRelease, { autoPromote = false } = {}) {
    const seats = Number(seatsToRelease);
    if (!Number.isInteger(seats) || seats <= 0) {
      throw new DomainError(
        ErrorCodes.INVALID_QTY,
        'Seats to release must be a positive whole integer.'
      );
    }
    if (!this.waitlistRepo || typeof this.waitlistRepo.releaseSeatsTransactional !== 'function') {
      throw new DomainError(
        ErrorCodes.VALIDATION_ERROR,
        'Seat release requires a transactional waitlist repository.'
      );
    }

    const released = await this.waitlistRepo.releaseSeatsTransactional(eventId, tierId, seats);
    if (!autoPromote) {
      return { ...released, promoted: null };
    }

    try {
      const promoted = await this.promoteNextFromWaitlist(eventId, tierId);
      return {
        ...released,
        seatsRemaining: promoted.seatsRemaining,
        promoted,
      };
    } catch (err) {
      if (err.code === ErrorCodes.NOT_FOUND || err.code === ErrorCodes.NO_SEATS_AVAILABLE) {
        return { ...released, promoted: null };
      }
      throw err;
    }
  }

  /**
   * Build 6 — Promote the earliest WAITING entry in FIFO order into a PENDING booking.
   */
  async promoteNextFromWaitlist(eventId, tierId) {
    if (
      !this.waitlistRepo ||
      typeof this.waitlistRepo.promoteNextFromWaitlistTransactional !== 'function'
    ) {
      throw new DomainError(
        ErrorCodes.VALIDATION_ERROR,
        'Waitlist promotion requires a transactional waitlist repository.'
      );
    }

    return this.waitlistRepo.promoteNextFromWaitlistTransactional({
      eventId,
      tierId,
      bookingIdGenerator: this.idGenerator,
      refGenerator: this.refGenerator,
      nowIso: this.clock().toISOString(),
    });
  }

  async exportBookingsCsv({ q = '', status = 'ALL' } = {}) {
    const bookings = await this.searchBookings({ q, status });
    const rows = [
      [
        'Reference',
        'Attendee Name',
        'Attendee Email',
        'Event',
        'Tier',
        'Quantity',
        'Unit Price Cents',
        'Unit Price Naira',
        'Total Cents',
        'Total Naira',
        'Status',
        'Created At',
        'Updated At',
        'Expired At',
      ],
      ...bookings.map((booking) => [
        booking.reference,
        booking.attendeeName,
        booking.attendeeEmail,
        booking.eventTitle,
        booking.tierName,
        booking.quantity,
        booking.unitPriceCents,
        formatNairaForCsv(booking.unitPriceCents),
        booking.totalCents,
        formatNairaForCsv(booking.totalCents),
        booking.status,
        booking.createdAt,
        booking.updatedAt,
        booking.expiredAt || '',
      ]),
    ];
    return serializeCsv(rows);
  }

  async exportSummaryCsv() {
    const summary = await this.getSummary();
    const rows = [
      [
        'Metric',
        'Kobo/Cents',
        'Formatted Naira',
      ],
      ['Gross Paid', summary.grossPaidCents, formatNairaForCsv(summary.grossPaidCents)],
      ['Refunded', summary.refundedCents, formatNairaForCsv(summary.refundedCents)],
      ['Net Retained', summary.netRetainedCents, formatNairaForCsv(summary.netRetainedCents)],
      ['Total Capacity', summary.totalCapacity, ''],
      ['Total Seats Remaining', summary.totalSeatsRemaining, ''],
      ['Total Waitlist Waiting', summary.totalWaitlistWaiting, ''],
      ['Checked In Bookings', summary.checkedInBookingsCount, ''],
      ['Bookings Count', summary.bookingsCount, ''],
      ['Events Count', summary.eventsCount, ''],
    ];
    return serializeCsv(rows);
  }

  async getSummary() {
    if (typeof this.bookingRepo.getSummary === 'function') {
      return this.bookingRepo.getSummary();
    }

    const [events, bookings] = await Promise.all([
      this.eventRepo.listAll(),
      this.bookingRepo.listAll(),
    ]);
    let grossPaidCents = 0;
    let refundedCents = 0;
    let totalCapacity = 0;
    let totalSeatsRemaining = 0;
    let checkedInBookingsCount = 0;

    for (const event of events) {
      const tiers =
        event.tiers instanceof Map
          ? Array.from(event.tiers.values())
          : Array.isArray(event.tiers)
          ? event.tiers
          : Object.values(event.tiers || {});
      for (const tier of tiers) {
        totalCapacity += Number(tier.capacity || 0);
        totalSeatsRemaining += Number(tier.seatsRemaining || 0);
      }
    }

    for (const booking of bookings) {
      if (
        booking.status === BookingStates.CONFIRMED ||
        booking.status === BookingStates.CHECKED_IN ||
        booking.status === BookingStates.REFUNDED
      ) {
        grossPaidCents += Number(booking.totalCents || 0);
      }
      if (booking.status === BookingStates.REFUNDED) {
        refundedCents += Number(booking.totalCents || 0);
      }
      if (booking.status === BookingStates.CHECKED_IN) {
        checkedInBookingsCount += 1;
      }
    }

    let totalWaitlistWaiting = 0;
    if (this.waitlistRepo && typeof this.waitlistRepo.listWaitlist === 'function') {
      for (const event of events) {
        const tiers =
          event.tiers instanceof Map
            ? Array.from(event.tiers.values())
            : Array.isArray(event.tiers)
            ? event.tiers
            : Object.values(event.tiers || {});
        for (const tier of tiers) {
          const entries = await this.waitlistRepo.listWaitlist(event.id, tier.id);
          totalWaitlistWaiting += entries.length;
        }
      }
    }

    return {
      grossPaidCents,
      refundedCents,
      netRetainedCents: grossPaidCents - refundedCents,
      totalCapacity,
      totalSeatsRemaining,
      totalWaitlistWaiting,
      checkedInBookingsCount,
      bookingsCount: bookings.length,
      eventsCount: events.length,
    };
  }
}
