# Combined Builds 1, 2, 3 & 4 Milestones

## Build 1: Domain Core (`build-1`)
- [x] `src/domain/errors.js`, `src/domain/ids.js`, `src/domain/browserIds.js`, `src/domain/waitlistQueue.js`, `src/domain/inventory.js`
- [x] `scripts/demo.js`, `scripts/benchmark-lookup.js`, `test/build1.test.js`

## Build 2: Search, Sorting & First Tests (`build-2`)
- [x] `src/domain/mergeSort.js` (custom stable Merge Sort + comparators) and `src/domain/search.js`
- [x] `docs/user-stories.md`, `test/build2.test.js`, `FilterBar.jsx`, `EventCard.jsx`, `CatalogExplorerPage.jsx`

## Build 3: Architecture, State Machine & Server Skeleton (`build-3`)
- [x] `src/domain/bookingStateMachine.js`, `src/components/StatusBadge.jsx`, `src/pages/StateMachinePage.jsx`, `test/build3.test.js`

## Build 4: Working REST API (In Memory) (`build-4`)
- [x] `server/src/repos/inMemoryRepositories.js`: Dependency-injected in-memory `EventRepository` and `BookingRepository`.
- [x] `server/src/services/ticketingService.js`: `async/await` service orchestration for create event, publish event, search/sort events, book tickets (`PENDING`), mock payment (`CONFIRMED`), and cancel booking (`CANCELLED` + seat release).
- [x] `server/src/routes/api.js` & `server/src/server.js`: REST endpoints (`GET /health`, `GET /api/events`, `POST /api/events`, `PATCH /api/events/:id/publish`, `POST /api/bookings`, `GET /api/bookings/:reference`, `POST /api/bookings/:reference/pay`, `POST /api/bookings/:reference/cancel`).
- [x] `src/services/api.js`: Frontend REST API client with live API mode toggle in React UI.
- [x] `test/build4.test.js`: Automated `node:test` integration tests for create, publish, search, book, mock pay, cancel, and error handling.
