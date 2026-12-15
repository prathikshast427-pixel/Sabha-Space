import React from 'react';
import { AppShell } from '../../components/layout/PortalLayout';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/Badge';
import { CUSTOMER_REVIEWS } from '../../data/mockData';

export function CustomerProfileReviews() {
  return (
    <AppShell>
      <div className="max-w-[1280px] mx-auto px-gutter-md lg:px-page-margin py-gutter-xl flex flex-col gap-gutter-lg">
        <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <div className="w-16 h-16 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline text-headline-md">
              AD
            </div>
            <div>
              <h1 className="font-headline text-headline-md text-primary">Ananya Deshmukh</h1>
              <p className="font-body text-body-md text-on-surface-variant">
                ananya.d@example.in · +91 98450 11234 · Bengaluru
              </p>
            </div>
          </div>
          <StatusBadge status="Verified" />
        </Card>

        <div>
          <h2 className="font-headline text-headline-md text-primary mb-gutter-md">My Verified Venue Reviews</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
            {CUSTOMER_REVIEWS.map((rev) => (
              <Card key={rev.id} className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <h3 className="font-title text-title-md text-primary">{rev.hallName}</h3>
                  <span className="inline-flex items-center gap-1 text-tertiary font-label text-label-md">
                    <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                    {rev.rating}.0
                  </span>
                </div>
                <span className="font-body text-body-sm text-secondary">{rev.city} · {rev.date}</span>
                <p className="font-body text-body-md text-on-surface-variant">{rev.comment}</p>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
