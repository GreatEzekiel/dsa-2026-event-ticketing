# EventPulse.ng Backlog — User Stories & Acceptance Criteria (`docs/user-stories.md`)

## US-1: Search, Filter & Sort Events (Build 2 & Build 4)
- **Story:** As an **Attendee**, I want to search, filter, and sort published events via the UI or REST API (`GET /api/events`) so I can find events matching my budget and schedule.
- **Acceptance Criteria:** Filtering and sorting use pure functions and stable Merge Sort; draft events are hidden unless requested.

## US-2: Create, Publish & Persist Events in SQLite (Build 4 & Build 5)
- **Story:** As an **Organizer**, I want created and published events and ticket tiers persisted in SQLite so they survive server restarts.
- **Acceptance Criteria:** Events and tiers are written to SQLite tables (`events`, `ticket_tiers`) and remain available after reopening the database or restarting the HTTP server.

## US-3: Transactional Booking, Mock Payment & Seat Restoration in SQLite (Build 4 & Build 5)
- **Story:** As an **Attendee** or **Platform Operator**, I want seat reservations, mock payments, and cancellations executed atomically against SQLite so overselling and lost seat counts cannot occur.
- **Acceptance Criteria:** Seat deduction and booking creation run inside a SQLite transaction; `SOLD_OUT` rolls back cleanly; cancellation restores seats in SQLite and persists across restarts.
