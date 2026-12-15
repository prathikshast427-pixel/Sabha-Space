import React from 'react';

const VARIANTS = {
  primary: 'bg-primary text-on-primary hover:bg-on-primary-container focus-visible:ring-secondary',
  secondary: 'bg-secondary text-on-secondary hover:bg-on-secondary-container focus-visible:ring-primary',
  tertiary: 'bg-surface-container-lowest text-primary border border-outline-variant hover:bg-surface-container-low focus-visible:ring-secondary',
  ghost: 'bg-transparent text-on-surface-variant hover:bg-surface-container-low hover:text-primary focus-visible:ring-secondary',
  danger: 'bg-error text-on-error hover:bg-on-error-container focus-visible:ring-error',
  'danger-outline': 'bg-surface-container-lowest text-error border border-error/40 hover:bg-error-container/40 focus-visible:ring-error',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-label-md',
  md: 'px-gutter-md py-2.5 text-label-lg',
  lg: 'px-gutter-lg py-3 text-label-lg',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-gutter-sm rounded font-label transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 disabled:opacity-50 disabled:pointer-events-none ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {icon && (
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          {icon}
        </span>
      )}
      <span>{children}</span>
      {iconRight && (
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          {iconRight}
        </span>
      )}
    </button>
  );
}
