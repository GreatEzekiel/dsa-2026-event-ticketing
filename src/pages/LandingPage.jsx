import React from 'react';

const roles = [
  {
    name: 'Attendee',
    label: 'Discover & book',
    description: 'Browse events, reserve seats, confirm holds, join waitlists, and view ticket receipts.',
    accent: 'bg-sky-50 border-sky-100 text-sky-700',
  },
  {
    name: 'Organizer',
    label: 'Plan & manage',
    description: 'Create events, manage ticket tiers, review sales, process refunds, and export reports.',
    accent: 'bg-amber-50 border-amber-100 text-amber-700',
  },
  {
    name: 'Staff',
    label: 'Operate & check in',
    description: 'Scan booking references, confirm check-ins, promote waitlist holds, and control capacity.',
    accent: 'bg-violet-50 border-violet-100 text-violet-700',
  },
];

export default function LandingPage({ onOpenLogin }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-950">
      <header className="border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <a href="#" className="flex items-center gap-3" aria-label="EventPulse home">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 text-sm font-extrabold text-emerald-400">
              EP
            </span>
            <span>
              <span className="block text-lg font-extrabold tracking-tight">EventPulse</span>
              <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                Nigeria
              </span>
            </span>
          </a>
          <nav className="hidden items-center gap-7 text-sm font-semibold text-slate-600 md:flex">
            <a className="hover:text-slate-950" href="#events">Events</a>
            <a className="hover:text-slate-950" href="#roles">For your role</a>
            <a className="hover:text-slate-950" href="#how-it-works">How it works</a>
          </nav>
          <button
            type="button"
            onClick={onOpenLogin}
            className="rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 cursor-pointer"
          >
            Sign in
          </button>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(16,185,129,0.16),_transparent_32%)]" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:px-8 lg:py-24">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 shadow-sm">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Live event ticketing
              </div>
              <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
                Your next memorable event starts here.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
                Discover conferences, concerts, workshops, and community gatherings.
                Reserve tickets securely and manage every step from one organized platform.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-500 cursor-pointer"
                >
                  Explore as an attendee
                </button>
                <a
                  href="#events"
                  className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50"
                >
                  View upcoming events
                </a>
              </div>
            </div>

            <div className="relative">
              <div className="absolute -inset-4 rounded-[2rem] bg-emerald-100/70 blur-2xl" />
              <div className="relative overflow-hidden rounded-[2rem] border border-slate-200 bg-slate-950 p-5 shadow-2xl">
                <div className="mb-5 flex items-center justify-between text-white">
                  <div>
                    <p className="text-xs font-semibold text-slate-400">Featured event</p>
                    <p className="mt-1 font-bold">Lagos Waterfront Jazz</p>
                  </div>
                  <span className="rounded-full bg-emerald-400 px-3 py-1 text-xs font-bold text-slate-950">
                    Popular
                  </span>
                </div>
                <div className="rounded-2xl bg-gradient-to-br from-emerald-400 via-teal-500 to-sky-700 p-6 text-white">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/70">18 December 2026</p>
                  <p className="mt-16 text-2xl font-extrabold">Victoria Island, Lagos</p>
                  <div className="mt-4 flex items-center justify-between border-t border-white/25 pt-4">
                    <span className="text-sm font-semibold">VIP Waterfront</span>
                    <span className="text-sm font-extrabold">₦15,000</span>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3">
                  {['Secure booking', 'Instant receipt', 'Fast check-in'].map((item) => (
                    <div key={item} className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-3 text-center text-[11px] font-semibold text-slate-300">
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="events" className="border-y border-slate-200 bg-white">
          <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-slate-200 px-5 sm:grid-cols-4 lg:px-8">
            {[
              ['3', 'Curated events'],
              ['24/7', 'Secure access'],
              ['3', 'User roles'],
              ['100%', 'Digital receipts'],
            ].map(([value, label]) => (
              <div key={label} className="px-4 py-8 text-center">
                <p className="text-2xl font-extrabold text-slate-950">{value}</p>
                <p className="mt-1 text-xs font-semibold text-slate-500">{label}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="roles" className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-600">Built for everyone</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              One platform, the right tools for every role.
            </h2>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {roles.map((role) => (
              <article key={role.name} className={`rounded-2xl border p-6 ${role.accent}`}>
                <p className="text-xs font-extrabold uppercase tracking-wider">{role.label}</p>
                <h3 className="mt-3 text-xl font-extrabold text-slate-950">{role.name}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">{role.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="border-t border-slate-200 bg-slate-950 text-white">
          <div className="mx-auto grid max-w-7xl gap-8 px-5 py-14 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-400">Simple process</p>
              <h2 className="mt-3 text-3xl font-extrabold">Book. Confirm. Attend.</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                ['01', 'Choose an event', 'Compare dates, venues, prices, and available seats.'],
                ['02', 'Reserve or join', 'Create a hold or join the fair FIFO waitlist.'],
                ['03', 'Get your receipt', 'Confirm your pass and present it at check-in.'],
              ].map(([number, title, text]) => (
                <div key={number} className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                  <span className="text-xs font-bold text-emerald-400">{number}</span>
                  <h3 className="mt-5 font-bold">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-400">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-xs text-slate-500 lg:px-8">
          <p>© 2026 EventPulse Nigeria</p>
          <p>Secure ticketing • Waitlists • Digital receipts</p>
        </div>
      </footer>
    </div>
  );
}
