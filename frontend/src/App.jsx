import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';

import { CustomerHome } from './pages/customer/CustomerHome';
import { SearchResults } from './pages/customer/SearchResults';
import { HallDetails } from './pages/customer/HallDetails';
import { BookingRequestForm } from './pages/customer/BookingRequestForm';
import { BookingConfirmation } from './pages/customer/BookingConfirmation';
import { MyBookingsDashboard } from './pages/customer/MyBookingsDashboard';
import { CustomerProfileReviews } from './pages/customer/CustomerProfileReviews';

import { HostRegistrationRoleSelection } from './pages/auth/HostRegistrationRoleSelection';
import { AdminLogin } from './pages/auth/AdminLogin';

import { OwnerDashboard } from './pages/owner/OwnerDashboard';
import { HallManagement } from './pages/owner/HallManagement';
import { HallRegistration } from './pages/owner/HallRegistration';
import { HostAvailabilityCalendar } from './pages/owner/HostAvailabilityCalendar';
import { BookingRequestsHistory } from './pages/owner/BookingRequestsHistory';
import { ManagerPermissionManagement } from './pages/owner/ManagerPermissionManagement';

import { AuthorisedManagerDashboard } from './pages/manager/AuthorisedManagerDashboard';

import { AdminDashboard } from './pages/admin/AdminDashboard';
import { HostVerificationQueue } from './pages/admin/HostVerificationQueue';
import { DocumentReviewHallApproval } from './pages/admin/DocumentReviewHallApproval';
import { BookingMonitoring } from './pages/admin/BookingMonitoring';
import { UserHallManagement } from './pages/admin/UserHallManagement';
import { VerificationHistory } from './pages/admin/VerificationHistory';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          {/* Customer & Public Discovery Routes */}
          <Route path="/" element={<CustomerHome />} />
          <Route path="/search" element={<SearchResults />} />
          <Route path="/halls/:id" element={<HallDetails />} />
          <Route path="/halls/:id/book" element={<BookingRequestForm />} />
          <Route path="/bookings/:ref/confirmation" element={<BookingConfirmation />} />
          <Route path="/my-bookings" element={<MyBookingsDashboard />} />
          <Route path="/profile" element={<CustomerProfileReviews />} />

          {/* Auth & Role Registration Routes */}
          <Route path="/register" element={<HostRegistrationRoleSelection />} />
          <Route path="/admin/login" element={<AdminLogin />} />

          {/* Hall Owner Portal Routes */}
          <Route path="/owner" element={<OwnerDashboard />} />
          <Route path="/owner/halls" element={<HallManagement mode="owner" />} />
          <Route path="/owner/halls/register" element={<HallRegistration />} />
          <Route path="/owner/calendar" element={<HostAvailabilityCalendar mode="owner" />} />
          <Route path="/owner/bookings" element={<BookingRequestsHistory mode="owner" />} />
          <Route path="/owner/managers" element={<ManagerPermissionManagement />} />

          {/* Authorised Hall Manager Portal Routes */}
          <Route path="/manager" element={<AuthorisedManagerDashboard />} />
          <Route path="/manager/halls" element={<HallManagement mode="manager" />} />
          <Route path="/manager/calendar" element={<HostAvailabilityCalendar mode="manager" />} />
          <Route path="/manager/bookings" element={<BookingRequestsHistory mode="manager" />} />

          {/* Administrator Governance Routes */}
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/hosts" element={<HostVerificationQueue />} />
          <Route path="/admin/documents" element={<DocumentReviewHallApproval />} />
          <Route path="/admin/bookings" element={<BookingMonitoring />} />
          <Route path="/admin/users-halls" element={<UserHallManagement />} />
          <Route path="/admin/history" element={<VerificationHistory />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
