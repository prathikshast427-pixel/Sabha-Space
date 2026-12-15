import React from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from './Badge';
import { formatINR, HALL_IMAGES } from '../../data/mockData';

export function HallCard({ hall, actionLabel = 'Check Availability', to }) {
  const targetUrl = to || `/halls/${hall.id}`;

  return (
    <article className="h-full rounded-lg bg-surface-container-lowest border border-outline-variant shadow-sm hover:shadow-md hover:border-secondary transition-all duration-state-change overflow-hidden flex flex-col justify-between">
      <div>
        <div className="relative h-48 overflow-hidden bg-surface-container-high">
          <img
            src={hall.image || HALL_IMAGES.banquet}
            alt={`${hall.name} in ${hall.locality}, ${hall.city}`}
            className="w-full h-full object-cover"
          />
          <div className="absolute top-3 left-3">
            <StatusBadge status={hall.status === 'Verified' ? 'Verified' : hall.status} className="shadow-sm" />
          </div>
        </div>

        <div className="p-gutter-md flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-md text-secondary">
              {hall.locality}, {hall.city}
            </span>
            <span className="inline-flex items-center gap-1 text-tertiary">
              <span
                className="material-symbols-outlined text-[16px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                star
              </span>
              <span className="font-label text-label-md tabular-nums">{hall.rating}</span>
            </span>
          </div>

          <h3 className="font-title text-title-md text-primary">{hall.name}</h3>

          <p className="font-body text-body-sm text-on-surface-variant">{hall.highlights}</p>
        </div>
      </div>

      <div className="px-gutter-md pb-gutter-md pt-gutter-sm border-t border-outline-variant flex items-center justify-between gap-2">
        <div className="flex flex-col">
          <span className="font-title text-title-md text-primary tabular-nums">{formatINR(hall.pricePerDay)}</span>
          <span className="font-body text-body-sm text-on-surface-variant">per day</span>
        </div>
        <Link
          to={targetUrl}
          className="px-3.5 py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container transition-colors duration-state-change"
        >
          {actionLabel}
        </Link>
      </div>
    </article>
  );
}
