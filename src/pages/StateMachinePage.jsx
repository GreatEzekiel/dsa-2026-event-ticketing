import React, { useState } from 'react';
import {
  ALLOWED_TRANSITIONS,
  BookingStates,
  getAllowedNextStates,
} from '../domain/bookingStateMachine.js';
import StatusBadge from '../components/StatusBadge.jsx';

export default function StateMachinePage({ bookings, onTransition }) {
  const [selectedRef, setSelectedRef] = useState(bookings[0]?.reference || '');
  const activeBooking =
    bookings.find((b) => b.reference === selectedRef) || bookings[0] || null;

  const allStates = Object.values(BookingStates);
  const legalNext = activeBooking ? getAllowedNextStates(activeBooking.status) : [];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Build 3 &amp; Build 6 — Booking Lifecycle State Machine
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Validates transitions including <code>CONFIRMED &rarr; CHECKED_IN</code> and rejects illegal transitions.
            </p>
          </div>
          {activeBooking && <StatusBadge status={activeBooking.status} />}
        </div>

        {bookings.length === 0 ? (
          <p className="text-sm text-slate-500">
            Create a booking first to inspect or transition its state.
          </p>
        ) : (
          <div className="space-y-4">
            <select
              value={activeBooking?.reference || ''}
              onChange={(e) => setSelectedRef(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono"
            >
              {bookings.map((b) => (
                <option key={b.reference} value={b.reference}>
                  {b.reference} — {b.attendeeName} ({b.status})
                </option>
              ))}
            </select>

            <div className="flex flex-wrap gap-2">
              {allStates.map((target) => {
                const isAllowed = legalNext.includes(target);
                return (
                  <button
                    key={target}
                    type="button"
                    onClick={() => onTransition(activeBooking.reference, target)}
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold border transition cursor-pointer ${
                      isAllowed
                        ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-500'
                        : 'bg-slate-50 text-slate-700 border-slate-300 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-800'
                    }`}
                  >
                    &rarr; {target} {isAllowed ? '(Allowed)' : '(Guard Check)'}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900 mb-3">Transition Rules</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {allStates.map((state) => {
            const targets = Array.from(ALLOWED_TRANSITIONS[state] || []);
            return (
              <div key={state} className="rounded-xl border border-slate-200 p-4 bg-slate-50 space-y-2">
                <StatusBadge status={state} />
                <p className="text-xs text-slate-600">
                  Next: <strong>{targets.length > 0 ? targets.join(', ') : 'Terminal'}</strong>
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
