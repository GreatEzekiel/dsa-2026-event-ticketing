import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { createAppServer } from '../server/src/server.js';
import { openSqliteDatabase } from '../server/src/db/sqlite.js';
import {
  SqliteEventRepository,
  SqliteBookingRepository,
  SqliteWaitlistRepository,
} from '../server/src/repos/sqliteRepositories.js';
import { TicketingService } from '../server/src/services/ticketingService.js';
import { createId, createBookingReference } from '../src/domain/ids.js';
import { ErrorCodes } from '../src/domain/errors.js';

function request(port, method, urlPath, payload = null) {
  return new Promise((resolve, reject) => {
    const bodyStr = payload ? JSON.stringify(payload) : '';
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: urlPath,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(bodyStr ? { 'Content-Length': Buffer.byteLength(bodyStr) } : {}),
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            raw,
            json: raw && res.headers['content-type']?.includes('application/json')
              ? JSON.parse(raw)
              : null,
          });
        });
      }
    );
    req.on('error', reject);
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

test('Build 8: stale hold expiration, tier updates, and CSV exports', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eventpulse-build8-'));
  const dbFile = path.join(tmpDir, 'build8.sqlite');
  const db = openSqliteDatabase(dbFile);
  const clock = () => new Date('2026-12-02T12:00:00.000Z');
  const service = new TicketingService({
    eventRepo: new SqliteEventRepository(db),
    bookingRepo: new SqliteBookingRepository(db),
    waitlistRepo: new SqliteWaitlistRepository(db),
    idGenerator: createId,
    refGenerator: createBookingReference,
    clock,
  });

  const event = await service.createEvent({
    title: 'Enugu Ticketing Forum',
    city: 'Enugu',
    venue: 'Nike Lake Hall',
    startsAt: '2026-12-20T10:00:00Z',
    published: true,
    tiers: [{ name: 'General', priceCents: 125000, capacity: 5 }],
  });
  const tierId = event.tiers[0].id;

  const pending = await service.createBooking({
    eventId: event.id,
    tierId,
    attendeeName: 'Ada Okafor',
    attendeeEmail: 'ada@example.ng',
    quantity: 2,
  });
  db.prepare(
    `UPDATE bookings
     SET created_at = ?, updated_at = ?
     WHERE reference = ?`
  ).run('2026-12-02T11:40:00.000Z', '2026-12-02T11:40:00.000Z', pending.reference);

  const server = createAppServer({ service });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const expireRes = await request(port, 'POST', '/api/bookings/expire-stale', {
      olderThanMinutes: 15,
    });
    assert.equal(expireRes.status, 200);
    assert.equal(expireRes.json.expiredCount, 1);
    assert.equal(expireRes.json.seatsRestored, 2);

    const expired = await service.getBooking(pending.reference);
    assert.equal(expired.status, 'EXPIRED');
    assert.ok(expired.expiredAt);

    const tierAfter = await service.updateTicketTier(event.id, tierId, {
      name: 'General Plus',
      priceCents: 150000,
      capacity: 8,
    });
    assert.equal(tierAfter.tiers[0].name, 'General Plus');
    assert.equal(tierAfter.tiers[0].priceCents, 150000);
    assert.equal(tierAfter.tiers[0].capacity, 8);
    assert.equal(tierAfter.tiers[0].seatsRemaining, 8);

    await assert.rejects(
      () => service.updateTicketTier(event.id, tierId, { capacity: 0 }),
      (err) => err.code === ErrorCodes.VALIDATION_ERROR
    );

    const bookingsExport = await request(
      port,
      'GET',
      '/api/bookings/export?q=ada&status=EXPIRED'
    );
    assert.equal(bookingsExport.status, 200);
    assert.match(
      bookingsExport.headers['content-type'],
      /^text\/csv; charset=utf-8/
    );
    assert.match(bookingsExport.raw, /Ada Okafor/);
    assert.match(bookingsExport.raw, /Unit Price Cents/);

    const summaryExport = await request(port, 'GET', '/api/summary/export');
    assert.equal(summaryExport.status, 200);
    assert.match(
      summaryExport.headers['content-type'],
      /^text\/csv; charset=utf-8/
    );
    assert.match(summaryExport.raw, /Gross Paid/);
    assert.match(summaryExport.raw, /Total Capacity/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }

  db.close();

  const reopenedDb = openSqliteDatabase(dbFile);
  const reopenedService = new TicketingService({
    eventRepo: new SqliteEventRepository(reopenedDb),
    bookingRepo: new SqliteBookingRepository(reopenedDb),
    waitlistRepo: new SqliteWaitlistRepository(reopenedDb),
    idGenerator: createId,
    refGenerator: createBookingReference,
  });
  const reopenedEvent = await reopenedService.searchEvents({
    q: 'Enugu',
    includeUnpublished: true,
  });
  assert.equal(reopenedEvent[0].tiers[0].name, 'General Plus');
  assert.equal(reopenedEvent[0].tiers[0].priceCents, 150000);
  assert.equal(reopenedEvent[0].tiers[0].capacity, 8);
  assert.equal(reopenedEvent[0].tiers[0].seatsRemaining, 8);
  assert.equal((await reopenedService.getBooking(pending.reference)).status, 'EXPIRED');
  reopenedDb.close();

  fs.rmSync(tmpDir, { recursive: true, force: true });
});
