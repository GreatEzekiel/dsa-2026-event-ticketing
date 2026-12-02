/**
 * Build 4 + Build 5 — REST API Route Handlers
 */

import { DomainError, ErrorCodes } from '../../../src/domain/errors.js';

export function mapDomainErrorToStatus(err) {
  if (!(err instanceof DomainError)) return 500;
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

export async function handleApiRequest({ req, res, pathname, searchParams, service, sendJson }) {
  try {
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
      const body = await readJsonBody(req);
      const event = await service.createEvent(body);
      sendJson(res, 201, { event });
      return true;
    }

    // PATCH /api/events/:id/publish
    const publishMatch = pathname.match(/^\/api\/events\/([^/]+)\/publish$/);
    if (req.method === 'PATCH' && publishMatch) {
      const event = await service.publishEvent(publishMatch[1]);
      sendJson(res, 200, { event });
      return true;
    }

    // GET /api/bookings
    if (req.method === 'GET' && pathname === '/api/bookings') {
      const bookings = await service.listBookings();
      sendJson(res, 200, { bookings });
      return true;
    }

    // POST /api/bookings
    if (req.method === 'POST' && pathname === '/api/bookings') {
      const body = await readJsonBody(req);
      const booking = await service.createBooking(body);
      sendJson(res, 201, { booking });
      return true;
    }

    // POST /api/bookings/:reference/pay
    const payMatch = pathname.match(/^\/api\/bookings\/([^/]+)\/pay$/);
    if (req.method === 'POST' && payMatch) {
      const body = await readJsonBody(req);
      const booking = await service.payBookingMock(payMatch[1], body);
      sendJson(res, 200, { booking });
      return true;
    }

    // POST /api/bookings/:reference/cancel
    const cancelMatch = pathname.match(/^\/api\/bookings\/([^/]+)\/cancel$/);
    if (req.method === 'POST' && cancelMatch) {
      const result = await service.cancelBooking(cancelMatch[1]);
      sendJson(res, 200, result);
      return true;
    }

    // GET /api/bookings/:reference
    const getBookingMatch = pathname.match(/^\/api\/bookings\/([^/]+)$/);
    if (req.method === 'GET' && getBookingMatch) {
      const booking = await service.getBooking(getBookingMatch[1]);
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
