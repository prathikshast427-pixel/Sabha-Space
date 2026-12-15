export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8001').replace(/\/+$/, '');

export function mapBackendHallToUi(h) {
  const categoryLabels = {
    mandapam: 'Kalyana Mandapam',
    banquet: 'Banquet Hall',
    courtyard: 'Heritage & Convention',
  };
  const gallery =
    h.photos && h.photos.length > 0
      ? h.photos.map((p) => (p.url.startsWith('/') ? `${API_BASE_URL}${p.url}` : p.url))
      : h.image_url
      ? [h.image_url.startsWith('/') ? `${API_BASE_URL}${h.image_url}` : h.image_url]
      : [];

  return {
    id: String(h.id),
    name: h.name,
    category: h.category,
    categoryLabel: categoryLabels[h.category] || h.category,
    locality: h.locality,
    city: h.city,
    state: h.state,
    pincode: h.pincode,
    address: h.address,
    capacity: h.capacity,
    diningCapacity: h.dining_capacity || 0,
    parkingCount: h.parking_count || 0,
    pricePerDay: h.price_per_day,
    halfDayPrice: h.half_day_price || Math.round(h.price_per_day * 0.6),
    securityDeposit: h.security_deposit || 0,
    rating: 4.9,
    reviewsCount: 48,
    status: h.verification_status === 'approved' || h.verification_status === 'verified' ? 'Verified' : h.verification_status,
    isPubliclyBookable: h.is_publicly_bookable,
    ownerId: String(h.owner_id),
    ownerName: h.owner_name || 'Verified Host',
    managerIds: [],
    image: gallery[0] || '',
    gallery,
    highlights: `${h.capacity} guests · ${(h.amenities || []).slice(0, 3).join(' · ')}`,
    amenities: h.amenities || [],
    description: h.description || '',
    blockedDates: [],
    bookedDates: [],
    documents: [],
  };
}

export async function fetchPublicHalls(filters = {}) {
  const params = new URLSearchParams();
  if (filters.location) params.set('location', filters.location);
  if (filters.category && filters.category !== 'all') params.set('category', filters.category);
  if (filters.minCapacity && Number(filters.minCapacity) > 0) params.set('min_capacity', filters.minCapacity);
  if (filters.maxPrice) params.set('max_price', filters.maxPrice);
  if (filters.facilities && filters.facilities.length > 0) {
    params.set('facilities', filters.facilities.join(','));
  }
  if (filters.sort) params.set('sort', filters.sort);

  const res = await fetch(`${API_BASE_URL}/api/v1/public/halls?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch halls');
  const data = await res.json();
  return data.map(mapBackendHallToUi);
}

export async function fetchPublicHallDetail(hallId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/public/halls/${hallId}`);
  if (!res.ok) throw new Error('Hall not found');
  const data = await res.json();
  return mapBackendHallToUi(data);
}

export async function fetchHallAvailability(hallId) {
  const res = await fetch(`${API_BASE_URL}/api/v1/public/halls/${hallId}/availability`);
  if (!res.ok) throw new Error('Availability fetch failed');
  return res.json();
}

export async function createBookingRequest(payload, token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/bookings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || err.detail || 'Booking request failed');
  }
  return res.json();
}

export async function fetchMyBookings(token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/bookings/my`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Failed to fetch customer bookings');
  return res.json();
}

export async function fetchHostBookings(token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/host/bookings`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Failed to fetch host bookings');
  return res.json();
}

export async function decideBookingRequest(bookingRef, decision, token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/bookings/${bookingRef}/decision`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ decision }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || err.detail || 'Decision failed');
  }
  return res.json();
}

export async function cancelBookingRequest(bookingRef, token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/bookings/${bookingRef}/cancel`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Cancel failed');
  return res.json();
}

export async function simulateMockPayment(payload, token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/payments/mock/simulate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Mock payment simulation failed');
  return res.json();
}

export async function fetchDemoReceipt(bookingRef, token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/payments/booking/${bookingRef}/receipt`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Receipt fetch failed');
  return res.json();
}

export async function fetchCustomerDashboard(token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/customer/dashboard`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Customer dashboard fetch failed');
  return res.json();
}

export async function fetchOwnerDashboard(token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/owner/dashboard`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Owner dashboard fetch failed');
  return res.json();
}

export async function fetchManagerDashboard(token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/manager/dashboard`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Manager dashboard fetch failed');
  return res.json();
}

export async function fetchAdminDashboard(token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/admin/dashboard`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Admin dashboard fetch failed');
  return res.json();
}

export async function createReview(payload, token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/reviews`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Review submission failed');
  return res.json();
}
