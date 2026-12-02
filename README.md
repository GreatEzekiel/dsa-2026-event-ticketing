# EventPulse.ng — Build 1: Domain Core & React.js Scaffold

Build 1 delivers the pure JavaScript domain core (events, ticket tiers, capacity enforcement, FIFO linked-list waitlist, whole-unit currency in kobo/cents, and O(1) `Map` lookup) alongside a clean React.js + Vite + Tailwind CSS v4 frontend scaffold.

## Prerequisites
- **Node.js v22.13.0 or higher** (`node --version`)

## Quick Start

### 1. Run Build 1 Domain Core in the Terminal (No dependencies needed)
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
Open the local URL printed by Vite (default `http://localhost:5173`).

## Project Structure
```text
├── docs/
│   ├── ai-log.md                 # Required AI prompt & code review log
│   └── milestones.md             # Build 1 "Done when" checklist
├── scripts/
│   ├── benchmark-lookup.js       # O(n) Array.find vs O(1) Map.get benchmark
│   └── demo.js                   # End-to-end terminal domain simulation
├── src/
│   ├── components/
│   │   └── Navbar.jsx            # Global top navigation bar
│   ├── domain/
│   │   ├── errors.js             # DomainError with machine-readable error codes
│   │   ├── ids.js                # Cryptographic IDs & human-readable booking refs
│   │   ├── inventory.js          # Event, TicketTier, BookingRegistry, whole-kobo money
│   │   └── waitlistQueue.js      # O(1) FIFO singly-linked-list waitlist queue
│   ├── pages/
│   │   └── Build1SandboxPage.jsx # Interactive React UI wrapping Build 1 domain rules
│   ├── App.jsx                   # Main React layout shell
│   ├── index.css                 # Tailwind CSS v4 entry
│   └── main.jsx                  # React DOM mount
└── test/
    └── build1.test.js            # Automated Node built-in test suite
```
