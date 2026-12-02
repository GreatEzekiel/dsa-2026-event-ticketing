import React, { useState } from 'react';
import { formatMoney } from '../domain/inventory.js';

export default function BookingSandboxPage({
  catalog,
  selectedEventId,
  onSelectEventId,
  onMutate,
}) {
  const events = catalog.listEvents();
  const event = catalog.getEvent(selectedEventId || events[0]?.id);
  const tiers = Array.from(event.tiers.values());

  const [selectedTierId, setSelectedTierId] = useState(tiers[0]?.id || '');
  const [attendeeName, setAttendeeName] = useState('Ada Okafor');
  const [attendeeEmail, setAttendeeEmail] = useState('ada@example.ng');
  const [quantity, setQuantity] = useState(1);
  const [lookupRef, setLookupRef] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [feedback, setFeedback] = useState({
    type: 'info',
    text: 'Build 1 Domain Lab: Reserve seats, trigger SOLD_OUT, join the FIFO waitlist, look up refs via Map.get, or cancel to free seats.',
  });

  const activeTier = event.tiers.get(selectedTierId) || tiers[0];
  const bookings = Array.from(catalog.bookingsByRef.values()).reverse();
  const waitlistEntries = activeTier ? activeTier.waitlist.toArray() : [];

  const handleBook = (e) => {
    e.preventDefault();
    try {
      const booking = catalog.bookTickets({
        eventId: event.id,
        tierId: activeTier.id,
        attendeeName: attendeeName.trim(),
        attendeeEmail: attendeeEmail.trim(),
        quantity: Number(quantity),
      });
      setLookupRef(booking.reference);
      setFeedback({
        type: 'success',
        text: `Booked ${booking.quantity}x ${booking.tierName} (${booking.reference}) for ${formatMoney(booking.totalCents)}.`,
      });
      onMutate();
    } catch (err) {
      setFeedback({ type: 'error', text: `[${err.code}] ${err.message}` });
    }
  };

  const handleJoinWaitlist = () => {
    try {
      const res = catalog.joinWaitlist({
        eventId: event.id,
        tierId: activeTier.id,
        attendeeName: attendeeName.trim(),
        attendeeEmail: attendeeEmail.trim(),
        desiredQuantity: Number(quantity),
      });
      setFeedback({
        type: 'info',
        text: `${res.entry.attendeeName} joined FIFO waitlist at position #${res.position}.`,
      });
      onMutate();
    } catch (err) {
      setFeedback({ type: 'error', text: `[${err.code}] ${err.message}` });
    }
  };

  const handleCancel = (reference) => {
    try {
      const res = catalog.cancelBooking(reference);
      const nextMsg = res.nextInWaitlist
        ? ` Next in FIFO waitlist: ${res.nextInWaitlist.attendeeName}.`
        : '';
      setFeedback({
        type: 'success',
        text: `Cancelled ${reference}. Remaining seats: ${res.seatsRemaining}.${nextMsg}`,
      });
      onMutate();
    } catch (err) {
      setFeedback({ type: 'error', text: `[${err.code}] ${err.message}` });
    }
  };

  const handleLookup = (e) => {
    e.preventDefault();
    try {
      const found = catalog.findBookingByReference(lookupRef.trim().toUpperCase());
      setLookupResult(found);
      setFeedback({ type: 'success', text: `Found ${found.reference} via Map.get.` });
    } catch (err) {
      setLookupResult(null);
      setFeedback({ type: 'error', text: `[${err.code}] ${err.message}` });
    }
  };

  const alertStyles = {
    success: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    error: 'bg-rose-50 border-rose-200 text-rose-900',
    info: 'bg-indigo-50 border-indigo-200 text-indigo-900',
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">Active Event</label>
          <select
            value={event.id}
            onChange={(e) => {
              onSelectEventId(e.target.value);
              const nextEvt = catalog.getEvent(e.target.value);
              const firstT = Array.from(nextEvt.tiers.values())[0];
              if (firstT) setSelectedTierId(firstT.id);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900"
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title} ({ev.city})
              </option>
            ))}
          </select>
        </div>
        <div className="text-xs text-slate-600">
          <p className="font-semibold text-slate-900">{event.venue}</p>
          <p>Changes here sync live with the Build 2 Search &amp; Merge Sort catalog.</p>
        </div>
      </div>

      <div className={`rounded-xl border px-4 py-3 text-sm font-medium ${alertStyles[feedback.type]}`}>
        {feedback.text}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {tiers.map((tier) => (
          <div
            key={tier.id}
            onClick={() => setSelectedTierId(tier.id)}
            className={`rounded-xl border p-5 bg-white shadow-sm cursor-pointer ${
              tier.id === activeTier?.id ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">{tier.name}</h3>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                {tier.seatsRemaining} / {tier.capacity} left
              </span>
            </div>
            <p className="mt-2 text-lg font-extrabold text-slate-900">{formatMoney(tier.priceCents)}</p>
            <p className="text-xs text-slate-500 mt-1">Waitlist queued: {tier.waitlist.size}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleBook} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900">Reserve — {activeTier?.name}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={attendeeName}
              onChange={(e) => setAttendeeName(e.target.value)}
              placeholder="Attendee Name"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="email"
              required
              value={attendeeEmail}
              onChange={(e) => setAttendeeEmail(e.target.value)}
              placeholder="Attendee Email"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <input
            type="number"
            min="1"
            max="20"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="w-28 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 cursor-pointer"
            >
              Book Tickets
            </button>
            <button
              type="button"
              onClick={handleJoinWaitlist}
              className="rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
            >
              Join FIFO Waitlist
            </button>
          </div>
        </form>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900">Booking Lookup &amp; FIFO Queue</h3>
          <form onSubmit={handleLookup} className="flex gap-2">
            <input
              type="text"
              value={lookupRef}
              onChange={(e) => setLookupRef(e.target.value)}
              placeholder="TKT-XXXXXX"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase"
            />
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white cursor-pointer"
            >
              Lookup
            </button>
          </form>
          {lookupResult && (
            <p className="text-xs bg-slate-50 border border-slate-200 rounded-lg p-3 font-mono">
              {lookupResult.reference} • {lookupResult.attendeeName} • {lookupResult.status}
            </p>
          )}
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase text-slate-500">
              Waitlist ({waitlistEntries.length})
            </p>
            {waitlistEntries.map((item) => (
              <div
                key={item.id}
                className="text-xs rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 flex justify-between"
              >
                <span>
                  #{item.position} {item.attendeeName}
                </span>
                <span>Qty: {item.desiredQuantity}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {bookings.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm overflow-x-auto">
          <h3 className="font-bold text-slate-900 mb-3">Bookings ({bookings.length})</h3>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2 pr-4">Ref</th>
                <th className="py-2 pr-4">Attendee</th>
                <th className="py-2 pr-4">Total</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="py-2 pr-4 font-mono font-semibold">{b.reference}</td>
                  <td className="py-2 pr-4">{b.attendeeName}</td>
                  <td className="py-2 pr-4">{formatMoney(b.totalCents)}</td>
                  <td className="py-2 pr-4 text-xs font-semibold">{b.status}</td>
                  <td className="py-2 text-right">
                    {b.status === 'CONFIRMED' && (
                      <button
                        type="button"
                        onClick={() => handleCancel(b.reference)}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
