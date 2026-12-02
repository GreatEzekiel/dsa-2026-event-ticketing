import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import CatalogExplorerPage from './pages/CatalogExplorerPage.jsx';
import BookingSandboxPage from './pages/BookingSandboxPage.jsx';
import StateMachinePage from './pages/StateMachinePage.jsx';
import { EventCatalog, formatMoney } from './domain/inventory.js';
import { createBrowserId, createBrowserBookingReference } from './domain/browserIds.js';
import { serializeEvent } from '../server/src/repos/inMemoryRepositories.js';
import { createApiClient } from './services/api.js';
import LoginPage from './pages/LoginPage.jsx';
import LandingPage from './pages/LandingPage.jsx';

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
      { name: 'VIP Waterfront', priceCents: 1500000, capacity: 2 },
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
  const [apiWaitlist, setApiWaitlist] = useState([]);
  const [summary, setSummary] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [authResolved, setAuthResolved] = useState(false);
  const [showLogin, setShowLogin] = useState(false);

  useEffect(() => {
    let active = true;
    apiClient
      .getCurrentUser()
      .then((user) => {
        if (active) setCurrentUser(user);
      })
      .finally(() => {
        if (active) setAuthResolved(true);
      });
    return () => {
      active = false;
    };
  }, [apiClient]);

  useEffect(() => {
    if (!currentUser) return;
    if (currentUser.role === 'ATTENDEE') {
      setActiveView('catalog');
    } else if (currentUser.role === 'STAFF') {
      setActiveView('sandbox');
    } else {
      setActiveView('catalog');
    }
  }, [currentUser]);

  const syncFromSqliteApi = useCallback(async (targetEventId = null) => {
    try {
      const [evList, bList] = await Promise.all([
        apiClient.listEvents({ includeUnpublished: true }),
        apiClient.listBookings(),
      ]);
      setApiEvents(evList);
      setApiBookings(bList);
      if (currentUser?.role === 'ORGANIZER' || currentUser?.role === 'STAFF') {
        try {
          setSummary(await apiClient.getSummary());
        } catch {
          setSummary(null);
        }
      } else {
        setSummary(null);
      }

      const activeEv =
        evList.find((e) => e.id === (targetEventId || selectedEventId)) || evList[0];
      const firstTier = activeEv?.tiers?.[0];
      if (activeEv && firstTier) {
        const wl = await apiClient.listWaitlist(activeEv.id, firstTier.id);
        setApiWaitlist(wl);
      } else {
        setApiWaitlist([]);
      }
    } catch (err) {
      setFeedback({
        type: 'info',
        text: `SQLite API (:5001) not running yet (${err.message}). Start with: npm run server — or toggle Browser Sandbox.`,
      });
    }
  }, [apiClient, selectedEventId, currentUser]);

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

  const currentEvent = events.find((e) => e.id === selectedEventId) || events[0];
  const currentTier =
    currentEvent?.tiers instanceof Map
      ? Array.from(currentEvent.tiers.values())[0]
      : currentEvent?.tiers?.[0];

  const waitlistEntries = sqliteMode
    ? apiWaitlist
    : currentTier
    ? localCatalogRef.current
        .getTier(currentEvent.id, currentTier.id)
        .waitlist.toArray()
    : [];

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
        await syncFromSqliteApi(created.id);
        setFeedback({ type: 'success', text: `Saved draft event: ${created.title}` });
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
        await syncFromSqliteApi(eventId);
        setFeedback({ type: 'success', text: `Published event: ${pub.title}` });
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
        await syncFromSqliteApi(payload.eventId);
        setFeedback({
          type: 'success',
          text: `Booking ${booking.reference} created (${booking.status}) — ${formatMoney(booking.totalCents)}.`,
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
          text: `Mock payment ${paid.reference} -> ${paid.status}.`,
        });
      } else {
        const paid = localCatalogRef.current.transitionBooking(reference, 'CONFIRMED');
        setRevision((r) => r + 1);
        setFeedback({
          type: 'success',
          text: `Payment succeeded for ${paid.reference} -> ${paid.status}.`,
        });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: `[${err.code || 'ERROR'}] ${err.message}` });
    }
  };

  const handleCheckIn = async (reference) => {
    try {
      if (sqliteMode) {
        const checkedIn = await apiClient.checkInBooking(reference);
        await syncFromSqliteApi();
        setFeedback({
          type: 'success',
          text: `Attendee checked in for ${checkedIn.reference} -> ${checkedIn.status}.`,
        });
      } else {
        const checkedIn = localCatalogRef.current.transitionBooking(reference, 'CHECKED_IN');
        setRevision((r) => r + 1);
        setFeedback({
          type: 'success',
          text: `Attendee checked in for ${checkedIn.reference} -> ${checkedIn.status}.`,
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

  const handleRefundBooking = async (reference, reason = 'Organizer refund') => {
    try {
      if (sqliteMode) {
        const refunded = await apiClient.refundBooking(reference, { reason });
        await syncFromSqliteApi();
        setFeedback({
          type: 'success',
          text: `Refunded ${refunded.reference} -> ${refunded.status}.`,
        });
      } else {
        const refunded = localCatalogRef.current.transitionBooking(reference, 'REFUNDED');
        refunded.refund = {
          reason,
          amountCents: refunded.totalCents,
          refundedAt: new Date().toISOString(),
        };
        refunded.refundedAt = refunded.refund.refundedAt;
        setRevision((r) => r + 1);
        setFeedback({
          type: 'success',
          text: `Refunded ${refunded.reference} -> ${refunded.status}.`,
        });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: `[${err.code || 'ERROR'}] ${err.message}` });
    }
  };

  const handleExpirePending = async (olderThanMinutes = 15) => {
    try {
      if (sqliteMode) {
        const result = await apiClient.expirePendingBookings(olderThanMinutes);
        await syncFromSqliteApi();
        setFeedback({
          type: 'success',
          text: `Expired ${result.expiredCount} stale hold(s); restored ${result.seatsRestored} seat(s).`,
        });
      } else {
        setFeedback({
          type: 'success',
          text: 'Browser Sandbox: stale hold expiration requires SQLite mode.',
        });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: `[${err.code || 'ERROR'}] ${err.message}` });
    }
  };

  const handleUpdateTicketTier = async (eventId, tierId, payload) => {
    try {
      if (sqliteMode) {
        const updatedEvent = await apiClient.updateTicketTier(eventId, tierId, payload);
        await syncFromSqliteApi(eventId);
        setFeedback({
          type: 'success',
          text: `Updated tier ${updatedEvent.tiers.find((tier) => tier.id === tierId)?.name || tierId}.`,
        });
      } else {
        const event = localCatalogRef.current.getEvent(eventId);
        const tier = localCatalogRef.current.getTier(eventId, tierId);
        const soldSeats = tier.capacity - tier.seatsRemaining;
        if (payload.capacity !== undefined) {
          const nextCapacity = Number(payload.capacity);
          if (!Number.isInteger(nextCapacity) || nextCapacity < soldSeats) {
            throw new Error(`Capacity cannot be below ${soldSeats} already-sold seat(s).`);
          }
          tier.capacity = nextCapacity;
          tier.seatsRemaining = nextCapacity - soldSeats;
        }
        if (payload.priceCents !== undefined) tier.priceCents = Number(payload.priceCents);
        if (payload.name !== undefined) tier.name = String(payload.name).trim();
        setRevision((r) => r + 1);
        setFeedback({
          type: 'success',
          text: `Updated tier ${tier.name} for ${event.title}.`,
        });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: `[${err.code || 'ERROR'}] ${err.message}` });
    }
  };

  const handleJoinWaitlist = async (payload) => {
    try {
      if (sqliteMode) {
        const res = await apiClient.joinWaitlist(payload.eventId, payload.tierId, payload);
        await syncFromSqliteApi(payload.eventId);
        setFeedback({
          type: 'info',
          text: `${res.entry.attendeeName} joined SQLite FIFO waitlist at #${res.position}.`,
        });
      } else {
        const res = localCatalogRef.current.joinWaitlist(payload);
        setRevision((r) => r + 1);
        setFeedback({
          type: 'info',
          text: `${res.entry.attendeeName} joined FIFO waitlist at position #${res.position}.`,
        });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: `[${err.code || 'ERROR'}] ${err.message}` });
    }
  };

  const handleReleaseAndPromote = async (eventId, tierId, seatsToRelease, autoPromote) => {
    try {
      if (sqliteMode) {
        const res = await apiClient.releaseSeats(eventId, tierId, {
          seatsToRelease,
          autoPromote,
        });
        await syncFromSqliteApi(eventId);
        const promoMsg = res.promoted
          ? ` Promoted ${res.promoted.promotedEntry.attendeeName} -> booking ${res.promoted.booking.reference} (PENDING).`
          : '';
        setFeedback({
          type: 'success',
          text: `Released ${seatsToRelease} seat(s) (${res.seatsRemaining} left).${promoMsg}`,
        });
      } else {
        const tier = localCatalogRef.current.getTier(eventId, tierId);
        tier.seatsRemaining = Math.min(tier.capacity, tier.seatsRemaining + seatsToRelease);
        setRevision((r) => r + 1);
        setFeedback({
          type: 'success',
          text: `Released ${seatsToRelease} seat(s) (${tier.seatsRemaining} left).`,
        });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: `[${err.code || 'ERROR'}] ${err.message}` });
    }
  };

  const handlePromoteNext = async (eventId, tierId) => {
    try {
      if (sqliteMode) {
        const res = await apiClient.promoteWaitlist(eventId, tierId);
        await syncFromSqliteApi(eventId);
        setFeedback({
          type: 'success',
          text: `Promoted ${res.promotedEntry.attendeeName} to booking ${res.booking.reference} (${res.booking.status}).`,
        });
      } else {
        const tier = localCatalogRef.current.getTier(eventId, tierId);
        const next = tier.waitlist.dequeue();
        setRevision((r) => r + 1);
        setFeedback({
          type: 'info',
          text: next
            ? `Dequeued ${next.attendeeName} from FIFO waitlist.`
            : 'Waitlist is empty.',
        });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: `[${err.code || 'ERROR'}] ${err.message}` });
    }
  };

  const handleCancelWaitlistEntry = async (eventId, tierId, entryId) => {
    try {
      if (sqliteMode) {
        const res = await apiClient.cancelWaitlistEntry(eventId, tierId, entryId);
        await syncFromSqliteApi(eventId);
        setFeedback({
          type: 'info',
          text: `Removed ${res.entry.attendeeName} from the waitlist.`,
        });
      } else {
        const tier = localCatalogRef.current.getTier(eventId, tierId);
        const removed = tier.waitlist.removeById(entryId);
        setRevision((r) => r + 1);
        setFeedback({
          type: 'info',
          text: removed
            ? `Removed ${removed.attendeeName} from the waitlist.`
            : 'Waitlist entry not found.',
        });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: `[${err.code || 'ERROR'}] ${err.message}` });
    }
  };

  const handleGetBookingReceipt = async (reference) => {
    if (sqliteMode) {
      return apiClient.getBookingReceipt(reference);
    }
    const booking = bookings.find(
      (item) => item.reference.toUpperCase() === String(reference).trim().toUpperCase()
    );
    if (!booking) {
      throw new Error(`Booking not found for reference: ${reference}`);
    }
    const event = events.find((item) => item.id === booking.eventId);
    return {
      reference: booking.reference,
      eventTitle: booking.eventTitle || event?.title || '',
      city: event?.city || '',
      venue: event?.venue || '',
      startsAt: event?.startsAt || '',
      tierName: booking.tierName || '',
      attendeeName: booking.attendeeName,
      attendeeEmail: booking.attendeeEmail,
      quantity: booking.quantity,
      unitPriceCents: booking.unitPriceCents,
      totalCents: booking.totalCents,
      unitPriceDisplay: formatMoney(booking.unitPriceCents),
      totalDisplay: formatMoney(booking.totalCents),
      status: booking.status,
      createdAt: booking.createdAt,
      confirmedAt: booking.confirmedAt || null,
      checkedInAt: booking.checkedInAt || null,
      cancelledAt: booking.cancelledAt || null,
      refundedAt: booking.refundedAt || null,
      expiredAt: booking.expiredAt || null,
    };
  };

  const handleTransition = async (reference, nextState) => {
    try {
      if (sqliteMode && nextState === 'CONFIRMED') {
        await handlePayMock(reference);
        return;
      }
      if (sqliteMode && nextState === 'CHECKED_IN') {
        await handleCheckIn(reference);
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

  const handleInspectEvent = async (eventId) => {
    setSelectedEventId(eventId);
    setActiveView('sandbox');
    if (sqliteMode) {
      await syncFromSqliteApi(eventId);
    }
  };

  const handleLogout = async () => {
    await apiClient.logout();
    setCurrentUser(null);
    setApiEvents([]);
    setApiBookings([]);
    setSummary(null);
    setShowLogin(false);
  };

  if (!authResolved) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-sm text-slate-300">
        Loading EventPulse...
      </div>
    );
  }
  if (!currentUser) {
    if (!showLogin) {
      return <LandingPage onOpenLogin={() => setShowLogin(true)} />;
    }
    return (
      <LoginPage
        apiClient={apiClient}
        onAuthenticated={(user) => setCurrentUser(user)}
        onBack={() => setShowLogin(false)}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar
        activeView={activeView}
        setActiveView={setActiveView}
        totalCount={events.length}
        filteredCount={filteredCount ?? events.length}
        sqliteMode={sqliteMode}
        onToggleSqliteMode={handleToggleSqliteMode}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 space-y-6">
        <section className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {currentUser.role} workspace
            </p>
            <h1 className="mt-1 text-xl font-bold text-slate-950">
              {currentUser.role === 'ATTENDEE'
                ? 'Discover events and manage your tickets'
                : currentUser.role === 'ORGANIZER'
                  ? 'Manage events, sales, and operations'
                  : 'Check-in and backend operations'}
            </h1>
          </div>
          <p className="text-sm text-slate-500">
            Signed in as <strong className="text-slate-800">{currentUser.name}</strong>
          </p>
        </section>
        {activeView === 'catalog' && (
          <CatalogExplorerPage
            events={events}
            bookings={bookings}
            summary={summary}
            onInspectEvent={handleInspectEvent}
            onPublishEvent={handlePublishEvent}
            onCreateEvent={handleCreateEvent}
            onFilteredCountChange={setFilteredCount}
            onRefundBooking={handleRefundBooking}
            onExpirePending={handleExpirePending}
            onExportBookingsCsv={(options) => apiClient.exportBookingsCsv(options)}
            onExportSummaryCsv={() => apiClient.exportSummaryCsv()}
            currentUser={currentUser}
          />
        )}

        {activeView === 'sandbox' && (
          <BookingSandboxPage
            events={events}
            bookings={bookings}
            waitlistEntries={waitlistEntries}
            selectedEventId={selectedEventId}
            onSelectEventId={(id) => {
              setSelectedEventId(id);
              if (sqliteMode) syncFromSqliteApi(id);
            }}
            onBook={handleBook}
            onPayMock={handlePayMock}
            onCheckIn={handleCheckIn}
            onCancelBooking={handleCancelBooking}
            onJoinWaitlist={handleJoinWaitlist}
            onReleaseAndPromote={handleReleaseAndPromote}
            onPromoteNext={handlePromoteNext}
            onRefundBooking={handleRefundBooking}
            onCancelWaitlistEntry={handleCancelWaitlistEntry}
            onExpirePending={handleExpirePending}
            onUpdateTicketTier={handleUpdateTicketTier}
            onGetBookingReceipt={handleGetBookingReceipt}
            currentUser={currentUser}
            feedback={feedback}
          />
        )}

        {activeView === 'states' && (
          <StateMachinePage bookings={bookings} onTransition={handleTransition} />
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        EventPulse.ng &bull; Builds 1–9 Combined &bull; SQLite + React.js + Vite + Tailwind CSS v4
      </footer>
    </div>
  );
}
