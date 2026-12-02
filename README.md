# EventPulse.ng — Combined Builds 1, 2, 3 & 4

This project combines:
- **Build 1:** Pure domain core (events, ticket tiers, whole-unit currency in kobo/cents, capacity enforcement, FIFO linked-list waitlist queue, and `Map`-backed O(1) booking lookup).
- **Build 2:** Pure search/multi-criteria filtering, custom stable **Merge Sort** with comparators, backlog user stories, and automated `node:test` suites.
- **Build 3:** Layered architecture, booking lifecycle state machine, and Node.js HTTP server skeleton (`GET /health` and static asset serving).
- **Build 4:** Working in-memory REST API with dependency-injected repositories and `async/await` services supporting event creation, publishing, search/sorting, booking creation, mock payment (`CONFIRMED`), and cancellation (`CANCELLED` + seat restoration).

## Prerequisites
- **Node.js v22.13.0 or higher** (`node --version`)

## Quick Start

### 1. Run Terminal Demo, Lookup Benchmark & All Automated Tests (Builds 1–4)
```bash
npm run demo
npm run benchmark
npm test
```

### 2. Start the Build 4 REST API Server
```bash
npm run server
```
Endpoints:
- `GET /health`
- `GET /api/events` (supports `?q=`, `?city=`, `?maxPriceCents=`, `?onlyAvailable=true`, `?sort=dateAsc|priceAsc|priceDesc|seatsDesc|titleAsc`, `?includeUnpublished=true`)
- `POST /api/events`
- `PATCH /api/events/:id/publish`
- `POST /api/bookings`
- `GET /api/bookings/:reference`
- `POST /api/bookings/:reference/pay` (mock payment -> `CONFIRMED`)
- `POST /api/bookings/:reference/cancel` (cancels booking -> `CANCELLED` & restores seats)

### 3. Run the React.js + Vite + Tailwind Frontend
```bash
npm install
npm run dev
```
