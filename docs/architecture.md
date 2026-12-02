# EventPulse.ng Architecture (`docs/architecture.md`)

## Layered Architecture (Builds 1–4)
```text
┌────────────────────────────────────────────────────────┐
│            React + Vite + Tailwind UI (src/)           │
│  CatalogExplorerPage • BookingSandboxPage • StateView  │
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
│      In-Memory Repositories (server/src/repos/)        │
│    InMemoryEventRepository • InMemoryBookingRepository │
└───────────────────────────┬────────────────────────────┘
                            │ Pure Rules & State Guards
┌───────────────────────────▼────────────────────────────┐
│           Pure Domain Core (src/domain/)               │
│  errors.js • ids.js • inventory.js • mergeSort.js •    │
│        search.js • waitlistQueue.js • stateMachine.js  │
└────────────────────────────────────────────────────────┘
```
