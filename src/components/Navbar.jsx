import React from 'react';

export default function Navbar({ activeTab, setActiveTab }) {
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
              Build 1
            </span>
          </div>
        </div>

        <nav className="flex items-center gap-2 text-sm">
          <button
            type="button"
            onClick={() => setActiveTab('sandbox')}
            className={`px-3.5 py-1.5 rounded-lg font-medium transition cursor-pointer ${
              activeTab === 'sandbox'
                ? 'bg-emerald-500 text-slate-950 font-semibold'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            Domain Sandbox
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('architecture')}
            className={`px-3.5 py-1.5 rounded-lg font-medium transition cursor-pointer ${
              activeTab === 'architecture'
                ? 'bg-emerald-500 text-slate-950 font-semibold'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            Build 1 Spec
          </button>
        </nav>
      </div>
    </header>
  );
}
