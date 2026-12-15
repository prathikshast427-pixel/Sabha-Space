import React, { useState } from 'react';
import { PortalLayout, ADMIN_NAV_ITEMS } from '../../components/layout/PortalLayout';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useApp } from '../../context/AppContext';

export function DocumentReviewHallApproval() {
  const { docQueue, decideHallDocument } = useApp();
  const [selectedId, setSelectedId] = useState(docQueue[0]?.id);
  const [reviewNote, setReviewNote] = useState('');

  const activeItem = docQueue.find((d) => d.id === selectedId) || docQueue[0];

  return (
    <PortalLayout
      portalTitle="Admin Governance"
      portalSubtitle="Meera Iyer · Platform Administrator"
      roleBadge="Administrator"
      navItems={ADMIN_NAV_ITEMS}
    >
      <div>
        <h1 className="font-headline text-headline-lg text-primary">Hall Document Review &amp; Approval</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Private verification documents are visible only here. Approving a hall publishes it to public customer search.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-gutter-lg items-start">
        {/* Queue List */}
        <div className="w-full lg:w-80 shrink-0 flex flex-col gap-gutter-sm">
          {docQueue.map((item) => (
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
                  key={doc.name}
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
                  <StatusBadge status={doc.status} />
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
                  onClick={() => decideHallDocument(activeItem.id, 'Rejected', reviewNote)}
                >
                  Reject Listing
                </Button>
                <Button
                  variant="tertiary"
                  onClick={() => decideHallDocument(activeItem.id, 'Additional Info Required', reviewNote)}
                >
                  Request Additional Info
                </Button>
                <Button
                  variant="secondary"
                  icon="verified"
                  onClick={() => decideHallDocument(activeItem.id, 'Verified', reviewNote)}
                >
                  Approve &amp; Publish Hall
                </Button>
              </div>
            </div>
          </Card>
        )}
      </div>
    </PortalLayout>
  );
}
