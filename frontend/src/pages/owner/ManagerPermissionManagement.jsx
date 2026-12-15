import React from 'react';
import { PortalLayout, OWNER_NAV_ITEMS } from '../../components/layout/PortalLayout';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ToggleSwitch } from '../../components/ui/Input';
import { useApp } from '../../context/AppContext';

export function ManagerPermissionManagement() {
  const { managers, halls, updateManagerPermission, updateManagerApproval } = useApp();

  return (
    <PortalLayout
      portalTitle="Owner Portal"
      portalSubtitle="Raghavendra Rao · Verified Owner"
      roleBadge="Hall Owner"
      navItems={OWNER_NAV_ITEMS}
    >
      <div>
        <h1 className="font-headline text-headline-lg text-primary">Authorised Hall Manager Permissions</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          A manager must receive explicit owner approval and can only manage assigned halls and permitted actions.
        </p>
      </div>

      <div className="flex flex-col gap-gutter-lg">
        {managers.map((mgr) => (
          <Card key={mgr.id} className="flex flex-col gap-gutter-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md border-b border-outline-variant pb-gutter-md">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-title text-title-lg text-primary">{mgr.name}</h2>
                  <StatusBadge status={mgr.verificationStatus} />
                  <StatusBadge status={mgr.ownerApprovalStatus} />
                </div>
                <p className="font-body text-body-sm text-on-surface-variant mt-1">
                  {mgr.email} · {mgr.phone} · Approval: {mgr.approvedOn}
                </p>
              </div>

              <div className="flex gap-2">
                {mgr.ownerApprovalStatus !== 'Approved' && (
                  <Button size="sm" variant="secondary" onClick={() => updateManagerApproval(mgr.id, 'Approved')}>
                    Approve Manager
                  </Button>
                )}
                {mgr.ownerApprovalStatus === 'Approved' && (
                  <Button size="sm" variant="danger-outline" onClick={() => updateManagerApproval(mgr.id, 'Revoked')}>
                    Revoke Access
                  </Button>
                )}
              </div>
            </div>

            <div>
              <span className="font-label text-label-md text-on-surface-variant block mb-2">Assigned Halls</span>
              <div className="flex flex-wrap gap-2">
                {mgr.assignedHallIds.length === 0 ? (
                  <span className="font-body text-body-sm text-on-surface-variant">No halls currently assigned.</span>
                ) : (
                  mgr.assignedHallIds.map((hid) => {
                    const h = halls.find((item) => item.id === hid);
                    return (
                      <span
                        key={hid}
                        className="px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-md"
                      >
                        {h?.name || hid}
                      </span>
                    );
                  })
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md pt-2">
              <ToggleSwitch
                label="Approve / Reject Booking Requests"
                description="Allow manager to confirm non-overlapping bookings"
                checked={mgr.permissions.approveBookings}
                onChange={(val) => updateManagerPermission(mgr.id, 'approveBookings', val)}
              />
              <ToggleSwitch
                label="Manage Availability Calendar"
                description="Allow blocking or opening hall dates"
                checked={mgr.permissions.manageCalendar}
                onChange={(val) => updateManagerPermission(mgr.id, 'manageCalendar', val)}
              />
              <ToggleSwitch
                label="Edit Hall Amenities & Details"
                description="Update public hall description and facilities"
                checked={mgr.permissions.editHallDetails}
                onChange={(val) => updateManagerPermission(mgr.id, 'editHallDetails', val)}
              />
              <ToggleSwitch
                label="Upload Compliance Documents"
                description="Submit fire NOCs & municipal permits for review"
                checked={mgr.permissions.uploadDocuments}
                onChange={(val) => updateManagerPermission(mgr.id, 'uploadDocuments', val)}
              />
            </div>
          </Card>
        ))}
      </div>
    </PortalLayout>
  );
}
