import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppShell } from '../../components/layout/PortalLayout';
import { HallCard } from '../../components/ui/HallCard';
import { Button } from '../../components/ui/Button';
import { HALL_IMAGES } from '../../data/mockData';
import { useApp } from '../../context/AppContext';
import { fetchPublicHalls, isBengaluruKarnatakaHall } from '../../api/client';

export function CustomerHome() {
  const { halls } = useApp();
  const navigate = useNavigate();
  const [cityQuery, setCityQuery] = useState('');
  const [eventDate, setEventDate] = useState('2027-01-18');
  const [guests, setGuests] = useState('650');
  const [activeCategory, setActiveCategory] = useState('all');
  const [apiHalls, setApiHalls] = useState(null);

  useEffect(() => {
    fetchPublicHalls({ location: 'Bengaluru' })
      .then((rows) => {
        if (rows) setApiHalls(rows.filter(isBengaluruKarnatakaHall));
      })
      .catch(() => {});
  }, []);

  // Business Rule: Only approved & verified Bengaluru, Karnataka halls are shown publicly
  const sourceHalls = apiHalls || halls;
  const verifiedHalls = sourceHalls.filter(
    (h) => h.status === 'Verified' && isBengaluruKarnatakaHall(h)
  );
  const displayedHalls =
    activeCategory === 'all'
      ? verifiedHalls
      : verifiedHalls.filter((h) => h.category === activeCategory);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (cityQuery.trim()) params.set('city', cityQuery.trim());
    if (eventDate) params.set('date', eventDate);
    if (guests && guests !== 'all') params.set('guests', guests);
    navigate(`/search?${params.toString()}`);
  };

  return (
    <AppShell>
      {/* Hero Section with Integrated Search Bar */}
      <section className="relative bg-primary overflow-hidden">
        <div className="relative min-h-[460px] lg:min-h-[500px] flex items-center">
          <img
            src={HALL_IMAGES.hero}
            alt="Sunlit Indian community and function hall interior with warm wood paneling and floral stage"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-scrim/70" />

          <div className="relative z-10 w-full max-w-[1280px] mx-auto px-gutter-md lg:px-page-margin py-gutter-xl lg:py-section flex flex-col gap-gutter-lg">
            <div className="max-w-2xl flex flex-col gap-gutter-md">
              <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-gold-tint text-on-tertiary-container border border-gold-accent/60">
                <span
                  className="material-symbols-outlined text-[16px] text-tertiary"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                  aria-hidden="true"
                >
                  verified
                </span>
                <span className="font-label text-label-md">Find Trusted, Document-Verified Venues in Bengaluru</span>
              </div>

              <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-primary text-balance">
                Book trusted community halls for every milestone gathering
              </h1>

              <p className="font-body text-body-lg text-primary-container text-pretty max-w-prose">
                Discover verified kalyana mandapams, banquet halls, and civic event spaces with live availability
                calendars, transparent daily rates, and direct owner accountability.
              </p>
            </div>

            {/* Integrated Search Bar */}
            <form
              onSubmit={handleSearch}
              className="w-full rounded-xl bg-surface-container-lowest border border-outline-variant shadow-lg p-gutter-md lg:p-gutter-lg grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-gutter-md items-end"
            >
              <label className="lg:col-span-4 flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">City or locality</span>
                <div className="relative flex items-center">
                  <span
                    className="material-symbols-outlined text-secondary text-[20px] absolute left-3 pointer-events-none"
                    aria-hidden="true"
                  >
                    location_on
                  </span>
                  <input
                    type="text"
                    value={cityQuery}
                    onChange={(e) => setCityQuery(e.target.value)}
                    placeholder="Indiranagar, Jayanagar, Malleshwaram..."
                    className="w-full rounded bg-surface-container-lowest border border-outline-variant pl-10 pr-gutter-md py-2.5 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-secondary focus:ring-2 focus:ring-secondary/20 focus:outline-none transition-colors duration-state-change"
                  />
                </div>
              </label>

              <label className="lg:col-span-3 flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">Event date</span>
                <div className="relative flex items-center">
                  <span
                    className="material-symbols-outlined text-secondary text-[20px] absolute left-3 pointer-events-none"
                    aria-hidden="true"
                  >
                    calendar_month
                  </span>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full rounded bg-surface-container-lowest border border-outline-variant pl-10 pr-gutter-md py-2.5 text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20 focus:outline-none transition-colors duration-state-change"
                  />
                </div>
              </label>

              <label className="lg:col-span-2 flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">Guests</span>
                <select
                  value={guests}
                  onChange={(e) => setGuests(e.target.value)}
                  className="w-full rounded bg-surface-container-lowest border border-outline-variant px-gutter-md py-2.5 text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20 focus:outline-none transition-colors duration-state-change"
                >
                  <option value="all">Any capacity</option>
                  <option value="300">Up to 300</option>
                  <option value="650">300 – 700</option>
                  <option value="1000">700 – 1,200+</option>
                </select>
              </label>

              <div className="lg:col-span-3 flex flex-col">
                <Button type="submit" variant="secondary" size="lg" icon="search" className="w-full">
                  Search Halls
                </Button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Category Filter Strip & Featured Halls */}
      <section className="max-w-[1280px] mx-auto px-gutter-md lg:px-page-margin py-gutter-xl lg:py-section flex flex-col gap-gutter-xl">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
              Verified community halls ready to book
            </h2>
            <p className="font-body text-body-md text-on-surface-variant max-w-prose">
              Only venues that have passed ownership verification and administrative approval appear in public search.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm" role="tablist" aria-label="Hall categories">
            {[
              { id: 'all', label: `All Venues (${verifiedHalls.length})` },
              { id: 'mandapam', label: 'Kalyana Mandapams' },
              { id: 'banquet', label: 'Banquet Halls' },
              { id: 'courtyard', label: 'Heritage & Convention' },
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setActiveCategory(chip.id)}
                className={`px-4 py-2 rounded-full font-label text-label-md transition-colors duration-state-change ${
                  activeCategory === chip.id
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface border border-outline-variant hover:bg-surface-container'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
          {displayedHalls.map((hall) => (
            <HallCard key={hall.id} hall={hall} />
          ))}
        </div>

        <div className="flex justify-center">
          <Link
            to="/search"
            className="inline-flex items-center gap-2 px-gutter-lg py-3 rounded bg-surface-container-lowest text-primary border border-outline-variant font-label text-label-lg hover:bg-surface-container-low transition-colors"
          >
            <span>Explore Full Venue Directory</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
          </Link>
        </div>
      </section>

      {/* Platform Trust & Verification Governance */}
      <section className="bg-surface-container-low border-y border-outline-variant">
        <div className="max-w-[1280px] mx-auto px-gutter-md lg:px-page-margin py-gutter-xl lg:py-section flex flex-col gap-gutter-xl">
          <div className="max-w-2xl flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
              Built for transparent hall governance
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Every listing follows strict ownership verification and role-based permission rules before becoming bookable.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            <div className="h-full rounded-lg bg-surface-container-lowest border border-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
              <div className="w-11 h-11 rounded-md bg-gold-tint text-tertiary flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">fact_check</span>
              </div>
              <h3 className="font-title text-title-lg text-primary">Document-Verified Listings</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Property ownership deeds, fire NOCs, and municipal permits are reviewed by platform administrators. Sensitive documents remain strictly private.
              </p>
            </div>

            <div className="h-full rounded-lg bg-surface-container-lowest border border-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
              <div className="w-11 h-11 rounded-md bg-secondary-container text-on-secondary-container flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">manage_accounts</span>
              </div>
              <h3 className="font-title text-title-lg text-primary">Owner &amp; Manager Delegation</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Hall owners can authorise trusted hall managers with granular permissions—managers only access halls explicitly approved for them.
              </p>
            </div>

            <div className="h-full rounded-lg bg-surface-container-lowest border border-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
              <div className="w-11 h-11 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">event_available</span>
              </div>
              <h3 className="font-title text-title-lg text-primary">Live Calendars &amp; Tracking</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Check real-time hall availability, submit booking requests with clear pricing breakdowns, and track approval status from your dashboard.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Host & Manager Onboarding Banner */}
      <section className="max-w-[1280px] mx-auto px-gutter-md lg:px-page-margin py-gutter-xl lg:py-section">
        <div className="rounded-xl bg-primary text-on-primary p-gutter-xl lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-center">
          <div className="lg:col-span-8 flex flex-col gap-gutter-sm">
            <span className="font-label text-label-md text-gold-tint">For Hall Owners &amp; Authorised Managers</span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-primary">
              Manage your community hall bookings and permissions in one place
            </h2>
            <p className="font-body text-body-lg text-primary-container max-w-prose">
              Register as a Hall Owner to list your venue and assign managers, or apply as an Authorised Hall Manager with owner approval.
            </p>
          </div>
          <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-gutter-sm lg:items-end">
            <Link
              to="/register"
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded bg-secondary text-on-secondary font-label text-label-lg hover:bg-on-secondary-container transition-colors duration-state-change"
            >
              Register as Owner or Manager
            </Link>
            <Link
              to="/owner/halls/register"
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded bg-surface-container-lowest/10 text-on-primary border border-on-primary/30 font-label text-label-lg hover:bg-surface-container-lowest/20 transition-colors duration-state-change"
            >
              List Your Community Hall
            </Link>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
