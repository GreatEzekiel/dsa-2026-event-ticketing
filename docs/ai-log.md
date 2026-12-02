# AI Collaboration Log (`docs/ai-log.md`)

## Builds 1–3 Integration
- **Prompt Asked:** Combine Build 1 (domain core), Build 2 (pure search/filter + stable Merge Sort + tests), and Build 3 (booking state machine + server skeleton) into a React.js + Vite + Tailwind CSS v4 project.
- **What Came Back:** Unified domain core, `node:test` suites, `createAppServer`, and interactive React views.
- **What Was Wrong / Changed:** Exported `createAppServer` with injectable options so tests run on dynamic ports.

## Build 4 Addition: In-Memory REST API, Repositories & Service Layer
- **Prompt Asked:** Add Build 4 on top of Builds 1–3: in-memory repositories, `async/await` service layer with dependency injection, REST endpoints for create, publish, search, book, mock payment, and cancel, `src/services/api.js`, and `test/build4.test.js`.
- **What Came Back:** `InMemoryEventRepository`, `InMemoryBookingRepository`, `TicketingService`, `server/src/routes/api.js`, updated `server/src/server.js`, `src/services/api.js`, and `test/build4.test.js`.
- **What Was Wrong / Changed:** Ensured `InMemoryEventRepository` returns clean serialized event snapshots (`tiers` as plain arrays alongside `Map` lookups) so JSON responses from `GET /api/events` and `POST /api/events` are deterministic and easy for React to consume.
