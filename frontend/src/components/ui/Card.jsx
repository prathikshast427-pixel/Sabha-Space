import React from 'react';

export function Card({ children, className = '', padding = 'p-gutter-lg', interactive = false, ...props }) {
  return (
    <div
      className={`rounded-lg bg-surface-container-lowest border border-outline-variant shadow-sm ${
        interactive ? 'hover:shadow-md hover:border-secondary transition-all duration-state-change' : ''
      } ${padding} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function StatCard({ label, value, helper, icon, tone = 'primary' }) {
  const toneClasses = {
    primary: 'bg-primary-container text-on-primary-container',
    secondary: 'bg-secondary-container text-on-secondary-container',
    gold: 'bg-gold-tint text-tertiary',
    warning: 'bg-warning-container text-on-warning-container',
    success: 'bg-success-container text-on-success-container',
  };

  return (
    <Card className="flex flex-col gap-gutter-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="font-label text-label-md text-on-surface-variant">{label}</span>
        {icon && (
          <div className={`w-9 h-9 rounded-md flex items-center justify-center ${toneClasses[tone] || toneClasses.primary}`}>
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {icon}
            </span>
          </div>
        )}
      </div>
      <div className="font-headline text-headline-md text-primary tabular-nums">{value}</div>
      {helper && <span className="font-body text-body-sm text-on-surface-variant">{helper}</span>}
    </Card>
  );
}
