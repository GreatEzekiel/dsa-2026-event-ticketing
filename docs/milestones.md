# Combined Builds 1, 2, 3, 4 & 5 Milestones

## Build 1: Domain Core (`build-1`)
- [x] `src/domain/errors.js`, `src/domain/ids.js`, `src/domain/browserIds.js`, `src/domain/waitlistQueue.js`, `src/domain/inventory.js`
- [x] `scripts/demo.js`, `scripts/benchmark-lookup.js`, `test/build1.test.js`

## Build 2: Search, Sorting & First Tests (`build-2`)
- [x] `src/domain/mergeSort.js` (custom stable Merge Sort + comparators) and `src/domain/search.js`
- [x] `docs/user-stories.md`, `test/build2.test.js`, `FilterBar.jsx`, `EventCard.jsx`, `CatalogExplorerPage.jsx`

## Build 3: Architecture, State Machine & Server Skeleton (`build-3`)
- [x] `src/domain/bookingStateMachine.js`, `src/components/StatusBadge.jsx`, `src/pages/StateMachinePage.jsx`, `test/build3.test.js`

## Build 4: Working REST API (`build-4`)
- [x] `server/src/repos/inMemoryRepositories.js`, `server/src/services/ticketingService.js`, `server/src/routes/api.js`, `src/services/api.js`, `test/build4.test.js`

## Build 5: SQLite Persistence & Transactions (`build-5`)
- [x] `server/src/db/sqlite.js` & `server/src/db/migrations.js`: SQLite connection factory (`node:sqlite` `DatabaseSync`), foreign keys enabled, and versioned SQLite schema migrations (`events`, `ticket_tiers`, `bookings`, `waitlist_entries`, `schema_migrations`).
- [x] `server/src/repos/sqliteRepositories.js`: `SqliteEventRepository` and `SqliteBookingRepository` backed by parameterized SQLite queries and atomic `BEGIN IMMEDIATE` / `COMMIT` / `ROLLBACK` seat reservation & cancellation transactions.
- [x] `server/src/server.js`: Defaults to `createSqliteService` (`data/eventpulse.sqlite`) so data persists across server restarts.
- [x] `test/build5.test.js`: Automated `node:test` suite verifying schema migrations, database persistence across server restarts, and transactional seat reservation (`SOLD_OUT` & seat restoration on cancel).
