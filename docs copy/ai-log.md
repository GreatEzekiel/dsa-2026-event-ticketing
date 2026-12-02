# AI Collaboration Log (`docs/ai-log.md`)

## Build 1 — Entry 1: Domain Core & React + Vite + Tailwind Scaffold
- **Prompt Asked:** Generate Build 1 of EventPulse.ng with pure JavaScript domain modules, CLI scripts, and a React.js + Vite + Tailwind CSS v4 starter UI.
- **What Came Back:** Domain classes using whole-cent/kobo integer arithmetic, a linked-list FIFO waitlist queue, `Map`-indexed booking storage, CLI scripts, and a React sandbox page.
- **What Was Wrong / Changed:** Verified React state updates trigger clean re-renders from domain snapshots without mutating inside JSX render.

## Build 2 — Entry 1: Pure Search, Custom Merge Sort, User Stories & `node:test` Suite
- **Prompt Asked:** Implement Build 2 for EventPulse.ng: pure search and multi-criteria filter functions (`src/domain/search.js`), a custom stable Merge Sort (`src/domain/mergeSort.js`) with comparators, `docs/user-stories.md`, `node:test` tests, and React + Tailwind UI components (`FilterBar.jsx`, `EventCard.jsx`, `Build2CatalogPage.jsx`).
- **What Came Back:** Pure filtering and query helpers, a recursive divide-and-conquer merge sort with tie-preserving merge logic, comparators for date/price/seats/title, user stories, `test/build2.test.js`, and React catalog components.
- **What Was Wrong / Changed:** Ensured `mergeSort` never mutates the input array (`[...items]`) and explicitly returns elements from the `left` subarray first when `comparator(left[i], right[j]) <= 0` so sort stability holds under ties.
