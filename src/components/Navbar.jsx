import React from 'react';

export default function Navbar({ activeView, setActiveView, totalCount, filteredCount }) {
  return (
    <header className="bg-slate-900 text-white border-b border-slate-800">
      <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500 text-slate-950 font-extrabold text-sm">
            EP
          </span>
          <div>
            <span className="font-bold text-lg tracking-tight">EventPulse.ng</span>
            <span className="ml-2 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
              Builds 1 &amp; 2
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="hidden sm:inline-block rounded-lg bg-slate-800 px-3 py-1.5 text-xs text-slate-300">
            Showing <strong className="text-white">{filteredCount}</strong> / {totalCount} events
          </span>
          <button
            type="button"
            onClick={() => setActiveView('catalog')}
            className={`px-3.5 py-1.5 rounded-lg font-medium transition cursor-pointer ${
              activeView === 'catalog'
                ? 'bg-emerald-500 text-slate-950 font-semibold'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            Search &amp; Merge Sort (Build 2)
          </button>
          <button
            type="button"
            onClick={() => setActiveView('sandbox')}
            className={`px-3.5 py-1.5 rounded-lg font-medium transition cursor-pointer ${
              activeView === 'sandbox'
                ? 'bg-emerald-500 text-slate-950 font-semibold'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            Booking &amp; Waitlist Lab (Build 1)
          </button>
        </div>
      </div>
    </header>
  );
}
