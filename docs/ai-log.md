# AI Collaboration Log (`docs/ai-log.md`)

## Build 1 + Build 2 Combined Integration
- **Prompt Asked:** Incorporate Build 1 (domain core, whole-kobo money, FIFO waitlist queue, `Map` lookup, demo, and benchmark) and Build 2 (pure search/filter, custom stable Merge Sort, user stories, `node:test` suites, and React + Vite + Tailwind UI) into a single cohesive React.js project zip.
- **What Came Back:** Unified domain modules (`src/domain/`), terminal scripts (`scripts/`), automated tests (`test/build1.test.js`, `test/build2.test.js`), documentation (`docs/`), and an integrated React + Vite + Tailwind CSS v4 application (`CatalogExplorerPage.jsx` and `BookingSandboxPage.jsx`) sharing one live `EventCatalog` instance.
- **What Was Wrong / Changed:** Connected `CatalogExplorerPage` and `BookingSandboxPage` through a single `EventCatalog` instance in `src/App.jsx` so filtering/sorting in Build 2 reflects live seat changes and waitlist activity from Build 1.
