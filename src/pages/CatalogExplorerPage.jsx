import React, { useEffect, useMemo, useState } from 'react';
import FilterBar from '../components/FilterBar.jsx';
import EventCard from '../components/EventCard.jsx';
import { extractCities, searchAndSortEvents } from '../domain/search.js';

export default function CatalogExplorerPage({
  events,
  onInspectEvent,
  onFilteredCountChange,
}) {
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('ALL');
  const [maxPriceNaira, setMaxPriceNaira] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortKey, setSortKey] = useState('dateAsc');

  const cities = useMemo(() => extractCities(events), [events]);

  const maxPriceCents = useMemo(() => {
    if (maxPriceNaira === '' || Number.isNaN(Number(maxPriceNaira))) {
      return null;
    }
    return Math.round(Number(maxPriceNaira) * 100);
  }, [maxPriceNaira]);

  const displayedEvents = useMemo(
    () =>
      searchAndSortEvents(
        events,
        { query, city, maxPriceCents, onlyAvailable },
        sortKey
      ),
    [events, query, city, maxPriceCents, onlyAvailable, sortKey]
  );

  useEffect(() => {
    if (typeof onFilteredCountChange === 'function') {
      onFilteredCountChange(displayedEvents.length);
    }
  }, [displayedEvents.length, onFilteredCountChange]);

  const handleReset = () => {
    setQuery('');
    setCity('ALL');
    setMaxPriceNaira('');
    setOnlyAvailable(false);
    setSortKey('dateAsc');
  };

  return (
    <div className="space-y-6">
      <FilterBar
        query={query}
        onQueryChange={setQuery}
        city={city}
        onCityChange={setCity}
        cities={cities}
        maxPriceNaira={maxPriceNaira}
        onMaxPriceChange={setMaxPriceNaira}
        onlyAvailable={onlyAvailable}
        onOnlyAvailableChange={setOnlyAvailable}
        sortKey={sortKey}
        onSortKeyChange={setSortKey}
        onReset={handleReset}
      />

      {displayedEvents.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-2">
          <p className="font-bold text-slate-800">No matching events found</p>
          <p className="text-sm text-slate-500">
            Adjust your keyword search, city selection, or maximum price filter.
          </p>
        </div>
      ) : (
        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {displayedEvents.map((ev) => (
            <EventCard key={ev.id} event={ev} onInspectEvent={onInspectEvent} />
          ))}
        </section>
      )}
    </div>
  );
}
