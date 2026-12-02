import React from 'react';

export default function Navbar({
  activeView,
  setActiveView,
  totalCount,
  filteredCount,
  sqliteMode,
  onToggleSqliteMode,
  currentUser,
  onLogout,
}) {
  const role = currentUser?.role;
  const roleStyles = {
    ATTENDEE: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    ORGANIZER: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    STAFF: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  };

  const navButton = (view, label) => (
    <button
      type="button"
      onClick={() => setActiveView(view)}
      className={`rounded-lg px-3 py-2 text-xs font-semibold transition cursor-pointer ${
        activeView === view
          ? 'bg-emerald-500 text-slate-950'
          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
      }`}
    >
      {label}
    </button>
  );

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 text-sm font-extrabold text-emerald-400">
            EP
          </span>
          <div>
            <p className="text-base font-bold text-slate-950">EventPulse.ng</p>
            <p className="text-xs text-slate-500">
              {role === 'ATTENDEE'
                ? 'Attendee Portal'
                : role === 'ORGANIZER'
                  ? 'Organizer Console'
                  : 'Staff Operations'}
            </p>
          </div>
        </div>

        <nav className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
          {role === 'ATTENDEE' && (
            <>
              {navButton('catalog', 'Discover Events')}
              {navButton('sandbox', 'My Tickets')}
            </>
          )}
          {role === 'ORGANIZER' && (
            <>
              {navButton('catalog', 'Overview')}
              {navButton('sandbox', 'Operations')}
              {navButton('states', 'Lifecycle')}
            </>
          )}
          {role === 'STAFF' && (
            <>
              {navButton('sandbox', 'Check-In Desk')}
              {navButton('catalog', 'Backend Control')}
              {navButton('states', 'Booking Status')}
            </>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <span className="hidden text-xs text-slate-500 md:inline">
            {filteredCount} / {totalCount} events
          </span>
          <button
            type="button"
            onClick={onToggleSqliteMode}
            className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
              sqliteMode
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-slate-50 text-slate-600'
            }`}
          >
            {sqliteMode ? 'SQLite Live' : 'Sandbox'}
          </button>
          {currentUser && (
            <div className="flex items-center gap-2">
              <span className={`hidden rounded-lg border px-2.5 py-2 text-xs font-bold sm:inline ${roleStyles[role] || ''}`}>
                {role}
              </span>
              <button
                type="button"
                onClick={onLogout}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
