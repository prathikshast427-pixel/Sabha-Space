import React from 'react';
import { PortalLayout, ADMIN_NAV_ITEMS } from '../../components/layout/PortalLayout';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/Badge';
import { useApp } from '../../context/AppContext';
import { formatINR } from '../../data/mockData';

export function BookingMonitoring() {
  const { bookings } = useApp();

  return (
    <PortalLayout
      portalTitle="Admin Governance"
      portalSubtitle="Meera Iyer · Platform Administrator"
      roleBadge="Administrator"
      navItems={ADMIN_NAV_ITEMS}
    >
      <div>
        <h1 className="font-headline text-headline-lg text-primary">Platform Booking Monitoring</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Monitor all customer booking requests, confirmed reservations, and mock payment statuses across venues.
        </p>
      </div>

      <Card padding="p-0" className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-surface-container-low border-b border-outline-variant font-label text-label-md text-on-surface-variant">
              <th className="py-3 px-4">Booking Ref</th>
              <th className="py-3 px-4">Hall &amp; City</th>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Event Date</th>
              <th className="py-3 px-4">Amount</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant font-body text-body-md">
            {bookings.map((b) => (
              <tr key={b.ref} className="hover:bg-surface-container-low/50">
                <td className="py-3 px-4 font-mono text-mono-md text-secondary">{b.ref}</td>
                <td className="py-3 px-4">
                  <div className="font-medium text-primary">{b.hallName}</div>
                  <div className="text-body-sm text-on-surface-variant">{b.city}</div>
                </td>
                <td className="py-3 px-4">{b.customerName}</td>
                <td className="py-3 px-4">{b.eventDateDisplay}</td>
                <td className="py-3 px-4 tabular-nums font-medium">{formatINR(b.totalAmount)}</td>
                <td className="py-3 px-4">
                  <StatusBadge status={b.bookingStatus} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </PortalLayout>
  );
}
