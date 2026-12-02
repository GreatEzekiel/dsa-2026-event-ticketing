import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeSort, EventComparators } from '../src/domain/mergeSort.js';
import { filterEvents, searchAndSortEvents, extractCities } from '../src/domain/search.js';

const sampleEvents = [
  {
    id: 'evt_1',
    title: 'Lagos Product & Engineering Night',
    city: 'Lagos',
    venue: 'Landmark Centre',
    startsAt: '2026-12-20T18:00:00Z',
    tiers: [{ priceCents: 1000000, capacity: 50, seatsRemaining: 20 }],
  },
  {
    id: 'evt_2',
    title: 'Awka SME & Cloud Workshop',
    city: 'Awka',
    venue: 'E-Library Auditorium',
    startsAt: '2026-12-08T10:00:00Z',
    tiers: [{ priceCents: 250000, capacity: 30, seatsRemaining: 12 }],
  },
  {
    id: 'evt_3',
    title: 'Abuja Digital Trade Summit',
    city: 'Abuja',
    venue: 'Shehu Musa Yar’Adua Centre',
    startsAt: '2026-12-14T09:00:00Z',
    tiers: [{ priceCents: 250000, capacity: 40, seatsRemaining: 0 }],
  },
  {
    id: 'evt_4',
    title: 'Ibadan Agrotech Pitch Day',
    city: 'Ibadan',
    venue: 'UI Conference Hall',
    startsAt: '2026-12-11T13:00:00Z',
    tiers: [{ priceCents: 250000, capacity: 25, seatsRemaining: 8 }],
  },
];

test('Build 2: mergeSort is pure and does not mutate input array', () => {
  const original = [...sampleEvents];
  const sorted = mergeSort(sampleEvents, EventComparators.byDateAsc);

  assert.deepEqual(sampleEvents, original);
  assert.deepEqual(
    sorted.map((e) => e.id),
    ['evt_2', 'evt_4', 'evt_3', 'evt_1']
  );
});

test('Build 2: mergeSort preserves stability (relative order) on equal keys', () => {
  const sortedByPrice = mergeSort(sampleEvents, EventComparators.byPriceAsc);
  const equalPriceIds = sortedByPrice
    .filter((e) => e.tiers[0].priceCents === 250000)
    .map((e) => e.id);

  assert.deepEqual(equalPriceIds, ['evt_2', 'evt_3', 'evt_4']);
});

test('Build 2: filterEvents and searchAndSortEvents work together', () => {
  const results = searchAndSortEvents(
    sampleEvents,
    { maxPriceCents: 500000, onlyAvailable: true },
    'seatsDesc'
  );
  assert.deepEqual(
    results.map((e) => e.id),
    ['evt_2', 'evt_4']
  );
  assert.deepEqual(extractCities(sampleEvents), ['Abuja', 'Awka', 'Ibadan', 'Lagos']);
});
