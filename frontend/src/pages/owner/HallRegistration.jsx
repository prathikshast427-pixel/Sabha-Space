import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PortalLayout, OWNER_NAV_ITEMS } from '../../components/layout/PortalLayout';
import { Card } from '../../components/ui/Card';
import { InputField, SelectField, TextareaField } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useApp } from '../../context/AppContext';
import { createOwnerHall, uploadHallVerificationDocument } from '../../api/client';

export function HallRegistration() {
  const { authToken, authUser } = useApp();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [category, setCategory] = useState('mandapam');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [stateName, setStateName] = useState('Karnataka');
  const [pincode, setPincode] = useState('560001');
  const [locality, setLocality] = useState('');
  const [capacity, setCapacity] = useState('500');
  const [pricePerDay, setPricePerDay] = useState('75000');
  const [description, setDescription] = useState('');
  const [municipalFile, setMunicipalFile] = useState(null);
  const [fireFile, setFireFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const isOwnerSignedIn = Boolean(authToken && authUser?.role === 'owner');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!isOwnerSignedIn) {
      setErrorMsg('Please sign in with a Hall Owner account first to submit a hall listing.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createOwnerHall(
        {
          name: name.trim(),
          category,
          description: description.trim() || null,
          address: (address.trim() || `${locality.trim()}, ${city.trim()}`),
          locality: locality.trim(),
          city: city.trim(),
          state: stateName.trim(),
          pincode: pincode.trim(),
          capacity: Number(capacity),
          dining_capacity: Math.round(Number(capacity) * 0.5),
          parking_count: 50,
          price_per_day: Number(pricePerDay),
          half_day_price: Math.round(Number(pricePerDay) * 0.6),
          security_deposit: 15000,
        },
        authToken
      );

      if (municipalFile) {
        await uploadHallVerificationDocument(created.id, 'Municipal Permit', municipalFile, authToken);
      }
      if (fireFile) {
        await uploadHallVerificationDocument(created.id, 'Fire Safety NOC', fireFile, authToken);
      }

      navigate('/owner/halls');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to submit hall listing.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PortalLayout
      portalTitle="Owner Portal"
      portalSubtitle={authUser ? `${authUser.full_name} · Hall Owner` : 'Sign in required'}
      roleBadge="Hall Owner"
      navItems={OWNER_NAV_ITEMS}
    >
      <div>
        <h1 className="font-headline text-headline-lg text-primary">Register Community Hall &amp; Submit Documents</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          New halls enter the Admin Verification Queue and become publicly bookable only after document approval.
        </p>
      </div>

      {!isOwnerSignedIn && (
        <div className="rounded-md bg-warning-container text-on-warning-container p-4 flex flex-wrap items-center justify-between gap-3 font-body text-body-md">
          <span>You must be signed in as a <strong>Hall Owner</strong> to register a hall in the live database.</span>
          <Link to="/register" className="px-4 py-2 rounded bg-primary text-on-primary font-label text-label-md">
            Register / Sign In as Owner
          </Link>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
        <Card className="flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg text-primary">1. Venue Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <InputField
              label="Hall / Mandapam Name"
              placeholder="e.g. Padmavathi Kalyana Mandapam"
              value={name}
              onChange={(e) => setName(e.target.value)}
              minLength={3}
              required
            />
            <SelectField label="Venue Category" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="mandapam">Kalyana Mandapam</option>
              <option value="banquet">Banquet Hall</option>
              <option value="courtyard">Heritage &amp; Convention</option>
            </SelectField>
            <InputField
              label="Street Address"
              placeholder="e.g. 12th Cross, Malleshwaram"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              minLength={5}
              required
            />
            <InputField
              label="Locality / Area"
              placeholder="e.g. Malleshwaram"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              minLength={2}
              required
            />
            <InputField label="City" value={city} onChange={(e) => setCity(e.target.value)} required />
            <div className="grid grid-cols-2 gap-gutter-sm">
              <InputField label="State" value={stateName} onChange={(e) => setStateName(e.target.value)} required />
              <InputField label="Pincode" value={pincode} onChange={(e) => setPincode(e.target.value)} minLength={4} required />
            </div>
            <InputField
              label="Seating Capacity"
              type="number"
              min={1}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              required
            />
            <InputField
              label="Full-Day Tariff (₹)"
              type="number"
              min={1}
              value={pricePerDay}
              onChange={(e) => setPricePerDay(e.target.value)}
              required
            />
          </div>
          <TextareaField
            label="Venue Description & Facilities"
            placeholder="Describe dining floor, parking, stage dimensions, and acoustic setup..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Card>

        <Card className="flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg text-primary">2. Compliance &amp; Verification Documents (Private)</h2>
          <div className="rounded-md bg-tertiary-container/60 border border-gold-accent/40 p-3 font-body text-body-sm text-on-tertiary-container">
            <strong>Privacy &amp; Prototype Rule:</strong> Verification documents are stored privately and visible only to Platform Administrators—never to customers. Upload sample PDF/PNG/JPG files only during prototype testing (max 5 MB).
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">Municipal Trade / Hall License (Sample PDF/Image)</span>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={(e) => setMunicipalFile(e.target.files?.[0] || null)}
                className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-sm"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">Fire &amp; Emergency Safety NOC (Sample PDF/Image)</span>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={(e) => setFireFile(e.target.files?.[0] || null)}
                className="w-full rounded border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-sm"
              />
            </label>
          </div>
        </Card>

        {errorMsg && (
          <div className="rounded-md bg-error-container text-on-error-container p-3 font-label text-label-md">
            {errorMsg}
          </div>
        )}

        <div className="flex justify-end gap-gutter-sm">
          <Button type="button" variant="tertiary" onClick={() => navigate('/owner/halls')}>
            Cancel
          </Button>
          <Button type="submit" variant="secondary" icon="send" disabled={submitting || !isOwnerSignedIn}>
            {submitting ? 'Submitting...' : 'Submit Hall for Admin Review'}
          </Button>
        </div>
      </form>
    </PortalLayout>
  );
}
