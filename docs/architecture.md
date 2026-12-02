# EventPulse.ng Architecture (`docs/architecture.md`)

## Layered Architecture with SQLite Persistence (Builds 1–5)
```text
┌────────────────────────────────────────────────────────┐
│        React + Vite + Tailwind CSS v4 UI (src/)        │
│   CatalogExplorerPage • BookingSandboxPage • StateView │
│              src/services/api.js (fetch)               │
└───────────────────────────┬────────────────────────────┘
                            │ HTTP / JSON
┌───────────────────────────▼────────────────────────────┐
│        REST API Router & Server (server/src/)          │
│     server.js (createAppServer) • routes/api.js        │
└───────────────────────────┬────────────────────────────┘
                            │ async / await + DI
┌───────────────────────────▼────────────────────────────┐
│         Application Services (server/src/services/)    │
│    TicketingService (create, publish, search, book,    │
│                 payMock, cancelBooking)                │
└───────────────────────────┬────────────────────────────┘
                            │ Repository Interfaces
┌───────────────────────────▼────────────────────────────┐
│   SQLite & In-Memory Repositories (server/src/repos/)  │
│  SqliteEventRepository • SqliteBookingRepository       │
│  (Transactions + Foreign Keys + WAL/Migrations)        │
└───────────────────────────┬────────────────────────────┘
                            │ Pure Rules & State Guards
┌───────────────────────────▼────────────────────────────┐
│           Pure Domain Core (src/domain/)               │
│  errors.js • ids.js • inventory.js • mergeSort.js •    │
│        search.js • waitlistQueue.js • stateMachine.js  │
└────────────────────────────────────────────────────────┘
```
