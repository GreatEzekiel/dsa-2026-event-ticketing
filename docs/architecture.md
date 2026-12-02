# EventPulse.ng Architecture (`docs/architecture.md`)

## Layered Architecture (Builds 1–6)
```text
┌────────────────────────────────────────────────────────────────┐
│            React + Vite + Tailwind CSS v4 UI (src/)            │
│   CatalogExplorerPage • BookingSandboxPage • StateMachinePage  │
│            src/services/api.js (REST API client)               │
└───────────────────────────────┬────────────────────────────────┘
                                │ HTTP / JSON
┌───────────────────────────────▼────────────────────────────────┐
│          REST API Router & Server (server/src/)                │
│       server.js (createAppServer) • routes/api.js              │
│  /health • /api/events • /api/bookings • /checkin • /waitlist │
└───────────────────────────────┬────────────────────────────────┘
                                │ async / await + DI
┌───────────────────────────────▼────────────────────────────────┐
│           Application Services (server/src/services/)          │
│  TicketingService (create, publish, search, book, payMock,     │
│        cancelBooking, checkInBooking, joinWaitlist,            │
│        promoteNextFromWaitlist, releaseSeats)                  │
└───────────────────────────────┬────────────────────────────────┘
                                │ SQLite Repositories & Txns
┌───────────────────────────────▼────────────────────────────────┐
│         SQLite Persistence Layer (server/src/db & repos/)      │
│  sqlite.js • migrations.js (v1 & v2) • sqliteRepositories.js   │
│  (events, ticket_tiers, bookings, waitlist_entries, check-ins) │
└───────────────────────────────┬────────────────────────────────┘
                                │ Pure Rules & State Guards
┌───────────────────────────────▼────────────────────────────────┐
│               Pure Domain Core (src/domain/)                   │
│  errors.js • ids.js • inventory.js • mergeSort.js •            │
│       search.js • waitlistQueue.js • bookingStateMachine.js    │
└────────────────────────────────────────────────────────────────┘
```
