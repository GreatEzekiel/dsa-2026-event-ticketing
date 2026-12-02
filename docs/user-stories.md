# EventPulse.ng Backlog — User Stories & Acceptance Criteria (`docs/user-stories.md`)

## US-1: Search, Filter & Sort Events (Build 2 & Build 4)
- **Story:** As an **Attendee**, I want to search, filter, and sort published events via the UI or REST API (`GET /api/events`) so I can find events matching my budget and schedule.
- **Acceptance Criteria:** Pure filtering and stable Merge Sort; unpublished drafts excluded unless requested.

## US-2: Create, Publish & Persist Events in SQLite (Build 4 & Build 5)
- **Story:** As an **Organizer**, I want events and ticket tiers stored in SQLite so they survive server restarts.
- **Acceptance Criteria:** Events and tiers persist in SQLite (`events`, `ticket_tiers`) across database reopens.

## US-3: Transactional Booking, Payment & Cancellation (Build 4 & Build 5)
- **Story:** As an **Attendee**, I want seat reservations, mock payments, and cancellations executed atomically so capacity cannot be oversold.
- **Acceptance Criteria:** Seat deduction and restoration run in `BEGIN IMMEDIATE` SQLite transactions.

## US-4: SQLite Waitlist, Seat Release Promotion & Attendee Check-In (Build 6)
- **Story:** As an **Attendee**, **Organizer**, or **Check-In Staff Member**, I want sold-out tiers to queue FIFO waitlist entries in SQLite, release or promote seats to the next waiting attendee, and check in `CONFIRMED` bookings (`CONFIRMED` → `CHECKED_IN`).
- **Acceptance Criteria:** FIFO waitlist entries persist in SQLite; promoting dequeues the earliest `WAITING` entry and creates a `PENDING` booking when seats are available; checking in transitions `CONFIRMED` → `CHECKED_IN` and rejects non-`CONFIRMED` bookings with `INVALID_TRANSITION`.
