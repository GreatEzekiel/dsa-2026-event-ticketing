import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeSort, EventComparators } from '../src/domain/mergeSort.js';
import { searchAndSortEvents, extractCities } from '../src/domain/search.js';

const events = [
  {
    id: 'evt_1',
    title: 'Lagos Summit',
    city: 'Lagos',
    venue: 'Landmark',
    startsAt: '2026-12-20T18:00:00Z',
    tiers: [{ priceCents: 1000000, capacity: 20, seatsRemaining: 5 }],
  },
  {
    id: 'evt_2',
    title: 'Awka Bootcamp',
    city: 'Awka',
    venue: 'Auditorium',
    startsAt: '2026-12-08T10:00:00Z',
    tiers: [{ priceCents: 200000, capacity: 30, seatsRemaining: 15 }],
  },
  {
    id: 'evt_3',
    title: 'Abuja Forum',
    city: 'Abuja',
    venue: 'Congress Hall',
    startsAt: '2026-12-14T09:00:00Z',
    tiers: [{ priceCents: 200000, capacity: 25, seatsRemaining: 0 }],
  },
];

test('Build 2: mergeSort is pure and preserves tie stability', () => {
  const copy = [...events];
  const sorted = mergeSort(events, EventComparators.byPriceAsc);
  assert.deepEqual(events, copy);
  const tied = sorted.filter((e) => e.tiers[0].priceCents === 200000).map((e) => e.id);
  assert.deepEqual(tied, ['evt_2', 'evt_3']);
});

test('Build 2: searchAndSortEvents filters and sorts accurately', () => {
  const res = searchAndSortEvents(events, { onlyAvailable: true }, 'dateAsc');
  assert.deepEqual(res.map((e) => e.id), ['evt_2', 'evt_1']);
  assert.deepEqual(extractCities(events), ['Abuja', 'Awka', 'Lagos']);
});
