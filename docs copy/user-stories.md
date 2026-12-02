# EventPulse.ng Backlog — User Stories & Acceptance Criteria (`docs/user-stories.md`)

## 1. Attendee Stories

### US-A1: Search, Filter, and Sort Events
- **Story:** As an **Attendee**, I want to search events by keyword, filter by city or maximum price, and sort results by date, price, or available seats so I can quickly find relevant events.
- **Acceptance Criteria:**
  - Given a list of events, searching by keyword matches case-insensitively against event `title`, `city`, or `venue` without mutating the original list.
  - Filtering by `city` returns only events matching that city (or all cities when set to `'ALL'`).
  - Filtering by `maxPriceCents` includes events that have at least one tier with `priceCents <= maxPriceCents`.
  - Sorting uses a deterministic, stable merge sort so ties preserve their prior relative order.

### US-A2: Reserve Seats & Handle Sell-Outs
- **Story:** As an **Attendee**, I want to reserve one or more tickets on a tier and receive a clear `SOLD_OUT` error if insufficient seats remain.
- **Acceptance Criteria:**
  - When `quantity` is a positive integer and `seatsRemaining >= quantity`, `seatsRemaining` decreases by `quantity` and a booking with a unique reference (`TKT-...`) is created with whole-integer `totalCents`.
  - When `quantity > seatsRemaining`, booking is rejected with `DomainError` code `SOLD_OUT` and `seatsRemaining` stays unchanged.

### US-A3: Join FIFO Waitlist & Receive Seat Release Info
- **Story:** As an **Attendee**, I want to join a waitlist when a tier lacks seats and see who is next in line if a booking is cancelled.
- **Acceptance Criteria:**
  - Waitlist entries queue in strict First-In-First-Out (FIFO) order.
  - Cancelling a confirmed booking restores its seats to the tier and reports `nextInWaitlist` without removing them prematurely.

## 2. Organizer Stories

### US-O1: Configure Events & Multi-Tier Whole-Unit Pricing
- **Story:** As an **Organizer**, I want to define events with ticket tiers priced in whole currency units (kobo/cents) and explicit capacities so pricing never suffers from floating-point rounding bugs.
- **Acceptance Criteria:**
  - Tier `priceCents` must be a non-negative integer; `capacity` must be a positive integer.
  - Non-integer prices or capacities throw `DomainError`.

## 3. Gate Staff Stories

### US-S1: Fast Booking Lookup by Reference
- **Story:** As **Gate Staff**, I want to look up a booking by its reference code in O(1) time so check-in lookups stay fast even at large scale.
- **Acceptance Criteria:**
  - `findBookingByReference(reference)` retrieves matching bookings via `Map.get` and throws `NOT_FOUND` for unknown references.

## Definition of Done (Build 2)
- All `node:test` suites (`npm test`) pass with zero failures.
- Search, filter, and merge sort functions are pure (no input mutation, no side effects).
- `docs/ai-log.md` contains at least one Build 2 entry.
