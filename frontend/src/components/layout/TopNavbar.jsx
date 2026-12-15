import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { ROLES } from '../../data/mockData';

export function TopNavbar() {
  const { authUser, logout, currentRole, switchRole } = useApp();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);

  const activeRoleId = authUser?.role || currentRole.id;
  const activeName = authUser?.full_name || currentRole.name;
  const activeLabel =
    ROLES.find((r) => r.id === activeRoleId)?.label || currentRole.label;

  const navItems = [
    { label: 'Discover Halls', to: '/' },
    { label: 'My Bookings', to: '/my-bookings' },
    {
      label: activeRoleId === 'manager' ? 'Manager Portal' : 'Owner & Manager Portal',
      to: activeRoleId === 'manager' ? '/manager' : '/owner',
    },
    { label: 'Admin Verification', to: '/admin' },
  ];

  const handleRoleSelect = (role) => {
    switchRole(role.id);
    setRoleMenuOpen(false);
    setMobileOpen(false);
    navigate(role.homePath);
  };

  const handleSignOut = async () => {
    await logout();
    setRoleMenuOpen(false);
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-surface-container-lowest border-b border-outline-variant">
      <div className="max-w-[1280px] mx-auto px-gutter-md lg:px-page-margin h-20 flex items-center justify-between gap-gutter-lg">
        {/* Brand Mark */}
        <Link
          to="/"
          className="flex items-center gap-3 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary rounded"
        >
          <div className="w-10 h-10 rounded-md bg-primary flex items-center justify-center border border-gold-accent/50">
            <span className="material-symbols-outlined text-gold-tint text-[22px]" aria-hidden="true">
              temple_hindu
            </span>
          </div>
          <div className="flex flex-col">
            <span className="font-title text-title-lg text-primary leading-none">SabhaSpace</span>
            <span className="font-body text-body-sm text-on-surface-variant">Verified Community Halls</span>
          </div>
        </Link>

        {/* Role-Based Primary Navigation (Desktop) */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-gutter-lg">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `font-label text-label-lg py-1 transition-colors duration-state-change ${
                  isActive
                    ? 'text-secondary border-b-2 border-secondary'
                    : 'text-on-surface-variant hover:text-primary'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Global Actions & Role Switcher */}
        <div className="flex items-center gap-gutter-sm shrink-0 relative">
          <Link
            to="/owner/halls/register"
            className="hidden sm:inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded bg-surface-container-lowest text-primary border border-outline-variant font-label text-label-lg hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors duration-state-change"
          >
            <span>List Your Hall</span>
          </Link>

          <div className="relative">
            <button
              type="button"
              onClick={() => setRoleMenuOpen((o) => !o)}
              aria-expanded={roleMenuOpen}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                person
              </span>
              <span className="hidden sm:inline">{activeName.split(' ')[0]}</span>
              <span className="text-gold-tint text-label-sm uppercase tracking-wider hidden md:inline">
                · {activeLabel.split(' ')[0]}
              </span>
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                expand_more
              </span>
            </button>

            {roleMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-xl p-2 z-50">
                <div className="px-3 py-2 border-b border-outline-variant mb-1">
                  <div className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
                    {authUser ? 'Signed In Account' : 'Switch Prototype Role'}
                  </div>
                  <div className="font-body text-body-sm text-primary mt-0.5">
                    Active: <strong>{authUser ? `${authUser.full_name} (${activeLabel})` : currentRole.label}</strong>
                  </div>
                </div>
                {ROLES.map((role) => (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => handleRoleSelect(role)}
                    className={`w-full text-left px-3 py-2 rounded-lg flex items-center justify-between gap-2 transition-colors ${
                      currentRole.id === role.id
                        ? 'bg-primary-container text-on-primary-container'
                        : 'hover:bg-surface-container-low text-on-surface'
                    }`}
                  >
                    <div className="flex flex-col">
                      <span className="font-label text-label-md">{role.label}</span>
                      <span className="font-body text-body-sm text-on-surface-variant">{role.name}</span>
                    </div>
                    {currentRole.id === role.id && (
                      <span className="material-symbols-outlined text-secondary text-[18px]" aria-hidden="true">
                        check_circle
                      </span>
                    )}
                  </button>
                ))}
                <div className="border-t border-outline-variant mt-1 pt-1 flex flex-col">
                  <Link
                    to="/profile"
                    onClick={() => setRoleMenuOpen(false)}
                    className="px-3 py-2 rounded-lg font-label text-label-md text-on-surface hover:bg-surface-container-low"
                  >
                    Customer Profile &amp; Reviews
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setRoleMenuOpen(false)}
                    className="px-3 py-2 rounded-lg font-label text-label-md text-on-surface hover:bg-surface-container-low"
                  >
                    Sign In / Register Account
                  </Link>
                  <Link
                    to="/admin/login"
                    onClick={() => setRoleMenuOpen(false)}
                    className="px-3 py-2 rounded-lg font-label text-label-md text-secondary hover:bg-surface-container-low"
                  >
                    Admin Sign In Screen
                  </Link>
                  {authUser && (
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="text-left px-3 py-2 rounded-lg font-label text-label-md text-error hover:bg-error-container/40"
                    >
                      Sign Out
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded bg-surface-container-low text-primary border border-outline-variant"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              {mobileOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-outline-variant bg-surface-container-lowest px-gutter-md py-gutter-md flex flex-col gap-gutter-sm">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `font-label text-label-lg py-2 ${isActive ? 'text-secondary' : 'text-on-surface'}`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <Link
            to="/owner/halls/register"
            onClick={() => setMobileOpen(false)}
            className="font-label text-label-lg py-2 text-primary border-t border-outline-variant pt-3"
          >
            List Your Hall
          </Link>
        </div>
      )}
    </header>
  );
}
