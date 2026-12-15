import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PortalLayout, MANAGER_NAV_ITEMS } from '../../components/layout/PortalLayout';
import { Card, StatCard } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useApp } from '../../context/AppContext';
import { fetchManagerDashboard } from '../../api/client';

export function AuthorisedManagerDashboard() {
  const { halls, bookings, managers, updateBookingStatus } = useApp();
  const [liveData, setLiveData] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('sabhaspace_token');
    if (token) {
      fetchManagerDashboard(token).then(setLiveData).catch(() => {});
    }
  }, []);

  const activeManager = managers[0];
  const assignedHalls = liveData?.assigned_halls || halls.filter((h) => activeManager.assignedHallIds.includes(h.id));
  const assignedBookings = liveData?.booking_requests
    ? liveData.booking_requests.filter((b) => b.status === 'pending')
    : bookings.filter((b) => activeManager.assignedHallIds.includes(b.hallId) && b.bookingStatus === 'Pending');

  return (
    <PortalLayout
      portalTitle="Authorised Manager Portal"
      portalSubtitle={`${activeManager.name} · Owner Approved`}
      roleBadge="Authorised Manager"
      navItems={MANAGER_NAV_ITEMS}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-primary">Authorised Manager Dashboard</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Scoped strictly to halls and actions explicitly permitted by the Hall Owner.
          </p>
        </div>
        <StatusBadge status={activeManager.ownerApprovalStatus} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
        <StatCard label="Assigned Halls" value={assignedHalls.length} helper="Explicitly owner-approved" icon="apartment" tone="primary" />
        <StatCard label="Pending Requests" value={assignedBookings.length} helper="Within your assigned halls" icon="pending_actions" tone="warning" />
        <StatCard label="Permitted Actions" value="4 of 5" helper="Financials restricted to Owner" icon="verified_user" tone="secondary" />
      </div>

      <Card>
        <h2 className="font-title text-title-lg text-primary mb-gutter-md">Your Permitted Actions</h2>
        <div className="flex flex-wrap gap-2">
          {Object.entries(activeManager.permissions).map(([key, allowed]) => (
            <span
              key={key}
              className={`px-3 py-1.5 rounded-full font-label text-label-md border ${
                allowed
                  ? 'bg-success-container text-on-success-container border-success/30'
                  : 'bg-surface-container-low text-on-surface-variant border-outline-variant line-through'
              }`}
            >
              {key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())}
            </span>
          ))}
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between mb-gutter-md">
          <h2 className="font-title text-title-lg text-primary">Actionable Booking Requests</h2>
          <Link to="/manager/bookings" className="font-label text-label-md text-secondary hover:underline">
            View all
          </Link>
        </div>
        {assignedBookings.length === 0 ? (
          <p className="font-body text-body-md text-on-surface-variant">No pending requests for your assigned halls.</p>
        ) : (
          <div className="flex flex-col gap-gutter-sm">
            {assignedBookings.map((b) => (
              <div key={b.ref} className="rounded-lg border border-outline-variant bg-surface-container-low p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
                <div>
                  <span className="font-mono text-mono-md text-secondary">{b.ref}</span>
                  <div className="font-title text-title-md text-primary">{b.hallName}</div>
                  <div className="font-body text-body-sm text-on-surface-variant">
                    {b.customerName} · {b.eventDateDisplay} · {b.guests} guests
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => updateBookingStatus(b.ref, 'Confirmed')}>
                    Approve
                  </Button>
                  <Button size="sm" variant="danger-outline" onClick={() => updateBookingStatus(b.ref, 'Rejected')}>
                    Reject
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </PortalLayout>
  );
}
