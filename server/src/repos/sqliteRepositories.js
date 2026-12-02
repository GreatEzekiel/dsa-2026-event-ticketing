/**
 * Build 5 + Build 6 + Build 7 — SQLite Repositories & Transactional Operations
 * Supports events, ticket_tiers, bookings (including check-in), waitlist_entries,
 * seat release, and FIFO waitlist promotion.
 */

import { DomainError, ErrorCodes } from '../../../src/domain/errors.js';
import {
  BookingStates,
  transitionBookingState,
} from '../../../src/domain/bookingStateMachine.js';
import { serializeEvent } from './inMemoryRepositories.js';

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
    WHERE tier_id = ? AND status = 'WAITING'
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
    checkedInAt: row.checked_in_at || undefined,
    refundedAt: row.refunded_at || undefined,
    refund: row.refund_json ? JSON.parse(row.refund_json) : null,
    expiredAt: row.expired_at || undefined,
  };
}

function hydrateWaitlistRow(row, position = null) {
  return {
    id: row.id,
    eventId: row.event_id,
    tierId: row.tier_id,
    attendeeName: row.attendee_name,
    attendeeEmail: row.attendee_email,
    desiredQuantity: Number(row.desired_quantity),
    status: row.status,
    promotedBookingRef: row.promoted_booking_ref || null,
    joinedAt: row.joined_at,
    promotedAt: row.promoted_at || null,
    cancelledAt: row.cancelled_at || null,
    ...(position !== null ? { position } : {}),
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

  async updateTicketTierTransactional(eventId, tierId, { name, priceCents, capacity }) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const eventRow = this.db
        .prepare('SELECT id, title, city, venue, starts_at, published, created_at FROM events WHERE id = ?')
        .get(eventId);
      if (!eventRow) {
        throw new DomainError(ErrorCodes.NOT_FOUND, `Event not found: ${eventId}`, { eventId });
      }
      const tierRow = this.db
        .prepare(
          'SELECT id, name, price_cents, capacity, seats_remaining FROM ticket_tiers WHERE id = ? AND event_id = ?'
        )
        .get(tierId, eventId);
      if (!tierRow) {
        throw new DomainError(
          ErrorCodes.NOT_FOUND,
          `Ticket tier not found: ${tierId}`,
          { eventId, tierId }
        );
      }

      const oldCapacity = Number(tierRow.capacity);
      const oldSeatsRemaining = Number(tierRow.seats_remaining);
      const soldSeats = oldCapacity - oldSeatsRemaining;
      const newCapacity = capacity === undefined ? oldCapacity : Number(capacity);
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
        priceCents === undefined ? Number(tierRow.price_cents) : Number(priceCents);
      if (!Number.isInteger(newPrice) || newPrice < 0) {
        throw new DomainError(
          ErrorCodes.VALIDATION_ERROR,
          'Ticket tier price must be a whole-integer kobo/cents value of zero or more.'
        );
      }
      const newName =
        name === undefined
          ? tierRow.name
          : String(name).trim();
      if (!newName) {
        throw new DomainError(
          ErrorCodes.VALIDATION_ERROR,
          'Ticket tier name cannot be empty.'
        );
      }

      const nextSeatsRemaining = newCapacity - soldSeats;
      this.db
        .prepare(
          `UPDATE ticket_tiers
           SET name = ?, price_cents = ?, capacity = ?, seats_remaining = ?
           WHERE id = ? AND event_id = ?`
        )
        .run(newName, newPrice, newCapacity, nextSeatsRemaining, tierId, eventId);

      this.db.exec('COMMIT');
      return serializeEvent(await this.findById(eventId));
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

export class SqliteBookingRepository {
  constructor(db) {
    this.db = db;
  }

  async save(booking) {
    const stmt = this.db.prepare(`
      INSERT INTO bookings (
        id, reference, event_id, event_title, tier_id, tier_name,
        attendee_name, attendee_email, quantity, unit_price_cents, total_cents,
        status, payment_json, refund_json, created_at, updated_at, confirmed_at,
        cancelled_at, checked_in_at, refunded_at, expired_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(reference) DO UPDATE SET
        status = excluded.status,
        payment_json = excluded.payment_json,
        refund_json = excluded.refund_json,
        updated_at = excluded.updated_at,
        confirmed_at = excluded.confirmed_at,
        cancelled_at = excluded.cancelled_at,
        checked_in_at = excluded.checked_in_at,
        refunded_at = excluded.refunded_at,
        expired_at = excluded.expired_at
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
      booking.refund ? JSON.stringify(booking.refund) : null,
      booking.createdAt,
      booking.updatedAt,
      booking.confirmedAt || null,
      booking.cancelledAt || null,
      booking.checkedInAt || null,
      booking.refundedAt || null,
      booking.expiredAt || null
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

  async expirePendingBookingsTransactional({ cutoffIso, nowIso }) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const rows = this.db
        .prepare(
          `SELECT * FROM bookings
           WHERE status = 'PENDING' AND created_at <= ?`
        )
        .all(cutoffIso);

      const expiredBookings = [];
      let seatsRestored = 0;

      for (const row of rows) {
        const booking = hydrateBookingRow(row);
        const nextBooking = transitionBookingState(
          booking,
          BookingStates.EXPIRED,
          nowIso
        );

        const tier = this.db
          .prepare(
            'SELECT capacity, seats_remaining FROM ticket_tiers WHERE id = ?'
          )
          .get(booking.tierId);
        if (tier) {
          const capacity = Number(tier.capacity);
          const remaining = Number(tier.seats_remaining);
          const restored = Math.min(
            booking.quantity,
            Math.max(0, capacity - remaining)
          );
          if (restored > 0) {
            this.db
              .prepare(
                'UPDATE ticket_tiers SET seats_remaining = ? WHERE id = ?'
              )
              .run(Math.min(capacity, remaining + restored), booking.tierId);
            seatsRestored += restored;
          }
        }

        this.db
          .prepare(
            `UPDATE bookings
             SET status = ?, expired_at = ?, updated_at = ?
             WHERE reference = ?`
          )
          .run(
            BookingStates.EXPIRED,
            nowIso,
            nowIso,
            booking.reference
          );

        const hydrated = this.db
          .prepare('SELECT * FROM bookings WHERE reference = ?')
          .get(booking.reference);
        expiredBookings.push(hydrateBookingRow(hydrated));
      }

      this.db.exec('COMMIT');
      return {
        expiredCount: expiredBookings.length,
        expiredBookings,
        seatsRestored,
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

  async searchBookings({ q = '', status = 'ALL' } = {}) {
    const keyword = String(q || '').trim().toLowerCase();
    const normalizedStatus = String(status || 'ALL').trim().toUpperCase();
    let sql = 'SELECT * FROM bookings';
    const clauses = [];
    const params = [];

    if (keyword) {
      clauses.push(`(
        lower(reference) LIKE ?
        OR lower(attendee_name) LIKE ?
        OR lower(attendee_email) LIKE ?
        OR lower(event_title) LIKE ?
        OR lower(tier_name) LIKE ?
      )`);
      const pattern = `%${keyword}%`;
      params.push(pattern, pattern, pattern, pattern, pattern);
    }
    if (normalizedStatus && normalizedStatus !== 'ALL') {
      clauses.push('status = ?');
      params.push(normalizedStatus);
    }
    if (clauses.length) sql += ` WHERE ${clauses.join(' AND ')}`;
    sql += ' ORDER BY created_at DESC';

    const rows = this.db.prepare(sql).all(...params);
    return rows.map(hydrateBookingRow);
  }

  async getSummary() {
    const grossRow = this.db.prepare(`
      SELECT COALESCE(SUM(total_cents), 0) AS total
      FROM bookings
      WHERE status IN ('CONFIRMED', 'CHECKED_IN', 'REFUNDED')
    `).get();
    const refundedRow = this.db.prepare(`
      SELECT COALESCE(SUM(total_cents), 0) AS total
      FROM bookings
      WHERE status = 'REFUNDED'
    `).get();
    const totalCapacity = this.db.prepare(
      'SELECT COALESCE(SUM(capacity), 0) AS total FROM ticket_tiers'
    ).get();
    const totalSeatsRemaining = this.db.prepare(
      'SELECT COALESCE(SUM(seats_remaining), 0) AS total FROM ticket_tiers'
    ).get();
    const waitlistWaiting = this.db.prepare(
      `SELECT COUNT(*) AS total FROM waitlist_entries WHERE status = 'WAITING'`
    ).get();
    const checkedIn = this.db.prepare(
      `SELECT COUNT(*) AS total FROM bookings WHERE status = 'CHECKED_IN'`
    ).get();
    const bookingsCount = this.db.prepare('SELECT COUNT(*) AS total FROM bookings').get();
    const eventsCount = this.db.prepare('SELECT COUNT(*) AS total FROM events').get();

    const grossPaidCents = Number(grossRow?.total || 0);
    const refundedCents = Number(refundedRow?.total || 0);
    return {
      grossPaidCents,
      refundedCents,
      netRetainedCents: grossPaidCents - refundedCents,
      totalCapacity: Number(totalCapacity?.total || 0),
      totalSeatsRemaining: Number(totalSeatsRemaining?.total || 0),
      totalWaitlistWaiting: Number(waitlistWaiting?.total || 0),
      checkedInBookingsCount: Number(checkedIn?.total || 0),
      bookingsCount: Number(bookingsCount?.total || 0),
      eventsCount: Number(eventsCount?.total || 0),
    };
  }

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
            status, payment_json, created_at, updated_at, confirmed_at, cancelled_at, checked_in_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, NULL, NULL, NULL)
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

export class SqliteWaitlistRepository {
  constructor(db) {
    this.db = db;
  }

  async enqueueWaitlist({ id, eventId, tierId, attendeeName, attendeeEmail, desiredQuantity, joinedAt }) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const eventRow = this.db.prepare('SELECT id FROM events WHERE id = ?').get(eventId);
      if (!eventRow) {
        throw new DomainError(ErrorCodes.NOT_FOUND, `Event not found: ${eventId}`, { eventId });
      }

      const tierRow = this.db
        .prepare('SELECT id FROM ticket_tiers WHERE id = ? AND event_id = ?')
        .get(tierId, eventId);
      if (!tierRow) {
        throw new DomainError(ErrorCodes.NOT_FOUND, `Ticket tier not found: ${tierId}`, {
          eventId,
          tierId,
        });
      }

      const dup = this.db
        .prepare(
          `SELECT id FROM waitlist_entries
           WHERE tier_id = ? AND lower(attendee_email) = lower(?) AND status = 'WAITING'`
        )
        .get(tierId, attendeeEmail);
      if (dup) {
        throw new DomainError(
          ErrorCodes.DUPLICATE_WAITLIST,
          `${attendeeEmail} is already waiting on this tier.`
        );
      }

      this.db
        .prepare(`
          INSERT INTO waitlist_entries (
            id, event_id, tier_id, attendee_name, attendee_email, desired_quantity, status, joined_at
          ) VALUES (?, ?, ?, ?, ?, ?, 'WAITING', ?)
        `)
        .run(id, eventId, tierId, attendeeName, attendeeEmail, desiredQuantity, joinedAt);

      const waitingRows = this.db
        .prepare(
          `SELECT * FROM waitlist_entries
           WHERE tier_id = ? AND status = 'WAITING'
           ORDER BY joined_at ASC, rowid ASC`
        )
        .all(tierId);

      const idx = waitingRows.findIndex((r) => r.id === id);
      const entry = hydrateWaitlistRow(waitingRows[idx], idx + 1);
      this.db.exec('COMMIT');
      return { entry, position: idx + 1 };
    } catch (err) {
      try {
        this.db.exec('ROLLBACK');
      } catch {
        // ignore
      }
      throw err;
    }
  }

  async listWaitlist(eventId, tierId) {
    const rows = this.db
      .prepare(
        `SELECT * FROM waitlist_entries
         WHERE event_id = ? AND tier_id = ? AND status = 'WAITING'
         ORDER BY joined_at ASC, rowid ASC`
      )
      .all(eventId, tierId);

    return rows.map((row, index) => hydrateWaitlistRow(row, index + 1));
  }

  async cancelWaitlistEntry(eventId, tierId, entryId, nowIso) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const row = this.db
        .prepare(
          `SELECT * FROM waitlist_entries
           WHERE id = ? AND event_id = ? AND tier_id = ?`
        )
        .get(entryId, eventId, tierId);
      if (!row) {
        throw new DomainError(
          ErrorCodes.NOT_FOUND,
          `Waitlist entry not found: ${entryId}`,
          { eventId, tierId, entryId }
        );
      }
      if (row.status !== 'WAITING') {
        throw new DomainError(
          ErrorCodes.INVALID_TRANSITION,
          `Cannot cancel waitlist entry in ${row.status} state.`,
          { eventId, tierId, entryId, status: row.status }
        );
      }

      this.db
        .prepare(
          `UPDATE waitlist_entries
           SET status = 'CANCELLED', cancelled_at = ?
           WHERE id = ?`
        )
        .run(nowIso, entryId);

      const remaining = this.db
        .prepare(
          `SELECT * FROM waitlist_entries
           WHERE event_id = ? AND tier_id = ? AND status = 'WAITING'
           ORDER BY joined_at ASC, rowid ASC`
        )
        .all(eventId, tierId);

      this.db.exec('COMMIT');
      return {
        entry: hydrateWaitlistRow(
          this.db.prepare('SELECT * FROM waitlist_entries WHERE id = ?').get(entryId)
        ),
        waitlist: remaining.map((item, index) => hydrateWaitlistRow(item, index + 1)),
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

  /**
   * Build 6 — Organizer releases additional seats into a tier (capped at capacity).
   */
  async releaseSeatsTransactional(eventId, tierId, seatsToRelease) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const tierRow = this.db
        .prepare('SELECT id, event_id, name, capacity, seats_remaining FROM ticket_tiers WHERE id = ? AND event_id = ?')
        .get(tierId, eventId);
      if (!tierRow) {
        throw new DomainError(ErrorCodes.NOT_FOUND, `Ticket tier not found: ${tierId}`, {
          eventId,
          tierId,
        });
      }

      const cap = Number(tierRow.capacity);
      const current = Number(tierRow.seats_remaining);
      const nextSeats = Math.min(cap, current + seatsToRelease);

      this.db
        .prepare('UPDATE ticket_tiers SET seats_remaining = ? WHERE id = ?')
        .run(nextSeats, tierId);

      this.db.exec('COMMIT');
      return {
        eventId,
        tierId,
        tierName: tierRow.name,
        seatsRemaining: nextSeats,
        capacity: cap,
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

  /**
   * Build 6 — Atomically promotes the earliest WAITING entry in FIFO order
   * into a PENDING booking if enough seats are available in the tier.
   */
  async promoteNextFromWaitlistTransactional({
    eventId,
    tierId,
    bookingIdGenerator,
    refGenerator,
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

      const tierRow = this.db
        .prepare('SELECT id, name, price_cents, seats_remaining FROM ticket_tiers WHERE id = ? AND event_id = ?')
        .get(tierId, eventId);
      if (!tierRow) {
        throw new DomainError(ErrorCodes.NOT_FOUND, `Ticket tier not found: ${tierId}`, {
          eventId,
          tierId,
        });
      }

      const nextRow = this.db
        .prepare(
          `SELECT * FROM waitlist_entries
           WHERE event_id = ? AND tier_id = ? AND status = 'WAITING'
           ORDER BY joined_at ASC, rowid ASC
           LIMIT 1`
        )
        .get(eventId, tierId);

      if (!nextRow) {
        throw new DomainError(
          ErrorCodes.NOT_FOUND,
          'No waiting attendees in the queue to promote.',
          { eventId, tierId }
        );
      }

      const desiredQty = Number(nextRow.desired_quantity);
      const remaining = Number(tierRow.seats_remaining);
      if (remaining < desiredQty) {
        throw new DomainError(
          ErrorCodes.NO_SEATS_AVAILABLE,
          `Not enough available seats (${remaining}) to promote waitlist entry requiring ${desiredQty} seat(s).`,
          { eventId, tierId, desiredQuantity: desiredQty, seatsRemaining: remaining }
        );
      }

      const nextSeats = remaining - desiredQty;
      this.db
        .prepare('UPDATE ticket_tiers SET seats_remaining = ? WHERE id = ?')
        .run(nextSeats, tierId);

      const bookingId = bookingIdGenerator('bkg');
      const reference = refGenerator();
      const unitPriceCents = Number(tierRow.price_cents);
      const totalCents = unitPriceCents * desiredQty;

      this.db
        .prepare(`
          INSERT INTO bookings (
            id, reference, event_id, event_title, tier_id, tier_name,
            attendee_name, attendee_email, quantity, unit_price_cents, total_cents,
            status, payment_json, created_at, updated_at, confirmed_at, cancelled_at, checked_in_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, NULL, NULL, NULL)
        `)
        .run(
          bookingId,
          reference,
          eventId,
          eventRow.title,
          tierId,
          tierRow.name,
          nextRow.attendee_name,
          nextRow.attendee_email,
          desiredQty,
          unitPriceCents,
          totalCents,
          BookingStates.PENDING,
          nowIso,
          nowIso
        );

      this.db
        .prepare(`
          UPDATE waitlist_entries
          SET status = 'PROMOTED', promoted_booking_ref = ?, promoted_at = ?
          WHERE id = ?
        `)
        .run(reference, nowIso, nextRow.id);

      const promotedBooking = this.db
        .prepare('SELECT * FROM bookings WHERE reference = ?')
        .get(reference);

      const updatedEntryRow = this.db
        .prepare('SELECT * FROM waitlist_entries WHERE id = ?')
        .get(nextRow.id);

      this.db.exec('COMMIT');

      return {
        promotedEntry: hydrateWaitlistRow(updatedEntryRow),
        booking: hydrateBookingRow(promotedBooking),
        seatsRemaining: nextSeats,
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
