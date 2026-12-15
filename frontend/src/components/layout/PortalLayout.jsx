import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { TopNavbar } from './TopNavbar';
import { Footer } from './Footer';

export function AppShell({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-surface">
      <TopNavbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

export function PortalLayout({ portalTitle, portalSubtitle, roleBadge, navItems, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-surface">
      <TopNavbar />

      <div className="flex-1 max-w-[1280px] w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg flex flex-col lg:flex-row gap-gutter-lg">
        {/* Mobile Sidebar Toggle */}
        <div className="lg:hidden flex items-center justify-between rounded-lg bg-surface-container-low border border-outline-variant px-gutter-md py-3">
          <div>
            <div className="font-title text-title-md text-primary">{portalTitle}</div>
            {portalSubtitle && (
              <div className="font-body text-body-sm text-on-surface-variant">{portalSubtitle}</div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-primary text-on-primary font-label text-label-md"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {sidebarOpen ? 'close' : 'dock_to_right'}
            </span>
            <span>Menu</span>
          </button>
        </div>

        {/* Left Portal Sidebar */}
        <aside
          className={`${
            sidebarOpen ? 'block' : 'hidden'
          } lg:block w-full lg:w-64 shrink-0`}
        >
          <div className="rounded-lg bg-surface-container-lowest border border-outline-variant p-gutter-md flex flex-col gap-gutter-md sticky top-24">
            <div className="pb-gutter-sm border-b border-outline-variant">
              {roleBadge && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-gold-tint text-tertiary border border-gold-accent/40 font-label text-label-sm mb-2">
                  {roleBadge}
                </span>
              )}
              <h2 className="font-title text-title-md text-primary">{portalTitle}</h2>
              {portalSubtitle && (
                <p className="font-body text-body-sm text-on-surface-variant mt-0.5">{portalSubtitle}</p>
              )}
            </div>

            <nav aria-label={`${portalTitle} navigation`} className="flex flex-col gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between gap-2 px-3 py-2.5 rounded-md font-label text-label-md transition-colors duration-state-change ${
                      isActive
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface-variant hover:bg-surface-container-low hover:text-primary'
                    }`
                  }
                >
                  <span className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="px-2 py-0.5 rounded-full bg-gold-tint text-tertiary font-label text-label-sm tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>
        </aside>

        {/* Main Portal Content */}
        <main className="flex-1 min-w-0 flex flex-col gap-gutter-lg">{children}</main>
      </div>

      <Footer />
    </div>
  );
}

export const OWNER_NAV_ITEMS = [
  { label: 'Owner Dashboard', to: '/owner', icon: 'dashboard', end: true },
  { label: 'My Halls', to: '/owner/halls', icon: 'apartment' },
  { label: 'Register New Hall', to: '/owner/halls/register', icon: 'add_business' },
  { label: 'Availability Calendar', to: '/owner/calendar', icon: 'calendar_month' },
  { label: 'Bookings & History', to: '/owner/bookings', icon: 'event_note' },
  { label: 'Manager Permissions', to: '/owner/managers', icon: 'manage_accounts' },
];

export const MANAGER_NAV_ITEMS = [
  { label: 'Manager Dashboard', to: '/manager', icon: 'dashboard', end: true },
  { label: 'Assigned Halls', to: '/manager/halls', icon: 'apartment' },
  { label: 'Availability Calendar', to: '/manager/calendar', icon: 'calendar_month' },
  { label: 'Booking Requests', to: '/manager/bookings', icon: 'event_note' },
];

export const ADMIN_NAV_ITEMS = [
  { label: 'Governance Overview', to: '/admin', icon: 'shield_person', end: true },
  { label: 'Host Verification Queue', to: '/admin/hosts', icon: 'how_to_reg' },
  { label: 'Hall Document Review', to: '/admin/documents', icon: 'fact_check' },
  { label: 'Booking Monitoring', to: '/admin/bookings', icon: 'monitoring' },
  { label: 'Users & Halls', to: '/admin/users-halls', icon: 'groups' },
  { label: 'Verification History', to: '/admin/history', icon: 'history' },
];
