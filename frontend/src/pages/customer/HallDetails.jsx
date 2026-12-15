import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '../../components/layout/PortalLayout';
import { StatusBadge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useApp } from '../../context/AppContext';
import { formatINR, HALL_IMAGES } from '../../data/mockData';
import { fetchHallAvailability, fetchPublicHallDetail } from '../../api/client';
import {
  buildMonthGrid,
  collectActiveMonths,
  formatMonthLabel,
  getTodayIso,
  parseIsoYearMonth,
  shiftMonth,
} from '../../utils/calendar';

export function HallDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { halls } = useApp();
  const fallbackHall = halls.find((h) => h.id === id) || halls[0];
  const [apiHall, setApiHall] = useState(null);
  const [apiAvailability, setApiAvailability] = useState(null);
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = getTodayIso();
    return today > '2027-01-18' ? today : '2027-01-18';
  });
  const [viewMonth, setViewMonth] = useState(() => {
    const todayYm = parseIsoYearMonth(getTodayIso());
    return todayYm || { year: 2027, month: 0 };
  });
  const [hasManualMonthChange, setHasManualMonthChange] = useState(false);

  const loadHallAndAvailability = useCallback(() => {
    if (!/^\d+$/.test(String(id))) return;
    fetchPublicHallDetail(id)
      .then((data) => setApiHall(data))
      .catch(() => setApiHall(null));
    fetchHallAvailability(id)
      .then((avail) => setApiAvailability(avail))
      .catch(() => setApiAvailability(null));
  }, [id]);

  useEffect(() => {
    setHasManualMonthChange(false);
    loadHallAndAvailability();
    const onFocus = () => loadHallAndAvailability();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadHallAndAvailability]);

  const hall = useMemo(() => {
    const base = apiHall || fallbackHall;
    if (!apiAvailability) return base;
    return {
      ...base,
      bookedDates: (apiAvailability.booked_slots || []).map((s) => s.event_date),
      blockedDates: apiAvailability.blocked_dates || [],
    };
  }, [apiHall, apiAvailability, fallbackHall]);

  const activeMonths = useMemo(
    () => collectActiveMonths(hall.bookedDates, hall.blockedDates),
    [hall.bookedDates, hall.blockedDates]
  );

  useEffect(() => {
    if (hasManualMonthChange || activeMonths.length === 0) return;
    const currentKey = `${viewMonth.year}-${String(viewMonth.month + 1).padStart(2, '0')}`;
    const hasDatesInCurrentView = activeMonths.some((m) => m.key === currentKey);
    if (!hasDatesInCurrentView) {
      setViewMonth({ year: activeMonths[0].year, month: activeMonths[0].month });
    }
  }, [activeMonths, hasManualMonthChange, viewMonth.year, viewMonth.month]);

  const { leadingEmptyCells, days } = useMemo(
    () => buildMonthGrid(viewMonth.year, viewMonth.month),
    [viewMonth]
  );

  const [slotType, setSlotType] = useState('full');

  const isUnavailable =
    hall.bookedDates.includes(selectedDate) || hall.blockedDates.includes(selectedDate);
  const basePrice = slotType === 'full' ? hall.pricePerDay : hall.halfDayPrice;

  return (
    <AppShell>
      <div className="max-w-[1280px] mx-auto px-gutter-md lg:px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 font-body text-body-sm text-on-surface-variant">
          <Link to="/" className="hover:text-primary">Home</Link>
          <span>/</span>
          <Link to="/search" className="hover:text-primary">Verified Halls</Link>
          <span>/</span>
          <span className="text-primary font-medium">{hall.name}</span>
        </nav>

        {/* Gallery */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md">
          <div className="lg:col-span-8 h-72 lg:h-[400px] rounded-xl overflow-hidden border border-outline-variant bg-surface-container-high relative">
            <img src={hall.gallery[0] || HALL_IMAGES.banquet} alt={hall.name} className="w-full h-full object-cover" />
            <div className="absolute top-4 left-4">
              <StatusBadge status={hall.status === 'Verified' ? 'Verified' : hall.status} />
            </div>
          </div>
          <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-gutter-md">
            {hall.gallery.slice(1, 3).map((img, idx) => (
              <div key={idx} className="h-36 lg:h-[192px] rounded-xl overflow-hidden border border-outline-variant bg-surface-container-high">
                <img src={img} alt={`${hall.name} view ${idx + 2}`} className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        </div>

        {/* Main 2-Column Details + Sticky Booking Sidebar */}
        <div className="flex flex-col lg:flex-row gap-gutter-xl items-start">
          <div className="flex-1 flex flex-col gap-gutter-lg min-w-0">
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-label text-label-md text-secondary">{hall.categoryLabel}</span>
                <span className="text-outline-variant">·</span>
                <span className="inline-flex items-center gap-1 text-tertiary font-label text-label-md tabular-nums">
                  <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                  {hall.rating} ({hall.reviewsCount} reviews)
                </span>
              </div>
              <h1 className="font-headline text-headline-lg text-primary">{hall.name}</h1>
              <p className="font-body text-body-md text-on-surface-variant flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px] text-secondary">location_on</span>
                {hall.address}
              </p>
            </div>

            {/* Key Capacity Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md">
              <Card padding="p-gutter-md">
                <span className="font-body text-body-sm text-on-surface-variant">Main Hall</span>
                <div className="font-title text-title-lg text-primary tabular-nums">{hall.capacity} Guests</div>
              </Card>
              <Card padding="p-gutter-md">
                <span className="font-body text-body-sm text-on-surface-variant">Dining Floor</span>
                <div className="font-title text-title-lg text-primary tabular-nums">{hall.diningCapacity} Seats</div>
              </Card>
              <Card padding="p-gutter-md">
                <span className="font-body text-body-sm text-on-surface-variant">Parking</span>
                <div className="font-title text-title-lg text-primary tabular-nums">{hall.parkingCount} Cars</div>
              </Card>
              <Card padding="p-gutter-md">
                <span className="font-body text-body-sm text-on-surface-variant">Managed By</span>
                <div className="font-title text-title-md text-primary truncate">{hall.ownerName}</div>
              </Card>
            </div>

            <Card>
              <h2 className="font-title text-title-lg text-primary mb-2">About this community hall</h2>
              <p className="font-body text-body-md text-on-surface-variant leading-relaxed">{hall.description}</p>
            </Card>

            <Card>
              <h2 className="font-title text-title-lg text-primary mb-gutter-md">Included Facilities &amp; Amenities</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                {hall.amenities.map((amenity) => (
                  <div key={amenity} className="flex items-center gap-2 font-body text-body-md text-on-surface">
                    <span className="material-symbols-outlined text-secondary text-[18px]">check_circle</span>
                    <span>{amenity}</span>
                  </div>
                ))}
              </div>
            </Card>

            {/* Availability Calendar */}
            <Card>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-gutter-md">
                <div>
                  <h2 className="font-title text-title-lg text-primary">
                    Availability Calendar — {formatMonthLabel(viewMonth.year, viewMonth.month)}
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Select an available date to pre-fill your booking request.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="tertiary"
                    onClick={() => {
                      setHasManualMonthChange(true);
                      setViewMonth((m) => shiftMonth(m.year, m.month, -1));
                    }}
                    aria-label="Previous month"
                  >
                    &larr; Prev
                  </Button>
                  <Button
                    size="sm"
                    variant="tertiary"
                    onClick={() => {
                      setHasManualMonthChange(true);
                      setViewMonth((m) => shiftMonth(m.year, m.month, 1));
                    }}
                    aria-label="Next month"
                  >
                    Next &rarr;
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 mb-gutter-md">
                <div className="flex items-center gap-3 font-label text-label-sm">
                  <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-secondary inline-block" /> Selected</span>
                  <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-error-container border border-error/40 inline-block" /> Booked</span>
                  <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-surface-container-high border border-outline-variant inline-block" /> Blocked</span>
                </div>
                {activeMonths.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeMonths.map((m) => (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => {
                          setHasManualMonthChange(true);
                          setViewMonth({ year: m.year, month: m.month });
                        }}
                        className={`px-2.5 py-0.5 rounded-full font-label text-label-sm border transition-colors ${
                          viewMonth.year === m.year && viewMonth.month === m.month
                            ? 'bg-primary text-on-primary border-primary'
                            : 'bg-surface-container-low text-primary border-outline-variant hover:border-secondary'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-7 gap-2 text-center">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="font-label text-label-sm text-on-surface-variant py-1">{d}</div>
                ))}
                {Array.from({ length: leadingEmptyCells }).map((_, i) => (
                  <div key={`empty-${i}`} />
                ))}
                {days.map(({ day, iso }) => {
                  const booked = hall.bookedDates.includes(iso);
                  const blocked = hall.blockedDates.includes(iso);
                  const selected = selectedDate === iso;
                  return (
                    <button
                      key={iso}
                      type="button"
                      disabled={booked || blocked}
                      onClick={() => setSelectedDate(iso)}
                      className={`py-2 rounded-md font-label text-label-md tabular-nums border transition-colors ${
                        selected
                          ? 'bg-secondary text-on-secondary border-secondary'
                          : booked
                          ? 'bg-error-container text-on-error-container border-error/30 cursor-not-allowed opacity-80'
                          : blocked
                          ? 'bg-surface-container-high text-on-surface-variant border-outline-variant cursor-not-allowed line-through'
                          : 'bg-surface-container-lowest text-primary border-outline-variant hover:border-secondary'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </Card>

            {/* Privacy Assurance Note */}
            <div className="rounded-lg bg-surface-container-low border border-outline-variant p-gutter-md flex items-start gap-3">
              <span className="material-symbols-outlined text-tertiary text-[22px] mt-0.5">shield</span>
              <p className="font-body text-body-sm text-on-surface-variant">
                <strong>Trust &amp; Document Privacy:</strong> SabhaSpace administrators have verified this hall&apos;s ownership deeds, municipal permit, and fire NOC. Private verification documents are never exposed publicly.
              </p>
            </div>
          </div>

          {/* Sticky Booking Sidebar */}
          <aside className="w-full lg:w-96 shrink-0 lg:sticky lg:top-24">
            <Card className="flex flex-col gap-gutter-md">
              <div className="flex items-baseline justify-between border-b border-outline-variant pb-gutter-sm">
                <div>
                  <span className="font-headline text-headline-md text-primary tabular-nums">{formatINR(basePrice)}</span>
                  <span className="font-body text-body-sm text-on-surface-variant ml-1">
                    / {slotType === 'full' ? 'full day' : 'half day'}
                  </span>
                </div>
                <StatusBadge status="Verified" />
              </div>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">Event Date</span>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    const next = e.target.value;
                    setSelectedDate(next);
                    const ym = parseIsoYearMonth(next);
                    if (ym) {
                      setHasManualMonthChange(true);
                      setViewMonth(ym);
                    }
                  }}
                  className="w-full rounded border border-outline-variant px-3 py-2.5 text-body-md"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">Time Slot</span>
                <select
                  value={slotType}
                  onChange={(e) => setSlotType(e.target.value)}
                  className="w-full rounded border border-outline-variant px-3 py-2.5 text-body-md"
                >
                  <option value="full">Full Day (07:00 AM – 11:00 PM)</option>
                  <option value="half">Morning Half-Day (08:00 AM – 03:00 PM)</option>
                </select>
              </label>

              {isUnavailable && (
                <div className="rounded-md bg-error-container text-on-error-container p-3 font-body text-body-sm">
                  This date is already booked or blocked by the hall host. Please select another date.
                </div>
              )}

              <div className="rounded-md bg-surface-container-low p-3 flex flex-col gap-1.5 font-body text-body-sm">
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Hall Tariff</span>
                  <span className="tabular-nums font-medium">{formatINR(basePrice)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">GST (18%)</span>
                  <span className="tabular-nums font-medium">{formatINR(Math.round(basePrice * 0.18))}</span>
                </div>
                <div className="flex justify-between border-t border-outline-variant pt-1.5 font-label text-label-md text-primary">
                  <span>Estimated Total</span>
                  <span className="tabular-nums">{formatINR(Math.round(basePrice * 1.18))}</span>
                </div>
              </div>

              <Button
                variant="secondary"
                size="lg"
                disabled={isUnavailable}
                onClick={() => navigate(`/halls/${hall.id}/book?date=${selectedDate}&slot=${slotType}`)}
                className="w-full"
              >
                Request Booking
              </Button>
              <p className="font-body text-body-sm text-center text-on-surface-variant">
                Confirmed after owner or authorised manager review.
              </p>
            </Card>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
