/**
 * Build 4 — In-Memory Repository Implementations + Event Serialization Helper
 */

import { DomainError, ErrorCodes } from '../../../src/domain/errors.js';

export function serializeEvent(event) {
  const tiersArray =
    event.tiers instanceof Map
      ? Array.from(event.tiers.values()).map((tier) => ({
          id: tier.id,
          name: tier.name,
          priceCents: tier.priceCents,
          capacity: tier.capacity,
          seatsRemaining: tier.seatsRemaining,
          waitlistCount:
            typeof tier.waitlistCount === 'number'
              ? tier.waitlistCount
              : tier.waitlist
              ? tier.waitlist.size
              : 0,
        }))
      : Array.isArray(event.tiers)
      ? event.tiers
      : Object.values(event.tiers || {});

  return {
    id: event.id,
    title: event.title,
    city: event.city,
    venue: event.venue,
    startsAt: event.startsAt,
    published: Boolean(event.published),
    tiers: tiersArray,
  };
}

export class InMemoryEventRepository {
  constructor() {
    this.store = new Map();
  }

  async save(event) {
    this.store.set(event.id, event);
    return event;
  }

  async findById(eventId) {
    const event = this.store.get(eventId);
    if (!event) {
      throw new DomainError(ErrorCodes.NOT_FOUND, `Event not found: ${eventId}`, { eventId });
    }
    return event;
  }

  async listAll() {
    return Array.from(this.store.values());
  }
}

export class InMemoryBookingRepository {
  constructor() {
    this.byRef = new Map();
  }

  async save(booking) {
    this.byRef.set(booking.reference, booking);
    return booking;
  }

  async findByReference(reference) {
    const normalized = String(reference || '').trim().toUpperCase();
    const booking = this.byRef.get(normalized);
    if (!booking) {
      throw new DomainError(
        ErrorCodes.NOT_FOUND,
        `Booking not found for reference: ${reference}`,
        { reference }
      );
    }
    return booking;
  }

  async listAll() {
    return Array.from(this.byRef.values());
  }
}
