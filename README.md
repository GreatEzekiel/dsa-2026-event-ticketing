# EventPulse.ng — Combined Builds 1–8

This project combines **Builds 1 through 6** into a full-stack event ticketing system backed by **SQLite** and styled with **React.js + Vite + Tailwind CSS v4**:

- **Build 1:** Pure domain core (events, ticket tiers, whole-unit currency in kobo/cents, capacity checks, FIFO singly-linked-list waitlist queue, and `Map`-backed O(1) booking lookup).
- **Build 2:** Pure search/multi-criteria filtering, custom stable **Merge Sort** with comparators, backlog user stories, and automated `node:test` suites.
- **Build 3:** Layered architecture, booking lifecycle state machine, and Node.js HTTP server (`GET /health` and static asset serving).
- **Build 4:** Working REST API with dependency-injected repositories and `async/await` services (`createEvent`, `publishEvent`, `searchEvents`, `createBooking`, `payBookingMock`, `cancelBooking`).
- **Build 5:** Real **SQLite** persistence (`node:sqlite` `DatabaseSync`), versioned schema migrations, `SqliteEventRepository` and `SqliteBookingRepository`, and atomic `BEGIN IMMEDIATE` / `COMMIT` / `ROLLBACK` seat reservation & cancellation transactions.
- **Build 6:** Persistent **SQLite FIFO waitlist** (`joinWaitlist`, `listWaitlist`, `promoteNextFromWaitlist`), **attendee check-in** (`CONFIRMED` → `CHECKED_IN` via `POST /api/bookings/:reference/checkin`), and **seat release / waitlist promotion** (`POST /api/events/:id/tiers/:tierId/release` & `POST /api/events/:id/tiers/:tierId/waitlist/promote`), plus React UI controls and `test/build6.test.js`.
- **Build 7:** Refund workflows (`CANCELLED` → `REFUNDED`), booking keyword/status search, waitlist entry cancellation, and whole-integer summary metrics.
- **Build 8:** Pending hold expiration, safe tier price/capacity updates, and UTF-8 CSV exports for bookings and summary metrics.

## Prerequisites
- **Node.js v22.13.0 or higher** (`node --version`)

## Quick Start

### 1. Run Terminal Demo, Lookup Benchmark & All Automated Tests (Builds 1–8)
```bash
npm run demo
npm run benchmark
npm test
```

### 2. Start the SQLite-Backed REST API Server
```bash
npm run server
```

### 3. Run the React.js + Vite + Tailwind Frontend
```bash
npm install
npm run dev
```
