# Combined Builds 1–9 Milestones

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
- [x] `server/src/db/sqlite.js`, `server/src/db/migrations.js`, `server/src/repos/sqliteRepositories.js`, `test/build5.test.js`

## Build 6: SQLite Waitlist, Check-In & Seat Release Promotion (`build-6`)
- [x] Migration v2 in `server/src/db/migrations.js`: Adds `checked_in_at` on `bookings` and `status` / `promoted_booking_ref` on `waitlist_entries`.
- [x] `SqliteWaitlistRepository` & transactional `promoteNextFromWaitlistTransactional` + `releaseSeatsTransactional` in `server/src/repos/sqliteRepositories.js`.
- [x] `checkInBooking`, `joinWaitlist`, `listWaitlist`, `promoteNextFromWaitlist`, and `releaseSeats` in `server/src/services/ticketingService.js`.
- [x] REST endpoints in `server/src/routes/api.js`: `POST /api/bookings/:reference/checkin`, `GET /api/events/:id/tiers/:tierId/waitlist`, `POST /api/events/:id/tiers/:tierId/waitlist`, `POST /api/events/:id/tiers/:tierId/waitlist/promote`, and `POST /api/events/:id/tiers/:tierId/release`.
- [x] React UI waitlist, check-in, and seat-release promotion controls + `test/build6.test.js`.

## Build 7: Refunds, Booking Search & Organizer Summary (`build-7`)
- [x] Migration v3: `refunded_at`, `refund_json`, and `cancelled_at` columns.
- [x] Cancellation-to-refund transitions, booking search/filtering, waitlist cancellation, and summary metrics.
- [x] REST routes for refunds, booking search, waitlist cancellation, and summary.
- [x] React refund/search/leave controls and summary metric cards + `test/build7.test.js`.

## Build 8: Pending Hold Expiration, Tier Updates & CSV Export (`build-8`)
- [x] Migration v4 adds `expired_at` to bookings.
- [x] Atomic stale pending-hold expiration and tier capacity/price updates.
- [x] RFC-4180 booking and summary CSV exports.
- [x] React expire, tier edit, and export controls + `test/build8.test.js`.

## Build 9: Booking Receipts & Reference Lookup (`build-9`)
- [x] Structured booking receipt payload with event, attendee, monetary, lifecycle, and timestamp details.
- [x] Case-insensitive individual booking lookup and 404 handling.
- [x] React receipt panel and promoted-hold confirmation controls.
- [x] `test/build9.test.js` across PENDING, CONFIRMED, CHECKED_IN, CANCELLED, and REFUNDED receipts.

## Authentication & Role Access
- [x] SQLite `users` and `auth_sessions` migration with scrypt password hashing.
- [x] Separate Attendee, Organizer, and Staff login flows.
- [x] Staff/organizer backend API authorization and role-aware React controls.
