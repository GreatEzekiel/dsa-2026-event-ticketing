# AI Collaboration Log (`docs/ai-log.md`)

> Every Build session requires at least one entry recording what was asked, what came back, what was wrong (or "nothing"), and what was changed.

## Build 1 — Entry 1: Domain Core & React + Vite + Tailwind Scaffold
- **Prompt Asked:** Generate Build 1 of EventPulse.ng with pure JavaScript domain modules (`errors.js`, `ids.js`, `inventory.js`, `waitlistQueue.js`), terminal `demo.js` and `benchmark-lookup.js` scripts, and a React.js + Vite + Tailwind CSS v4 starter UI.
- **What Came Back:** Complete domain classes using whole-cent/kobo integer arithmetic, a linked-list FIFO waitlist queue, `Map`-indexed booking storage, CLI scripts, and a React sandbox page demonstrating the domain engine in the browser.
- **What Was Wrong / Changed:** Verified that React state updates in `Build1SandboxPage.jsx` clone snapshot data rather than mutating domain class instances directly inside JSX render cycles, ensuring strict separation between `src/domain/` (pure JS, zero I/O) and React UI components.
