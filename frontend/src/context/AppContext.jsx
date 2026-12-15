import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  HALLS,
  INITIAL_BOOKINGS,
  INITIAL_MANAGERS,
  HOST_VERIFICATION_QUEUE,
  HALL_DOCUMENT_QUEUE,
  VERIFICATION_AUDIT_LOG,
  ROLES,
} from '../data/mockData';
import { fetchCurrentUser, loginAccount, logoutAccount, registerAccount } from '../api/client';

const TOKEN_STORAGE_KEY = 'sabhaspace_token';
const USER_STORAGE_KEY = 'sabhaspace_user';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [authToken, setAuthToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || '');
  const [authUser, setAuthUser] = useState(() => {
    try {
      const raw = localStorage.getItem(USER_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [currentRole, setCurrentRole] = useState(() => {
    try {
      const raw = localStorage.getItem(USER_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return (parsed && ROLES.find((r) => r.id === parsed.role)) || ROLES[0];
    } catch {
      return ROLES[0];
    }
  });
  const [halls, setHalls] = useState(HALLS);
  const [bookings, setBookings] = useState(INITIAL_BOOKINGS);
  const [managers, setManagers] = useState(INITIAL_MANAGERS);
  const [hostQueue, setHostQueue] = useState(HOST_VERIFICATION_QUEUE);
  const [docQueue, setDocQueue] = useState(HALL_DOCUMENT_QUEUE);
  const [auditLog, setAuditLog] = useState(VERIFICATION_AUDIT_LOG);

  const persistSession = (token, user) => {
    setAuthToken(token || '');
    setAuthUser(user || null);
    if (token && user) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      const matchedRole = ROLES.find((r) => r.id === user.role);
      if (matchedRole) setCurrentRole(matchedRole);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  };

  useEffect(() => {
    if (!authToken) return;
    fetchCurrentUser(authToken)
      .then((user) => {
        setAuthUser(user);
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
        const matchedRole = ROLES.find((r) => r.id === user.role);
        if (matchedRole) setCurrentRole(matchedRole);
      })
      .catch(() => {
        persistSession('', null);
      });
  }, []);

  const loginWithCredentials = async (email, password) => {
    const data = await loginAccount(email, password);
    persistSession(data.access_token, data.user);
    return data;
  };

  const registerAndLogin = async (role, payload) => {
    const created = await registerAccount(role, payload);
    const loginData = await loginAccount(payload.email, payload.password);
    persistSession(loginData.access_token, loginData.user);
    return { user: created, ...loginData };
  };

  const logout = async () => {
    if (authToken) {
      try {
        await logoutAccount(authToken);
      } catch {
        // Clear local session even if token already expired
      }
    }
    persistSession('', null);
    setCurrentRole(ROLES[0]);
  };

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
        authToken,
        authUser,
        loginWithCredentials,
        registerAndLogin,
        logout,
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
