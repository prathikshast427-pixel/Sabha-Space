import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PortalLayout, ADMIN_NAV_ITEMS } from '../../components/layout/PortalLayout';
import { Card, StatCard } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/Badge';
import { useApp } from '../../context/AppContext';
import {
  fetchAdminDashboard,
  fetchAdminHalls,
  fetchPendingVerifications,
  formatStatusLabel,
} from '../../api/client';

export function AdminDashboard() {
  const { authToken, authUser, halls, hostQueue, docQueue, bookings, auditLog } = useApp();
  const [liveStats, setLiveStats] = useState(null);
  const [livePendingDocs, setLivePendingDocs] = useState(null);

  useEffect(() => {
    if (!authToken || authUser?.role !== 'admin') return;
    fetchAdminDashboard(authToken).then(setLiveStats).catch(() => {});
    Promise.all([fetchPendingVerifications(authToken), fetchAdminHalls(authToken)])
      .then(([pending, allHalls]) => {
        const hallMap = new Map(allHalls.map((h) => [h.id, h]));
        setLivePendingDocs(
          pending
            .filter((r) => r.target_type === 'hall_document')
            .map((r) => {
              const h = hallMap.get(r.hall_id);
              return {
                id: `REC-${r.id}`,
                hallName: h?.name || `Hall #${r.hall_id}`,
                ownerName: h?.owner_name || `User #${r.user_id}`,
                city: h ? `${h.locality}, ${h.city}` : r.document_type,
                status: formatStatusLabel(r.decision),
              };
            })
        );
      })
      .catch(() => {});
  }, [authToken, authUser]);

  const pendingHosts = hostQueue.filter((h) => h.status === 'Pending' || h.status === 'Additional Info Required').length;
  const pendingDocs = docQueue.filter((d) => d.status === 'Pending' || d.status === 'Additional Info Required').length;
  const approvedCount = liveStats?.approved_listings ?? halls.filter((h) => h.status === 'Verified').length;
  const pendingVerifCount = liveStats?.pending_verifications ?? (pendingHosts + pendingDocs);
  const totalBookingsCount = liveStats?.booking_stats?.total ?? bookings.length;

  const displayedDocs = livePendingDocs !== null ? livePendingDocs : docQueue;
  const displayedHistory = liveStats?.verification_history
    ? liveStats.verification_history.slice(0, 3).map((entry) => ({
        id: `AUD-${entry.id}`,
        decision: formatStatusLabel(entry.decision),
        targetName: `Verification Record #${entry.verification_record_id}`,
        notes: entry.admin_notes || '',
      }))
    : auditLog.slice(0, 3);

  return (
    <PortalLayout
      portalTitle="Admin Governance"
      portalSubtitle={authUser ? `${authUser.full_name} · Platform Administrator` : 'Meera Iyer · Platform Administrator'}
      roleBadge="Administrator"
      navItems={ADMIN_NAV_ITEMS}
    >
      <div>
        <h1 className="font-headline text-headline-lg text-primary">Governance Overview</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Review host identities, audit hall compliance documents, and monitor platform-wide bookings.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
        <StatCard label="Verified Public Halls" value={approvedCount} helper={liveStats ? `Out of ${liveStats.total_halls} total halls` : 'Eligible for public booking'} icon="verified" tone="gold" />
        <StatCard label="Pending Verifications" value={pendingVerifCount} helper={liveStats ? `${liveStats.total_users} registered users` : 'Owners, managers & hall docs'} icon="how_to_reg" tone="warning" />
        <StatCard label="Rejected Listings" value={liveStats?.rejected_listings ?? 0} helper="Document compliance rejections" icon="fact_check" tone="secondary" />
        <StatCard label="Total Bookings" value={totalBookingsCount} helper={liveStats ? `${liveStats.booking_stats.confirmed} confirmed · ${liveStats.booking_stats.pending} pending` : 'Zero overlapping conflicts'} icon="monitoring" tone="primary" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <Card className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-lg text-primary">Pending Hall Document Reviews</h2>
            <Link to="/admin/documents" className="font-label text-label-md text-secondary hover:underline">
              Open queue
            </Link>
          </div>
          {displayedDocs.length === 0 && (
            <p className="font-body text-body-sm text-on-surface-variant">No pending hall documents.</p>
          )}
          {displayedDocs.map((item) => (
            <div key={item.id} className="rounded-lg border border-outline-variant bg-surface-container-low p-gutter-md flex items-center justify-between gap-2">
              <div>
                <span className="font-mono text-mono-md text-secondary">{item.id}</span>
                <div className="font-title text-title-md text-primary">{item.hallName}</div>
                <div className="font-body text-body-sm text-on-surface-variant">
                  {item.ownerName} · {item.city}
                </div>
              </div>
              <StatusBadge status={item.status} />
            </div>
          ))}
        </Card>

        <Card className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-lg text-primary">Recent Verification Decisions</h2>
            <Link to="/admin/history" className="font-label text-label-md text-secondary hover:underline">
              Full audit log
            </Link>
          </div>
          {displayedHistory.map((entry) => (
            <div key={entry.id} className="rounded-lg border border-outline-variant bg-surface-container-low p-gutter-md flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-mono-md text-on-surface-variant">{entry.id}</span>
                <StatusBadge status={entry.decision} />
              </div>
              <div className="font-title text-title-md text-primary">{entry.targetName}</div>
              <p className="font-body text-body-sm text-on-surface-variant">{entry.notes}</p>
            </div>
          ))}
        </Card>
      </div>
    </PortalLayout>
  );
}
