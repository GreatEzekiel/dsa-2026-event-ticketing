import { EventComparators, getStartingPriceCents, getTotalSeatsRemaining, mergeSort } from './mergeSort.js';

export function extractCities(events) {
  const seen = new Set();
  for (const event of events) {
    if (event?.city) {
      seen.add(event.city.trim());
    }
  }
  return Array.from(seen).sort((a, b) => a.localeCompare(b));
}

export function filterEvents(events, criteria = {}) {
  const {
    query = '',
    city = 'ALL',
    maxPriceCents = null,
    onlyAvailable = false,
    onlyPublished = false,
  } = criteria;

  const normalizedQuery = String(query).trim().toLowerCase();
  const normalizedCity = String(city).trim().toLowerCase();

  return events.filter((event) => {
    if (onlyPublished && event.published === false) {
      return false;
    }

    if (normalizedCity && normalizedCity !== 'all') {
      if (String(event.city || '').toLowerCase() !== normalizedCity) {
        return false;
      }
    }

    if (typeof maxPriceCents === 'number' && Number.isFinite(maxPriceCents) && maxPriceCents >= 0) {
      const minTierPrice = getStartingPriceCents(event);
      if (minTierPrice > maxPriceCents) {
        return false;
      }
    }

    if (onlyAvailable) {
      if (getTotalSeatsRemaining(event) <= 0) {
        return false;
      }
    }

    if (normalizedQuery) {
      const haystack = `${event.title || ''} ${event.city || ''} ${event.venue || ''}`.toLowerCase();
      if (!haystack.includes(normalizedQuery)) {
        return false;
      }
    }

    return true;
  });
}

export function searchAndSortEvents(events, criteria = {}, sortKey = 'dateAsc') {
  const filtered = filterEvents(events, criteria);
  const comparatorMap = {
    dateAsc: EventComparators.byDateAsc,
    priceAsc: EventComparators.byPriceAsc,
    priceDesc: EventComparators.byPriceDesc,
    seatsDesc: EventComparators.bySeatsDesc,
    titleAsc: EventComparators.byTitleAsc,
  };
  const comparator = comparatorMap[sortKey] || EventComparators.byDateAsc;
  return mergeSort(filtered, comparator);
}
