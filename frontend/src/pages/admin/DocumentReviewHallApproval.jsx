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
  fetchAdminHalls,
  fetchAdminUsers,
  fetchPendingVerifications,
  formatStatusLabel,
} from '../../api/client';

export function DocumentReviewHallApproval() {
  const { authToken, authUser, docQueue, decideHallDocument } = useApp();
  const [liveRecords, setLiveRecords] = useState(null);
  const [adminHalls, setAdminHalls] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [reviewNote, setReviewNote] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isAdminSignedIn = Boolean(authToken && authUser?.role === 'admin');

  const loadLiveQueue = async () => {
    if (!isAdminSignedIn) return;
    try {
      const [pending, halls, users] = await Promise.all([
        fetchPendingVerifications(authToken),
        fetchAdminHalls(authToken),
        fetchAdminUsers(authToken),
      ]);
      setLiveRecords(pending.filter((r) => r.target_type === 'hall_document'));
      setAdminHalls(halls);
      setAdminUsers(users);
    } catch {
      // Keep fallback if backend unavailable
    }
  };

  useEffect(() => {
    loadLiveQueue();
  }, [authToken, authUser]);

  const liveQueueItems = useMemo(() => {
    if (liveRecords === null) return null;
    const hallMap = new Map(adminHalls.map((h) => [h.id, h]));
    const userMap = new Map(adminUsers.map((u) => [u.id, u]));
    const grouped = new Map();

    for (const rec of liveRecords) {
      const key = `hall-${rec.hall_id || rec.id}`;
      if (!grouped.has(key)) {
        const h = hallMap.get(rec.hall_id);
        const u = userMap.get(rec.user_id);
        grouped.set(key, {
          id: key,
          hallId: rec.hall_id,
          hallName: h?.name || `Hall #${rec.hall_id}`,
          ownerName: h?.owner_name || u?.full_name || `User #${rec.user_id}`,
          city: h ? `${h.locality}, ${h.city}` : 'Pending Location',
          submittedAt: new Date(rec.created_at).toLocaleDateString(),
          status: formatStatusLabel(rec.decision),
          documents: [],
        });
      }
      grouped.get(key).documents.push({
        recordId: rec.id,
        name: rec.document_name,
        type: rec.document_type,
        fileRef: `REC-${rec.id}`,
        status: formatStatusLabel(rec.decision),
      });
    }
    return Array.from(grouped.values());
  }, [liveRecords, adminHalls, adminUsers]);

  const queue = liveQueueItems !== null ? liveQueueItems : docQueue;
  const activeItem = queue.find((d) => d.id === selectedId) || queue[0];

  const handleDecision = async (decisionKey, fallbackLabel) => {
    if (!activeItem) return;
    setActionError('');
    setActionSuccess('');

    if (liveQueueItems !== null && isAdminSignedIn) {
      const defaultNotes = {
        approved: 'Compliance documents verified and hall approved for public listing.',
        additional_info_required: 'Please submit updated compliance documentation.',
        rejected: 'Submitted hall documents did not meet verification requirements.',
      };
      const notes = reviewNote.trim().length >= 3 ? reviewNote.trim() : defaultNotes[decisionKey];
      setSubmitting(true);
      try {
        for (const doc of activeItem.documents) {
          await decideVerification(doc.recordId, decisionKey, notes, authToken);
        }
        setReviewNote('');
        setActionSuccess(`Decision '${fallbackLabel}' recorded for ${activeItem.hallName}.`);
        await loadLiveQueue();
      } catch (err) {
        setActionError(err.message || 'Failed to record verification decision.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    decideHallDocument(activeItem.id, fallbackLabel, reviewNote);
  };

  const handleDownload = async (doc) => {
    setActionError('');
    if (!doc.recordId || !isAdminSignedIn) return;
    try {
      await downloadVerificationDocument(doc.recordId, doc.name, authToken);
    } catch (err) {
      setActionError(err.message || 'Could not download private document.');
    }
  };

  return (
    <PortalLayout
      portalTitle="Admin Governance"
      portalSubtitle={authUser ? `${authUser.full_name} · Platform Administrator` : 'Meera Iyer · Platform Administrator'}
      roleBadge="Administrator"
      navItems={ADMIN_NAV_ITEMS}
    >
      <div>
        <h1 className="font-headline text-headline-lg text-primary">Hall Document Review &amp; Approval</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Private verification documents are visible only here. Approving a hall publishes it to public customer search.
        </p>
      </div>

      {!isAdminSignedIn && (
        <div className="rounded-md bg-warning-container text-on-warning-container p-4 flex flex-wrap items-center justify-between gap-3 font-body text-body-md">
          <span>Sign in as a <strong>Platform Administrator</strong> to review and approve live verification documents.</span>
          <Link to="/admin/login" className="px-4 py-2 rounded bg-primary text-on-primary font-label text-label-md">
            Admin Sign In
          </Link>
        </div>
      )}

      {actionError && (
        <div className="rounded-md bg-error-container text-on-error-container p-3 font-label text-label-md">
          {actionError}
        </div>
      )}
      {actionSuccess && (
        <div className="rounded-md bg-success-container text-on-success-container p-3 font-label text-label-md">
          {actionSuccess}
        </div>
      )}

      {queue.length === 0 ? (
        <Card className="text-center py-gutter-xl">
          <p className="font-body text-body-md text-on-surface-variant">
            No pending hall verification documents in the queue.
          </p>
        </Card>
      ) : (
        <div className="flex flex-col lg:flex-row gap-gutter-lg items-start">
          {/* Queue List */}
          <div className="w-full lg:w-80 shrink-0 flex flex-col gap-gutter-sm">
            {queue.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`text-left rounded-lg p-gutter-md border transition-colors ${
                  activeItem?.id === item.id
                    ? 'bg-primary-container/60 border-secondary'
                    : 'bg-surface-container-lowest border-outline-variant hover:bg-surface-container-low'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-mono text-mono-md text-secondary">{item.id}</span>
                  <StatusBadge status={item.status} />
                </div>
                <div className="font-title text-title-md text-primary">{item.hallName}</div>
                <div className="font-body text-body-sm text-on-surface-variant">{item.city}</div>
              </button>
            ))}
          </div>

          {/* Document Inspector */}
          {activeItem && (
            <Card className="flex-1 w-full flex flex-col gap-gutter-md">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-outline-variant pb-gutter-md">
                <div>
                  <h2 className="font-title text-title-lg text-primary">{activeItem.hallName}</h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Owner: {activeItem.ownerName} · {activeItem.city} · Submitted {activeItem.submittedAt}
                  </p>
                </div>
                <StatusBadge status={activeItem.status} />
              </div>

              <div className="flex flex-col gap-gutter-sm">
                <h3 className="font-label text-label-lg text-primary">Submitted Compliance Documents (Private)</h3>
                {activeItem.documents.map((doc) => (
                  <div
                    key={doc.recordId || doc.name}
                    className="rounded-lg border border-outline-variant bg-surface-container-low p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-secondary text-[22px]">description</span>
                      <div>
                        <div className="font-label text-label-md text-primary">{doc.name}</div>
                        <div className="font-mono text-body-sm text-on-surface-variant">
                          {doc.type} · {doc.fileRef}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {doc.recordId && isAdminSignedIn && (
                        <Button size="sm" variant="tertiary" onClick={() => handleDownload(doc)}>
                          Download
                        </Button>
                      )}
                      <StatusBadge status={doc.status} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-gutter-sm pt-2 border-t border-outline-variant">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-primary">Admin Decision Notes (Logged)</span>
                  <textarea
                    rows={2}
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="Specify approval remarks or missing compliance items..."
                    className="w-full rounded border border-outline-variant px-3 py-2 text-body-md"
                  />
                </label>
                <div className="flex flex-wrap gap-2 justify-end">
                  <Button
                    variant="danger-outline"
                    disabled={submitting}
                    onClick={() => handleDecision('rejected', 'Rejected')}
                  >
                    Reject Listing
                  </Button>
                  <Button
                    variant="tertiary"
                    disabled={submitting}
                    onClick={() => handleDecision('additional_info_required', 'Additional Info Required')}
                  >
                    Request Additional Info
                  </Button>
                  <Button
                    variant="secondary"
                    icon="verified"
                    disabled={submitting}
                    onClick={() => handleDecision('approved', 'Verified')}
                  >
                    Approve &amp; Publish Hall
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}
    </PortalLayout>
  );
}
