/**
 * Build 4 + Build 6 + Build 7 — REST API Route Handlers
 */

import { DomainError, ErrorCodes } from '../../../src/domain/errors.js';

export function mapDomainErrorToStatus(err) {
  if (!(err instanceof DomainError)) return 500;
  if (err.meta?.code === 'UNAUTHORIZED') return 401;
  if (err.meta?.code === 'FORBIDDEN') return 403;
  switch (err.code) {
    case ErrorCodes.NOT_FOUND:
      return 404;
    case ErrorCodes.INVALID_QTY:
    case ErrorCodes.INVALID_AMOUNT:
    case ErrorCodes.VALIDATION_ERROR:
      return 400;
    case ErrorCodes.SOLD_OUT:
    case ErrorCodes.DUPLICATE_WAITLIST:
    case ErrorCodes.ALREADY_CANCELLED:
    case ErrorCodes.NO_SEATS_AVAILABLE:
      return 409;
    case ErrorCodes.INVALID_TRANSITION:
      return 422;
    default:
      return 400;
  }
}

export function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk.toString('utf8');
      if (raw.length > 1_000_000) {
        reject(new DomainError(ErrorCodes.VALIDATION_ERROR, 'Request body too large.'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new DomainError(ErrorCodes.VALIDATION_ERROR, 'Invalid JSON payload.'));
      }
    });
    req.on('error', reject);
  });
}

