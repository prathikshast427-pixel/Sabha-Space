import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PortalLayout, OWNER_NAV_ITEMS } from '../../components/layout/PortalLayout';
import { Card, StatCard } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useApp } from '../../context/AppContext';
import { formatINR, HALL_IMAGES } from '../../data/mockData';
import {
  decideBookingRequest,
  fetchOwnerDashboard,
  mapBackendBookingToUi,
  mapBackendHallToUi,
} from '../../api/client';

export function OwnerDashboard() {
  const { authToken, authUser, halls, bookings, managers, updateBookingStatus } = useApp();
  const [liveData, setLiveData] = useState(null);
  const [actionError, setActionError] = useState('');

  const loadDashboard = () => {
    if (!authToken || (authUser && authUser.role !== 'owner')) return;
    fetchOwnerDashboard(authToken).then(setLiveData).catch(() => {});
  };

  useEffect(() => {
    loadDashboard();
  }, [authToken, authUser]);

  const ownerHalls = liveData?.registered_halls
    ? liveData.registered_halls.map(mapBackendHallToUi)
    : halls.filter((h) => h.ownerId === 'owner-1');
  const pendingBookings = liveData?.booking_requests
    ? liveData.booking_requests.map(mapBackendBookingToUi).filter((b) => b.bookingStatus === 'Pending')
    : bookings.filter((b) => b.bookingStatus === 'Pending');

  const handleDecision = async (ref, decision) => {
    setActionError('');
    if (liveData && authToken) {
      try {
        await decideBookingRequest(ref, decision === 'Confirmed' ? 'confirmed' : 'rejected', authToken);
        loadDashboard();
      } catch (err) {
        setActionError(err.message || 'Could not update booking decision.');
      }
      return;
    }
    updateBookingStatus(ref, decision);
  };

  return (
    <PortalLayout
      portalTitle="Owner Portal"
      portalSubtitle={authUser ? `${authUser.full_name} · Hall Owner` : 'Raghavendra Rao · Verified Owner'}
      roleBadge="Hall Owner"
      navItems={OWNER_NAV_ITEMS}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-primary">Owner Dashboard</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Manage your community halls, incoming booking requests, and authorised managers.
          </p>
        </div>
        <Link
          to="/owner/halls/register"
          className="inline-flex items-center gap-2 px-gutter-md py-2.5 rounded bg-secondary text-on-secondary font-label text-label-lg hover:bg-on-secondary-container"
        >
          <span className="material-symbols-outlined text-[18px]">add_business</span>
          Register New Hall
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
        <StatCard
          label="Registered Halls"
          value={ownerHalls.length}
          helper={liveData ? `${ownerHalls.filter((h) => h.isPubliclyBookable).length} Verified · ${ownerHalls.filter((h) => !h.isPubliclyBookable).length} Pending` : '2 Verified · 1 Pending Review'}
          icon="apartment"
          tone="primary"
        />
        <StatCard label="Pending Requests" value={pendingBookings.length} helper="Awaiting host confirmation" icon="pending_actions" tone="warning" />
        <StatCard
          label="Authorised Managers"
          value={liveData ? liveData.manager_authorisations.filter((m) => m.approval_status === 'approved').length : managers.filter((m) => m.ownerApprovalStatus === 'Approved').length}
          helper={liveData ? 'Live manager records' : '1 awaiting your approval'}
          icon="manage_accounts"
          tone="secondary"
        />
        <StatCard label="Confirmed Revenue" value={formatINR(244260)} helper="Mock demo total" icon="payments" tone="gold" />
      </div>

      {actionError && (
        <div className="rounded-md bg-error-container text-on-error-container p-3 font-label text-label-md">
          {actionError}
        </div>
      )}

      {/* Pending Booking Requests */}
      <Card>
        <div className="flex items-center justify-between mb-gutter-md">
          <h2 className="font-title text-title-lg text-primary">Pending Booking Requests</h2>
          <Link to="/owner/bookings" className="font-label text-label-md text-secondary hover:underline">
            View all bookings
          </Link>
        </div>
        <div className="flex flex-col gap-gutter-sm">
          {pendingBookings.length === 0 && (
            <p className="font-body text-body-sm text-on-surface-variant">No pending booking requests right now.</p>
          )}
          {pendingBookings.map((b) => (
            <div
              key={b.ref}
              className="rounded-lg border border-outline-variant bg-surface-container-low p-gutter-md flex flex-col md:flex-row md:items-center justify-between gap-gutter-md"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-mono-md text-secondary">{b.ref}</span>
                  <StatusBadge status={b.bookingStatus} />
                </div>
                <div className="font-title text-title-md text-primary mt-1">{b.hallName}</div>
                <div className="font-body text-body-sm text-on-surface-variant">
                  {b.customerName} · {b.eventType} · <strong>{b.eventDateDisplay}</strong> ({b.guests} guests)
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="secondary" onClick={() => handleDecision(b.ref, 'Confirmed')}>
                  Approve
                </Button>
                <Button size="sm" variant="danger-outline" onClick={() => handleDecision(b.ref, 'Rejected')}>
                  Decline
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* My Halls Summary */}
      <Card>
        <div className="flex items-center justify-between mb-gutter-md">
          <h2 className="font-title text-title-lg text-primary">Your Halls &amp; Verification Status</h2>
          <Link to="/owner/halls" className="font-label text-label-md text-secondary hover:underline">
            Manage halls
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
          {ownerHalls.map((h) => (
            <div key={h.id} className="rounded-lg border border-outline-variant overflow-hidden bg-surface-container-lowest flex flex-col">
              <img src={h.image || HALL_IMAGES.banquet} alt={h.name} className="h-32 w-full object-cover" />
              <div className="p-gutter-md flex flex-col gap-2">
                <StatusBadge status={h.status} />
                <h3 className="font-title text-title-md text-primary">{h.name}</h3>
                <span className="font-body text-body-sm text-on-surface-variant">{h.locality}, {h.city}</span>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </PortalLayout>
  );
}
