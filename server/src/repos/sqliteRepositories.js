/**
 * Build 5 — SQLite Repository Implementations & Atomic Transactions
 */

import { DomainError, ErrorCodes } from '../../../src/domain/errors.js';
import { BookingStates } from '../../../src/domain/bookingStateMachine.js';

function hydrateEventRows(db, eventRows) {
  if (eventRows.length === 0) return [];

  const tierStmt = db.prepare(`
    SELECT id, event_id, name, price_cents, capacity, seats_remaining
    FROM ticket_tiers
    WHERE event_id = ?
  `);

  const waitlistCountStmt = db.prepare(`
    SELECT COUNT(*) AS cnt
    FROM waitlist_entries
    WHERE tier_id = ?
  `);

  return eventRows.map((row) => {
    const tierRows = tierStmt.all(row.id);
    const tierMap = new Map();
    for (const t of tierRows) {
      const wl = waitlistCountStmt.get(t.id);
      tierMap.set(t.id, {
        id: t.id,
        name: t.name,
        priceCents: Number(t.price_cents),
        capacity: Number(t.capacity),
        seatsRemaining: Number(t.seats_remaining),
        waitlistCount: Number(wl?.cnt || 0),
      });
    }

    return {
      id: row.id,
      title: row.title,
      city: row.city,
      venue: row.venue,
      startsAt: row.starts_at,
      published: Boolean(row.published),
      createdAt: row.created_at,
      tiers: tierMap,
    };
  });
}

function hydrateBookingRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    reference: row.reference,
    eventId: row.event_id,
    eventTitle: row.event_title,
    tierId: row.tier_id,
    tierName: row.tier_name,
    attendeeName: row.attendee_name,
    attendeeEmail: row.attendee_email,
    quantity: Number(row.quantity),
    unitPriceCents: Number(row.unit_price_cents),
    totalCents: Number(row.total_cents),
    status: row.status,
    payment: row.payment_json ? JSON.parse(row.payment_json) : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    confirmedAt: row.confirmed_at || undefined,
    cancelledAt: row.cancelled_at || undefined,
  };
}

export class SqliteEventRepository {
  constructor(db) {
    this.db = db;
  }

  async save(event) {
    const insertEvent = this.db.prepare(`
      INSERT INTO events (id, title, city, venue, starts_at, published, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        city = excluded.city,
        venue = excluded.venue,
        starts_at = excluded.starts_at,
        published = excluded.published
    `);

    const upsertTier = this.db.prepare(`
      INSERT INTO ticket_tiers (id, event_id, name, price_cents, capacity, seats_remaining)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        price_cents = excluded.price_cents,
        capacity = excluded.capacity,
        seats_remaining = excluded.seats_remaining
    `);

    const tiers =
      event.tiers instanceof Map
        ? Array.from(event.tiers.values())
        : Array.isArray(event.tiers)
        ? event.tiers
        : Object.values(event.tiers || {});

    this.db.exec('BEGIN IMMEDIATE');
    try {
      insertEvent.run(
        event.id,
        event.title,
        event.city,
        event.venue,
        event.startsAt,
        event.published ? 1 : 0,
        event.createdAt || new Date().toISOString()
      );

      for (const tier of tiers) {
        upsertTier.run(
          tier.id,
          event.id,
          tier.name,
          tier.priceCents,
          tier.capacity,
          tier.seatsRemaining
        );
      }
      this.db.exec('COMMIT');
    } catch (err) {
      try {
        this.db.exec('ROLLBACK');
      } catch {
        // ignore
      }
      throw err;
    }

    return this.findById(event.id);
  }

  async findById(eventId) {
    const row = this.db
      .prepare('SELECT id, title, city, venue, starts_at, published, created_at FROM events WHERE id = ?')
      .get(eventId);

    if (!row) {
      throw new DomainError(ErrorCodes.NOT_FOUND, `Event not found: ${eventId}`, { eventId });
    }
    const [hydrated] = hydrateEventRows(this.db, [row]);
    return hydrated;
  }

  async listAll() {
    const rows = this.db
      .prepare('SELECT id, title, city, venue, starts_at, published, created_at FROM events ORDER BY created_at ASC')
      .all();
    return hydrateEventRows(this.db, rows);
  }
}

export class SqliteBookingRepository {
  constructor(db) {
    this.db = db;
  }

  async save(booking) {
    const stmt = this.db.prepare(`
      INSERT INTO bookings (
        id, reference, event_id, event_title, tier_id, tier_name,
        attendee_name, attendee_email, quantity, unit_price_cents, total_cents,
        status, payment_json, created_at, updated_at, confirmed_at, cancelled_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(reference) DO UPDATE SET
        status = excluded.status,
        payment_json = excluded.payment_json,
        updated_at = excluded.updated_at,
        confirmed_at = excluded.confirmed_at,
        cancelled_at = excluded.cancelled_at
    `);

    stmt.run(
      booking.id,
      booking.reference,
      booking.eventId,
      booking.eventTitle,
      booking.tierId,
      booking.tierName,
      booking.attendeeName,
      booking.attendeeEmail,
      booking.quantity,
      booking.unitPriceCents,
      booking.totalCents,
      booking.status,
      booking.payment ? JSON.stringify(booking.payment) : null,
      booking.createdAt,
      booking.updatedAt,
      booking.confirmedAt || null,
      booking.cancelledAt || null
    );

    return this.findByReference(booking.reference);
  }

