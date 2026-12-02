function merge(left, right, compareFn) {
  const merged = [];
  let i = 0;
  let j = 0;

  while (i < left.length && j < right.length) {
    if (compareFn(left[i], right[j]) <= 0) {
      merged.push(left[i]);
      i += 1;
    } else {
      merged.push(right[j]);
      j += 1;
    }
  }

  while (i < left.length) {
    merged.push(left[i]);
    i += 1;
  }

  while (j < right.length) {
    merged.push(right[j]);
    j += 1;
  }

  return merged;
}

export function mergeSort(items, compareFn) {
  if (!Array.isArray(items)) {
    throw new TypeError('mergeSort expects an array of items.');
  }
  if (typeof compareFn !== 'function') {
    throw new TypeError('mergeSort expects a comparator function.');
  }
  if (items.length <= 1) {
    return items.slice();
  }

  const mid = Math.floor(items.length / 2);
  const sortedLeft = mergeSort(items.slice(0, mid), compareFn);
  const sortedRight = mergeSort(items.slice(mid), compareFn);

  return merge(sortedLeft, sortedRight, compareFn);
}

export function getStartingPriceCents(event) {
  const tiers = event.tiers instanceof Map
    ? Array.from(event.tiers.values())
    : Array.isArray(event.tiers)
    ? event.tiers
    : Object.values(event.tiers || {});

  if (tiers.length === 0) return 0;
  let minPrice = tiers[0].priceCents;
  for (let i = 1; i < tiers.length; i += 1) {
    if (tiers[i].priceCents < minPrice) {
      minPrice = tiers[i].priceCents;
    }
  }
  return minPrice;
}

export function getTotalSeatsRemaining(event) {
  const tiers = event.tiers instanceof Map
    ? Array.from(event.tiers.values())
    : Array.isArray(event.tiers)
    ? event.tiers
    : Object.values(event.tiers || {});

  let total = 0;
  for (const tier of tiers) {
    total += tier.seatsRemaining;
  }
  return total;
}

export const EventComparators = Object.freeze({
  byDateAsc: (a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
  byPriceAsc: (a, b) => getStartingPriceCents(a) - getStartingPriceCents(b),
  byPriceDesc: (a, b) => getStartingPriceCents(b) - getStartingPriceCents(a),
  bySeatsDesc: (a, b) => getTotalSeatsRemaining(b) - getTotalSeatsRemaining(a),
  byTitleAsc: (a, b) => a.title.localeCompare(b.title),
});
