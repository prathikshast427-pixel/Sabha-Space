import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PortalLayout, OWNER_NAV_ITEMS, MANAGER_NAV_ITEMS } from '../../components/layout/PortalLayout';
import { Card } from '../../components/ui/Card';
import { SelectField } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useApp } from '../../context/AppContext';
import {
  blockHallDate,
  fetchHostHallAvailability,
  fetchMyHalls,
  mapBackendHallToUi,
  unblockHallDate,
} from '../../api/client';
import {
  buildMonthGrid,
  collectActiveMonths,
  formatMonthLabel,
  shiftMonth,
} from '../../utils/calendar';

export function HostAvailabilityCalendar({ mode = 'owner' }) {
  const { authToken, authUser, halls, toggleBlockedDate } = useApp();
  const isManager = mode === 'manager';
  const isHostSignedIn = Boolean(authToken && ['owner', 'manager'].includes(authUser?.role));

  const fallbackHalls = useMemo(
    () =>
      isManager
        ? halls.filter((h) => h.managerIds.includes('mgr-1'))
        : halls.filter((h) => h.ownerId === 'owner-1'),
    [halls, isManager]
  );

  const [liveHalls, setLiveHalls] = useState(null);
  const [selectedHallId, setSelectedHallId] = useState('');
  const [liveAvailability, setLiveAvailability] = useState(null);
  const [loadingAvail, setLoadingAvail] = useState(false);
  const [savingIso, setSavingIso] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const now = new Date();
  const [viewMonth, setViewMonth] = useState({ year: now.getFullYear(), month: now.getMonth() });

  useEffect(() => {
    if (!isHostSignedIn) {
      setLiveHalls(null);
      setLiveAvailability(null);
      return;
    }
    fetchMyHalls(authToken)
      .then((rows) => {
        const mapped = rows.map(mapBackendHallToUi);
        setLiveHalls(mapped);
        if (mapped.length > 0) {
          setSelectedHallId((prev) =>
            mapped.some((h) => h.id === prev) ? prev : mapped[0].id
          );
        }
      })
      .catch((err) => {
        setErrorMsg(err.message || 'Failed to load your halls.');
      });
  }, [authToken, isHostSignedIn]);

  const availableHalls = liveHalls !== null ? liveHalls : fallbackHalls;
  const effectiveHallId = selectedHallId || availableHalls[0]?.id || '';
  const hall = availableHalls.find((h) => h.id === effectiveHallId) || availableHalls[0];

  const loadAvailability = useCallback(async () => {
    if (!isHostSignedIn || !effectiveHallId || !/^\d+$/.test(String(effectiveHallId))) {
      return;
    }
    setLoadingAvail(true);
    setErrorMsg('');
    try {
      const avail = await fetchHostHallAvailability(effectiveHallId, authToken);
      setLiveAvailability(avail);
    } catch (err) {
      setErrorMsg(err.message || 'Could not load hall availability.');
    } finally {
      setLoadingAvail(false);
    }
  }, [isHostSignedIn, effectiveHallId, authToken]);

  useEffect(() => {
    loadAvailability();
  }, [loadAvailability]);

  const bookedDates = useMemo(() => {
    if (liveAvailability) {
      return (liveAvailability.booked_slots || []).map((s) => s.event_date);
    }
    return hall?.bookedDates || [];
  }, [liveAvailability, hall]);

  const blockedDates = useMemo(() => {
    if (liveAvailability) {
      return liveAvailability.blocked_dates || [];
    }
    return hall?.blockedDates || [];
  }, [liveAvailability, hall]);

  const activeMonths = useMemo(
    () => collectActiveMonths(bookedDates, blockedDates),
    [bookedDates, blockedDates]
  );

  const { leadingEmptyCells, days } = useMemo(
    () => buildMonthGrid(viewMonth.year, viewMonth.month),
    [viewMonth]
  );

  const handleToggleDate = async (iso) => {
    if (!hall || savingIso) return;
    setErrorMsg('');
    setStatusMsg('');

    if (isHostSignedIn && /^\d+$/.test(String(hall.id))) {
      const isCurrentlyBlocked = blockedDates.includes(iso);
      setSavingIso(iso);
      try {
        if (isCurrentlyBlocked) {
          await unblockHallDate(hall.id, iso, authToken);
          setStatusMsg(`Unblocked ${iso} for ${hall.name}.`);
        } else {
          await blockHallDate(hall.id, iso, 'Blocked by host', authToken);
          setStatusMsg(`Blocked ${iso} for ${hall.name}.`);
        }
        await loadAvailability();
      } catch (err) {
        setErrorMsg(err.message || 'Failed to update blocked date.');
      } finally {
        setSavingIso('');
      }
      return;
    }

    toggleBlockedDate(hall.id, iso);
  };

  return (
    <PortalLayout
      portalTitle={isManager ? 'Authorised Manager Portal' : 'Owner Portal'}
      portalSubtitle={
        authUser
          ? `${authUser.full_name} · Calendar Management`
          : isManager
          ? 'Karthik Nair · Calendar Management'
          : 'Raghavendra Rao · Verified Owner'
      }
      roleBadge={isManager ? 'Authorised Manager' : 'Hall Owner'}
      navItems={isManager ? MANAGER_NAV_ITEMS : OWNER_NAV_ITEMS}
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-primary">Availability &amp; Blackout Calendar</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Click any open date to block it, or click a blocked date to unblock it for maintenance or private events.
          </p>
        </div>
        <div className="w-full sm:w-72">
          <SelectField
            label="Select Hall"
            value={effectiveHallId}
            onChange={(e) => {
              setSelectedHallId(e.target.value);
              setStatusMsg('');
              setErrorMsg('');
            }}
          >
            {availableHalls.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </SelectField>
        </div>
      </div>

      {!isHostSignedIn && (
        <div className="rounded-md bg-warning-container text-on-warning-container p-4 flex flex-wrap items-center justify-between gap-3 font-body text-body-md">
          <span>Sign in as a <strong>Hall Owner</strong> or <strong>Authorised Manager</strong> to save blocked dates to the live database.</span>
          <Link to="/register" className="px-4 py-2 rounded bg-primary text-on-primary font-label text-label-md">
            Host Sign In
          </Link>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-md bg-error-container text-on-error-container p-3 font-label text-label-md">
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div className="rounded-md bg-success-container text-on-success-container p-3 font-label text-label-md">
          {statusMsg}
        </div>
      )}

      {hall ? (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-gutter-md">
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="tertiary"
                onClick={() => setViewMonth((m) => shiftMonth(m.year, m.month, -1))}
                aria-label="Previous month"
              >
                &larr; Prev
              </Button>
              <h2 className="font-title text-title-lg text-primary min-w-[160px] text-center">
                {formatMonthLabel(viewMonth.year, viewMonth.month)}
              </h2>
              <Button
                size="sm"
                variant="tertiary"
                onClick={() => setViewMonth((m) => shiftMonth(m.year, m.month, 1))}
                aria-label="Next month"
              >
                Next &rarr;
              </Button>
            </div>

            <div className="flex items-center gap-4 font-label text-label-sm">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-error-container border border-error/40" /> Confirmed Booking
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-surface-container-high border border-outline-variant" /> Host Blocked
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-surface-container-lowest border border-outline-variant" /> Open
              </span>
            </div>
          </div>

          {activeMonths.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 mb-gutter-md">
              <span className="font-label text-label-sm text-on-surface-variant">Dates scheduled in:</span>
              {activeMonths.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setViewMonth({ year: m.year, month: m.month })}
                  className={`px-2.5 py-1 rounded-full font-label text-label-sm border transition-colors ${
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

          {loadingAvail && (
            <p className="font-body text-body-sm text-on-surface-variant mb-3">
              Refreshing live availability for {hall.name}...
            </p>
          )}

          <div className="grid grid-cols-7 gap-2 text-center">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="font-label text-label-sm text-on-surface-variant py-1">{d}</div>
            ))}
            {Array.from({ length: leadingEmptyCells }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}
            {days.map(({ day, iso }) => {
              const booked = bookedDates.includes(iso);
              const blocked = blockedDates.includes(iso);
              const isSaving = savingIso === iso;
              return (
                <button
                  key={iso}
                  type="button"
                  disabled={booked || Boolean(savingIso)}
                  onClick={() => handleToggleDate(iso)}
                  className={`p-3 rounded-lg border flex flex-col items-center gap-1 transition-colors ${
                    booked
                      ? 'bg-error-container text-on-error-container border-error/30 cursor-not-allowed'
                      : blocked
                      ? 'bg-surface-container-high text-on-surface-variant border-outline-variant hover:border-secondary'
                      : 'bg-surface-container-lowest text-primary border-outline-variant hover:border-secondary'
                  } ${isSaving ? 'opacity-60' : ''}`}
                >
                  <span className="font-label text-label-md tabular-nums">{day}</span>
                  <span className="font-body text-[10px]">
                    {isSaving ? 'Saving...' : booked ? 'Booked' : blocked ? 'Blocked' : 'Open'}
                  </span>
                </button>
              );
            })}
          </div>
        </Card>
      ) : (
        <Card className="text-center py-gutter-xl">
          <p className="font-body text-body-md text-on-surface-variant">
            No halls available to manage yet.
          </p>
        </Card>
      )}
    </PortalLayout>
  );
}
