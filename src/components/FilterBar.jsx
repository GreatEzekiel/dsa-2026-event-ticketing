import React from 'react';

export default function FilterBar({
  query,
  onQueryChange,
  city,
  onCityChange,
  cities,
  maxPriceNaira,
  onMaxPriceChange,
  onlyAvailable,
  onOnlyAvailableChange,
  sortKey,
  onSortKeyChange,
  onReset,
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
          Build 2 Filter &amp; Stable Merge Sort Bar
        </h2>
        <button
          type="button"
          onClick={onReset}
          className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
        >
          Reset filters
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Search Title, City or Venue
          </label>
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="e.g. Awka, Jazz, Bootcamp..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">City</label>
          <select
            value={city}
            onChange={(e) => onCityChange(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">All Cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Max Starting Price (₦)
          </label>
          <input
            type="number"
            min="0"
            step="500"
            value={maxPriceNaira}
            onChange={(e) => onMaxPriceChange(e.target.value)}
            placeholder="Any price"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Sort By (Merge Sort)
          </label>
          <select
            value={sortKey}
            onChange={(e) => onSortKeyChange(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
          >
            <option value="dateAsc">Date (Earliest First)</option>
            <option value="priceAsc">Price (Low to High)</option>
            <option value="priceDesc">Price (High to Low)</option>
            <option value="seatsDesc">Seats Remaining (Most First)</option>
            <option value="titleAsc">Title (A → Z)</option>
          </select>
        </div>
      </div>

      <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
        <input
          type="checkbox"
          checked={onlyAvailable}
          onChange={(e) => onOnlyAvailableChange(e.target.checked)}
          className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
        />
        Show only events with available seats
      </label>
    </section>
  );
}
