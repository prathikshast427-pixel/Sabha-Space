import React, { useState } from 'react';
import { PortalLayout, OWNER_NAV_ITEMS, MANAGER_NAV_ITEMS } from '../../components/layout/PortalLayout';
import { Card } from '../../components/ui/Card';
import { SelectField } from '../../components/ui/Input';
import { useApp } from '../../context/AppContext';

const JANUARY_DAYS = Array.from({ length: 31 }, (_, i) => {
  const day = i + 1;
  return { day, iso: `2027-01-${String(day).padStart(2, '0')}` };
});

export function HostAvailabilityCalendar({ mode = 'owner' }) {
  const { halls, toggleBlockedDate } = useApp();
  const isManager = mode === 'manager';
  const availableHalls = isManager
    ? halls.filter((h) => h.managerIds.includes('mgr-1'))
    : halls.filter((h) => h.ownerId === 'owner-1');

  const [selectedHallId, setSelectedHallId] = useState(availableHalls[0]?.id || 'hall-1');
  const hall = availableHalls.find((h) => h.id === selectedHallId) || availableHalls[0];

  return (
    <PortalLayout
      portalTitle={isManager ? 'Authorised Manager Portal' : 'Owner Portal'}
      portalSubtitle={isManager ? 'Karthik Nair · Calendar Management' : 'Raghavendra Rao · Verified Owner'}
      roleBadge={isManager ? 'Authorised Manager' : 'Hall Owner'}
      navItems={isManager ? MANAGER_NAV_ITEMS : OWNER_NAV_ITEMS}
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-primary">Availability &amp; Blackout Calendar</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Click any open date in January 2027 to block or unblock it for maintenance or private family events.
          </p>
        </div>
        <div className="w-full sm:w-72">
          <SelectField
            label="Select Hall"
            value={selectedHallId}
            onChange={(e) => setSelectedHallId(e.target.value)}
          >
            {availableHalls.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </SelectField>
        </div>
      </div>

      {hall && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-gutter-md">
            <h2 className="font-title text-title-lg text-primary">January 2027 — {hall.name}</h2>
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

          <div className="grid grid-cols-7 gap-2 text-center">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="font-label text-label-sm text-on-surface-variant py-1">{d}</div>
            ))}
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}
            {JANUARY_DAYS.map(({ day, iso }) => {
              const booked = hall.bookedDates.includes(iso);
              const blocked = hall.blockedDates.includes(iso);
              return (
                <button
                  key={iso}
                  type="button"
                  disabled={booked}
                  onClick={() => toggleBlockedDate(hall.id, iso)}
                  className={`p-3 rounded-lg border flex flex-col items-center gap-1 transition-colors ${
                    booked
                      ? 'bg-error-container text-on-error-container border-error/30 cursor-not-allowed'
                      : blocked
                      ? 'bg-surface-container-high text-on-surface-variant border-outline-variant'
                      : 'bg-surface-container-lowest text-primary border-outline-variant hover:border-secondary'
                  }`}
                >
                  <span className="font-label text-label-md tabular-nums">{day}</span>
                  <span className="font-body text-[10px]">
                    {booked ? 'Booked' : blocked ? 'Blocked' : 'Open'}
                  </span>
                </button>
              );
            })}
          </div>
        </Card>
      )}
    </PortalLayout>
  );
}
