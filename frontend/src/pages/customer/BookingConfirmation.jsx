import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AppShell } from '../../components/layout/PortalLayout';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/Badge';
import { useApp } from '../../context/AppContext';
import { formatINR } from '../../data/mockData';
import {
  fetchBookingByRef,
  fetchDemoReceipt,
  formatStatusLabel,
  mapBackendBookingToUi,
} from '../../api/client';

export function BookingConfirmation() {
  const { ref } = useParams();
  const { authToken, bookings } = useApp();
  const [liveBooking, setLiveBooking] = useState(null);
  const [liveReceipt, setLiveReceipt] = useState(null);

  useEffect(() => {
    if (!authToken || !ref) return;
    fetchBookingByRef(ref, authToken)
      .then((b) => setLiveBooking(mapBackendBookingToUi(b)))
      .catch(() => {});
    fetchDemoReceipt(ref, authToken)
      .then(setLiveReceipt)
      .catch(() => {});
  }, [authToken, ref]);

  const fallback = bookings.find((b) => b.ref === ref) || bookings[0];
  const booking = liveBooking || fallback;

  const receiptNumber = liveReceipt?.receipt_number || `RCPT-DEMO-${booking.ref}`;
  const bannerText = liveReceipt?.demo_banner || 'DEMO RECEIPT — PROTOTYPE ONLY (NO REAL PAYMENT PROCESSED)';
  const paymentStatus = liveReceipt
    ? formatStatusLabel(liveReceipt.payment_status)
    : booking.paymentStatus;
  const hallName = liveReceipt?.hall_name || booking.hallName;
  const hallLocation = liveReceipt?.hall_location || booking.city;
  const totalAmount = liveReceipt?.total_amount ?? booking.totalAmount;

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto px-gutter-md lg:px-page-margin py-gutter-xl flex flex-col gap-gutter-lg">
        <Card className="text-center flex flex-col items-center gap-gutter-sm bg-surface-container-lowest">
          <div className="w-14 h-14 rounded-full bg-success-container text-on-success-container flex items-center justify-center">
            <span className="material-symbols-outlined text-[30px]">check_circle</span>
          </div>
          <span className="font-mono text-mono-md text-secondary">{booking.ref}</span>
          <h1 className="font-headline text-headline-lg text-primary">Booking Request Submitted</h1>
          <p className="font-body text-body-md text-on-surface-variant max-w-lg">
            Your mock payment has been recorded and your request has been routed to the hall owner and authorised manager for confirmation.
          </p>
          <div className="flex flex-wrap gap-2 mt-2">
            <StatusBadge status={booking.bookingStatus} />
            <StatusBadge status={paymentStatus} />
          </div>
        </Card>

        <div className="rounded-lg bg-tertiary-container border border-gold-accent/50 px-gutter-md py-3 text-center font-label text-label-md text-on-tertiary-container">
          {bannerText}
        </div>

        <Card className="flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg text-primary border-b border-outline-variant pb-2">
            Sample DEMO Booking Receipt · {receiptNumber}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md font-body text-body-md">
            <div>
              <span className="text-on-surface-variant block text-body-sm">Venue</span>
              <strong className="text-primary">{hallName}</strong>
              <span className="block text-body-sm text-on-surface-variant">{hallLocation}</span>
            </div>
            <div>
              <span className="text-on-surface-variant block text-body-sm">Event Date &amp; Slot</span>
              <strong className="text-primary">{booking.eventDateDisplay}</strong>
              <span className="block text-body-sm text-on-surface-variant">{booking.slot}</span>
            </div>
            <div>
              <span className="text-on-surface-variant block text-body-sm">Event Type</span>
              <strong className="text-primary">{booking.eventType}</strong>
            </div>
            <div>
              <span className="text-on-surface-variant block text-body-sm">Total Paid (Mock Demo)</span>
              <strong className="text-primary tabular-nums">{formatINR(totalAmount)}</strong>
            </div>
          </div>

          <div className="flex flex-wrap gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
            <Link
              to="/my-bookings"
              className="px-gutter-md py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-on-primary-container"
            >
              Go to My Bookings
            </Link>
            <Link
              to="/"
              className="px-gutter-md py-2.5 rounded border border-outline-variant text-primary font-label text-label-lg hover:bg-surface-container-low"
            >
              Back to Home
            </Link>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
