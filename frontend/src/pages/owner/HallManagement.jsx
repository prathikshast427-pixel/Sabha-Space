import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PortalLayout, OWNER_NAV_ITEMS, MANAGER_NAV_ITEMS } from '../../components/layout/PortalLayout';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { InputField, TextareaField } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { useApp } from '../../context/AppContext';
import { formatINR } from '../../data/mockData';

export function HallManagement({ mode = 'owner' }) {
  const { halls } = useApp();
  const isManager = mode === 'manager';
  const [editingHall, setEditingHall] = useState(null);
  const [editPrice, setEditPrice] = useState('');
  const [editCapacity, setEditCapacity] = useState('');
  const [editAmenities, setEditAmenities] = useState('');
  const [editSaved, setEditSaved] = useState(false);

  // Managers only see halls explicitly assigned to them
  const visibleHalls = isManager
    ? halls.filter((h) => h.managerIds.includes('mgr-1'))
    : halls.filter((h) => h.ownerId === 'owner-1');

  const openEditor = (hall) => {
    setEditingHall(hall);
    setEditPrice(String(hall.pricePerDay));
    setEditCapacity(String(hall.capacity));
    setEditAmenities((hall.amenities || []).join(', '));
    setEditSaved(false);
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editingHall) return;
    editingHall.pricePerDay = Number(editPrice) || editingHall.pricePerDay;
    editingHall.capacity = Number(editCapacity) || editingHall.capacity;
    editingHall.amenities = editAmenities
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    setEditSaved(true);
    setTimeout(() => setEditingHall(null), 600);
  };

  return (
    <PortalLayout
      portalTitle={isManager ? 'Authorised Manager Portal' : 'Owner Portal'}
      portalSubtitle={isManager ? 'Karthik Nair · Assigned Halls Only' : 'Raghavendra Rao · Verified Owner'}
      roleBadge={isManager ? 'Authorised Manager' : 'Hall Owner'}
      navItems={isManager ? MANAGER_NAV_ITEMS : OWNER_NAV_ITEMS}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-primary">
            {isManager ? 'Assigned Halls' : 'Hall Management'}
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            {isManager
              ? 'You can only view and manage halls explicitly assigned to you by the Hall Owner.'
              : 'View verification status, daily tariffs, and compliance documents for your venues.'}
          </p>
        </div>
        {!isManager && (
          <Link
            to="/owner/halls/register"
            className="inline-flex items-center gap-2 px-gutter-md py-2.5 rounded bg-secondary text-on-secondary font-label text-label-lg"
          >
            <span className="material-symbols-outlined text-[18px]">add_business</span>
            Add Hall
          </Link>
        )}
      </div>

      <div className="flex flex-col gap-gutter-md">
        {visibleHalls.map((hall) => (
          <Card key={hall.id} className="flex flex-col md:flex-row gap-gutter-lg items-start">
            <img
              src={hall.image}
              alt={hall.name}
              className="w-full md:w-56 h-40 rounded-lg object-cover shrink-0 border border-outline-variant"
            />
            <div className="flex-1 flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={hall.status} />
                <span className="font-label text-label-md text-secondary">{hall.categoryLabel}</span>
              </div>
              <h2 className="font-title text-title-lg text-primary">{hall.name}</h2>
              <p className="font-body text-body-md text-on-surface-variant">{hall.address}</p>
              <div className="flex flex-wrap gap-4 font-body text-body-sm text-on-surface mt-1">
                <span>Capacity: <strong>{hall.capacity}</strong></span>
                <span>Tariff: <strong className="tabular-nums">{formatINR(hall.pricePerDay)}/day</strong></span>
                <span>Docs: <strong>{hall.documents.length} submitted</strong></span>
              </div>
            </div>
            <div className="flex flex-row md:flex-col gap-2 w-full md:w-auto">
              <Button size="sm" variant="secondary" onClick={() => openEditor(hall)}>
                Edit Info &amp; Pricing
              </Button>
              <Link
                to={isManager ? '/manager/calendar' : '/owner/calendar'}
                className="px-4 py-2 rounded bg-primary text-on-primary font-label text-label-md text-center hover:bg-on-primary-container"
              >
                Manage Calendar
              </Link>
              <Link
                to={`/halls/${hall.id}`}
                className="px-4 py-2 rounded border border-outline-variant text-primary font-label text-label-md text-center hover:bg-surface-container-low"
              >
                Public Preview
              </Link>
            </div>
          </Card>
        ))}
      </div>

      <Modal
        open={Boolean(editingHall)}
        onClose={() => setEditingHall(null)}
        title={editingHall ? `Edit ${editingHall.name}` : 'Edit Hall'}
      >
        <form onSubmit={handleSaveEdit} className="flex flex-col gap-gutter-md">
          <InputField
            label="Full-Day Tariff (₹)"
            type="number"
            value={editPrice}
            onChange={(e) => setEditPrice(e.target.value)}
            required
          />
          <InputField
            label="Seating Capacity"
            type="number"
            value={editCapacity}
            onChange={(e) => setEditCapacity(e.target.value)}
            required
          />
          <TextareaField
            label="Facilities (comma-separated)"
            value={editAmenities}
            onChange={(e) => setEditAmenities(e.target.value)}
          />
          {editSaved && (
            <div className="rounded bg-success-container text-on-success-container px-3 py-2 font-label text-label-md">
              Hall details updated!
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="tertiary" onClick={() => setEditingHall(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="secondary">
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>
    </PortalLayout>
  );
}
