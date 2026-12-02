/**
 * Build 1 — O(n) Array.find vs O(1) Map.get Lookup Benchmark
 * Run with: npm run benchmark
 */

import { performance } from 'node:perf_hooks';

const BOOKINGS = 100_000;
const LOOKUPS = 500;

console.log(`Generating ${BOOKINGS.toLocaleString()} bookings...`);

const bookingsArray = [];
const bookingsMap = new Map();

for (let i = 0; i < BOOKINGS; i += 1) {
  const ref = `TKT-${String(i).padStart(6, '0')}`;
  const booking = {
    reference: ref,
    attendeeName: `Attendee ${i}`,
    totalCents: 500000,
    status: 'CONFIRMED',
  };
  bookingsArray.push(booking);
  bookingsMap.set(ref, booking);
}

// Pick 500 target references spread across the dataset (especially near the end)
const targets = [];
for (let i = 0; i < LOOKUPS; i += 1) {
  const idx = BOOKINGS - 1 - ((i * 197) % BOOKINGS);
  targets.push(`TKT-${String(idx).padStart(6, '0')}`);
}

// Benchmark 1: Array.find — O(n) per lookup
const t0 = performance.now();
let arrayHits = 0;
for (const ref of targets) {
  const found = bookingsArray.find((b) => b.reference === ref);
  if (found) arrayHits += 1;
}
const arrayMs = performance.now() - t0;

// Benchmark 2: Map.get — O(1) per lookup
const t1 = performance.now();
let mapHits = 0;
for (const ref of targets) {
  const found = bookingsMap.get(ref);
  if (found) mapHits += 1;
}
const mapMs = performance.now() - t1;

const speedup = mapMs > 0 ? (arrayMs / mapMs).toFixed(1) : 'N/A';

console.log('\n=== Lookup Benchmark Results ===');
console.log(`Dataset size : ${BOOKINGS.toLocaleString()} bookings`);
console.log(`Lookups run  : ${LOOKUPS.toLocaleString()} queries`);
console.log(`Array.find   : ${arrayMs.toFixed(3)} ms (hits: ${arrayHits})`);
console.log(`Map.get      : ${mapMs.toFixed(3)} ms (hits: ${mapHits})`);
console.log(`Speedup      : Map.get is ~${speedup}x faster`);
