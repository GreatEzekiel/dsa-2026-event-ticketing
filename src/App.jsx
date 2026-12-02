import React, { useState } from 'react';
import Navbar from './components/Navbar.jsx';
import Build1SandboxPage from './pages/Build1SandboxPage.jsx';

export default function App() {
  const [activeTab, setActiveTab] = useState('sandbox');

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 text-slate-900">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">
        {activeTab === 'sandbox' ? (
          <Build1SandboxPage />
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-xl font-bold text-slate-900">
              Build 1 Architecture &amp; Terminal Commands
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Build 1 establishes the pure domain core in <code>src/domain/</code> (zero HTTP or
              database I/O) paired with a React.js + Vite + Tailwind CSS v4 frontend shell.
            </p>
            <div className="rounded-xl bg-slate-900 text-slate-100 p-4 font-mono text-xs space-y-1.5">
              <p className="text-emerald-400"># Run Build 1 terminal demo (Ada, Bayo SOLD_OUT, FIFO waitlist)</p>
              <p>npm run demo</p>
              <p className="text-emerald-400 pt-2"># Run 100,000-booking Array.find vs Map.get benchmark</p>
              <p>npm run benchmark</p>
              <p className="text-emerald-400 pt-2"># Run automated node:test unit suite</p>
              <p>npm test</p>
            </div>
          </div>
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        EventPulse.ng &bull; Build 1: Domain Core + React.js + Vite + Tailwind CSS
      </footer>
    </div>
  );
}