export function sendCsv(res, statusCode, csv, filename = 'eventpulse.csv') {
  res.writeHead(statusCode, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="${filename}"`,
    'Access-Control-Allow-Origin': '*',
  });
  res.end(csv);
}

export async function handleApiRequest({
  req,
  res,
  pathname,
  searchParams,
  service,
  authService = null,
  sendJson,
}) {
  try {
    const bearerToken = String(req.headers.authorization || '')
      .replace(/^Bearer\s+/i, '')
      .trim();

    const requireRole = (allowedRoles) => {
      if (!authService) return null;
      return authService.requireUser(bearerToken, allowedRoles);
    };

    if (req.method === 'POST' && pathname === '/api/auth/register') {
      const body = await readJsonBody(req);
      if (!authService) {
        throw new DomainError(ErrorCodes.VALIDATION_ERROR, 'Authentication is unavailable.');
      }
      const result = await authService.register(body);
      sendJson(res, 201, result);
      return true;
    }
    if (req.method === 'POST' && pathname === '/api/auth/login') {
      const body = await readJsonBody(req);
      if (!authService) {
        throw new DomainError(ErrorCodes.VALIDATION_ERROR, 'Authentication is unavailable.');
      }
      const result = await authService.login(body.email, body.password);
      sendJson(res, 200, result);
      return true;
    }
    if (req.method === 'POST' && pathname === '/api/auth/logout') {
      if (authService) await authService.logout(bearerToken);
      sendJson(res, 200, { loggedOut: true });
      return true;
    }
    if (req.method === 'GET' && pathname === '/api/auth/me') {
      if (!authService) {
        sendJson(res, 200, { user: null });
        return true;
      }
      const user = await authService.authenticate(bearerToken);
      if (!user) {
        throw new DomainError(
          ErrorCodes.VALIDATION_ERROR,
          'Authentication required.',
          { code: 'UNAUTHORIZED' }
        );
      }
      sendJson(res, 200, { user });
      return true;
    }
    // GET /api/events
    if (req.method === 'GET' && pathname === '/api/events') {
      const events = await service.searchEvents({
        q: searchParams.get('q') || '',
        city: searchParams.get('city') || 'ALL',
        maxPriceCents: searchParams.get('maxPriceCents'),
        onlyAvailable: searchParams.get('onlyAvailable') === 'true',
        sort: searchParams.get('sort') || 'dateAsc',
        includeUnpublished: searchParams.get('includeUnpublished') === 'true',
      });
      sendJson(res, 200, { events });
      return true;
    }

    // POST /api/events
    if (req.method === 'POST' && pathname === '/api/events') {
      requireRole(['ORGANIZER', 'STAFF']);
      const body = await readJsonBody(req);
      const event = await service.createEvent(body);
      sendJson(res, 201, { event });
      return true;
    }

    // POST /api/bookings/expire-stale
    if (req.method === 'POST' && pathname === '/api/bookings/expire-stale') {
      requireRole(['ORGANIZER', 'STAFF']);
      const body = await readJsonBody(req);
      const result = await service.expirePendingBookings({
        olderThanMinutes: body.olderThanMinutes ?? 15,
      });
      sendJson(res, 200, result);
      return true;
    }

    // PATCH /api/events/:id/tiers/:tierId
    const updateTierMatch = pathname.match(/^\/api\/events\/([^/]+)\/tiers\/([^/]+)$/);
    if (req.method === 'PATCH' && updateTierMatch) {
      requireRole(['ORGANIZER', 'STAFF']);
      const body = await readJsonBody(req);
      const event = await service.updateTicketTier(
        updateTierMatch[1],
        updateTierMatch[2],
        body
      );
      sendJson(res, 200, { event });
      return true;
    }

    // PATCH /api/events/:id/publish
    const publishMatch = pathname.match(/^\/api\/events\/([^/]+)\/publish$/);
    if (req.method === 'PATCH' && publishMatch) {
      requireRole(['ORGANIZER', 'STAFF']);
      const event = await service.publishEvent(publishMatch[1]);
      sendJson(res, 200, { event });
      return true;
    }

    // GET /api/events/:id/tiers/:tierId/waitlist
    const listWaitlistMatch = pathname.match(
      /^\/api\/events\/([^/]+)\/tiers\/([^/]+)\/waitlist$/
    );
    if (req.method === 'GET' && listWaitlistMatch) {
      const entries = await service.listWaitlist(listWaitlistMatch[1], listWaitlistMatch[2]);
      sendJson(res, 200, { waitlist: entries });
      return true;
    }

    // POST /api/events/:id/tiers/:tierId/waitlist
    if (req.method === 'POST' && listWaitlistMatch) {
      requireRole(['ATTENDEE', 'ORGANIZER', 'STAFF']);
      const body = await readJsonBody(req);
      const result = await service.joinWaitlist({
        eventId: listWaitlistMatch[1],
        tierId: listWaitlistMatch[2],
        attendeeName: body.attendeeName,
        attendeeEmail: body.attendeeEmail,
        desiredQuantity: body.desiredQuantity ?? 1,
      });
      sendJson(res, 201, result);
      return true;
    }

    // POST /api/events/:id/tiers/:tierId/waitlist/promote
    const promoteMatch = pathname.match(
      /^\/api\/events\/([^/]+)\/tiers\/([^/]+)\/waitlist\/promote$/
    );
    if (req.method === 'POST' && promoteMatch) {
      requireRole(['ORGANIZER', 'STAFF']);
      const result = await service.promoteNextFromWaitlist(promoteMatch[1], promoteMatch[2]);
      sendJson(res, 200, result);
      return true;
    }

    // POST /api/events/:id/tiers/:tierId/waitlist/:entryId/cancel
    const cancelWaitlistMatch = pathname.match(
      /^\/api\/events\/([^/]+)\/tiers\/([^/]+)\/waitlist\/([^/]+)\/cancel$/
    );
    if (req.method === 'POST' && cancelWaitlistMatch) {
      requireRole(['ATTENDEE', 'ORGANIZER', 'STAFF']);
      const result = await service.cancelWaitlistEntry(
        cancelWaitlistMatch[1],
        cancelWaitlistMatch[2],
        cancelWaitlistMatch[3]
      );
      sendJson(res, 200, result);
      return true;
    }

    // POST /api/events/:id/tiers/:tierId/release
    const releaseMatch = pathname.match(
      /^\/api\/events\/([^/]+)\/tiers\/([^/]+)\/release$/
    );
    if (req.method === 'POST' && releaseMatch) {
      requireRole(['ORGANIZER', 'STAFF']);
      const body = await readJsonBody(req);
      const result = await service.releaseSeats(
        releaseMatch[1],
        releaseMatch[2],
        body.seatsToRelease ?? 1,
        { autoPromote: Boolean(body.autoPromote) }
      );
      sendJson(res, 200, result);
      return true;
    }

    // GET /api/bookings
    if (req.method === 'GET' && pathname === '/api/bookings/export') {
      requireRole(['ORGANIZER', 'STAFF']);
      const csv = await service.exportBookingsCsv({
        q: searchParams.get('q') || '',
        status: searchParams.get('status') || 'ALL',
      });
      sendCsv(res, 200, csv, 'eventpulse-bookings.csv');
      return true;
    }

    if (req.method === 'GET' && pathname === '/api/bookings') {
      const user = requireRole(['ATTENDEE', 'ORGANIZER', 'STAFF']);
      let bookings = await service.searchBookings({
        q: searchParams.get('q') || '',
        status: searchParams.get('status') || 'ALL',
      });
      if (user?.role === 'ATTENDEE') {
        bookings = bookings.filter(
          (booking) =>
            String(booking.attendeeEmail).toLowerCase() ===
            String(user.email).toLowerCase()
        );
      }
      sendJson(res, 200, { bookings });
      return true;
    }

    // GET /api/summary
    if (req.method === 'GET' && pathname === '/api/summary/export') {
      requireRole(['ORGANIZER', 'STAFF']);
      const csv = await service.exportSummaryCsv();
      sendCsv(res, 200, csv, 'eventpulse-summary.csv');
      return true;
    }

    if (req.method === 'GET' && pathname === '/api/summary') {
      requireRole(['ORGANIZER', 'STAFF']);
      const summary = await service.getSummary();
      sendJson(res, 200, { summary });
      return true;
    }

    // POST /api/bookings
    if (req.method === 'POST' && pathname === '/api/bookings') {
      requireRole(['ATTENDEE', 'ORGANIZER', 'STAFF']);
      const body = await readJsonBody(req);
      const booking = await service.createBooking(body);
      sendJson(res, 201, { booking });
      return true;
    }

    // POST /api/bookings/:reference/pay
    const payMatch = pathname.match(/^\/api\/bookings\/([^/]+)\/pay$/);
    if (req.method === 'POST' && payMatch) {
      requireRole(['ATTENDEE', 'ORGANIZER', 'STAFF']);
      const body = await readJsonBody(req);
      const booking = await service.payBookingMock(payMatch[1], body);
      sendJson(res, 200, { booking });
      return true;
    }

    // POST /api/bookings/:reference/checkin
    const checkinMatch = pathname.match(/^\/api\/bookings\/([^/]+)\/checkin$/);
    if (req.method === 'POST' && checkinMatch) {
      requireRole(['STAFF', 'ORGANIZER']);
      const booking = await service.checkInBooking(checkinMatch[1]);
      sendJson(res, 200, { booking });
      return true;
    }

    // POST /api/bookings/:reference/cancel
    const cancelMatch = pathname.match(/^\/api\/bookings\/([^/]+)\/cancel$/);
    if (req.method === 'POST' && cancelMatch) {
      requireRole(['ATTENDEE', 'ORGANIZER', 'STAFF']);
      const result = await service.cancelBooking(cancelMatch[1]);
      sendJson(res, 200, result);
      return true;
    }

    // POST /api/bookings/:reference/refund
    const refundMatch = pathname.match(/^\/api\/bookings\/([^/]+)\/refund$/);
    if (req.method === 'POST' && refundMatch) {
      requireRole(['ORGANIZER', 'STAFF']);
      const body = await readJsonBody(req);
      const booking = await service.refundBooking(refundMatch[1], body);
      sendJson(res, 200, { booking });
      return true;
    }

    // GET /api/bookings/:reference/receipt
    const receiptMatch = pathname.match(/^\/api\/bookings\/([^/]+)\/receipt$/);
    if (req.method === 'GET' && receiptMatch) {
      const user = requireRole(['ATTENDEE', 'ORGANIZER', 'STAFF']);
      const receipt = await service.getBookingReceipt(receiptMatch[1]);
      if (
        user?.role === 'ATTENDEE' &&
        String(receipt.attendeeEmail).toLowerCase() !==
          String(user.email).toLowerCase()
      ) {
        throw new DomainError(
          ErrorCodes.NOT_FOUND,
          `Booking not found for reference: ${receiptMatch[1]}`
        );
      }
      sendJson(res, 200, { receipt });
      return true;
    }

    // GET /api/bookings/:reference
    const getBookingMatch = pathname.match(/^\/api\/bookings\/([^/]+)$/);
    if (req.method === 'GET' && getBookingMatch) {
      const user = requireRole(['ATTENDEE', 'ORGANIZER', 'STAFF']);
      const booking = await service.getBooking(getBookingMatch[1]);
      if (
        user?.role === 'ATTENDEE' &&
        String(booking.attendeeEmail).toLowerCase() !==
          String(user.email).toLowerCase()
      ) {
        throw new DomainError(
          ErrorCodes.NOT_FOUND,
          `Booking not found for reference: ${getBookingMatch[1]}`
        );
      }
      sendJson(res, 200, { booking });
      return true;
    }

    return false;
  } catch (err) {
    const status = mapDomainErrorToStatus(err);
    sendJson(res, status, {
      error: err.message || 'Internal Server Error',
      code: err.code || 'INTERNAL_ERROR',
      meta: err.meta || {},
    });
    return true;
  }
}
