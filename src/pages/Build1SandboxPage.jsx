import React, { useRef, useState } from 'react';
import { EventCatalog, formatMoney } from '../domain/inventory.js';
import { createBrowserId, createBrowserBookingReference } from '../domain/browserIds.js';

function createInitialCatalog() {
  const catalog = new EventCatalog({
    idGenerator: createBrowserId,
    refGenerator: createBrowserBookingReference,
  });

  const event = catalog.createEvent({
    title: 'Awka Innovation & SME Bootcamp',
    city: 'Awka',
    venue: 'Prof. Kenneth Dike E-Library Auditorium, Awka',
    startsAt: '2026-12-06T11:00:00Z',
    tiers: [
      { name: 'Bootcamp Standard', priceCents: 180000, capacity: 4 },
      { name: 'Mentor Plus VIP', priceCents: 650000, capacity: 2 },
    ],
  });

  return { catalog, eventId: event.id };
}

export default function Build1SandboxPage() {
  const storeRef = useRef(null);
  if (!storeRef.current) {
    storeRef.current = createInitialCatalog();
  }

  const [tick, setTick] = useState(0);
  const [selectedTierId, setSelectedTierId] = useState(() => {
    const evt = storeRef.current.catalog.getEvent(storeRef.current.eventId);
    return Array.from(evt.tiers.keys())[0];
  });
  const [attendeeName, setAttendeeName] = useState('Ada Okafor');
  const [attendeeEmail, setAttendeeEmail] = useState('ada@example.ng');
  const [quantity, setQuantity] = useState(1);
  const [lookupRef, setLookupRef] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [feedback, setFeedback] = useState({
    type: 'info',
    text: 'Ready: Test capacity enforcement, O(1) Map lookup, and FIFO linked-list waitlists.',
  });

  const refresh = () => setTick((n) => n + 1);

  const { catalog, eventId } = storeRef.current;
  const event = catalog.getEvent(eventId);
  const tiers = Array.from(event.tiers.values());
  const activeTier = event.tiers.get(selectedTierId) || tiers[0];
  const bookings = Array.from(catalog.bookingsByRef.values()).reverse();
  const waitlistEntries = activeTier ? activeTier.waitlist.toArray() : [];

  const handleBook = (e) => {
    e.preventDefault();
    try {
      const booking = catalog.bookTickets({
        eventId,
        tierId: activeTier.id,
        attendeeName: attendeeName.trim(),
        attendeeEmail: attendeeEmail.trim(),
        quantity: Number(quantity),
      });
      setLookupRef(booking.reference);
      setFeedback({
        type: 'success',
        text: `Confirmed ${booking.quantity}x ${booking.tierName} for ${booking.attendeeName} (${booking.reference}) — Total: ${formatMoney(booking.totalCents)}`,
      });
      refresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: `[${err.code}] ${err.message}`,
      });
    }
  };

  const handleJoinWaitlist = () => {
    try {
      const res = catalog.joinWaitlist({
        eventId,
        tierId: activeTier.id,
        attendeeName: attendeeName.trim(),
        attendeeEmail: attendeeEmail.trim(),
        desiredQuantity: Number(quantity),
      });
      setFeedback({
        type: 'info',
        text: `Added ${res.entry.attendeeName} to FIFO waitlist for ${activeTier.name} at position #${res.position}.`,
      });
      refresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: `[${err.code}] ${err.message}`,
      });
    }
  };

  const handleCancel = (reference) => {
    try {
      const res = catalog.cancelBooking(reference);
      const nextMsg = res.nextInWaitlist
        ? ` Next in FIFO waitlist: ${res.nextInWaitlist.attendeeName} (${res.nextInWaitlist.attendeeEmail}).`
        : ' Waitlist is currently empty.';
      setFeedback({
        type: 'success',
        text: `Cancelled ${reference}. Seats remaining in tier: ${res.seatsRemaining}.${nextMsg}`,
      });
      refresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: `[${err.code}] ${err.message}`,
      });
    }
  };

  const handleLookup = (e) => {
    e.preventDefault();
    try {
      const found = catalog.findBookingByReference(lookupRef.trim().toUpperCase());
      setLookupResult(found);
      setFeedback({
        type: 'success',
        text: `O(1) Map.get hit for reference ${found.reference}.`,
      });
    } catch (err) {
      setLookupResult(null);
      setFeedback({
        type: 'error',
        text: `[${err.code}] ${err.message}`,
      });
    }
  };

  // Keep tick referenced so React re-renders snapshots cleanly
  void tick;

  const alertStyles = {
    success: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    error: 'bg-rose-50 border-rose-200 text-rose-900',
    info: 'bg-indigo-50 border-indigo-200 text-indigo-900',
  };

  return (
    <div className="space-y-6">
      {/* Event Header */}
      <section className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-semibold text-emerald-800">
              {event.city}
            </span>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">{event.title}</h1>
            <p className="text-sm text-slate-600 mt-1">{event.venue}</p>
          </div>
          <div className="rounded-xl bg-slate-900 text-white px-4 py-3 text-xs space-y-1">
            <p className="text-slate-400 uppercase tracking-wider font-semibold">Domain Invariants</p>
            <p>Currency: Whole Kobo Integers (No Floats)</p>
            <p>Lookup: Map O(1) • Waitlist: Linked List FIFO</p>
          </div>
        </div>
      </section>

      {/* Live Status Banner */}
      <div className={`rounded-xl border px-4 py-3 text-sm font-medium ${alertStyles[feedback.type]}`}>
        {feedback.text}
      </div>

      {/* Tiers Grid */}
      <section className="grid gap-4 sm:grid-cols-2">
        {tiers.map((tier) => {
          const isSelected = tier.id === activeTier.id;
          return (
            <div
              key={tier.id}
              onClick={() => setSelectedTierId(tier.id)}
              className={`rounded-xl border p-5 bg-white shadow-sm cursor-pointer transition ${
                isSelected
                  ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-900">{tier.name}</h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    tier.isSoldOut
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {tier.seatsRemaining} / {tier.capacity} left
                </span>
              </div>
              <p className="mt-2 text-xl font-extrabold text-slate-900">
                {formatMoney(tier.priceCents)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Stored as {tier.priceCents.toLocaleString()} kobo • Waitlist queued: {tier.waitlist.size}
              </p>
            </div>
          );
        })}
      </section>

      {/* Booking & Lookup Controls */}
      <section className="grid gap-6 lg:grid-cols-2">
        {/* Book or Join Waitlist */}
        <form
          onSubmit={handleBook}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
        >
          <h3 className="text-base font-bold text-slate-900">
            Reserve Seats — {activeTier.name}
          </h3>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Attendee Name
              </label>
              <input
                type="text"
                required
                value={attendeeName}
                onChange={(e) => setAttendeeName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Attendee Email
              </label>
              <input
                type="email"
                required
                value={attendeeEmail}
                onChange={(e) => setAttendeeEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Seat Quantity
            </label>
            <input
              type="number"
              min="1"
              max="10"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-28 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 transition cursor-pointer"
            >
              Book Tickets ({formatMoney(activeTier.priceCents * Math.max(1, Number(quantity) || 1))})
            </button>

            <button
              type="button"
              onClick={handleJoinWaitlist}
              className="rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 transition cursor-pointer"
            >
              Join FIFO Waitlist
            </button>
          </div>
        </form>

        {/* O(1) Map Lookup */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900">
            Fast O(1) Booking Lookup (<code>Map.get</code>)
          </h3>

          <form onSubmit={handleLookup} className="flex gap-2">
            <input
              type="text"
              placeholder="e.g. TKT-9X4K2M"
              value={lookupRef}
              onChange={(e) => setLookupRef(e.target.value)}
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 transition cursor-pointer"
            >
              Find Ref
            </button>
          </form>

          {lookupResult && (
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 text-xs space-y-1">
              <p className="font-mono font-bold text-slate-900">{lookupResult.reference}</p>
              <p>
                Attendee: <span className="font-semibold">{lookupResult.attendeeName}</span> (
                {lookupResult.attendeeEmail})
              </p>
              <p>
                Tier: {lookupResult.tierName} &bull; Qty: {lookupResult.quantity} &bull; Total:{' '}
                {formatMoney(lookupResult.totalCents)}
              </p>
              <p>
                Status:{' '}
                <span className="font-semibold text-emerald-700">{lookupResult.status}</span>
              </p>
            </div>
          )}

          {/* Active Tier FIFO Waitlist */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              FIFO Waitlist Queue — {activeTier.name} ({waitlistEntries.length})
            </h4>
            {waitlistEntries.length === 0 ? (
              <p className="text-xs text-slate-500">No attendees waiting in this tier queue.</p>
            ) : (
              <ol className="space-y-1.5 text-xs">
                {waitlistEntries.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between rounded-lg bg-amber-50 border border-amber-200 px-3 py-2"
                  >
                    <span>
                      <strong className="text-amber-900">#{item.position}</strong>{' '}
                      {item.attendeeName} ({item.attendeeEmail})
                    </span>
                    <span className="font-semibold text-amber-800">
                      Wants {item.desiredQuantity}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </section>

      {/* Bookings Ledger */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 mb-3">
          Booking Registry ({bookings.length})
        </h3>
        {bookings.length === 0 ? (
          <p className="text-sm text-slate-500">
            No bookings created yet. Reserve tickets above to populate the Map registry.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">Reference</th>
                  <th className="py-2 pr-4">Attendee</th>
                  <th className="py-2 pr-4">Tier &amp; Qty</th>
                  <th className="py-2 pr-4">Total</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 pr-4 font-mono font-semibold">{b.reference}</td>
                    <td className="py-2.5 pr-4">{b.attendeeName}</td>
                    <td className="py-2.5 pr-4">
                      {b.tierName} &times; {b.quantity}
                    </td>
                    <td className="py-2.5 pr-4 font-medium">{formatMoney(b.totalCents)}</td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          b.status === 'CONFIRMED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      {b.status === 'CONFIRMED' && (
                        <button
                          type="button"
                          onClick={() => handleCancel(b.reference)}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                        >
                          Cancel &amp; Free Seats
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
