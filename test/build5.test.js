import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openSqliteDatabase } from '../server/src/db/sqlite.js';
import {
  SqliteEventRepository,
  SqliteBookingRepository,
  SqliteWaitlistRepository,
} from '../server/src/repos/sqliteRepositories.js';
import { TicketingService } from '../server/src/services/ticketingService.js';
import { createId, createBookingReference } from '../src/domain/ids.js';
import { ErrorCodes } from '../src/domain/errors.js';

test('Build 5: SQLite persists events, bookings, and seat counts across DB reopen', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eventpulse-sqlite-'));
  const dbFile = path.join(tmpDir, 'test.sqlite');

  const db1 = openSqliteDatabase(dbFile);
  const svc1 = new TicketingService({
    eventRepo: new SqliteEventRepository(db1),
    bookingRepo: new SqliteBookingRepository(db1),
    waitlistRepo: new SqliteWaitlistRepository(db1),
    idGenerator: createId,
    refGenerator: createBookingReference,
  });

  const draft = await svc1.createEvent({
    title: 'Lagos SQLite Product Summit',
    city: 'Lagos',
    venue: 'Victoria Island Hall',
    startsAt: '2026-12-20T10:00:00Z',
    published: false,
    tiers: [{ name: 'Standard', priceCents: 300000, capacity: 3 }],
  });
  await svc1.publishEvent(draft.id);
  const tierId = draft.tiers[0].id;

  const b1 = await svc1.createBooking({
    eventId: draft.id,
    tierId,
    attendeeName: 'Ada Okafor',
    attendeeEmail: 'ada@example.ng',
    quantity: 2,
  });
  await svc1.payBookingMock(b1.reference);

  await assert.rejects(
    () =>
      svc1.createBooking({
        eventId: draft.id,
        tierId,
        attendeeName: 'Bayo Adeyemi',
        attendeeEmail: 'bayo@example.ng',
        quantity: 2,
      }),
    (err) => err.code === ErrorCodes.SOLD_OUT
  );

  db1.close();

  const db2 = openSqliteDatabase(dbFile);
  const svc2 = new TicketingService({
    eventRepo: new SqliteEventRepository(db2),
    bookingRepo: new SqliteBookingRepository(db2),
    waitlistRepo: new SqliteWaitlistRepository(db2),
    idGenerator: createId,
    refGenerator: createBookingReference,
  });

  const eventsAfterRestart = await svc2.searchEvents({ city: 'Lagos' });
  assert.equal(eventsAfterRestart.length, 1);
  assert.equal(eventsAfterRestart[0].tiers[0].seatsRemaining, 1);

  const fetchedBooking = await svc2.getBooking(b1.reference);
  assert.equal(fetchedBooking.status, 'CONFIRMED');

  const cancelled = await svc2.cancelBooking(b1.reference);
  assert.equal(cancelled.booking.status, 'CANCELLED');
  assert.equal(cancelled.seatsRemaining, 3);

  db2.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});
