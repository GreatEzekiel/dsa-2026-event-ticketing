# AI Collaboration Log (`docs/ai-log.md`)

## Build 1 — Pure Domain Core (Money, Capacity, FIFO Waitlist & O(1) Lookup)
- **Prompt Asked:** Implement the core ticketing domain rules with whole-integer kobo/cents amounts, tier capacity checks, `SOLD_OUT` errors, a FIFO linked-list waitlist queue, and `Map`-backed O(1) booking reference lookup.
- **What Came Back:** `DomainError` (`src/domain/errors.js`), `ids.js` / `browserIds.js`, `WaitlistQueue` (`src/domain/waitlistQueue.js`), `TicketTier` and `EventCatalog` (`src/domain/inventory.js`), CLI demo (`scripts/demo.js`), lookup benchmark (`scripts/benchmark-lookup.js`), and `test/build1.test.js`.
- **What Was Wrong / Changed:** Separated Node `crypto` helpers (`ids.js`) from browser WebCrypto helpers (`browserIds.js`) and formatted currency in whole kobo/cents (`₦1,800.00`).

## Build 2 — Search, Multi-Criteria Filtering & Stable Merge Sort
- **Prompt Asked:** Add pure search and filtering, a custom divide-and-conquer Merge Sort with comparators, user stories, automated tests, and a React + Tailwind catalog view.
- **What Came Back:** `mergeSort.js`, `search.js`, `docs/user-stories.md`, `test/build2.test.js`, `FilterBar.jsx`, `EventCard.jsx`, and `CatalogExplorerPage.jsx`.
- **What Was Wrong / Changed:** Ensured `mergeSort` uses `<=` on comparator comparisons so tied keys preserve input stability and never mutate source arrays.

## Build 3 — Layered Architecture, Booking State Machine & HTTP Server Skeleton
- **Prompt Asked:** Add layered architecture documentation, a booking lifecycle state machine, a Node.js HTTP server skeleton with `/health` and static asset serving, tests, and a React state machine view.
- **What Came Back:** `bookingStateMachine.js`, `docs/architecture.md`, `server/src/server.js`, `test/build3.test.js`, `StatusBadge.jsx`, and `StateMachinePage.jsx`.
- **What Was Wrong / Changed:** Exported `createAppServer` so tests can bind to dynamic port `0` (`127.0.0.1`) without port conflicts.

## Build 4 — In-Memory REST API, Repositories & Service Layer
- **Prompt Asked:** Add a working REST API with dependency-injected repositories and `async/await` services for event creation, publishing, search/sorting, booking creation, mock payment, and cancellation.
- **What Came Back:** `InMemoryEventRepository`, `InMemoryBookingRepository`, `TicketingService`, `server/src/routes/api.js`, `src/services/api.js`, and `test/build4.test.js`.
- **What Was Wrong / Changed:** Added `serializeEvent` so `Map`-backed tiers serialize cleanly to JSON arrays for REST clients and React components.

## Build 5 — SQLite Persistence, Schema Migrations & Transactional Seat Reservations
- **Prompt Asked:** Add SQLite database persistence, schema migrations, SQLite repositories, transactional seat reservations, restart persistence tests, and Tailwind CSS UI integration.
- **What Came Back:** `server/src/db/sqlite.js`, `server/src/db/migrations.js`, `server/src/repos/sqliteRepositories.js`, SQLite-backed `TicketingService` and `server/src/server.js`, and `test/build5.test.js`.
- **What Was Wrong / Changed:** Wrapped seat deduction + booking insertion and seat restoration + cancellation inside `BEGIN IMMEDIATE` / `COMMIT` / `ROLLBACK` SQLite transactions so concurrent or invalid bookings cannot corrupt `seats_remaining`.

## Build 6 — SQLite Waitlist Persistence, Seat Release Promotion & Attendee Check-In
- **Prompt Asked:** Add Build 6 on top of Builds 1–5 with SQLite waitlist persistence, FIFO promotion when seats open or are released, attendee check-in (`CONFIRMED` → `CHECKED_IN`), REST endpoints, React UI controls, and `node:test` tests.
- **What Came Back:** Migration v2 (`server/src/db/migrations.js`), `SqliteWaitlistRepository` and transactional `promoteNextFromWaitlistTransactional` / `releaseSeatsTransactional` (`server/src/repos/sqliteRepositories.js`), updated `TicketingService` (`server/src/services/ticketingService.js`), new REST routes (`server/src/routes/api.js`), React UI waitlist/check-in/release controls (`src/`), and `test/build6.test.js`.
- **What Was Wrong / Changed:** Enforced in `checkInBooking` that only `CONFIRMED` bookings can transition to `CHECKED_IN`, throwing `INVALID_TRANSITION` if a booking is still `PENDING` or already `CANCELLED`.

## Build 7 — Refunds, Booking Search & Organizer Summary
- **Prompt Asked:** Add refund persistence and `CANCELLED` → `REFUNDED` guards, booking keyword/status search, waitlist cancellation with FIFO position recalculation, summary metrics, REST routes, React controls, and tests.
- **What Came Back:** Migration v3, refund and summary repository/service methods, waitlist cancellation support, new API client/routes, catalog refund/search/summary UI, sandbox refund/leave controls, and `test/build7.test.js`.

## Build 8 — Pending Hold Expiration, Tier Updates & CSV Export
- **Prompt Asked:** Add migration v4, stale pending-hold expiration with atomic seat restoration, safe tier price/capacity updates, CSV exports, REST routes, React controls, and tests.
- **What Came Back:** Migration v4, atomic expiration/tier repository operations, service CSV serializers, export routes/API client methods, organizer UI controls, and `test/build8.test.js`.

## Build 9 — Booking Receipts & Reference Lookup
- **Prompt Asked:** Add complete booking receipt payloads, case-insensitive lookup, React receipt controls, and lifecycle receipt tests.
- **What Came Back:** `getBookingReceipt`, receipt REST route/API client method, receipt/pass panel in the booking sandbox, and `test/build9.test.js`.
