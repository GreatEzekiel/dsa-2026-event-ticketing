# EventPulse.ng — Combined Builds 1, 2, 3, 4 & 5

This repository unifies **Builds 1 through 5** into a single full-stack project with a **SQLite** backend and **React.js + Vite + Tailwind CSS v4** frontend:

- **Build 1:** Pure domain core (events, ticket tiers, whole-unit money in kobo/cents, capacity enforcement, FIFO singly-linked-list waitlist queue, and `Map`-backed O(1) booking lookup).
- **Build 2:** Pure search/multi-criteria filtering, custom stable **Merge Sort** with comparators, backlog user stories, and automated `node:test` suites.
- **Build 3:** Layered architecture, booking lifecycle state machine, and Node.js HTTP server (`GET /health` and static asset serving).
- **Build 4:** Working REST API with dependency-injected repositories and `async/await` services (`createEvent`, `publishEvent`, `searchEvents`, `createBooking`, `payBookingMock`, `cancelBooking`).
- **Build 5:** Real **SQLite** database persistence (`node:sqlite` `DatabaseSync` with file or `:memory:` support), schema migrations (`server/src/db/migrations.js`), `SqliteEventRepository` and `SqliteBookingRepository` (`server/src/repos/sqliteRepositories.js`), transactional seat reservations (`BEGIN IMMEDIATE` / `COMMIT` / `ROLLBACK`), and restart persistence tests (`test/build5.test.js`).

## Prerequisites
- **Node.js v22.13.0 or higher** (includes built-in `node:sqlite`)

## Quick Start

### 1. Run Terminal Demo, Lookup Benchmark & All Automated Tests (Builds 1–5)
```bash
npm run demo
npm run benchmark
npm test
```

### 2. Start the SQLite-Backed REST API Server
```bash
npm run server
```
Default SQLite database file: `data/eventpulse.sqlite` (override via `SQLITE_DB_PATH`).

### 3. Run the React.js + Vite + Tailwind Frontend
```bash
npm install
npm run dev
```
