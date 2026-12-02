# Build 1 & Build 2 Milestones

## Build 1: Domain Core in the Terminal & React Scaffold (`build-1`)
- [x] `src/domain/errors.js`, `src/domain/ids.js`, `src/domain/inventory.js`, `src/domain/waitlistQueue.js`
- [x] `scripts/demo.js`, `scripts/benchmark-lookup.js`, and `test/build1.test.js`
- [x] React.js + Vite + Tailwind CSS v4 base shell

## Build 2: Search, Sorting and the First Tests (`build-2`)
- [x] `src/domain/search.js`: Pure search and multi-criteria filtering (keyword, city, max price in whole cents/kobo, sold-out/availability filter) without mutating input arrays.
- [x] `src/domain/mergeSort.js`: Custom divide-and-conquer **Merge Sort** implementation preserving relative order on ties (stability) with pluggable comparators (`byDateAsc`, `byPriceAsc`, `byPriceDesc`, `bySeatsDesc`, `byTitleAsc`).
- [x] `docs/user-stories.md`: User stories and acceptance criteria across Organizer, Attendee, and Staff roles.
- [x] `test/build2.test.js`: Automated `node:test` tests covering pure filtering, merge sort ordering, and sort stability.
- [x] `src/components/FilterBar.jsx`, `src/components/EventCard.jsx`, and `src/pages/Build2CatalogPage.jsx` in React + Tailwind CSS.
- [x] `docs/ai-log.md`: Build 2 entry recorded.
