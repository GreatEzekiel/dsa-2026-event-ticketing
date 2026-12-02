import React from 'react';
import { BookingStates } from '../domain/bookingStateMachine.js';

const STATE_STYLES = {
  [BookingStates.PENDING]: 'bg-amber-100 text-amber-800 border-amber-200',
  [BookingStates.CONFIRMED]: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  [BookingStates.CHECKED_IN]: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  [BookingStates.CANCELLED]: 'bg-rose-100 text-rose-800 border-rose-200',
  [BookingStates.REFUNDED]: 'bg-purple-100 text-purple-800 border-purple-200',
  [BookingStates.EXPIRED]: 'bg-slate-200 text-slate-700 border-slate-300',
};

export default function StatusBadge({ status }) {
  const cls = STATE_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {status}
    </span>
  );
}
