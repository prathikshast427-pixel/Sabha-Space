export const API_BASE_URL = (import.meta.env?.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');

async function parseErrorMessage(res, fallback) {
  try {
    const err = await res.json();
    if (Array.isArray(err?.details) && err.details.length > 0) {
      const first = err.details[0];
      const field = Array.isArray(first.loc) ? first.loc.slice(1).join('.') : '';
      return field ? `${field}: ${first.msg}` : first.msg || err.message || fallback;
    }
    return err?.message || err?.detail || fallback;
  } catch {
    return fallback;
  }
}

async function apiJson(path, { method = 'GET', body, token, fallbackError = 'Request failed' } = {}) {
  const headers = {
    ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, fallbackError));
  }
  return res.json();
}

export function formatStatusLabel(raw) {
  const map = {
    pending: 'Pending',
    approved: 'Verified',
    verified: 'Verified',
    confirmed: 'Confirmed',
    rejected: 'Rejected',
    cancelled: 'Cancelled',
    completed: 'Completed',
    additional_info_required: 'Additional Info Required',
    paid_demo: 'Paid (Mock Demo)',
    authorized_hold: 'Authorized (Hold)',
    failed: 'Failed',
    revoked: 'Revoked',
  };
  return map[String(raw || '').toLowerCase()] || raw || 'Pending';
}

export function mapBackendBookingToUi(b) {
  const slotLabels = {
    full_day: 'Full Day (07:00 AM – 11:00 PM)',
    morning_half: 'Morning Half-Day (08:00 AM – 03:00 PM)',
    evening_half: 'Evening Half-Day (04:00 PM – 11:00 PM)',
  };
  return {
    id: b.id,
    ref: b.booking_ref,
    hallId: String(b.hall_id),
    hallName: b.hall_name || `Hall #${b.hall_id}`,
    city: '',
    customerName: b.customer_name || `Customer #${b.customer_id}`,
    customerPhone: '',
    eventType: b.event_type,
    eventDate: b.event_date,
    eventDateDisplay: b.event_date,
    slot: slotLabels[b.slot_type] || b.slot_type,
    guests: b.guest_count,
    baseAmount: b.base_amount,
    addonsAmount: b.addons_amount,
    gstAmount: b.gst_amount,
    totalAmount: b.total_amount,
    paymentStatus: formatStatusLabel(b.payment_status || 'pending'),
    bookingStatus: formatStatusLabel(b.status),
  };
}

export function isBengaluruKarnatakaHall(hall) {
  const city = String(hall?.city || '').trim().toLowerCase();
  const state = String(hall?.state || '').trim().toLowerCase();
  const isBengaluru = city === 'bengaluru' || city === 'bangalore';
  const isKarnataka = state === 'karnataka';
  return isBengaluru && isKarnataka;
}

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
    status: formatStatusLabel(h.verification_status),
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

// --- Authentication & Role APIs ---

export function registerAccount(role, payload) {
  const endpointMap = {
    customer: '/api/v1/auth/register/customer',
    owner: '/api/v1/auth/register/owner',
    manager: '/api/v1/auth/register/manager',
  };
  const path = endpointMap[role] || endpointMap.customer;
  return apiJson(path, { method: 'POST', body: payload, fallbackError: 'Registration failed' });
}

export function loginAccount(email, password) {
  return apiJson('/api/v1/auth/login', {
    method: 'POST',
    body: { email, password },
    fallbackError: 'Invalid email or password',
  });
}

export function logoutAccount(token) {
  return apiJson('/api/v1/auth/logout', {
    method: 'POST',
    token,
    fallbackError: 'Logout failed',
  });
}

export function fetchCurrentUser(token) {
  return apiJson('/api/v1/auth/me', { token, fallbackError: 'Session expired' });
}

// --- Host Hall Management & Private Document Uploads ---

export function fetchMyHalls(token) {
  return apiJson('/api/v1/halls/my', { token, fallbackError: 'Failed to load your halls' });
}

export function createOwnerHall(payload, token) {
  return apiJson('/api/v1/halls', {
    method: 'POST',
    body: payload,
    token,
    fallbackError: 'Failed to register hall',
  });
}

export function updateHostHall(hallId, payload, token) {
  return apiJson(`/api/v1/halls/${hallId}`, {
    method: 'PUT',
    body: payload,
    token,
    fallbackError: 'Failed to update hall details',
  });
}

export async function uploadHallVerificationDocument(hallId, documentType, file, token) {
  const formData = new FormData();
  formData.append('document_type', documentType);
  formData.append('file', file);
  const res = await fetch(`${API_BASE_URL}/api/v1/owner/halls/${hallId}/documents`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Document upload failed'));
  }
  return res.json();
}

export async function uploadHostIdentityDocument(role, documentType, file, token) {
  const path = role === 'manager' ? '/api/v1/manager/verification-documents' : '/api/v1/owner/verification-documents';
  const formData = new FormData();
  formData.append('document_type', documentType);
  formData.append('file', file);
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Verification document upload failed'));
  }
  return res.json();
}

// --- Host Availability & Blocked Dates ---

export function fetchHostHallAvailability(hallId, token) {
  return apiJson(`/api/v1/halls/${hallId}/availability`, {
    token,
    fallbackError: 'Failed to load hall availability',
  });
}

export function blockHallDate(hallId, blockedDate, reason, token) {
  return apiJson(`/api/v1/halls/${hallId}/blocked-dates`, {
    method: 'POST',
    body: { blocked_date: blockedDate, reason: reason || 'Blocked by host' },
    token,
    fallbackError: 'Failed to block date',
  });
}

export function unblockHallDate(hallId, isoDate, token) {
  return apiJson(`/api/v1/halls/${hallId}/blocked-dates/${isoDate}`, {
    method: 'DELETE',
    token,
    fallbackError: 'Failed to unblock date',
  });
}

// --- Booking Details & Host Completion ---

export function fetchBookingByRef(bookingRef, token) {
  return apiJson(`/api/v1/bookings/${bookingRef}`, { token, fallbackError: 'Booking not found' });
}

export function completeBookingRequest(bookingRef, token) {
  return apiJson(`/api/v1/bookings/${bookingRef}/complete`, {
    method: 'POST',
    token,
    fallbackError: 'Failed to mark booking completed',
  });
}

// --- Admin Verification & Governance APIs ---

export function fetchPendingVerifications(token) {
  return apiJson('/api/v1/admin/verifications/pending', {
    token,
    fallbackError: 'Failed to fetch verification queue',
  });
}

export function fetchVerificationHistory(token) {
  return apiJson('/api/v1/admin/verifications/history', {
    token,
    fallbackError: 'Failed to fetch verification history',
  });
}

export function decideVerification(recordId, decision, adminNotes, token) {
  return apiJson(`/api/v1/admin/verifications/${recordId}/decision`, {
    method: 'POST',
    body: { decision, admin_notes: adminNotes },
    token,
    fallbackError: 'Failed to submit verification decision',
  });
}

export async function downloadVerificationDocument(recordId, fallbackFilename, token) {
  const res = await fetch(`${API_BASE_URL}/api/v1/admin/verifications/${recordId}/download`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to download verification document'));
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fallbackFilename || `verification-${recordId}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function fetchAdminHalls(token) {
  return apiJson('/api/v1/admin/halls', { token, fallbackError: 'Failed to fetch admin halls' });
}

export function fetchAdminUsers(token) {
  return apiJson('/api/v1/admin/users', { token, fallbackError: 'Failed to fetch admin users' });
}
