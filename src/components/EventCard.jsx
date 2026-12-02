import React from 'react';
import { formatMoney } from '../domain/inventory.js';
import { getStartingPriceCents, getTotalSeatsRemaining } from '../domain/mergeSort.js';

export default function EventCard({ event, onInspectEvent, onPublishEvent }) {
  const startingPriceCents = getStartingPriceCents(event);
  const seatsLeft = getTotalSeatsRemaining(event);
  const formattedDate = new Date(event.startsAt).toLocaleString('en-NG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-semibold text-slate-700">
              {event.city}
            </span>
            {event.published === false && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                DRAFT
              </span>
            )}
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              seatsLeft > 0
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-rose-100 text-rose-800'
            }`}
          >
            {seatsLeft > 0 ? `${seatsLeft} seats left` : 'Sold Out'}
          </span>
        </div>

        <h3 className="text-lg font-bold text-slate-900 leading-snug">{event.title}</h3>
        <p className="text-xs text-slate-600">{event.venue}</p>
        <p className="text-xs font-medium text-slate-500">{formattedDate}</p>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
        <div>
          <span className="block text-[11px] uppercase tracking-wider text-slate-400">
            From (Whole Kobo)
          </span>
          <span className="text-base font-extrabold text-slate-900">
            {formatMoney(startingPriceCents)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {event.published === false && typeof onPublishEvent === 'function' && (
            <button
              type="button"
              onClick={() => onPublishEvent(event.id)}
              className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition cursor-pointer"
            >
              Publish
            </button>
          )}
          <button
            type="button"
            onClick={() => onInspectEvent(event.id)}
            className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition cursor-pointer"
          >
            Book &rarr;
          </button>
        </div>
      </div>
    </article>
  );
}
