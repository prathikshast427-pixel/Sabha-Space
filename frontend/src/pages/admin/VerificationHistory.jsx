import React, { useEffect, useState } from 'react';
import { PortalLayout, ADMIN_NAV_ITEMS } from '../../components/layout/PortalLayout';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/Badge';
import { useApp } from '../../context/AppContext';
import { fetchVerificationHistory, formatStatusLabel } from '../../api/client';

export function VerificationHistory() {
  const { authToken, authUser, auditLog } = useApp();
  const [liveLogs, setLiveLogs] = useState(null);

  useEffect(() => {
    if (!authToken || authUser?.role !== 'admin') return;
    fetchVerificationHistory(authToken)
      .then((rows) =>
        setLiveLogs(
          rows.map((entry) => ({
            id: `AUD-${entry.id}`,
            decision: formatStatusLabel(entry.decision),
            targetType: `Verification Record #${entry.verification_record_id}`,
            targetName: `Record #${entry.verification_record_id}`,
            notes: entry.admin_notes || '',
            adminName: entry.reviewed_by_admin_id ? `Admin #${entry.reviewed_by_admin_id}` : 'Administrator',
            timestamp: new Date(entry.created_at).toLocaleString(),
          }))
        )
      )
      .catch(() => {});
  }, [authToken, authUser]);

  const entries = liveLogs !== null ? liveLogs : auditLog;

  return (
    <PortalLayout
      portalTitle="Admin Governance"
      portalSubtitle={authUser ? `${authUser.full_name} · Platform Administrator` : 'Meera Iyer · Platform Administrator'}
      roleBadge="Administrator"
      navItems={ADMIN_NAV_ITEMS}
    >
      <div>
        <h1 className="font-headline text-headline-lg text-primary">Verification Audit History</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Immutable log of all administrator approval, information-request, and rejection decisions.
        </p>
      </div>

      <div className="flex flex-col gap-gutter-sm">
        {entries.map((entry) => (
          <Card key={entry.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-mono-md text-secondary">{entry.id}</span>
                <StatusBadge status={entry.decision} />
                <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider">
                  {entry.targetType}
                </span>
              </div>
              <div className="font-title text-title-md text-primary">{entry.targetName}</div>
              <p className="font-body text-body-sm text-on-surface-variant">{entry.notes}</p>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <div className="font-label text-label-md text-primary">{entry.adminName}</div>
              <div className="font-body text-body-sm text-on-surface-variant">{entry.timestamp}</div>
            </div>
          </Card>
        ))}
      </div>
    </PortalLayout>
  );
}
