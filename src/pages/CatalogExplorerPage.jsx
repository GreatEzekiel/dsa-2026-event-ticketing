import React, { useEffect, useMemo, useState } from 'react';
import FilterBar from '../components/FilterBar.jsx';
import EventCard from '../components/EventCard.jsx';
import { extractCities, searchAndSortEvents } from '../domain/search.js';
import { formatMoney } from '../domain/inventory.js';
import StatusBadge from '../components/StatusBadge.jsx';

export default function CatalogExplorerPage({
  events,
  onInspectEvent,
  onPublishEvent,
  onCreateEvent,
  onFilteredCountChange,
  bookings = [],
  summary = null,
  onRefundBooking,
  onExpirePending,
  onExportBookingsCsv,
  onExportSummaryCsv,
  currentUser,
}) {
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('ALL');
  const [maxPriceNaira, setMaxPriceNaira] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortKey, setSortKey] = useState('dateAsc');
  const [bookingQuery, setBookingQuery] = useState('');
  const [bookingStatus, setBookingStatus] = useState('ALL');

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCity, setNewCity] = useState('Lagos');
  const [newVenue, setNewVenue] = useState('Landmark Event Centre');
  const [newPriceNaira, setNewPriceNaira] = useState('3500');
  const [newCapacity, setNewCapacity] = useState('25');

  const cities = useMemo(() => extractCities(events), [events]);

  const maxPriceCents = useMemo(() => {
    if (maxPriceNaira === '' || Number.isNaN(Number(maxPriceNaira))) {
      return null;
    }
    return Math.round(Number(maxPriceNaira) * 100);
  }, [maxPriceNaira]);

  const displayedEvents = useMemo(
    () =>
      searchAndSortEvents(
        events,
        { query, city, maxPriceCents, onlyAvailable },
        sortKey
      ),
    [events, query, city, maxPriceCents, onlyAvailable, sortKey]
  );

  useEffect(() => {
    if (typeof onFilteredCountChange === 'function') {
      onFilteredCountChange(displayedEvents.length);
    }
  }, [displayedEvents.length, onFilteredCountChange]);

  const handleReset = () => {
    setQuery('');
    setCity('ALL');
    setMaxPriceNaira('');
    setOnlyAvailable(false);
    setSortKey('dateAsc');
  };

  const displayedBookings = useMemo(() => {
    const queryText = bookingQuery.trim().toLowerCase();
    return bookings.filter((booking) => {
      const statusMatches =
        bookingStatus === 'ALL' || booking.status === bookingStatus;
      if (!statusMatches) return false;
      if (!queryText) return true;
      return [
        booking.reference,
        booking.attendeeName,
        booking.attendeeEmail,
        booking.eventTitle,
        booking.tierName,
      ].some((value) => String(value || '').toLowerCase().includes(queryText));
    });
  }, [bookings, bookingQuery, bookingStatus]);

  const fallbackSummary = useMemo(() => {
    if (summary) return summary;
    let grossPaidCents = 0;
    let refundedCents = 0;
    let totalCapacity = 0;
    let totalSeatsRemaining = 0;
    let checkedInBookingsCount = 0;
    for (const event of events) {
      for (const tier of event.tiers || []) {
        totalCapacity += Number(tier.capacity || 0);
        totalSeatsRemaining += Number(tier.seatsRemaining || 0);
      }
    }
    for (const booking of bookings) {
      if (['CONFIRMED', 'CHECKED_IN', 'REFUNDED'].includes(booking.status)) {
        grossPaidCents += Number(booking.totalCents || 0);
      }
      if (booking.status === 'REFUNDED') refundedCents += Number(booking.totalCents || 0);
      if (booking.status === 'CHECKED_IN') checkedInBookingsCount += 1;
    }
    return {
      grossPaidCents,
      refundedCents,
      netRetainedCents: grossPaidCents - refundedCents,
      totalCapacity,
      totalSeatsRemaining,
      totalWaitlistWaiting: events.reduce(
        (total, event) =>
          total + (event.tiers || []).reduce((sum, tier) => sum + Number(tier.waitlistCount || 0), 0),
        0
      ),
      checkedInBookingsCount,
      bookingsCount: bookings.length,
      eventsCount: events.length,
    };
  }, [summary, events, bookings]);

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!newTitle.trim() || typeof onCreateEvent !== 'function') return;
    await onCreateEvent({
      title: newTitle.trim(),
      city: newCity.trim(),
      venue: newVenue.trim(),
      startsAt: '2026-12-28T15:00:00Z',
      published: false,
      tiers: [
        {
          name: 'Standard Pass',
          priceCents: Math.round(Number(newPriceNaira || 0) * 100),
          capacity: Number(newCapacity || 10),
        },
      ],
    });
    setNewTitle('');
    setShowCreateForm(false);
  };

  const downloadCsv = (csv, filename) => {
    const blob = new Blob([`\uFEFF${csv}`], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleBookingExport = async () => {
    if (typeof onExportBookingsCsv !== 'function') return;
    const csv = await onExportBookingsCsv({
      q: bookingQuery,
      status: bookingStatus,
    });
    downloadCsv(csv, 'eventpulse-bookings.csv');
  };

  const handleSummaryExport = async () => {
    if (typeof onExportSummaryCsv !== 'function') return;
    const csv = await onExportSummaryCsv();
    downloadCsv(csv, 'eventpulse-summary.csv');
  };

  const isOrganizerOrStaff =
    currentUser?.role === 'ORGANIZER' || currentUser?.role === 'STAFF';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {isOrganizerOrStaff ? 'Event management' : 'Discover events'}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-950">
            {isOrganizerOrStaff ? 'Event Catalog & Operations' : 'Find your next event'}
          </h1>
          <p className="text-xs text-slate-600">
            Search by title, city, budget, availability, or date.
          </p>
        </div>
        {isOrganizerOrStaff && (
        <button
          type="button"
          onClick={() => setShowCreateForm((prev) => !prev)}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition cursor-pointer"
        >
          {showCreateForm ? 'Close Event Form' : '+ Create Event'}
        </button>
        )}
      </div>

      {showCreateForm && isOrganizerOrStaff && (
        <form
          onSubmit={handleCreateSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
        >
          <h2 className="text-sm font-bold text-slate-900">Create New Event (Starts as DRAFT)</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <input
              type="text"
              required
              placeholder="Event title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="lg:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              placeholder="City"
              value={newCity}
              onChange={(e) => setNewCity(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              min="0"
              placeholder="Price (₦)"
              value={newPriceNaira}
              onChange={(e) => setNewPriceNaira(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              min="1"
              placeholder="Capacity"
              value={newCapacity}
              onChange={(e) => setNewCapacity(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              required
              placeholder="Venue"
              value={newVenue}
              onChange={(e) => setNewVenue(e.target.value)}
              className="flex-1 min-w-56 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              Save Draft Event
            </button>
          </div>
        </form>
      )}

      {isOrganizerOrStaff && (
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Gross Paid', formatMoney(fallbackSummary.grossPaidCents)],
          ['Refunded', formatMoney(fallbackSummary.refundedCents)],
          ['Net Retained', formatMoney(fallbackSummary.netRetainedCents)],
          ['Seats Remaining', `${fallbackSummary.totalSeatsRemaining} / ${fallbackSummary.totalCapacity}`],
          ['Waiting', fallbackSummary.totalWaitlistWaiting],
          ['Checked In', fallbackSummary.checkedInBookingsCount],
          ['Bookings', fallbackSummary.bookingsCount],
          ['Events', fallbackSummary.eventsCount],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
            <p className="mt-1 text-lg font-extrabold text-slate-900">{value}</p>
          </div>
        ))}
      </section>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        {typeof onExpirePending === 'function' && isOrganizerOrStaff && (
          <button
            type="button"
            onClick={() => onExpirePending(15)}
            className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-500 cursor-pointer"
          >
            Expire Stale Holds
          </button>
        )}
        {typeof onExportSummaryCsv === 'function' && isOrganizerOrStaff && (
          <button
            type="button"
            onClick={handleSummaryExport}
            className="rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            Export Summary CSV
          </button>
        )}
      </div>

      <FilterBar
        query={query}
        onQueryChange={setQuery}
        city={city}
        onCityChange={setCity}
        cities={cities}
        maxPriceNaira={maxPriceNaira}
        onMaxPriceChange={setMaxPriceNaira}
        onlyAvailable={onlyAvailable}
        onOnlyAvailableChange={setOnlyAvailable}
        sortKey={sortKey}
        onSortKeyChange={setSortKey}
        onReset={handleReset}
      />

      {isOrganizerOrStaff && (
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-900">Booking Search &amp; Refunds</h2>
          <div className="flex flex-wrap gap-2">
            <input
              type="search"
              value={bookingQuery}
              onChange={(e) => setBookingQuery(e.target.value)}
              placeholder="Search bookings"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={bookingStatus}
              onChange={(e) => setBookingStatus(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {['ALL', 'PENDING', 'CONFIRMED', 'CHECKED_IN', 'CANCELLED', 'REFUNDED', 'EXPIRED'].map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
            {typeof onExportBookingsCsv === 'function' && isOrganizerOrStaff && (
              <button
                type="button"
                onClick={handleBookingExport}
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                Export Bookings CSV
              </button>
            )}
          </div>
        </div>
        {displayedBookings.length === 0 ? (
          <p className="text-sm text-slate-500">No bookings match this search.</p>
        ) : (
          <div className="grid gap-2">
            {displayedBookings.map((booking) => (
              <div key={booking.id || booking.reference} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{booking.reference} — {booking.attendeeName}</p>
                  <p className="text-xs text-slate-500">{booking.eventTitle} • {formatMoney(booking.totalCents)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={booking.status} />
                  {booking.status === 'CANCELLED' && typeof onRefundBooking === 'function' && (
                    <button
                      type="button"
                      onClick={() => onRefundBooking(booking.reference)}
                      className="rounded-lg bg-violet-600 px-3 py-1 text-xs font-semibold text-white hover:bg-violet-500 cursor-pointer"
                    >
                      Refund
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      )}

      {displayedEvents.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-2">
          <p className="font-bold text-slate-800">No matching events found</p>
          <p className="text-sm text-slate-500">
            Adjust your keyword search, city selection, or maximum price filter.
          </p>
        </div>
      ) : (
        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {displayedEvents.map((ev) => (
            <EventCard
              key={ev.id}
              event={ev}
              onInspectEvent={onInspectEvent}
              onPublishEvent={isOrganizerOrStaff ? onPublishEvent : null}
            />
          ))}
        </section>
      )}
    </div>
  );
}
