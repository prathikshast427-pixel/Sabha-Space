import React, { useState } from 'react';
import { PortalLayout, ADMIN_NAV_ITEMS } from '../../components/layout/PortalLayout';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/Badge';
import { useApp } from '../../context/AppContext';
import { ROLES } from '../../data/mockData';

export function UserHallManagement() {
  const { halls } = useApp();
  const [tab, setTab] = useState('halls');

  return (
    <PortalLayout
      portalTitle="Admin Governance"
      portalSubtitle="Meera Iyer · Platform Administrator"
      roleBadge="Administrator"
      navItems={ADMIN_NAV_ITEMS}
    >
      <div>
        <h1 className="font-headline text-headline-lg text-primary">Users &amp; Hall Directory</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Inspect registered user roles and hall eligibility statuses across the platform.
        </p>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('halls')}
          className={`px-4 py-2 rounded-full font-label text-label-md ${
            tab === 'halls' ? 'bg-primary text-on-primary' : 'bg-surface-container-low border border-outline-variant'
          }`}
        >
          All Halls ({halls.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('users')}
          className={`px-4 py-2 rounded-full font-label text-label-md ${
            tab === 'users' ? 'bg-primary text-on-primary' : 'bg-surface-container-low border border-outline-variant'
          }`}
        >
          Platform Roles ({ROLES.length})
        </button>
      </div>

      {tab === 'halls' ? (
        <Card padding="p-0" className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant font-label text-label-md text-on-surface-variant">
                <th className="py-3 px-4">Hall Name</th>
                <th className="py-3 px-4">City</th>
                <th className="py-3 px-4">Owner</th>
                <th className="py-3 px-4">Capacity</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant font-body text-body-md">
              {halls.map((h) => (
                <tr key={h.id}>
                  <td className="py-3 px-4 font-medium text-primary">{h.name}</td>
                  <td className="py-3 px-4">{h.locality}, {h.city}</td>
                  <td className="py-3 px-4">{h.ownerName}</td>
                  <td className="py-3 px-4 tabular-nums">{h.capacity}</td>
                  <td className="py-3 px-4"><StatusBadge status={h.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {ROLES.map((r) => (
            <Card key={r.id} className="flex items-center justify-between gap-4">
              <div>
                <div className="font-title text-title-md text-primary">{r.name}</div>
                <div className="font-body text-body-sm text-on-surface-variant">{r.email}</div>
              </div>
              <StatusBadge status="Active" showIcon={false} />
            </Card>
          ))}
        </div>
      )}
    </PortalLayout>
  );
}