  async findByReference(reference) {
    const normalized = String(reference || '').trim().toUpperCase();
    const row = this.db
      .prepare('SELECT * FROM bookings WHERE reference = ?')
      .get(normalized);

    if (!row) {
      throw new DomainError(
        ErrorCodes.NOT_FOUND,
        `Booking not found for reference: ${reference}`,
        { reference }
      );
    }
    return hydrateBookingRow(row);
  }

  async listAll() {
    const rows = this.db
      .prepare('SELECT * FROM bookings ORDER BY created_at DESC')
      .all();
    return rows.map(hydrateBookingRow);
  }

  /**
   * Atomic SQLite transaction: verifies published event & tier availability,
   * decrements seats_remaining, and inserts the PENDING booking row.
   */
  async createBookingTransactional({
    bookingId,
    reference,
    eventId,
    tierId,
    attendeeName,
    attendeeEmail,
    quantity,
    nowIso,
  }) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const eventRow = this.db
        .prepare('SELECT id, title, published FROM events WHERE id = ?')
        .get(eventId);
      if (!eventRow) {
        throw new DomainError(ErrorCodes.NOT_FOUND, `Event not found: ${eventId}`, { eventId });
      }
      if (!eventRow.published) {
        throw new DomainError(
          ErrorCodes.VALIDATION_ERROR,
          'Cannot book tickets for an unpublished event.'
        );
      }

      const tierRow = this.db
        .prepare('SELECT id, name, price_cents, seats_remaining FROM ticket_tiers WHERE id = ? AND event_id = ?')
        .get(tierId, eventId);
      if (!tierRow) {
        throw new DomainError(
          ErrorCodes.NOT_FOUND,
          `Ticket tier not found: ${tierId}`,
          { eventId, tierId }
        );
      }

      const remaining = Number(tierRow.seats_remaining);
      if (remaining < quantity) {
        throw new DomainError(
          ErrorCodes.SOLD_OUT,
          remaining === 0
            ? `${tierRow.name} is sold out.`
            : `Only ${remaining} seat(s) left in ${tierRow.name}, requested ${quantity}.`,
          {
            eventId,
            tierId,
            requested: quantity,
            seatsRemaining: remaining,
          }
        );
      }

      const nextSeats = remaining - quantity;
      this.db
        .prepare('UPDATE ticket_tiers SET seats_remaining = ? WHERE id = ?')
        .run(nextSeats, tierId);

      const unitPriceCents = Number(tierRow.price_cents);
      const totalCents = unitPriceCents * quantity;

      this.db
        .prepare(`
          INSERT INTO bookings (
            id, reference, event_id, event_title, tier_id, tier_name,
            attendee_name, attendee_email, quantity, unit_price_cents, total_cents,
            status, payment_json, created_at, updated_at, confirmed_at, cancelled_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, NULL, NULL)
        `)
        .run(
          bookingId,
          reference,
          eventId,
          eventRow.title,
          tierId,
          tierRow.name,
          attendeeName,
          attendeeEmail,
          quantity,
          unitPriceCents,
          totalCents,
          BookingStates.PENDING,
          nowIso,
          nowIso
        );

      this.db.exec('COMMIT');
      return this.findByReference(reference);
    } catch (err) {
      try {
        this.db.exec('ROLLBACK');
      } catch {
        // ignore
      }
      throw err;
    }
  }

  /**
   * Atomic SQLite transaction: marks booking CANCELLED and restores seats_remaining.
   */
  async cancelBookingTransactional(reference, nowIso) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const booking = await this.findByReference(reference);

      if (booking.status === BookingStates.CANCELLED) {
        throw new DomainError(
          ErrorCodes.ALREADY_CANCELLED,
          `Booking ${booking.reference} is already cancelled.`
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

      this.db
        .prepare(`
          UPDATE ticket_tiers
          SET seats_remaining = seats_remaining + ?
          WHERE id = ?
        `)
        .run(booking.quantity, booking.tierId);

      this.db
        .prepare(`
          UPDATE bookings
          SET status = ?, cancelled_at = ?, updated_at = ?
          WHERE reference = ?
        `)
        .run(BookingStates.CANCELLED, nowIso, nowIso, booking.reference);

      const updatedTier = this.db
        .prepare('SELECT seats_remaining FROM ticket_tiers WHERE id = ?')
        .get(booking.tierId);
      const updatedBooking = await this.findByReference(booking.reference);

      this.db.exec('COMMIT');
      return {
        booking: updatedBooking,
        seatsRemaining: Number(updatedTier?.seats_remaining ?? 0),
      };
    } catch (err) {
      try {
        this.db.exec('ROLLBACK');
      } catch {
        // ignore
      }
      throw err;
    }
  }
}
