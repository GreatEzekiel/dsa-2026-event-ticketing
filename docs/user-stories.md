# EventPulse.ng Backlog — User Stories & Acceptance Criteria (`docs/user-stories.md`)

## US-1: Search, Filter & Sort Events (Build 2)
- **Story:** As an **Attendee**, I want to search events by keyword, filter by city, maximum price, or seat availability, and sort using a stable merge sort so I can find events that match my budget and schedule.
- **Acceptance Criteria:**
  - Filtering by keyword, city, `maxPriceCents`, or `onlyAvailable` does not mutate the source array.
  - Sorting uses a custom stable Merge Sort that preserves relative order when comparator keys tie.

## US-2: Enforce Tier Capacity & Whole-Unit Money (Build 1)
- **Story:** As an **Organizer** or **Attendee**, I want ticket prices stored as whole integers (kobo/cents) and seat reservations strictly bounded by remaining capacity so overselling cannot occur in the domain layer.
- **Acceptance Criteria:**
  - Non-integer prices or invalid quantities throw `DomainError`.
  - Booking more seats than `seatsRemaining` throws `DomainError` with code `SOLD_OUT`.

## US-3: FIFO Waitlist, Fast Lookup & Seat Release (Build 1)
- **Story:** As an **Attendee** or **Staff Member**, I want waitlist entries queued in First-In-First-Out order, bookings looked up by reference in O(1) time, and cancelled bookings to restore seats and surface the next person waiting.
- **Acceptance Criteria:**
  - `WaitlistQueue` dequeues in strict arrival order.
  - `findBookingByReference` retrieves bookings via `Map.get`.
  - `cancelBooking` restores `seatsRemaining` and returns `nextInWaitlist` via `peek()`.
