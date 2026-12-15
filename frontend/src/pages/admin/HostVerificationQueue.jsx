import React, { useState } from 'react';
import { PortalLayout, ADMIN_NAV_ITEMS } from '../../components/layout/PortalLayout';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useApp } from '../../context/AppContext';

export function HostVerificationQueue() {
  const { hostQueue, decideHostVerification } = useApp();
  const [notes, setNotes] = useState({});

  return (
    <PortalLayout
      portalTitle="Admin Governance"
      portalSubtitle="Meera Iyer · Platform Administrator"
      roleBadge="Administrator"
      navItems={ADMIN_NAV_ITEMS}
    >
      <div>
        <h1 className="font-headline text-headline-lg text-primary">Owner &amp; Manager Verification Queue</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Verify host identity references before allowing hall registration or manager delegation. All decisions are logged.
        </p>
      </div>

      <div className="flex flex-col gap-gutter-md">
        {hostQueue.map((item) => (
          <Card key={item.id} className="flex flex-col gap-gutter-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-mono-md text-secondary">{item.id}</span>
                  <StatusBadge status={item.status} />
                  <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
                    {item.role}
                  </span>
                </div>
                <h2 className="font-title text-title-lg text-primary mt-1">{item.applicantName}</h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {item.organization} · {item.city} · Submitted {item.submittedAt}
                </p>
              </div>
              <div className="font-mono text-mono-md text-on-surface-variant bg-surface-container-low px-3 py-1.5 rounded border border-outline-variant">
                {item.kycReference}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-gutter-sm items-stretch sm:items-center justify-between pt-2 border-t border-outline-variant">
              <input
                type="text"
                placeholder="Add admin review note (recorded in audit log)..."
                value={notes[item.id] || ''}
                onChange={(e) => setNotes((n) => ({ ...n, [item.id]: e.target.value }))}
                className="flex-1 rounded border border-outline-variant px-3 py-2 text-body-sm"
              />
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => decideHostVerification(item.id, 'Verified', notes[item.id])}>
                  Approve
                </Button>
                <Button size="sm" variant="tertiary" onClick={() => decideHostVerification(item.id, 'Additional Info Required', notes[item.id])}>
                  Request Info
                </Button>
                <Button size="sm" variant="danger-outline" onClick={() => decideHostVerification(item.id, 'Rejected', notes[item.id])}>
                  Reject
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </PortalLayout>
  );
}
