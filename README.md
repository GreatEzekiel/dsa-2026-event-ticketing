# EventPulse.ng — Combined Build 1 & Build 2

This repository combines **Build 1** (pure domain core: events, ticket tiers, whole-unit currency in kobo/cents, capacity checks, FIFO linked-list waitlist queue, and `Map`-backed O(1) booking lookup) and **Build 2** (pure search/filtering, custom stable **Merge Sort** with comparators, backlog user stories, automated `node:test` suites, and a React.js + Vite + Tailwind CSS v4 frontend).

## Prerequisites
- **Node.js v22.13.0 or higher** (`node --version`)

## Quick Start

### 1. Run Terminal Demo, Lookup Benchmark & Automated Tests
```bash
npm run demo
npm run benchmark
npm test
```

### 2. Run the React.js + Vite + Tailwind Frontend
```bash
npm install
npm run dev
```

## Integrated Architecture
```text
├── docs/
│   ├── ai-log.md                 # AI collaboration log across Build 1 & Build 2
│   ├── milestones.md             # Combined Build 1 & Build 2 checklist
│   └── user-stories.md           # Backlog user stories & acceptance criteria
├── scripts/
│   ├── benchmark-lookup.js       # Array.find vs Map.get benchmark across 100k+ bookings
│   └── demo.js                   # Combined Build 1 + Build 2 CLI scenario
├── src/
│   ├── components/
│   │   ├── EventCard.jsx         # Event summary card with whole-kobo pricing & seat count
│   │   ├── FilterBar.jsx         # Controlled search, city, max-price, availability & sort bar
│   │   └── Navbar.jsx            # Top navigation & live catalog counter
│   ├── domain/
│   │   ├── browserIds.js         # Browser WebCrypto ID & booking reference helpers
│   │   ├── errors.js             # DomainError with machine-readable error codes
│   │   ├── ids.js                # Node crypto IDs & booking references
│   │   ├── inventory.js          # TicketTier, EventCatalog, whole-kobo money, FIFO & Map
│   │   ├── mergeSort.js          # Pure, tie-preserving Merge Sort + event comparators
│   │   ├── search.js             # Pure multi-criteria filter + searchAndSortEvents pipeline
│   │   └── waitlistQueue.js      # Singly-linked-list O(1) FIFO queue
│   ├── pages/
│   │   ├── CatalogExplorerPage.jsx   # Build 2 search, filter & Merge Sort view
│   │   └── BookingSandboxPage.jsx    # Build 1 booking, SOLD_OUT, waitlist & lookup lab
│   ├── App.jsx                   # Unified Build 1 + Build 2 React application shell
│   ├── index.css                 # Tailwind CSS v4 import
│   └── main.jsx                  # React DOM entry
└── test/
    ├── build1.test.js            # Build 1 domain core tests
    └── build2.test.js            # Build 2 search, filter & Merge Sort stability tests
```
