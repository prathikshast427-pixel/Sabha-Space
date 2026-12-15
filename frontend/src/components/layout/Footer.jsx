import React from 'react';
import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="bg-primary text-on-primary border-t border-on-primary/15">
      <div className="max-w-[1280px] mx-auto px-gutter-md lg:px-page-margin py-gutter-xl grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter-xl">
        <div className="flex flex-col gap-gutter-sm">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-gold-tint text-[22px]" aria-hidden="true">
              temple_hindu
            </span>
            <span className="font-title text-title-lg text-on-primary">SabhaSpace</span>
          </div>
          <p className="font-body text-body-sm text-primary-container">
            India&apos;s verified community hall booking and venue governance platform.
          </p>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-lg text-on-primary mb-1">Customers</span>
          <Link to="/search" className="font-body text-body-sm text-primary-container hover:text-on-primary">
            Search Verified Halls
          </Link>
          <Link to="/my-bookings" className="font-body text-body-sm text-primary-container hover:text-on-primary">
            Track My Bookings
          </Link>
          <Link to="/profile" className="font-body text-body-sm text-primary-container hover:text-on-primary">
            Customer Profile &amp; Reviews
          </Link>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-lg text-on-primary mb-1">Hosts &amp; Governance</span>
          <Link to="/register" className="font-body text-body-sm text-primary-container hover:text-on-primary">
            Owner &amp; Manager Registration
          </Link>
          <Link to="/owner" className="font-body text-body-sm text-primary-container hover:text-on-primary">
            Hall Owner Portal
          </Link>
          <Link to="/manager" className="font-body text-body-sm text-primary-container hover:text-on-primary">
            Authorised Manager Portal
          </Link>
          <Link to="/admin" className="font-body text-body-sm text-primary-container hover:text-on-primary">
            Admin Verification Queue
          </Link>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-lg text-on-primary mb-1">Major Cities</span>
          <span className="font-body text-body-sm text-primary-container">Bengaluru · Mumbai · Chennai</span>
          <span className="font-body text-body-sm text-primary-container">Pune · Jaipur · Hyderabad</span>
        </div>
      </div>
    </footer>
  );
}
