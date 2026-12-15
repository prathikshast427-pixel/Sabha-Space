import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PortalLayout, ADMIN_NAV_ITEMS } from '../../components/layout/PortalLayout';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useApp } from '../../context/AppContext';
import {
  decideVerification,
  downloadVerificationDocument,
  fetchAdminUsers,
  fetchPendingVerifications,
  formatStatusLabel,
} from '../../api/client';

export function HostVerificationQueue() {
  const { authToken, authUser, hostQueue, decideHostVerification } = useApp();
  const [liveRecords, setLiveRecords] = useState(null);
  const [adminUsers, setAdminUsers] = useState([]);
  const [notes, setNotes] = useState({});
  const [errorMsg, setErrorMsg] = useState('');

  const isAdminSignedIn = Boolean(authToken && authUser?.role === 'admin');

  const loadQueue = async () => {
    if (!isAdminSignedIn) return;
    try {
      const [pending, users] = await Promise.all([
        fetchPendingVerifications(authToken),
        fetchAdminUsers(authToken),
      ]);
      setLiveRecords(pending.filter((r) => r.target_type === 'host'));
      setAdminUsers(users);
    } catch {
      // Keep fallback in prototype mode
    }
  };

  useEffect(() => {
    loadQueue();
  }, [authToken, authUser]);

  const queue = useMemo(() => {
    if (liveRecords === null) return hostQueue;
    const userMap = new Map(adminUsers.map((u) => [u.id, u]));
    return liveRecords.map((rec) => {
      const u = userMap.get(rec.user_id);
      return {
        id: String(rec.id),
        recordId: rec.id,
        applicantName: u?.full_name || `Host #${rec.user_id}`,
        role: u?.role === 'manager' ? 'Authorised Manager' : 'Hall Owner',
        organization: u?.organization_name || 'Independent Host',
        city: u?.city || 'India',
        submittedAt: new Date(rec.created_at).toLocaleDateString(),
        kycReference: `${rec.document_type}: ${rec.document_name}`,
        documentName: rec.document_name,
        status: formatStatusLabel(rec.decision),
      };
    });
  }, [liveRecords, adminUsers, hostQueue]);

  const handleDecision = async (item, decisionKey, fallbackLabel) => {
    setErrorMsg('');
    if (liveRecords !== null && isAdminSignedIn) {
      const noteText = (notes[item.id] || '').trim();
      const defaults = {
        approved: 'Host identity verified by administrator.',
        additional_info_required: 'Additional host verification document requested.',
        rejected: 'Host verification request rejected.',
      };
      try {
        await decideVerification(item.recordId, decisionKey, noteText.length >= 3 ? noteText : defaults[decisionKey], authToken);
        loadQueue();
      } catch (err) {
        setErrorMsg(err.message || 'Failed to submit decision.');
      }
      return;
    }
    decideHostVerification(item.id, fallbackLabel, notes[item.id]);
  };

  return (
    <PortalLayout
      portalTitle="Admin Governance"
      portalSubtitle={authUser ? `${authUser.full_name} · Platform Administrator` : 'Meera Iyer · Platform Administrator'}
      roleBadge="Administrator"
      navItems={ADMIN_NAV_ITEMS}
    >
      <div>
        <h1 className="font-headline text-headline-lg text-primary">Owner &amp; Manager Verification Queue</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Verify host identity references before allowing hall registration or manager delegation. All decisions are logged.
        </p>
      </div>

      {!isAdminSignedIn && (
        <div className="rounded-md bg-warning-container text-on-warning-container p-4 flex flex-wrap items-center justify-between gap-3 font-body text-body-md">
          <span>Sign in as a <strong>Platform Administrator</strong> to verify live host accounts.</span>
          <Link to="/admin/login" className="px-4 py-2 rounded bg-primary text-on-primary font-label text-label-md">
            Admin Sign In
          </Link>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-md bg-error-container text-on-error-container p-3 font-label text-label-md">
          {errorMsg}
        </div>
      )}

      <div className="flex flex-col gap-gutter-md">
        {queue.length === 0 && (
          <Card className="text-center py-gutter-xl">
            <p className="font-body text-body-md text-on-surface-variant">No pending host identity verifications.</p>
          </Card>
        )}
        {queue.map((item) => (
          <Card key={item.id} className="flex flex-col gap-gutter-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-mono-md text-secondary">{item.recordId ? `HOST-${item.recordId}` : item.id}</span>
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
              <div className="flex items-center gap-2">
                <div className="font-mono text-mono-md text-on-surface-variant bg-surface-container-low px-3 py-1.5 rounded border border-outline-variant">
                  {item.kycReference}
                </div>
                {item.recordId && isAdminSignedIn && (
                  <Button
                    size="sm"
                    variant="tertiary"
                    onClick={() => downloadVerificationDocument(item.recordId, item.documentName, authToken).catch((e) => setErrorMsg(e.message))}
                  >
                    Download
                  </Button>
                )}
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
                <Button size="sm" variant="secondary" onClick={() => handleDecision(item, 'approved', 'Verified')}>
                  Approve
                </Button>
                <Button size="sm" variant="tertiary" onClick={() => handleDecision(item, 'additional_info_required', 'Additional Info Required')}>
                  Request Info
                </Button>
                <Button size="sm" variant="danger-outline" onClick={() => handleDecision(item, 'rejected', 'Rejected')}>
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
