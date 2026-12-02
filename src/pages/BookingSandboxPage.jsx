import React, { useEffect, useState } from 'react';
import { formatMoney } from '../domain/inventory.js';
import { BookingStates } from '../domain/bookingStateMachine.js';
import StatusBadge from '../components/StatusBadge.jsx';

export default function BookingSandboxPage({
  events,
  bookings,
  waitlistEntries = [],
  selectedEventId,
  onSelectEventId,
  onBook,
  onPayMock,
  onCheckIn,
  onCancelBooking,
  onJoinWaitlist,
  onReleaseAndPromote,
  onPromoteNext,
  onRefundBooking,
  onCancelWaitlistEntry,
  onExpirePending,
  onUpdateTicketTier,
  onGetBookingReceipt,
  currentUser,
  feedback,
}) {
  const event = events.find((e) => e.id === selectedEventId) || events[0];
  const tiers = event
    ? event.tiers instanceof Map
      ? Array.from(event.tiers.values())
      : event.tiers || []
    : [];

  const [selectedTierId, setSelectedTierId] = useState(tiers[0]?.id || '');
  const [attendeeName, setAttendeeName] = useState('Ada Okafor');
  const [attendeeEmail, setAttendeeEmail] = useState('ada@example.ng');
  const [quantity, setQuantity] = useState(1);
  const [holdWindowMinutes, setHoldWindowMinutes] = useState(15);
  const [tierName, setTierName] = useState('');
  const [tierPriceNaira, setTierPriceNaira] = useState('');
  const [tierCapacity, setTierCapacity] = useState('');
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [receiptError, setReceiptError] = useState('');
  const isStaffOrOrganizer =
    currentUser?.role === 'STAFF' || currentUser?.role === 'ORGANIZER';
  const isStaff = currentUser?.role === 'STAFF';
  const visibleBookings =
    currentUser?.role === 'ATTENDEE'
      ? bookings.filter(
          (booking) =>
            String(booking.attendeeEmail).toLowerCase() ===
            String(currentUser.email).toLowerCase()
        )
      : bookings;

  if (!event) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        No events available yet. Create and publish an event in the Catalog tab first.
      </div>
    );
  }

  const activeTier = tiers.find((t) => t.id === selectedTierId) || tiers[0];

  useEffect(() => {
    if (activeTier) {
      setTierName(activeTier.name || '');
      setTierPriceNaira(
        Number.isInteger(activeTier.priceCents)
          ? (activeTier.priceCents / 100).toString()
          : ''
      );
      setTierCapacity(String(activeTier.capacity || ''));
    }
  }, [activeTier?.id, activeTier?.name, activeTier?.priceCents, activeTier?.capacity]);

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    if (!activeTier) return;
    await onBook({
      eventId: event.id,
      tierId: activeTier.id,
      attendeeName: attendeeName.trim(),
      attendeeEmail: attendeeEmail.trim(),
      quantity: Number(quantity),
    });
  };

  const handleOpenReceipt = async (reference) => {
    setReceiptError('');
    try {
      if (typeof onGetBookingReceipt !== 'function') return;
      const receipt = await onGetBookingReceipt(reference);
      setSelectedReceipt(receipt);
    } catch (err) {
      setReceiptError(err.message || 'Unable to load receipt.');
      setSelectedReceipt(null);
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
              const nextEvt = events.find((item) => item.id === e.target.value);
              const nextTiers = nextEvt?.tiers instanceof Map
                ? Array.from(nextEvt.tiers.values())
                : nextEvt?.tiers || [];
              if (nextTiers[0]) setSelectedTierId(nextTiers[0].id);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900"
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title} ({ev.city}) {ev.published === false ? '[DRAFT]' : ''}
              </option>
            ))}
          </select>
        </div>
        <div className="text-xs text-slate-600">
          <p className="font-semibold text-slate-900">{event.venue}</p>
          <p>Book, pay, check in CONFIRMED guests, release seats &amp; promote FIFO waitlist.</p>
        </div>
        {typeof onExpirePending === 'function' && isStaffOrOrganizer && (
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="0"
              value={holdWindowMinutes}
              onChange={(e) => setHoldWindowMinutes(e.target.value)}
              className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
              aria-label="Hold window minutes"
            />
            <button
              type="button"
              onClick={() => onExpirePending(Number(holdWindowMinutes))}
              className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-500 cursor-pointer"
            >
              Expire Stale Holds
            </button>
          </div>
        )}
      </div>

      {feedback && (
        <div className={`rounded-xl border px-4 py-3 text-sm font-medium ${alertStyles[feedback.type] || alertStyles.info}`}>
          {feedback.text}
        </div>
      )}

      {(selectedReceipt || receiptError) && (
        <aside className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 shadow-sm" aria-label="Booking receipt">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Ticket Receipt / Pass</h3>
              {receiptError && (
                <p className="mt-2 text-sm font-semibold text-rose-700">{receiptError}</p>
              )}
              {selectedReceipt && (
                <p className="mt-1 font-mono text-sm font-bold text-indigo-700">
                  {selectedReceipt.reference}
                </p>
              )}
            </div>
            {selectedReceipt && (
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="rounded-lg border border-indigo-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-indigo-100 cursor-pointer"
              >
                Close
              </button>
            )}
          </div>
          {selectedReceipt && (
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
              {[
                ['Event', selectedReceipt.eventTitle],
                ['City', selectedReceipt.city],
                ['Venue', selectedReceipt.venue],
                ['Starts At', selectedReceipt.startsAt],
                ['Tier', selectedReceipt.tierName],
                ['Attendee', selectedReceipt.attendeeName],
                ['Attendee Email', selectedReceipt.attendeeEmail],
                ['Quantity', selectedReceipt.quantity],
                ['Unit Price', `${selectedReceipt.unitPriceCents} kobo — ${selectedReceipt.unitPriceDisplay}`],
                ['Total', `${selectedReceipt.totalCents} kobo — ${selectedReceipt.totalDisplay}`],
                ['Status', selectedReceipt.status],
                ['Created At', selectedReceipt.createdAt],
                ['Confirmed At', selectedReceipt.confirmedAt || '—'],
                ['Checked In At', selectedReceipt.checkedInAt || '—'],
                ['Cancelled At', selectedReceipt.cancelledAt || '—'],
                ['Refunded At', selectedReceipt.refundedAt || '—'],
                ['Expired At', selectedReceipt.expiredAt || '—'],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg border border-indigo-100 bg-white px-3 py-2">
                  <dt className="text-xs font-semibold uppercase text-slate-500">{label}</dt>
                  <dd className="mt-1 break-words font-medium text-slate-900">{String(value)}</dd>
                </div>
              ))}
            </dl>
          )}
        </aside>
      )}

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
          </div>
        ))}
      </div>

      {typeof onUpdateTicketTier === 'function' && activeTier && isStaffOrOrganizer && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onUpdateTicketTier(event.id, activeTier.id, {
              name: tierName.trim(),
              priceCents: Math.round(Number(tierPriceNaira || 0) * 100),
              capacity: Number(tierCapacity),
            });
          }}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <h3 className="mb-3 font-bold text-slate-900">Edit Ticket Tier — {activeTier.name}</h3>
          <div className="flex flex-wrap gap-3">
            <input
              type="text"
              required
              value={tierName}
              onChange={(e) => setTierName(e.target.value)}
              className="min-w-48 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              placeholder="Tier name"
            />
            <input
              type="number"
              min="0"
              step="0.01"
              value={tierPriceNaira}
              onChange={(e) => setTierPriceNaira(e.target.value)}
              className="w-36 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              placeholder="Price (₦)"
            />
            <input
              type="number"
              min="1"
              value={tierCapacity}
              onChange={(e) => setTierCapacity(e.target.value)}
              className="w-36 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              placeholder="Capacity"
            />
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              Update Tier
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleBookSubmit} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900">Reserve or Join Waitlist — {activeTier?.name}</h3>
          <div className="grid gap-3 sm:grid-cols-3">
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
            <input
              type="number"
              min="1"
              max="20"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 cursor-pointer"
            >
              Create Booking
            </button>
            {typeof onJoinWaitlist === 'function' && (
              <button
                type="button"
                onClick={() =>
                  onJoinWaitlist({
                    eventId: event.id,
                    tierId: activeTier.id,
                    attendeeName: attendeeName.trim(),
                    attendeeEmail: attendeeEmail.trim(),
                    desiredQuantity: Number(quantity),
                  })
                }
                className="rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                Join FIFO Waitlist
              </button>
            )}
          </div>
        </form>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-slate-900">FIFO Waitlist &amp; Seat Release</h3>
            <div className="flex flex-wrap gap-2">
              {typeof onReleaseAndPromote === 'function' && isStaffOrOrganizer && (
                <button
                  type="button"
                  onClick={() => onReleaseAndPromote(event.id, activeTier.id, 1, true)}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
                >
                  Release 1 Seat &amp; Auto-Promote
                </button>
              )}
              {typeof onPromoteNext === 'function' && isStaffOrOrganizer && (
                <button
                  type="button"
                  onClick={() => onPromoteNext(event.id, activeTier.id)}
                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
                >
                  Promote Next
                </button>
              )}
            </div>
          </div>

          {waitlistEntries.length === 0 ? (
            <p className="text-xs text-slate-500">No waiting attendees in this tier.</p>
          ) : (
            <div className="space-y-1.5">
              {waitlistEntries.map((item) => (
                <div
                  key={item.id}
                  className="text-xs rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 flex items-center justify-between"
                >
                  <span>
                    <strong>#{item.position}</strong> {item.attendeeName} ({item.attendeeEmail})
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="font-semibold">Qty: {item.desiredQuantity}</span>
                    {typeof onCancelWaitlistEntry === 'function' && (
                      <button
                        type="button"
                        onClick={() => onCancelWaitlistEntry(event.id, activeTier.id, item.id)}
                        className="rounded border border-amber-300 bg-white px-2 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
                      >
                        Leave
                      </button>
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {visibleBookings.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm overflow-x-auto">
          <h3 className="font-bold text-slate-900 mb-3">Bookings ({visibleBookings.length})</h3>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2 pr-4">Ref</th>
                <th className="py-2 pr-4">Attendee</th>
                <th className="py-2 pr-4">Total</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleBookings.map((b) => (
                <tr key={b.id || b.reference}>
                  <td className="py-2.5 pr-4 font-mono font-semibold">{b.reference}</td>
                  <td className="py-2.5 pr-4">{b.attendeeName}</td>
                  <td className="py-2.5 pr-4">{formatMoney(b.totalCents)}</td>
                  <td className="py-2.5 pr-4">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="py-2.5 text-right space-x-2">
                    {b.status === BookingStates.PENDING && typeof onPayMock === 'function' && (
                      <button
                        type="button"
                        onClick={() => onPayMock(b.reference)}
                        className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                      >
                        Confirm Hold / Pay
                      </button>
                    )}
                    {b.status === BookingStates.CONFIRMED && typeof onCheckIn === 'function' && isStaff && (
                      <button
                        type="button"
                        onClick={() => onCheckIn(b.reference)}
                        className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
                      >
                        Check In
                      </button>
                    )}
                    {(b.status === BookingStates.PENDING || b.status === BookingStates.CONFIRMED) && (
                      <button
                        type="button"
                        onClick={() => onCancelBooking(b.reference)}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                    {b.status === BookingStates.CANCELLED && typeof onRefundBooking === 'function' && isStaffOrOrganizer && (
                      <button
                        type="button"
                        onClick={() => onRefundBooking(b.reference)}
                        className="rounded-lg bg-violet-600 px-3 py-1 text-xs font-semibold text-white hover:bg-violet-500 cursor-pointer"
                      >
                        Refund
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleOpenReceipt(b.reference)}
                      className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                    >
                      Receipt
                    </button>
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
