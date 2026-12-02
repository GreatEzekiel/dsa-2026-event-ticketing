# Build 1 Milestones & Definition of Done

## Build 1: Domain Core in the Terminal & React Scaffold (`build-1`)

### Core Deliverables
- [x] `src/domain/errors.js`: Custom `DomainError` class with explicit codes (`SOLD_OUT`, `INVALID_QTY`, `NOT_FOUND`, `INVALID_STATE`).
- [x] `src/domain/ids.js`: Collision-resistant entity IDs (`evt_`, `tier_`, `bkg_`, `wl_`) and uppercase booking references (`TKT-XXXXXX`).
- [x] `src/domain/inventory.js`: Events, ticket tiers, whole-unit money (`kobo` / `cents`, zero floating-point decimals), capacity enforcement, cancellation seat release, and `Map`-backed O(1) booking lookup.
- [x] `src/domain/waitlistQueue.js`: First-in-first-out (FIFO) queue implemented via a singly linked list (`head` and `tail` pointers for O(1) `enqueue` and `dequeue`).
- [x] `scripts/demo.js`: Terminal simulation demonstrating Ada booking 2 of 3 seats, Bayo receiving `SOLD_OUT` when requesting 2 with 1 remaining, event sellout, 2 attendees joining the FIFO waitlist, `Map` lookup by reference, and Ada cancelling to surface the next attendee in line.
- [x] `scripts/benchmark-lookup.js`: Performance comparison of 500 lookups across 100,000 bookings (`Array.find` vs `Map.get`).
- [x] React.js + Vite + Tailwind CSS v4 scaffold (`src/App.jsx`, `src/components/Navbar.jsx`, `src/pages/Build1SandboxPage.jsx`).
- [x] `docs/ai-log.md`: Initial Build 1 entry logged.
