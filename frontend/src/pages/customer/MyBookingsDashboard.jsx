import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../../components/layout/PortalLayout';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useApp } from '../../context/AppContext';
import { formatINR } from '../../data/mockData';
import {
  cancelBookingRequest,
  fetchMyBookings,
  mapBackendBookingToUi,
} from '../../api/client';

export function MyBookingsDashboard() {
  const { authToken, authUser, bookings, updateBookingStatus } = useApp();
  const [liveBookings, setLiveBookings] = useState(null);
  const [tab, setTab] = useState('all');
  const [errorMsg, setErrorMsg] = useState('');

  const loadBookings = () => {
    if (!authToken || (authUser && authUser.role !== 'customer')) return;
    fetchMyBookings(authToken)
      .then((rows) => setLiveBookings(rows.map(mapBackendBookingToUi)))
      .catch(() => {});
  };

  useEffect(() => {
    loadBookings();
  }, [authToken, authUser]);

  const sourceBookings = liveBookings !== null ? liveBookings : bookings;
  const customerBookings = sourceBookings.filter((b) =>
    tab === 'all' ? true : b.bookingStatus.toLowerCase() === tab
  );

  const handleCancel = async (ref) => {
    setErrorMsg('');
    if (liveBookings !== null && authToken) {
      try {
        await cancelBookingRequest(ref, authToken);
        loadBookings();
      } catch (err) {
        setErrorMsg(err.message || 'Could not cancel booking.');
      }
      return;
    }
    updateBookingStatus(ref, 'Cancelled');
  };

  return (
    <AppShell>
      <div className="max-w-[1280px] mx-auto px-gutter-md lg:px-page-margin py-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
          <div>
            <span className="font-label text-label-md text-secondary">Customer Portal</span>
            <h1 className="font-headline text-headline-lg text-primary mt-1">My Bookings &amp; Requests</h1>
          </div>
          <Link
            to="/search"
            className="inline-flex items-center gap-2 px-gutter-md py-2.5 rounded bg-secondary text-on-secondary font-label text-label-lg hover:bg-on-secondary-container"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            New Hall Booking
          </Link>
        </div>

        {errorMsg && (
          <div className="rounded-md bg-error-container text-on-error-container p-3 font-label text-label-md">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: 'All Bookings' },
            { id: 'confirmed', label: 'Confirmed' },
            { id: 'pending', label: 'Pending Approval' },
            { id: 'completed', label: 'Completed' },
            { id: 'cancelled', label: 'Cancelled' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-full font-label text-label-md transition-colors ${
                tab === t.id
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-low text-on-surface border border-outline-variant hover:bg-surface-container'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-gutter-md">
          {customerBookings.length === 0 && (
            <Card className="text-center py-gutter-xl">
              <p className="font-body text-body-md text-on-surface-variant">No bookings found for this filter.</p>
            </Card>
          )}
          {customerBookings.map((b) => (
            <Card key={b.ref} className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-mono-md text-secondary">{b.ref}</span>
                  <StatusBadge status={b.bookingStatus} />
                  {b.paymentStatus && <StatusBadge status={b.paymentStatus} showIcon={false} />}
                </div>
                <h2 className="font-title text-title-lg text-primary mt-1">{b.hallName}</h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  {b.city ? `${b.city} · ` : ''}{b.eventType} · <strong>{b.eventDateDisplay}</strong> ({b.slot})
                </p>
              </div>

              <div className="flex items-center justify-between lg:justify-end gap-gutter-lg border-t lg:border-t-0 pt-3 lg:pt-0 border-outline-variant">
                <div className="text-left lg:text-right">
                  <span className="font-body text-body-sm text-on-surface-variant block">Total Amount</span>
                  <span className="font-title text-title-lg text-primary tabular-nums">{formatINR(b.totalAmount)}</span>
                </div>
                <Link
                  to={`/bookings/${b.ref}/confirmation`}
                  className="px-4 py-2 rounded border border-outline-variant font-label text-label-md text-primary hover:bg-surface-container-low"
                >
                  View Receipt
                </Link>
                {(b.bookingStatus === 'Pending' || b.bookingStatus === 'Confirmed') && (
                  <Button
                    size="sm"
                    variant="danger-outline"
                    onClick={() => handleCancel(b.ref)}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
