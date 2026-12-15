import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PortalLayout, OWNER_NAV_ITEMS, MANAGER_NAV_ITEMS } from '../../components/layout/PortalLayout';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { InputField, TextareaField } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { useApp } from '../../context/AppContext';
import { formatINR, HALL_IMAGES } from '../../data/mockData';
import { fetchMyHalls, mapBackendHallToUi, updateHostHall } from '../../api/client';

export function HallManagement({ mode = 'owner' }) {
  const { authToken, authUser, halls } = useApp();
  const isManager = mode === 'manager';
  const [liveHalls, setLiveHalls] = useState(null);
  const [editingHall, setEditingHall] = useState(null);
  const [editPrice, setEditPrice] = useState('');
  const [editCapacity, setEditCapacity] = useState('');
  const [editAmenities, setEditAmenities] = useState('');
  const [editSaved, setEditSaved] = useState(false);
  const [editError, setEditError] = useState('');

  const loadHalls = () => {
    if (!authToken || (authUser && !['owner', 'manager'].includes(authUser.role))) return;
    fetchMyHalls(authToken)
      .then((rows) => setLiveHalls(rows.map(mapBackendHallToUi)))
      .catch(() => {});
  };

  useEffect(() => {
    loadHalls();
  }, [authToken, authUser]);

  // Managers only see halls explicitly assigned to them
  const fallbackHalls = isManager
    ? halls.filter((h) => h.managerIds.includes('mgr-1'))
    : halls.filter((h) => h.ownerId === 'owner-1');
  const visibleHalls = liveHalls !== null ? liveHalls : fallbackHalls;

  const openEditor = (hall) => {
    setEditingHall(hall);
    setEditPrice(String(hall.pricePerDay));
    setEditCapacity(String(hall.capacity));
    setEditAmenities((hall.amenities || []).join(', '));
    setEditSaved(false);
    setEditError('');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingHall) return;
    setEditError('');

    const parsedAmenities = editAmenities
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (liveHalls !== null && authToken) {
      try {
        await updateHostHall(
          editingHall.id,
          {
            price_per_day: Number(editPrice) || editingHall.pricePerDay,
            capacity: Number(editCapacity) || editingHall.capacity,
            amenities: parsedAmenities,
          },
          authToken
        );
        setEditSaved(true);
        loadHalls();
        setTimeout(() => setEditingHall(null), 600);
      } catch (err) {
        setEditError(err.message || 'Failed to update hall details.');
      }
      return;
    }

    editingHall.pricePerDay = Number(editPrice) || editingHall.pricePerDay;
    editingHall.capacity = Number(editCapacity) || editingHall.capacity;
    editingHall.amenities = parsedAmenities;
    setEditSaved(true);
    setTimeout(() => setEditingHall(null), 600);
  };

  return (
    <PortalLayout
      portalTitle={isManager ? 'Authorised Manager Portal' : 'Owner Portal'}
      portalSubtitle={
        authUser
          ? `${authUser.full_name} · ${isManager ? 'Assigned Halls Only' : 'Verified Owner'}`
          : isManager
          ? 'Karthik Nair · Assigned Halls Only'
          : 'Raghavendra Rao · Verified Owner'
      }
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
        {visibleHalls.length === 0 && (
          <Card className="text-center py-gutter-xl">
            <p className="font-body text-body-md text-on-surface-variant">
              {isManager ? 'No halls have been assigned to your account yet.' : 'You have not registered any halls yet.'}
            </p>
          </Card>
        )}
        {visibleHalls.map((hall) => (
          <Card key={hall.id} className="flex flex-col md:flex-row gap-gutter-lg items-start">
            <img
              src={hall.image || HALL_IMAGES.banquet}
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
                <span>Bookable: <strong>{hall.isPubliclyBookable ? 'Public' : 'Pending Approval'}</strong></span>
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
          {editError && (
            <div className="rounded bg-error-container text-on-error-container px-3 py-2 font-label text-label-md">
              {editError}
            </div>
          )}
          {editSaved && (
            <div className="rounded bg-success-container text-on-success-container px-3 py-2 font-label text-label-md">
              Hall details updated!
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="tertiary" onClick={() => setEditingHall(null)}>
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
