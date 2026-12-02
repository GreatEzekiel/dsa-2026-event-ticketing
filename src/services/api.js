const DEFAULT_BASE_URL =
  import.meta.env?.VITE_API_URL || 'http://127.0.0.1:5001';

async function parseResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.code = data.code || 'API_ERROR';
    err.status = res.status;
    throw err;
  }
  return data;
}

export function createApiClient(baseUrl = DEFAULT_BASE_URL) {
  const root = String(baseUrl).replace(/\/+$/, '');
  let sessionToken = null;

  const readStoredToken = () => {
    if (sessionToken) return sessionToken;
    try {
      return globalThis.localStorage?.getItem('eventpulse.auth.token') || null;
    } catch {
      return null;
    }
  };

  const authHeaders = (headers = {}) => {
    const token = readStoredToken();
    return token ? { ...headers, Authorization: `Bearer ${token}` } : headers;
  };

  const storeSession = (session) => {
    sessionToken = session.token;
    try {
      globalThis.localStorage?.setItem('eventpulse.auth.token', session.token);
      globalThis.localStorage?.setItem(
        'eventpulse.auth.user',
        JSON.stringify(session.user)
      );
    } catch {
      // Browser storage is unavailable.
    }
  };

  return {
    async login(email, password) {
      const res = await fetch(`${root}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const session = await parseResponse(res);
      storeSession(session);
      return session;
    },

    async register(payload) {
      const res = await fetch(`${root}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const session = await parseResponse(res);
      storeSession(session);
      return session;
    },

    async getCurrentUser() {
      const res = await fetch(`${root}/api/auth/me`, {
        headers: authHeaders(),
      });
      if (!res.ok) return null;
      const data = await parseResponse(res);
      return data.user;
    },

    async logout() {
      await fetch(`${root}/api/auth/logout`, {
        method: 'POST',
        headers: authHeaders(),
      });
      sessionToken = null;
      try {
        globalThis.localStorage?.removeItem('eventpulse.auth.token');
        globalThis.localStorage?.removeItem('eventpulse.auth.user');
      } catch {
        // Browser storage is unavailable.
      }
    },
    async checkHealth() {
      const res = await fetch(`${root}/health`);
      return parseResponse(res);
    },

    async listEvents({
      q = '',
      city = 'ALL',
      maxPriceCents = '',
      onlyAvailable = false,
      sort = 'dateAsc',
      includeUnpublished = false,
    } = {}) {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (city && city !== 'ALL') params.set('city', city);
      if (maxPriceCents !== '' && maxPriceCents !== null) {
        params.set('maxPriceCents', String(maxPriceCents));
      }
      if (onlyAvailable) params.set('onlyAvailable', 'true');
      if (sort) params.set('sort', sort);
      if (includeUnpublished) params.set('includeUnpublished', 'true');
      const qs = params.toString();
      const res = await fetch(`${root}/api/events${qs ? `?${qs}` : ''}`);
      const data = await parseResponse(res);
      return data.events || [];
    },

    async listBookings({ q = '', status = 'ALL' } = {}) {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (status && status !== 'ALL') params.set('status', status);
      const qs = params.toString();
      const res = await fetch(`${root}/api/bookings${qs ? `?${qs}` : ''}`);
      const data = await parseResponse(res);
      return data.bookings || [];
    },

    async getSummary() {
      const res = await fetch(`${root}/api/summary`, { headers: authHeaders() });
      const data = await parseResponse(res);
      return data.summary;
    },

    async getBooking(reference) {
      const res = await fetch(`${root}/api/bookings/${encodeURIComponent(reference)}`);
      const data = await parseResponse(res);
      return data.booking;
    },

    async getBookingReceipt(reference) {
      const res = await fetch(
        `${root}/api/bookings/${encodeURIComponent(reference)}/receipt`
      );
      const data = await parseResponse(res);
      return data.receipt;
    },

    async expirePendingBookings(olderThanMinutes = 15) {
      const res = await fetch(`${root}/api/bookings/expire-stale`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ olderThanMinutes }),
      });
      return parseResponse(res);
    },

    async updateTicketTier(eventId, tierId, payload) {
      const res = await fetch(
        `${root}/api/events/${encodeURIComponent(eventId)}/tiers/${encodeURIComponent(tierId)}`,
        {
          method: 'PATCH',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(payload),
        }
      );
      const data = await parseResponse(res);
      return data.event;
    },

    async exportBookingsCsv({ q = '', status = 'ALL' } = {}) {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (status && status !== 'ALL') params.set('status', status);
      const qs = params.toString();
      const res = await fetch(`${root}/api/bookings/export${qs ? `?${qs}` : ''}`, {
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error(`CSV export failed (${res.status})`);
      return res.text();
    },

    async exportSummaryCsv() {
      const res = await fetch(`${root}/api/summary/export`, {
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error(`CSV export failed (${res.status})`);
      return res.text();
    },

    async createEvent(payload) {
      const res = await fetch(`${root}/api/events`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });
      const data = await parseResponse(res);
      return data.event;
    },

    async publishEvent(eventId) {
      const res = await fetch(`${root}/api/events/${encodeURIComponent(eventId)}/publish`, {
        method: 'PATCH',
        headers: authHeaders(),
      });
      const data = await parseResponse(res);
      return data.event;
    },

    async createBooking(payload) {
      const res = await fetch(`${root}/api/bookings`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });
      const data = await parseResponse(res);
      return data.booking;
    },

    async payBookingMock(reference, paymentPayload = { method: 'MOCK_CARD', cardLast4: '4242' }) {
      const res = await fetch(`${root}/api/bookings/${encodeURIComponent(reference)}/pay`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(paymentPayload),
      });
      const data = await parseResponse(res);
      return data.booking;
    },

    async checkInBooking(reference) {
      const res = await fetch(`${root}/api/bookings/${encodeURIComponent(reference)}/checkin`, {
        method: 'POST',
        headers: authHeaders(),
      });
      const data = await parseResponse(res);
      return data.booking;
    },

    async cancelBooking(reference) {
      const res = await fetch(`${root}/api/bookings/${encodeURIComponent(reference)}/cancel`, {
        method: 'POST',
        headers: authHeaders(),
      });
      return parseResponse(res);
    },

    async refundBooking(reference, payload = {}) {
      const res = await fetch(`${root}/api/bookings/${encodeURIComponent(reference)}/refund`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });
      const data = await parseResponse(res);
      return data.booking;
    },

    async listWaitlist(eventId, tierId) {
      const res = await fetch(
        `${root}/api/events/${encodeURIComponent(eventId)}/tiers/${encodeURIComponent(tierId)}/waitlist`
      );
      const data = await parseResponse(res);
      return data.waitlist || [];
    },

    async joinWaitlist(eventId, tierId, payload) {
      const res = await fetch(
        `${root}/api/events/${encodeURIComponent(eventId)}/tiers/${encodeURIComponent(tierId)}/waitlist`,
        {
          method: 'POST',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(payload),
        }
      );
      return parseResponse(res);
    },

    async releaseSeats(eventId, tierId, { seatsToRelease = 1, autoPromote = true } = {}) {
      const res = await fetch(
        `${root}/api/events/${encodeURIComponent(eventId)}/tiers/${encodeURIComponent(tierId)}/release`,
        {
          method: 'POST',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ seatsToRelease, autoPromote }),
        }
      );
      return parseResponse(res);
    },

    async promoteWaitlist(eventId, tierId) {
      const res = await fetch(
        `${root}/api/events/${encodeURIComponent(eventId)}/tiers/${encodeURIComponent(tierId)}/waitlist/promote`,
        {
          method: 'POST',
          headers: authHeaders(),
        }
      );
      return parseResponse(res);
    },

    async cancelWaitlistEntry(eventId, tierId, entryId) {
      const res = await fetch(
        `${root}/api/events/${encodeURIComponent(eventId)}/tiers/${encodeURIComponent(tierId)}/waitlist/${encodeURIComponent(entryId)}/cancel`,
        { method: 'POST', headers: authHeaders() }
      );
      return parseResponse(res);
    },
  };
}
