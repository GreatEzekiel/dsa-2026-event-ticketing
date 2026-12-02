import React, { useRef, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import CatalogExplorerPage from './pages/CatalogExplorerPage.jsx';
import BookingSandboxPage from './pages/BookingSandboxPage.jsx';
import { EventCatalog } from './domain/inventory.js';
import { createBrowserId, createBrowserBookingReference } from './domain/browserIds.js';

function seedCatalog() {
  const catalog = new EventCatalog({
    idGenerator: createBrowserId,
    refGenerator: createBrowserBookingReference,
  });

  catalog.createEvent({
    title: 'Awka Innovation & SME Bootcamp',
    city: 'Awka',
    venue: 'Prof. Kenneth Dike E-Library Auditorium, Awka',
    startsAt: '2026-12-06T11:00:00Z',
    tiers: [
      { name: 'Bootcamp', priceCents: 180000, capacity: 40 },
      { name: 'Mentor Plus', priceCents: 650000, capacity: 12 },
    ],
  });

  catalog.createEvent({
    title: 'Abuja Fintech & Digital Policy Forum',
    city: 'Abuja',
    venue: 'Transcorp Hilton Congress Hall, Abuja',
    startsAt: '2026-12-12T09:00:00Z',
    tiers: [
      { name: 'Standard Delegate', priceCents: 750000, capacity: 30 },
      { name: 'Executive Pass', priceCents: 2000000, capacity: 10 },
    ],
  });

  catalog.createEvent({
    title: 'Lagos Waterfront Jazz & Tech Mixer',
    city: 'Lagos',
    venue: 'Victoria Island Harbour Deck, Lagos',
    startsAt: '2026-12-18T18:00:00Z',
    tiers: [
      { name: 'Regular Entry', priceCents: 500000, capacity: 50 },
      { name: 'VIP Waterfront', priceCents: 1500000, capacity: 8 },
    ],
  });

  return catalog;
}

export default function App() {
  const catalogRef = useRef(null);
  if (!catalogRef.current) {
    catalogRef.current = seedCatalog();
  }

  const [activeView, setActiveView] = useState('catalog');
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [filteredCount, setFilteredCount] = useState(null);
  const [revision, setRevision] = useState(0);

  void revision;
  const catalog = catalogRef.current;
  const allEvents = catalog.listEvents();

  const handleInspectEvent = (eventId) => {
    setSelectedEventId(eventId);
    setActiveView('sandbox');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 text-slate-900">
      <Navbar
        activeView={activeView}
        setActiveView={setActiveView}
        totalCount={allEvents.length}
        filteredCount={filteredCount ?? allEvents.length}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">
        {activeView === 'catalog' ? (
          <CatalogExplorerPage
            events={allEvents}
            onInspectEvent={handleInspectEvent}
            onFilteredCountChange={setFilteredCount}
          />
        ) : (
          <BookingSandboxPage
            catalog={catalog}
            selectedEventId={selectedEventId}
            onSelectEventId={setSelectedEventId}
            onMutate={() => setRevision((r) => r + 1)}
          />
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        EventPulse.ng &bull; Builds 1 &amp; 2 Combined &bull; React.js + Vite + Tailwind CSS
      </footer>
    </div>
  );
}
