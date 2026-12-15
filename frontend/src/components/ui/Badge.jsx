import React from 'react';

const STATUS_STYLES = {
  Verified: 'bg-gold-tint text-tertiary border-gold-accent/50',
  Approved: 'bg-success-container text-on-success-container border-success/30',
  Confirmed: 'bg-success-container text-on-success-container border-success/30',
  Completed: 'bg-primary-container text-on-primary-container border-primary/20',
  Active: 'bg-success-container text-on-success-container border-success/30',
  'Paid (Mock Demo)': 'bg-success-container text-on-success-container border-success/30',
  Pending: 'bg-warning-container text-on-warning-container border-warning/30',
  'Authorized (Hold)': 'bg-secondary-container text-on-secondary-container border-secondary/30',
  'Additional Info Required': 'bg-tertiary-container text-on-tertiary-container border-gold-accent/50',
  Rejected: 'bg-error-container text-on-error-container border-error/30',
  Revoked: 'bg-error-container text-on-error-container border-error/30',
  Blocked: 'bg-surface-container-high text-on-surface-variant border-outline-variant',
  Cancelled: 'bg-error-container text-on-error-container border-error/30',
};

const STATUS_ICONS = {
  Verified: 'verified',
  Approved: 'check_circle',
  Confirmed: 'check_circle',
  Completed: 'task_alt',
  Pending: 'schedule',
  'Additional Info Required': 'info',
  Rejected: 'cancel',
  Revoked: 'block',
  Blocked: 'event_busy',
};

export function StatusBadge({ status, showIcon = true, className = '' }) {
  const style = STATUS_STYLES[status] || 'bg-surface-container-low text-on-surface border-outline-variant';
  const icon = STATUS_ICONS[status];

  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border font-label text-label-md whitespace-nowrap ${style} ${className}`}
    >
      {showIcon && icon && (
        <span
          className="material-symbols-outlined text-[15px]"
          style={status === 'Verified' ? { fontVariationSettings: "'FILL' 1" } : undefined}
          aria-hidden="true"
        >
          {icon}
        </span>
      )}
      <span>{status}</span>
    </span>
  );
}

export function VerifiedBadge({ label = 'Verified Hall', className = '' }) {
  return <StatusBadge status="Verified" className={className} />;
}

export function NumericBadge({ count, className = '' }) {
  return (
    <span
      className={`inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-secondary text-on-secondary font-label text-label-sm tabular-nums ${className}`}
    >
      {count}
    </span>
  );
}
