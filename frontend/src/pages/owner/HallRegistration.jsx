import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PortalLayout, OWNER_NAV_ITEMS } from '../../components/layout/PortalLayout';
import { Card } from '../../components/ui/Card';
import { InputField, SelectField, TextareaField } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useApp } from '../../context/AppContext';
import { HALL_IMAGES } from '../../data/mockData';

export function HallRegistration() {
  const { addHall } = useApp();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [category, setCategory] = useState('mandapam');
  const [city, setCity] = useState('Bengaluru');
  const [locality, setLocality] = useState('');
  const [capacity, setCapacity] = useState('500');
  const [pricePerDay, setPricePerDay] = useState('75000');
  const [description, setDescription] = useState('');
  const [municipalDoc, setMunicipalDoc] = useState('sample_municipal_license.pdf');
  const [fireDoc, setFireDoc] = useState('sample_fire_noc.pdf');

  const handleSubmit = (e) => {
    e.preventDefault();
    addHall({
      id: `hall-${Date.now()}`,
      name: name || 'New Community Hall',
      category,
      categoryLabel:
        category === 'mandapam'
          ? 'Kalyana Mandapam'
          : category === 'banquet'
          ? 'Banquet Hall'
          : 'Heritage & Convention',
      locality: locality || 'Central',
      city,
      state: 'Karnataka',
      pincode: '560001',
      address: `${locality || 'Main Road'}, ${city}`,
      capacity: Number(capacity),
      diningCapacity: Math.round(Number(capacity) * 0.5),
      parkingCount: 50,
      pricePerDay: Number(pricePerDay),
      halfDayPrice: Math.round(Number(pricePerDay) * 0.6),
      securityDeposit: 15000,
      rating: 4.8,
      reviewsCount: 0,
      status: 'Pending',
      ownerId: 'owner-1',
      ownerName: 'Raghavendra Rao',
      managerIds: [],
      image: HALL_IMAGES.banquet,
      gallery: [HALL_IMAGES.banquet, HALL_IMAGES.hero],
      highlights: `${capacity} guests · Pending Admin Document Review`,
      amenities: ['Central AC', 'Power Backup', 'Parking'],
      description: description || 'Newly submitted community hall awaiting document review.',
      blockedDates: [],
      bookedDates: [],
      documents: [
        { id: `d-${Date.now()}-1`, name: municipalDoc, type: 'Municipal Permit', status: 'Pending', uploadedAt: '15 Dec 2026' },
        { id: `d-${Date.now()}-2`, name: fireDoc, type: 'Fire Safety NOC', status: 'Pending', uploadedAt: '15 Dec 2026' },
      ],
    });
    navigate('/owner/halls');
  };

  return (
    <PortalLayout
      portalTitle="Owner Portal"
      portalSubtitle="Raghavendra Rao · Verified Owner"
      roleBadge="Hall Owner"
      navItems={OWNER_NAV_ITEMS}
    >
      <div>
        <h1 className="font-headline text-headline-lg text-primary">Register Community Hall &amp; Submit Documents</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          New halls enter the Admin Verification Queue and become publicly bookable only after document approval.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
        <Card className="flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg text-primary">1. Venue Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <InputField
              label="Hall / Mandapam Name"
              placeholder="e.g. Padmavathi Kalyana Mandapam"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <SelectField label="Venue Category" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="mandapam">Kalyana Mandapam</option>
              <option value="banquet">Banquet Hall</option>
              <option value="courtyard">Heritage &amp; Convention</option>
            </SelectField>
            <InputField label="City" value={city} onChange={(e) => setCity(e.target.value)} required />
            <InputField
              label="Locality / Area"
              placeholder="e.g. Malleshwaram"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              required
            />
            <InputField
              label="Seating Capacity"
              type="number"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              required
            />
            <InputField
              label="Full-Day Tariff (₹)"
              type="number"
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
            <strong>Privacy &amp; Prototype Rule:</strong> Verification documents are visible only to you and Platform Administrators—never to customers. Use sample filenames only during prototype testing.
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <InputField
              label="Municipal Trade / Hall License (Sample)"
              value={municipalDoc}
              onChange={(e) => setMunicipalDoc(e.target.value)}
              icon="upload_file"
            />
            <InputField
              label="Fire & Emergency Safety NOC (Sample)"
              value={fireDoc}
              onChange={(e) => setFireDoc(e.target.value)}
              icon="upload_file"
            />
          </div>
        </Card>

        <div className="flex justify-end gap-gutter-sm">
          <Button variant="tertiary" onClick={() => navigate('/owner/halls')}>
            Cancel
          </Button>
          <Button type="submit" variant="secondary" icon="send">
            Submit Hall for Admin Review
          </Button>
        </div>
      </form>
    </PortalLayout>
  );
}
