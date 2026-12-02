import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import CatalogExplorerPage from './pages/CatalogExplorerPage.jsx';
import BookingSandboxPage from './pages/BookingSandboxPage.jsx';
import StateMachinePage from './pages/StateMachinePage.jsx';
import { EventCatalog, formatMoney } from './domain/inventory.js';
import { createBrowserId, createBrowserBookingReference } from './domain/browserIds.js';
import { serializeEvent } from '../server/src/repos/inMemoryRepositories.js';
import { createApiClient } from './services/api.js';

function createLocalCatalog() {
  const catalog = new EventCatalog({
    idGenerator: createBrowserId,
    refGenerator: createBrowserBookingReference,
  });

  catalog.createEvent({
    title: 'Awka Innovation & SME Bootcamp',
    city: 'Awka',
    venue: 'Prof. Kenneth Dike E-Library Auditorium, Awka',
    startsAt: '2026-12-06T11:00:00Z',
    published: true,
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
    published: true,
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
    published: true,
    tiers: [
      { name: 'Regular Entry', priceCents: 500000, capacity: 50 },
      { name: 'VIP Waterfront', priceCents: 1500000, capacity: 4 },
    ],
  });

  return catalog;
}

export default function App() {
  const localCatalogRef = useRef(null);
  if (!localCatalogRef.current) {
    localCatalogRef.current = createLocalCatalog();
  }

  const apiClient = useMemo(() => createApiClient(), []);
  const [sqliteMode, setSqliteMode] = useState(true);
  const [activeView, setActiveView] = useState('catalog');
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [filteredCount, setFilteredCount] = useState(null);
  const [revision, setRevision] = useState(0);
  const [apiEvents, setApiEvents] = useState([]);
  const [apiBookings, setApiBookings] = useState([]);
  const [feedback, setFeedback] = useState(null);

  const syncFromSqliteApi = useCallback(async () => {
    try {
      const [evList, bList] = await Promise.all([
        apiClient.listEvents({ includeUnpublished: true }),
        apiClient.listBookings(),
      ]);
      setApiEvents(evList);
      setApiBookings(bList);
    } catch (err) {
      setFeedback({
        type: 'info',
        text: `SQLite API (:5001) not running yet (${err.message}). Start with: npm run server — or toggle Browser Sandbox.`,
      });
    }
  }, [apiClient]);

  useEffect(() => {
    if (sqliteMode) {
      syncFromSqliteApi();
    }
  }, [sqliteMode, syncFromSqliteApi]);

  void revision;

  const events = sqliteMode
    ? apiEvents
    : localCatalogRef.current.listEvents().map(serializeEvent);

  const bookings = sqliteMode
    ? apiBookings
    : Array.from(localCatalogRef.current.bookingsByRef.values()).reverse();

  const handleToggleSqliteMode = async () => {
    const next = !sqliteMode;
    setSqliteMode(next);
    setFeedback(null);
    if (next) {
      await syncFromSqliteApi();
    }
  };

  const handleCreateEvent = async (payload) => {
    try {
      if (sqliteMode) {
        const created = await apiClient.createEvent(payload);
        await syncFromSqliteApi();
        setFeedback({ type: 'success', text: `Saved draft event in SQLite: ${created.title}` });
      } else {
        const created = localCatalogRef.current.createEvent(payload);
        setRevision((r) => r + 1);
        setFeedback({ type: 'success', text: `Created draft event: ${created.title}` });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: `[${err.code || 'ERROR'}] ${err.message}` });
    }
  };

  const handlePublishEvent = async (eventId) => {
    try {
      if (sqliteMode) {
        const pub = await apiClient.publishEvent(eventId);
        await syncFromSqliteApi();
        setFeedback({ type: 'success', text: `Published event in SQLite: ${pub.title}` });
      } else {
        const ev = localCatalogRef.current.getEvent(eventId);
        ev.published = true;
        setRevision((r) => r + 1);
        setFeedback({ type: 'success', text: `Published event: ${ev.title}` });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: `[${err.code || 'ERROR'}] ${err.message}` });
    }
  };

  const handleBook = async (payload) => {
    try {
      if (sqliteMode) {
        const booking = await apiClient.createBooking(payload);
        await syncFromSqliteApi();
        setFeedback({
          type: 'success',
          text: `SQLite Booking ${booking.reference} created (${booking.status}) — ${formatMoney(booking.totalCents)}.`,
        });
      } else {
        const booking = localCatalogRef.current.bookTickets({
          ...payload,
          initialStatus: 'PENDING',
        });
        setRevision((r) => r + 1);
        setFeedback({
          type: 'success',
          text: `Booking ${booking.reference} created (${booking.status}) — ${formatMoney(booking.totalCents)}.`,
        });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: `[${err.code || 'ERROR'}] ${err.message}` });
    }
  };

  const handlePayMock = async (reference) => {
    try {
      if (sqliteMode) {
        const paid = await apiClient.payBookingMock(reference);
        await syncFromSqliteApi();
        setFeedback({
          type: 'success',
          text: `Mock payment persisted in SQLite for ${paid.reference} -> ${paid.status}.`,
        });
      } else {
        const paid = localCatalogRef.current.transitionBooking(reference, 'CONFIRMED');
        setRevision((r) => r + 1);
        setFeedback({
          type: 'success',
          text: `Mock payment succeeded for ${paid.reference} -> ${paid.status}.`,
        });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: `[${err.code || 'ERROR'}] ${err.message}` });
    }
  };

  const handleCancelBooking = async (reference) => {
    try {
      if (sqliteMode) {
        const res = await apiClient.cancelBooking(reference);
        await syncFromSqliteApi();
        setFeedback({
          type: 'success',
          text: `Cancelled ${reference} in SQLite (${res.booking.status}). Seats remaining: ${res.seatsRemaining}.`,
        });
      } else {
        const res = localCatalogRef.current.cancelBooking(reference);
        setRevision((r) => r + 1);
        setFeedback({
          type: 'success',
          text: `Cancelled ${reference} (${res.booking.status}). Seats remaining: ${res.seatsRemaining}.`,
        });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: `[${err.code || 'ERROR'}] ${err.message}` });
    }
  };

  const handleJoinWaitlist = async (payload) => {
    try {
      const res = localCatalogRef.current.joinWaitlist(payload);
      setRevision((r) => r + 1);
      setFeedback({
        type: 'info',
        text: `${res.entry.attendeeName} joined FIFO waitlist at position #${res.position}.`,
      });
    } catch (err) {
      setFeedback({ type: 'error', text: `[${err.code || 'ERROR'}] ${err.message}` });
    }
  };

  const handleTransition = async (reference, nextState) => {
    try {
      if (sqliteMode && nextState === 'CONFIRMED') {
        await handlePayMock(reference);
        return;
      }
      if (sqliteMode && nextState === 'CANCELLED') {
        await handleCancelBooking(reference);
        return;
      }
      localCatalogRef.current.transitionBooking(reference, nextState);
      setRevision((r) => r + 1);
      setFeedback({
        type: 'success',
        text: `Transitioned ${reference} to ${nextState}.`,
      });
    } catch (err) {
      setFeedback({ type: 'error', text: `[${err.code || 'ERROR'}] ${err.message}` });
    }
  };

  const handleInspectEvent = (eventId) => {
    setSelectedEventId(eventId);
    setActiveView('sandbox');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 text-slate-900">
      <Navbar
        activeView={activeView}
        setActiveView={setActiveView}
        totalCount={events.length}
        filteredCount={filteredCount ?? events.length}
        sqliteMode={sqliteMode}
        onToggleSqliteMode={handleToggleSqliteMode}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 space-y-6">
        {activeView === 'catalog' && (
          <CatalogExplorerPage
            events={events}
            onInspectEvent={handleInspectEvent}
            onPublishEvent={handlePublishEvent}
            onCreateEvent={handleCreateEvent}
            onFilteredCountChange={setFilteredCount}
          />
        )}

        {activeView === 'sandbox' && (
          <BookingSandboxPage
            events={events}
            bookings={bookings}
            selectedEventId={selectedEventId}
            onSelectEventId={setSelectedEventId}
            onBook={handleBook}
            onPayMock={handlePayMock}
            onCancelBooking={handleCancelBooking}
            onJoinWaitlist={!sqliteMode ? handleJoinWaitlist : null}
            feedback={feedback}
          />
        )}

        {activeView === 'states' && (
          <StateMachinePage bookings={bookings} onTransition={handleTransition} />
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        EventPulse.ng &bull; Builds 1–5 Combined &bull; SQLite + React.js + Vite + Tailwind CSS v4
      </footer>
    </div>
  );
}
