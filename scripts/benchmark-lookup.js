import { performance } from 'node:perf_hooks';

const BOOKINGS = 100_000;
const LOOKUPS = 500;

const bookingsArray = [];
const bookingsMap = new Map();

for (let i = 0; i < BOOKINGS; i += 1) {
  const ref = `TKT-${String(i).padStart(6, '0')}`;
  const booking = { reference: ref, totalCents: 500000, status: 'CONFIRMED' };
  bookingsArray.push(booking);
  bookingsMap.set(ref, booking);
}

const targets = [];
for (let i = 0; i < LOOKUPS; i += 1) {
  const idx = BOOKINGS - 1 - ((i * 197) % BOOKINGS);
  targets.push(`TKT-${String(idx).padStart(6, '0')}`);
}

const t0 = performance.now();
let arrayHits = 0;
for (const ref of targets) {
  if (bookingsArray.find((b) => b.reference === ref)) arrayHits += 1;
}
const arrayMs = performance.now() - t0;

const t1 = performance.now();
let mapHits = 0;
for (const ref of targets) {
  if (bookingsMap.get(ref)) mapHits += 1;
}
const mapMs = performance.now() - t1;

console.log(`Dataset: ${BOOKINGS.toLocaleString()} | Lookups: ${LOOKUPS}`);
console.log(`Array.find: ${arrayMs.toFixed(3)} ms (hits: ${arrayHits})`);
console.log(`Map.get   : ${mapMs.toFixed(3)} ms (hits: ${mapHits})`);
console.log(`Speedup   : ~${(arrayMs / Math.max(mapMs, 0.001)).toFixed(1)}x`);
