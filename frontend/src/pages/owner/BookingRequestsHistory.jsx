import React, { useState } from 'react';
import { PortalLayout, OWNER_NAV_ITEMS, MANAGER_NAV_ITEMS } from '../../components/layout/PortalLayout';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useApp } from '../../context/AppContext';
import { formatINR } from '../../data/mockData';

export function BookingRequestsHistory({ mode = 'owner' }) {
  const { bookings, halls, updateBookingStatus } = useApp();
  const [filter, setFilter] = useState('all');
  const isManager = mode === 'manager';

  const scopedHallIds = isManager
    ? halls.filter((h) => h.managerIds.includes('mgr-1')).map((h) => h.id)
    : halls.filter((h) => h.ownerId === 'owner-1').map((h) => h.id);

  const scopedBookings = bookings
    .filter((b) => scopedHallIds.includes(b.hallId))
    .filter((b) => (filter === 'all' ? true : b.bookingStatus.toLowerCase() === filter));

  return (
    <PortalLayout
      portalTitle={isManager ? 'Authorised Manager Portal' : 'Owner Portal'}
      portalSubtitle={isManager ? 'Karthik Nair · Permitted Actions' : 'Raghavendra Rao · Verified Owner'}
      roleBadge={isManager ? 'Authorised Manager' : 'Hall Owner'}
      navItems={isManager ? MANAGER_NAV_ITEMS : OWNER_NAV_ITEMS}
    >
      <div>
        <h1 className="font-headline text-headline-lg text-primary">Booking Requests &amp; History</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Review incoming requests, prevent overlapping confirmed bookings, and track past events.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {['all', 'pending', 'confirmed', 'completed', 'rejected', 'cancelled'].map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-full font-label text-label-md capitalize ${
              filter === f
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-low text-on-surface border border-outline-variant'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-gutter-md">
        {scopedBookings.map((b) => (
          <Card key={b.ref} className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-mono-md text-secondary">{b.ref}</span>
                <StatusBadge status={b.bookingStatus} />
                <StatusBadge status={b.paymentStatus} showIcon={false} />
              </div>
              <h2 className="font-title text-title-md text-primary mt-1">{b.hallName}</h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Customer: <strong>{b.customerName}</strong> ({b.customerPhone}) · {b.eventType} · {b.eventDateDisplay}
              </p>
            </div>

            <div className="flex items-center gap-gutter-md">
              <div className="text-right">
                <span className="font-body text-body-sm text-on-surface-variant block">Total</span>
                <span className="font-title text-title-md text-primary tabular-nums">{formatINR(b.totalAmount)}</span>
              </div>
              {b.bookingStatus === 'Confirmed' && (
                <Button size="sm" variant="tertiary" onClick={() => updateBookingStatus(b.ref, 'Completed')}>
                  Mark Completed
                </Button>
              )}
              {b.bookingStatus === 'Pending' && (
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => updateBookingStatus(b.ref, 'Confirmed')}>
                    Approve
                  </Button>
                  <Button size="sm" variant="danger-outline" onClick={() => updateBookingStatus(b.ref, 'Rejected')}>
                    Reject
                  </Button>
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>
    </PortalLayout>
  );
}
