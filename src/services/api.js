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

  return {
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
      const res = await fetch(`${root}/api/summary`);
      const data = await parseResponse(res);
      return data.summary;
    },

    async expirePendingBookings(olderThanMinutes = 15) {
      const res = await fetch(`${root}/api/bookings/expire-stale`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ olderThanMinutes }),
      });
      return parseResponse(res);
    },

    async updateTicketTier(eventId, tierId, payload) {
      const res = await fetch(
        `${root}/api/events/${encodeURIComponent(eventId)}/tiers/${encodeURIComponent(tierId)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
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
      const res = await fetch(`${root}/api/bookings/export${qs ? `?${qs}` : ''}`);
      if (!res.ok) throw new Error(`CSV export failed (${res.status})`);
      return res.text();
    },

    async exportSummaryCsv() {
      const res = await fetch(`${root}/api/summary/export`);
      if (!res.ok) throw new Error(`CSV export failed (${res.status})`);
      return res.text();
    },

    async createEvent(payload) {
      const res = await fetch(`${root}/api/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await parseResponse(res);
      return data.event;
    },

    async publishEvent(eventId) {
      const res = await fetch(`${root}/api/events/${encodeURIComponent(eventId)}/publish`, {
        method: 'PATCH',
      });
      const data = await parseResponse(res);
      return data.event;
    },

    async createBooking(payload) {
      const res = await fetch(`${root}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await parseResponse(res);
      return data.booking;
    },

    async payBookingMock(reference, paymentPayload = { method: 'MOCK_CARD', cardLast4: '4242' }) {
      const res = await fetch(`${root}/api/bookings/${encodeURIComponent(reference)}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(paymentPayload),
      });
      const data = await parseResponse(res);
      return data.booking;
    },

    async checkInBooking(reference) {
      const res = await fetch(`${root}/api/bookings/${encodeURIComponent(reference)}/checkin`, {
        method: 'POST',
      });
      const data = await parseResponse(res);
      return data.booking;
    },

    async cancelBooking(reference) {
      const res = await fetch(`${root}/api/bookings/${encodeURIComponent(reference)}/cancel`, {
        method: 'POST',
      });
      return parseResponse(res);
    },

    async refundBooking(reference, payload = {}) {
      const res = await fetch(`${root}/api/bookings/${encodeURIComponent(reference)}/refund`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
          headers: { 'Content-Type': 'application/json' },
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
          headers: { 'Content-Type': 'application/json' },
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
        }
      );
      return parseResponse(res);
    },

    async cancelWaitlistEntry(eventId, tierId, entryId) {
      const res = await fetch(
        `${root}/api/events/${encodeURIComponent(eventId)}/tiers/${encodeURIComponent(tierId)}/waitlist/${encodeURIComponent(entryId)}/cancel`,
        { method: 'POST' }
      );
      return parseResponse(res);
    },
  };
}
