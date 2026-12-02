# Combined Build 1 & Build 2 Milestones

## Build 1: Domain Core in the Terminal & React Scaffold (`build-1`)
- [x] `src/domain/errors.js`: Custom `DomainError` class with explicit codes (`SOLD_OUT`, `INVALID_QTY`, `INVALID_AMOUNT`, `NOT_FOUND`, `DUPLICATE_WAITLIST`, `ALREADY_CANCELLED`).
- [x] `src/domain/ids.js` & `src/domain/browserIds.js`: Unique entity IDs and booking references (`TKT-XXXXXX`).
- [x] `src/domain/waitlistQueue.js`: Singly-linked-list FIFO queue with O(1) `enqueue`, `dequeue`, and `peek`.
- [x] `src/domain/inventory.js`: Whole-integer currency (`kobo`/`cents`), `TicketTier`, `EventCatalog`, capacity enforcement, cancellation seat restoration, and `Map`-backed O(1) lookup by reference.
- [x] `scripts/demo.js`, `scripts/benchmark-lookup.js`, and `test/build1.test.js`.

## Build 2: Search, Sorting, User Stories & First Tests (`build-2`)
- [x] `src/domain/mergeSort.js`: Custom divide-and-conquer Merge Sort with tie-preserving stability (`<=`) and pluggable comparators (`byDateAsc`, `byPriceAsc`, `byPriceDesc`, `bySeatsDesc`, `byTitleAsc`).
- [x] `src/domain/search.js`: Pure `extractCities`, `filterEvents`, and `searchAndSortEvents` pipeline without mutating inputs.
- [x] `docs/user-stories.md`: Role-based stories and acceptance criteria.
- [x] `test/build2.test.js`: Automated `node:test` verification for sorting, stability, and filtering.
- [x] Unified React.js + Vite + Tailwind CSS v4 frontend (`CatalogExplorerPage.jsx` + `BookingSandboxPage.jsx`).
