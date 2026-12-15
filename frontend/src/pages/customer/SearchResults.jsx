import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AppShell } from '../../components/layout/PortalLayout';
import { HallCard } from '../../components/ui/HallCard';
import { InputField, SelectField } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useApp } from '../../context/AppContext';
import { fetchPublicHalls, isBengaluruKarnatakaHall } from '../../api/client';

const FACILITY_OPTIONS = [
  'Central Air Conditioning',
  'Dining Hall',
  'Valet Parking',
  'Bridal Suite',
  'Wheelchair',
];

export function SearchResults() {
  const { halls } = useApp();
  const [searchParams] = useSearchParams();
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [category, setCategory] = useState('all');
  const [minCapacity, setMinCapacity] = useState(searchParams.get('guests') || '0');
  const [maxPrice, setMaxPrice] = useState(150000);
  const [selectedFacilities, setSelectedFacilities] = useState([]);
  const [sortBy, setSortBy] = useState('recommended');
  const [apiHalls, setApiHalls] = useState(null);
  const [usingApi, setUsingApi] = useState(false);

  const toggleFacility = (fac) => {
    setSelectedFacilities((prev) =>
      prev.includes(fac) ? prev.filter((f) => f !== fac) : [...prev, fac]
    );
  };

  useEffect(() => {
    let cancelled = false;
    const sortMap = {
      recommended: 'recommended',
      'price-asc': 'price_asc',
      'price-desc': 'price_desc',
      capacity: 'capacity_desc',
    };
    fetchPublicHalls({
      location: city.trim() || 'Bengaluru',
      category,
      minCapacity,
      maxPrice,
      facilities: selectedFacilities,
      sort: sortMap[sortBy] || 'recommended',
    })
      .then((rows) => {
        if (!cancelled) {
          setApiHalls(rows.filter(isBengaluruKarnatakaHall));
          setUsingApi(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setApiHalls(null);
          setUsingApi(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [city, category, minCapacity, maxPrice, selectedFacilities, sortBy]);

  const fallbackFiltered = useMemo(() => {
    const verifiedHalls = halls.filter(
      (h) => h.status === 'Verified' && isBengaluruKarnatakaHall(h)
    );
    let list = verifiedHalls.filter((h) => {
      const matchesCity =
        !city.trim() ||
        h.city.toLowerCase().includes(city.toLowerCase()) ||
        h.locality.toLowerCase().includes(city.toLowerCase()) ||
        h.name.toLowerCase().includes(city.toLowerCase());
      const matchesCategory = category === 'all' || h.category === category;
      const matchesCap = h.capacity >= Number(minCapacity || 0);
      const matchesPrice = h.pricePerDay <= Number(maxPrice);
      const matchesFacilities =
        selectedFacilities.length === 0 ||
        selectedFacilities.every((req) =>
          (h.amenities || []).some((a) => a.toLowerCase().includes(req.toLowerCase()))
        );
      return matchesCity && matchesCategory && matchesCap && matchesPrice && matchesFacilities;
    });

    if (sortBy === 'price-asc') list = [...list].sort((a, b) => a.pricePerDay - b.pricePerDay);
    if (sortBy === 'price-desc') list = [...list].sort((a, b) => b.pricePerDay - a.pricePerDay);
    if (sortBy === 'capacity') list = [...list].sort((a, b) => b.capacity - a.capacity);
    return list;
  }, [halls, city, category, minCapacity, maxPrice, selectedFacilities, sortBy]);

  const filtered = apiHalls !== null ? apiHalls : fallbackFiltered;

  const resetAll = () => {
    setCity('');
    setCategory('all');
    setMinCapacity('0');
    setMaxPrice(150000);
    setSelectedFacilities([]);
  };

  return (
    <AppShell>
      <div className="max-w-[1280px] mx-auto px-gutter-md lg:px-page-margin py-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md border-b border-outline-variant pb-gutter-md">
          <div>
            <span className="font-label text-label-md text-secondary">
              Verified Venue Directory {usingApi ? '· Live FastAPI' : ''}
            </span>
            <h1 className="font-headline text-headline-lg text-primary mt-1">
              {filtered.length} verified community halls available
            </h1>
          </div>
          <div className="w-full md:w-56">
            <SelectField label="Sort by" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="recommended">Top Rated &amp; Verified</option>
              <option value="price-asc">Rate: Low to High</option>
              <option value="price-desc">Rate: High to Low</option>
              <option value="capacity">Guest Capacity</option>
            </SelectField>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-gutter-lg items-start">
          {/* Filter Sidebar */}
          <aside className="w-full lg:w-72 shrink-0 rounded-lg bg-surface-container-lowest border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-md text-primary">Filters</h2>
              <button
                type="button"
                onClick={resetAll}
                className="font-label text-label-md text-secondary hover:underline"
              >
                Reset
              </button>
            </div>

            <InputField
              label="City, locality, or hall name"
              icon="search"
              placeholder="e.g. Indiranagar, Jayanagar..."
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />

            <SelectField label="Venue type" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="all">All Verified Categories</option>
              <option value="mandapam">Kalyana Mandapams</option>
              <option value="banquet">Banquet Halls</option>
              <option value="courtyard">Heritage &amp; Convention</option>
            </SelectField>

            <SelectField label="Minimum guest capacity" value={minCapacity} onChange={(e) => setMinCapacity(e.target.value)}>
              <option value="0">Any capacity</option>
              <option value="300">300+ guests</option>
              <option value="500">500+ guests</option>
              <option value="800">800+ guests</option>
            </SelectField>

            <div className="flex flex-col gap-gutter-xs">
              <div className="flex justify-between font-label text-label-md text-on-surface">
                <span>Max daily tariff</span>
                <span className="tabular-nums text-secondary">₹{Number(maxPrice).toLocaleString('en-IN')}</span>
              </div>
              <input
                type="range"
                min={50000}
                max={150000}
                step={5000}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-secondary"
              />
            </div>

            <div className="flex flex-col gap-2 pt-2 border-t border-outline-variant">
              <span className="font-label text-label-md text-on-surface">Facilities</span>
              {FACILITY_OPTIONS.map((fac) => (
                <label key={fac} className="flex items-center gap-2 font-body text-body-sm text-on-surface cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedFacilities.includes(fac)}
                    onChange={() => toggleFacility(fac)}
                    className="rounded text-secondary focus:ring-secondary"
                  />
                  <span>{fac}</span>
                </label>
              ))}
            </div>

            <div className="rounded-md bg-surface-container-low p-3 border border-outline-variant">
              <p className="font-body text-body-sm text-on-surface-variant">
                Pending or unverified halls are automatically excluded from public search results.
              </p>
            </div>
          </aside>

          {/* Results Grid */}
          <div className="flex-1 w-full">
            {filtered.length === 0 ? (
              <div className="rounded-lg bg-surface-container-lowest border border-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
                <span className="material-symbols-outlined text-[40px] text-on-surface-variant">search_off</span>
                <h3 className="font-title text-title-lg text-primary">No matching verified halls found</h3>
                <p className="font-body text-body-md text-on-surface-variant max-w-md">
                  Try widening your maximum daily tariff or clearing the location/facility filters.
                </p>
                <Button variant="secondary" onClick={resetAll}>
                  Show All Verified Halls
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-lg">
                {filtered.map((hall) => (
                  <HallCard key={hall.id} hall={hall} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
