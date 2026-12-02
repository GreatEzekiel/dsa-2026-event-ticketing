# EventPulse.ng Backlog — User Stories & Acceptance Criteria (`docs/user-stories.md`)

## US-1: Search, Filter & Sort Events (Build 2 & Build 4)
- **Story:** As an **Attendee**, I want to search, filter, and sort published events via the UI or REST API (`GET /api/events`) so I can discover events matching my budget and schedule.
- **Acceptance Criteria:** Unpublished draft events are excluded by default unless `includeUnpublished=true` is requested; results use pure filtering and stable Merge Sort.

## US-2: Create & Publish Events (Build 4)
- **Story:** As an **Organizer**, I want to create an event with whole-cent/kobo ticket tiers (`POST /api/events`) and publish it (`PATCH /api/events/:id/publish`) so attendees can book tickets.
- **Acceptance Criteria:** Events start as `DRAFT` (`published: false`) and become bookable once published (`published: true`).

## US-3: Book, Mock-Pay & Cancel Through the REST API (Build 4)
- **Story:** As an **Attendee**, I want to reserve tickets (`POST /api/bookings`), complete a simulated payment (`POST /api/bookings/:reference/pay`), and cancel (`POST /api/bookings/:reference/cancel`) so bookings transition cleanly and seats are released.
- **Acceptance Criteria:** Booking reserves seats and starts `PENDING`; mock payment moves `PENDING` → `CONFIRMED`; cancellation moves to `CANCELLED` and restores seats.
