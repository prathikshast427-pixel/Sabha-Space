import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AppShell } from '../../components/layout/PortalLayout';
import { Card } from '../../components/ui/Card';
import { InputField, SelectField, TextareaField } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/Badge';
import { useApp } from '../../context/AppContext';
import { formatINR, HALL_IMAGES } from '../../data/mockData';
import {
  createBookingRequest,
  fetchPublicHallDetail,
  simulateMockPayment,
} from '../../api/client';

export function BookingRequestForm() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { authToken, authUser, halls, addBooking } = useApp();
  const fallbackHall = halls.find((h) => h.id === id) || halls[0];
  const [apiHall, setApiHall] = useState(null);

  useEffect(() => {
    if (/^\d+$/.test(String(id))) {
      fetchPublicHallDetail(id).then(setApiHall).catch(() => {});
    }
  }, [id]);

  const hall = apiHall || fallbackHall;
  const isBackendHall = /^\d+$/.test(String(hall.id));
  const isCustomerSignedIn = Boolean(authToken && authUser?.role === 'customer');

  const [eventDate, setEventDate] = useState(searchParams.get('date') || '2027-01-18');
  const [slotType, setSlotType] = useState(searchParams.get('slot') || 'full');
  const [eventType, setEventType] = useState('Wedding Reception');
  const [guests, setGuests] = useState('250');
  const [customerName, setCustomerName] = useState(authUser?.full_name || 'Ananya Deshmukh');
  const [customerPhone, setCustomerPhone] = useState(authUser?.phone || '+91 98450 11234');
  const [notes, setNotes] = useState('Need early stage decoration access at 06:00 AM.');
  const [paymentMethod, setPaymentMethod] = useState('upi_demo');
  const [simulateOutcome, setSimulateOutcome] = useState('success');
  const [paymentError, setPaymentError] = useState('');
  const [createdBookingRef, setCreatedBookingRef] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [addons, setAddons] = useState({ avRig: true, diningClean: false });

  useEffect(() => {
    if (authUser) {
      setCustomerName(authUser.full_name || '');
      if (authUser.phone) setCustomerPhone(authUser.phone);
    }
  }, [authUser]);

  const baseAmount = slotType === 'full' ? hall.pricePerDay : hall.halfDayPrice;
  const addonsAmount = (addons.avRig ? 8000 : 0) + (addons.diningClean ? 4000 : 0);
  const gstAmount = Math.round((baseAmount + addonsAmount) * 0.18);
  const totalAmount = baseAmount + addonsAmount + gstAmount;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setPaymentError('');

    if (isBackendHall) {
      if (!isCustomerSignedIn) {
        setPaymentError('Please sign in with a Customer account to submit a live booking request.');
        return;
      }

      setSubmitting(true);
      try {
        let bookingRef = createdBookingRef;
        if (!bookingRef) {
          const booking = await createBookingRequest(
            {
              hall_id: Number(hall.id),
              event_type: eventType,
              event_date: eventDate,
              slot_type: slotType === 'full' ? 'full_day' : 'morning_half',
              guest_count: Number(guests),
              addons_amount: addonsAmount,
              special_notes: notes.trim() || null,
            },
            authToken
          );
          bookingRef = booking.booking_ref;
          setCreatedBookingRef(bookingRef);
        }

        const pay = await simulateMockPayment(
          {
            booking_ref: bookingRef,
            method: paymentMethod,
            simulate_outcome: simulateOutcome,
          },
          authToken
        );

        if (pay.status === 'failed' || simulateOutcome === 'failed') {
          setPaymentError(
            `DEMO Payment Failed (${pay.payment_ref}): Simulated gateway decline recorded. Switch to "Simulate Successful Payment (DEMO)" and submit again to complete.`
          );
          return;
        }

        addBooking({
          ref: bookingRef,
          hallId: String(hall.id),
          hallName: hall.name,
          city: `${hall.locality}, ${hall.city}`,
          customerName,
          customerPhone,
          eventType,
          eventDate,
          eventDateDisplay: eventDate,
          slot: slotType === 'full' ? 'Full Day (07:00 AM – 11:00 PM)' : 'Morning Half-Day (08:00 AM – 03:00 PM)',
          guests: Number(guests),
          baseAmount,
          addonsAmount,
          gstAmount,
          totalAmount,
          paymentStatus: 'Paid (Mock Demo)',
          bookingStatus: 'Pending',
        });

        navigate(`/bookings/${bookingRef}/confirmation`);
      } catch (err) {
        setPaymentError(err.message || 'Could not submit booking request.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (simulateOutcome === 'failed') {
      setPaymentError('DEMO Payment Failed: Simulated gateway decline. Please switch to "Simulate Successful Payment (DEMO)" to proceed.');
      return;
    }
    const ref = `SHB-2026-${Math.floor(4900 + Math.random() * 900)}`;
    addBooking({
      ref,
      hallId: hall.id,
      hallName: hall.name,
      city: `${hall.locality}, ${hall.city}`,
      customerName,
      customerPhone,
      eventType,
      eventDate,
      eventDateDisplay: eventDate,
      slot: slotType === 'full' ? 'Full Day (07:00 AM – 11:00 PM)' : 'Morning Half-Day (08:00 AM – 03:00 PM)',
      guests: Number(guests),
      baseAmount,
      addonsAmount,
      gstAmount,
      totalAmount,
      paymentStatus: 'Paid (Mock Demo)',
      bookingStatus: 'Pending',
      createdAt: '15 Dec 2026',
    });
    navigate(`/bookings/${ref}/confirmation`);
  };

  return (
    <AppShell>
      <div className="max-w-[1280px] mx-auto px-gutter-md lg:px-page-margin py-gutter-xl flex flex-col gap-gutter-lg">
        <div>
          <span className="font-label text-label-md text-secondary">Step 2 of 2 · Booking Request &amp; Demo Payment</span>
          <h1 className="font-headline text-headline-lg text-primary mt-1">Request booking for {hall.name}</h1>
        </div>

        {isBackendHall && !isCustomerSignedIn && (
          <div className="rounded-md bg-warning-container text-on-warning-container p-4 flex flex-wrap items-center justify-between gap-3 font-body text-body-md">
            <span>Sign in as a <strong>Customer</strong> to save this booking request and demo payment to the database.</span>
            <Link to="/register" className="px-4 py-2 rounded bg-primary text-on-primary font-label text-label-md">
              Customer Sign In / Register
            </Link>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col lg:flex-row gap-gutter-xl items-start">
          <div className="flex-1 w-full flex flex-col gap-gutter-lg">
            <Card className="flex flex-col gap-gutter-md">
              <h2 className="font-title text-title-lg text-primary">1. Event &amp; Schedule Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <InputField
                  label="Event date"
                  type="date"
                  value={eventDate}
                  onChange={(e) => {
                    setEventDate(e.target.value);
                    setCreatedBookingRef('');
                  }}
                  required
                />
                <SelectField
                  label="Time slot"
                  value={slotType}
                  onChange={(e) => {
                    setSlotType(e.target.value);
                    setCreatedBookingRef('');
                  }}
                >
                  <option value="full">Full Day (07:00 AM – 11:00 PM)</option>
                  <option value="half">Morning Half-Day (08:00 AM – 03:00 PM)</option>
                </SelectField>
                <SelectField label="Event category" value={eventType} onChange={(e) => setEventType(e.target.value)}>
                  <option>Wedding Reception</option>
                  <option>Naming Ceremony (Namkaran)</option>
                  <option>Engagement Ceremony</option>
                  <option>Corporate / Civic Gathering</option>
                </SelectField>
                <InputField
                  label="Expected guests"
                  type="number"
                  min={1}
                  max={hall.capacity}
                  value={guests}
                  onChange={(e) => setGuests(e.target.value)}
                  hint={`Max hall capacity: ${hall.capacity} guests`}
                  required
                />
              </div>
              <TextareaField
                label="Special setup or catering notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Card>

            <Card className="flex flex-col gap-gutter-md">
              <h2 className="font-title text-title-lg text-primary">2. Optional Hall Add-ons</h2>
              <label className="flex items-center justify-between p-3 rounded-lg border border-outline-variant bg-surface-container-low cursor-pointer">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={addons.avRig}
                    onChange={(e) => setAddons((a) => ({ ...a, avRig: e.target.checked }))}
                    className="rounded text-secondary focus:ring-secondary"
                  />
                  <div>
                    <div className="font-label text-label-lg text-primary">Stage Audio &amp; Lighting Rig</div>
                    <div className="font-body text-body-sm text-on-surface-variant">Includes 4 wireless mics &amp; stage wash</div>
                  </div>
                </div>
                <span className="font-label text-label-lg text-primary tabular-nums">+₹8,000</span>
              </label>

              <label className="flex items-center justify-between p-3 rounded-lg border border-outline-variant bg-surface-container-low cursor-pointer">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={addons.diningClean}
                    onChange={(e) => setAddons((a) => ({ ...a, diningClean: e.target.checked }))}
                    className="rounded text-secondary focus:ring-secondary"
                  />
                  <div>
                    <div className="font-label text-label-lg text-primary">Dedicated Dining Housekeeping Crew</div>
                    <div className="font-body text-body-sm text-on-surface-variant">4 attendants for continuous dining turnover</div>
                  </div>
                </div>
                <span className="font-label text-label-lg text-primary tabular-nums">+₹4,000</span>
              </label>
            </Card>

            <Card className="flex flex-col gap-gutter-md">
              <h2 className="font-title text-title-lg text-primary">3. Contact &amp; Mock Payment (Demo)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <InputField
                  label="Primary contact name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                />
                <InputField
                  label="Mobile number"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  required
                />
              </div>

              <div className="rounded-lg bg-tertiary-container/60 border border-gold-accent/40 p-3 flex items-start gap-2.5">
                <span className="material-symbols-outlined text-tertiary text-[20px]">payments</span>
                <p className="font-body text-body-sm text-on-tertiary-container">
                  <strong>DEMO PAYMENT ONLY:</strong> No real payment gateway is connected and no actual card or bank details are collected.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                {[
                  { id: 'upi_demo', label: 'UPI (DEMO)', icon: 'qr_code_2' },
                  { id: 'netbanking_demo', label: 'NetBanking (DEMO)', icon: 'account_balance' },
                  { id: 'card_demo', label: 'Card (DEMO)', icon: 'credit_card' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`p-3 rounded-lg border flex items-center gap-2 font-label text-label-md transition-colors ${
                      paymentMethod === m.id
                        ? 'bg-secondary-container text-on-secondary-container border-secondary'
                        : 'bg-surface-container-lowest text-on-surface border-outline-variant'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">{m.icon}</span>
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-outline-variant">
                <button
                  type="button"
                  onClick={() => {
                    setSimulateOutcome('success');
                    setPaymentError('');
                  }}
                  className={`px-3 py-2 rounded font-label text-label-md border ${
                    simulateOutcome === 'success'
                      ? 'bg-success-container text-on-success-container border-success/40'
                      : 'bg-surface-container-lowest border-outline-variant'
                  }`}
                >
                  Simulate Successful Payment (DEMO)
                </button>
                <button
                  type="button"
                  onClick={() => setSimulateOutcome('failed')}
                  className={`px-3 py-2 rounded font-label text-label-md border ${
                    simulateOutcome === 'failed'
                      ? 'bg-error-container text-on-error-container border-error/40'
                      : 'bg-surface-container-lowest border-outline-variant'
                  }`}
                >
                  Simulate Failed Payment (DEMO)
                </button>
              </div>

              {paymentError && (
                <div className="rounded-md bg-error-container text-on-error-container p-3 font-label text-label-md">
                  {paymentError}
                </div>
              )}
            </Card>
          </div>

          {/* Summary Sidebar */}
          <aside className="w-full lg:w-96 shrink-0 lg:sticky lg:top-24">
            <Card className="flex flex-col gap-gutter-md">
              <div className="flex items-center gap-3 pb-gutter-sm border-b border-outline-variant">
                <img src={hall.image || HALL_IMAGES.venkateshwara} alt={hall.name} className="w-16 h-16 rounded-md object-cover shrink-0" />
                <div>
                  <h3 className="font-title text-title-md text-primary">{hall.name}</h3>
                  <p className="font-body text-body-sm text-on-surface-variant">{hall.locality}, {hall.city}</p>
                  <StatusBadge status="Verified" className="mt-1" />
                </div>
              </div>

              <div className="flex flex-col gap-2 font-body text-body-md">
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Hall Tariff</span>
                  <span className="tabular-nums">{formatINR(baseAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Add-ons</span>
                  <span className="tabular-nums">{formatINR(addonsAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">GST (18%)</span>
                  <span className="tabular-nums">{formatINR(gstAmount)}</span>
                </div>
                <div className="flex justify-between border-t border-outline-variant pt-2 font-title text-title-lg text-primary">
                  <span>Total Payable</span>
                  <span className="tabular-nums">{formatINR(totalAmount)}</span>
                </div>
              </div>

              <Button type="submit" variant="secondary" size="lg" icon="check_circle" className="w-full" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Request & Mock Pay'}
              </Button>
            </Card>
          </aside>
        </form>
      </div>
    </AppShell>
  );
}
