import React from 'react';

export function InputField({ label, icon, error, hint, className = '', id, ...props }) {
  return (
    <label className={`flex flex-col gap-gutter-xs ${className}`} htmlFor={id}>
      {label && <span className="font-label text-label-md text-on-surface">{label}</span>}
      <div className="relative flex items-center">
        {icon && (
          <span className="material-symbols-outlined text-secondary text-[20px] absolute left-3 pointer-events-none" aria-hidden="true">
            {icon}
          </span>
        )}
        <input
          id={id}
          className={`w-full rounded bg-surface-container-lowest border border-outline-variant ${
            icon ? 'pl-10 pr-gutter-md' : 'px-gutter-md'
          } py-2.5 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-secondary focus:ring-2 focus:ring-secondary/20 focus:outline-none transition-colors duration-state-change`}
          {...props}
        />
      </div>
      {hint && !error && <span className="font-body text-body-sm text-on-surface-variant">{hint}</span>}
      {error && <span className="font-body text-body-sm text-error">{error}</span>}
    </label>
  );
}

export function SelectField({ label, children, className = '', id, ...props }) {
  return (
    <label className={`flex flex-col gap-gutter-xs ${className}`} htmlFor={id}>
      {label && <span className="font-label text-label-md text-on-surface">{label}</span>}
      <select
        id={id}
        className="w-full rounded bg-surface-container-lowest border border-outline-variant px-gutter-md py-2.5 text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary/20 focus:outline-none transition-colors duration-state-change"
        {...props}
      >
        {children}
      </select>
    </label>
  );
}

export function TextareaField({ label, className = '', id, rows = 3, ...props }) {
  return (
    <label className={`flex flex-col gap-gutter-xs ${className}`} htmlFor={id}>
      {label && <span className="font-label text-label-md text-on-surface">{label}</span>}
      <textarea
        id={id}
        rows={rows}
        className="w-full rounded bg-surface-container-lowest border border-outline-variant px-gutter-md py-2.5 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-secondary focus:ring-2 focus:ring-secondary/20 focus:outline-none transition-colors duration-state-change"
        {...props}
      />
    </label>
  );
}

export function ToggleSwitch({ checked, onChange, label, description }) {
  return (
    <label className="flex items-start justify-between gap-gutter-md cursor-pointer select-none">
      <div className="flex flex-col">
        <span className="font-label text-label-lg text-primary">{label}</span>
        {description && <span className="font-body text-body-sm text-on-surface-variant">{description}</span>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${
          checked ? 'bg-secondary border-secondary' : 'bg-surface-container-highest border-outline-variant'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform duration-state-change ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </label>
  );
}
