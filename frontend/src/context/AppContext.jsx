import React, { createContext, useContext, useState } from 'react';
import {
  HALLS,
  INITIAL_BOOKINGS,
  INITIAL_MANAGERS,
  HOST_VERIFICATION_QUEUE,
  HALL_DOCUMENT_QUEUE,
  VERIFICATION_AUDIT_LOG,
  ROLES,
} from '../data/mockData';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [currentRole, setCurrentRole] = useState(ROLES[0]);
  const [halls, setHalls] = useState(HALLS);
  const [bookings, setBookings] = useState(INITIAL_BOOKINGS);
  const [managers, setManagers] = useState(INITIAL_MANAGERS);
  const [hostQueue, setHostQueue] = useState(HOST_VERIFICATION_QUEUE);
  const [docQueue, setDocQueue] = useState(HALL_DOCUMENT_QUEUE);
  const [auditLog, setAuditLog] = useState(VERIFICATION_AUDIT_LOG);

  const switchRole = (roleId) => {
    const found = ROLES.find((r) => r.id === roleId);
    if (found) setCurrentRole(found);
  };

  const addBooking = (newBooking) => {
    setBookings((prev) => [newBooking, ...prev]);
  };

  const updateBookingStatus = (ref, bookingStatus) => {
    setBookings((prev) =>
      prev.map((b) => (b.ref === ref ? { ...b, bookingStatus } : b))
    );
  };

  const toggleBlockedDate = (hallId, isoDate) => {
    setHalls((prev) =>
      prev.map((h) => {
        if (h.id !== hallId) return h;
        const exists = h.blockedDates.includes(isoDate);
        return {
          ...h,
          blockedDates: exists
            ? h.blockedDates.filter((d) => d !== isoDate)
            : [...h.blockedDates, isoDate],
        };
      })
    );
  };

  const addHall = (newHall) => {
    setHalls((prev) => [newHall, ...prev]);
  };

  const updateManagerPermission = (managerId, permKey, value) => {
    setManagers((prev) =>
      prev.map((m) =>
        m.id === managerId
          ? { ...m, permissions: { ...m.permissions, [permKey]: value } }
          : m
      )
    );
  };

  const updateManagerApproval = (managerId, ownerApprovalStatus) => {
    setManagers((prev) =>
      prev.map((m) =>
        m.id === managerId
          ? {
              ...m,
              ownerApprovalStatus,
              approvedOn: ownerApprovalStatus === 'Approved' ? '15 Dec 2026' : ownerApprovalStatus,
            }
          : m
      )
    );
  };

  const decideHostVerification = (id, decision, notes) => {
    const item = hostQueue.find((h) => h.id === id);
    setHostQueue((prev) => prev.map((h) => (h.id === id ? { ...h, status: decision } : h)));
    if (item) {
      setAuditLog((prev) => [
        {
          id: `AUD-${Math.floor(9050 + Math.random() * 900)}`,
          timestamp: '15 Dec 2026 · Just now',
          adminName: 'Meera Iyer',
          targetType: 'Host Identity',
          targetName: `${item.applicantName} (${item.role})`,
          decision,
          notes: notes || `Admin marked host verification as ${decision}.`,
        },
        ...prev,
      ]);
    }
  };

  const decideHallDocument = (id, decision, notes) => {
    const item = docQueue.find((d) => d.id === id);
    setDocQueue((prev) => prev.map((d) => (d.id === id ? { ...d, status: decision } : d)));
    if (item) {
      if (decision === 'Verified') {
        setHalls((prev) =>
          prev.map((h) => (h.id === item.hallId ? { ...h, status: 'Verified' } : h))
        );
      }
      setAuditLog((prev) => [
        {
          id: `AUD-${Math.floor(9050 + Math.random() * 900)}`,
          timestamp: '15 Dec 2026 · Just now',
          adminName: 'Meera Iyer',
          targetType: 'Hall Document',
          targetName: item.hallName,
          decision,
          notes: notes || `Admin marked hall documents as ${decision}.`,
        },
        ...prev,
      ]);
    }
  };

  return (
    <AppContext.Provider
      value={{
        currentRole,
        switchRole,
        halls,
        addHall,
        bookings,
        addBooking,
        updateBookingStatus,
        toggleBlockedDate,
        managers,
        updateManagerPermission,
        updateManagerApproval,
        hostQueue,
        decideHostVerification,
        docQueue,
        decideHallDocument,
        auditLog,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
