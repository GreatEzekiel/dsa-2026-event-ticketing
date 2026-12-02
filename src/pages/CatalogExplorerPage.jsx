import React, { useEffect, useMemo, useState } from 'react';
import FilterBar from '../components/FilterBar.jsx';
import EventCard from '../components/EventCard.jsx';
import { extractCities, searchAndSortEvents } from '../domain/search.js';

export default function CatalogExplorerPage({
  events,
  onInspectEvent,
  onPublishEvent,
  onCreateEvent,
  onFilteredCountChange,
}) {
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('ALL');
  const [maxPriceNaira, setMaxPriceNaira] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortKey, setSortKey] = useState('dateAsc');

  // Build 4 Organizer Quick-Create State
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCity, setNewCity] = useState('Lagos');
  const [newVenue, setNewVenue] = useState('Landmark Event Centre');
  const [newPriceNaira, setNewPriceNaira] = useState('3500');
  const [newCapacity, setNewCapacity] = useState('25');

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

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!newTitle.trim() || typeof onCreateEvent !== 'function') return;
    await onCreateEvent({
      title: newTitle.trim(),
      city: newCity.trim(),
      venue: newVenue.trim(),
      startsAt: '2026-12-28T15:00:00Z',
      published: false,
      tiers: [
        {
          name: 'Standard Pass',
          priceCents: Math.round(Number(newPriceNaira || 0) * 100),
          capacity: Number(newCapacity || 10),
        },
      ],
    });
    setNewTitle('');
    setShowCreateForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Event Catalog &amp; Organizer Actions</h1>
          <p className="text-xs text-slate-600">
            Search, filter, sort with Merge Sort, or create and publish new events.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateForm((prev) => !prev)}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition cursor-pointer"
        >
          {showCreateForm ? 'Close Event Form' : '+ Create Event (Build 4)'}
        </button>
      </div>

      {showCreateForm && (
        <form
          onSubmit={handleCreateSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
        >
          <h2 className="text-sm font-bold text-slate-900">Create New Event (Starts as DRAFT)</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <input
              type="text"
              required
              placeholder="Event title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="lg:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              placeholder="City"
              value={newCity}
              onChange={(e) => setNewCity(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              min="0"
              placeholder="Price (₦)"
              value={newPriceNaira}
              onChange={(e) => setNewPriceNaira(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              min="1"
              placeholder="Capacity"
              value={newCapacity}
              onChange={(e) => setNewCapacity(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              required
              placeholder="Venue"
              value={newVenue}
              onChange={(e) => setNewVenue(e.target.value)}
              className="flex-1 min-w-56 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              Save Draft Event
            </button>
          </div>
        </form>
      )}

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
            <EventCard
              key={ev.id}
              event={ev}
              onInspectEvent={onInspectEvent}
              onPublishEvent={onPublishEvent}
            />
          ))}
        </section>
      )}
    </div>
  );
}
