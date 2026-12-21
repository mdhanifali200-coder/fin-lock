/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { Menu, Plus, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './lib/firebase';
import {
  DeviceRecord,
  Language,
  LockEventRecord,
  NavView,
  PaymentRecord,
  ShopProfile,
} from './lib/types';
import {
  createDeviceWithEvent,
  CreateDeviceInput,
  deleteDeviceRecord,
  logReminderSent,
  recordInstallmentPayment,
  rotateDeviceRecoveryKey,
  saveShopProfile,
  updateDevicePolicies,
  updateDeviceStatus,
} from './lib/firestoreService';
import { seedSampleDevices } from './lib/demoSeed';
import { UI_TEXT } from './lib/i18n';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthScreen } from './components/AuthScreen';
import { Sidebar } from './components/Sidebar';
import { OverviewView } from './components/OverviewView';
import { DevicesView } from './components/DevicesView';
import { DeviceDrawer } from './components/DeviceDrawer';
import { EnrollView } from './components/EnrollView';
import { PaymentModal } from './components/PaymentModal';
import { PhoneSimulatorView } from './components/PhoneSimulatorView';
import { PaymentsView } from './components/PaymentsView';
import { AuditView } from './components/AuditView';
import { SettingsView } from './components/SettingsView';

const DEFAULT_PROFILE: Omit<ShopProfile, 'ownerId'> = {
  shopName: 'My Mobile Finance Shop',
  helplinePhone: '+880 1700-000000',
  bkashNumber: '01700-000000',
  nagadNumber: '01800-000000',
  defaultLockMessage:
    'Your mobile EMI installment is overdue. Please complete payment via bKash or Nagad and call our helpline to restore access.',
  currencySymbol: '৳',
  language: 'en',
  updatedAt: null,
};

function sortByTimestampDesc<T extends { createdAt?: { toMillis: () => number } | null; paidAt?: { toMillis: () => number } | null }>(
  list: T[],
  key: 'createdAt' | 'paidAt'
): T[] {
  return [...list].sort((a, b) => {
    const ta = a[key]?.toMillis?.() ?? Date.now();
    const tb = b[key]?.toMillis?.() ?? Date.now();
    return tb - ta;
  });
}

function LockFinApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<NavView>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [language, setLanguage] = useState<Language>('en');

  const [devices, setDevices] = useState<DeviceRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [events, setEvents] = useState<LockEventRecord[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const [profile, setProfile] = useState<ShopProfile>({
    ownerId: '',
    ...DEFAULT_PROFILE,
  });
  const [profileExists, setProfileExists] = useState(false);

  const [drawerDeviceId, setDrawerDeviceId] = useState<string | null>(null);
  const [paymentDevice, setPaymentDevice] = useState<DeviceRecord | null>(null);
  const [simulatorDeviceId, setSimulatorDeviceId] = useState<string | null>(null);

  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const notify = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3400);
  };

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (current) => {
      setUser(current);
      setAuthReady(true);
      if (!current) {
        setDevices([]);
        setPayments([]);
        setEvents([]);
        setDataLoading(false);
        setProfileExists(false);
        setProfile({ ownerId: '', ...DEFAULT_PROFILE });
      }
    });
    return unsub;
  }, []);

  const uid = user?.uid ?? null;

  // Load ShopProfile once on sign-in
  useEffect(() => {
    if (!authReady || !uid) return;
    let active = true;
    const path = `shopProfiles/${uid}`;
    getDoc(doc(db, 'shopProfiles', uid))
      .then((snap) => {
        if (!active) return;
        if (snap.exists()) {
          const data = snap.data() as ShopProfile;
          setProfile(data);
          setLanguage(data.language || 'en');
          setProfileExists(true);
        } else {
          setProfile({ ownerId: uid, ...DEFAULT_PROFILE });
          setProfileExists(false);
        }
      })
      .catch((error) => {
        handleFirestoreError(error, OperationType.GET, path);
      });
    return () => {
      active = false;
    };
  }, [authReady, uid]);

  // Live bounded listeners scoped to ownerId
  useEffect(() => {
    if (!authReady || !uid) return;
    setDataLoading(true);

    const devicesPath = 'devices';
    const paymentsPath = 'payments';
    const eventsPath = 'lockEvents';

    const unsubDevices = onSnapshot(
      query(collection(db, devicesPath), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<DeviceRecord, 'id'>),
        }));
        setDevices(sortByTimestampDesc(list, 'createdAt'));
        setDataLoading(false);
      },
      (error) => {
        setDataLoading(false);
        handleFirestoreError(error, OperationType.LIST, devicesPath);
      }
    );

    const unsubPayments = onSnapshot(
      query(collection(db, paymentsPath), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PaymentRecord, 'id'>),
        }));
        setPayments(sortByTimestampDesc(list, 'paidAt'));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, paymentsPath);
      }
    );

    const unsubEvents = onSnapshot(
      query(collection(db, eventsPath), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<LockEventRecord, 'id'>),
        }));
        setEvents(sortByTimestampDesc(list, 'createdAt'));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, eventsPath);
      }
    );

    return () => {
      unsubDevices();
      unsubPayments();
      unsubEvents();
    };
  }, [authReady, uid]);

  const activeDrawerDevice = useMemo(
    () => devices.find((d) => d.id === drawerDeviceId) || null,
    [devices, drawerDeviceId]
  );

  const lockedCount = useMemo(
    () => devices.filter((d) => d.status === 'locked').length,
    [devices]
  );

  const existingImeis = useMemo(() => devices.map((d) => d.imei1), [devices]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setAuthError(
        error instanceof Error
          ? error.message
          : 'Google sign-in was cancelled or blocked. Please try again.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleSeedDemo = async () => {
    if (!uid) return;
    setSeeding(true);
    try {
      await seedSampleDevices(uid, profile.shopName);
      notify('Loaded 5 sample smartphones with valid IMEIs.');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Failed to load sample data.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleEnrollDevice = async (input: CreateDeviceInput) => {
    const newId = await createDeviceWithEvent(input);
    notify(`Enrolled ${input.brand} ${input.model}.`);
    setActiveView('devices');
    setDrawerDeviceId(newId);
  };

  const handleQuickLockToggle = async (device: DeviceRecord) => {
    if (device.status === 'released') return;
    const isCurrentlyLocked = device.status === 'locked';
    await updateDeviceStatus({
      device,
      nextStatus: isCurrentlyLocked ? 'active' : 'locked',
      lockReason: isCurrentlyLocked ? '' : 'Manual lock by merchant',
      eventNote: isCurrentlyLocked
        ? `Unlocked ${device.brand} ${device.model} for ${device.customerName}.`
        : `Locked ${device.brand} ${device.model} for ${device.customerName}.`,
    });
    notify(
      isCurrentlyLocked
        ? `${device.customerName}'s device unlocked.`
        : `${device.customerName}'s device locked.`
    );
  };

  const handleLockChange = async (
    device: DeviceRecord,
    nextStatus: DeviceRecord['status'],
    lockReason: string,
    lockMessage: string
  ) => {
    await updateDeviceStatus({
      device,
      nextStatus,
      lockReason,
      lockMessage,
      eventNote:
        nextStatus === 'released'
          ? `Loan permanently released for ${device.customerName}.`
          : `Status changed to ${nextStatus}${lockReason ? ` — ${lockReason}` : ''}.`,
    });
    notify(`Updated status to ${nextStatus.replace('_', ' ')}.`);
  };

  const handleSendReminder = async (device: DeviceRecord, note: string) => {
    await logReminderSent(device, note);
    notify(`Reminder logged for ${device.customerName}.`);
  };

  const handleRotateKey = async (device: DeviceRecord) => {
    await rotateDeviceRecoveryKey(device);
    notify('New offline recovery key generated.');
  };

  const handleUpdatePolicies = async (
    device: DeviceRecord,
    policies: {
      factoryResetBlocked: boolean;
      usbDebugBlocked: boolean;
      simSwapAlert: boolean;
      uninstallProtected: boolean;
      simSerial: string;
    }
  ) => {
    await updateDevicePolicies(device, policies);
    notify('Device protection policies updated.');
  };

  const handleDeleteDevice = async (device: DeviceRecord) => {
    await deleteDeviceRecord(device);
    setDrawerDeviceId(null);
    notify('Device record removed.');
  };

  const handlePreviewDevice = (device: DeviceRecord) => {
    setDrawerDeviceId(null);
    setSimulatorDeviceId(device.id);
    setActiveView('simulator');
  };

  const handleSaveSettings = async (data: {
    shopName: string;
    helplinePhone: string;
    bkashNumber: string;
    nagadNumber: string;
    defaultLockMessage: string;
    currencySymbol: string;
    language: Language;
  }) => {
    if (!uid) return;
    const saved = await saveShopProfile(uid, profileExists, data);
    if (saved) {
      setProfile(saved);
      setProfileExists(true);
      setLanguage(saved.language);
    }
    notify('Shop settings saved.');
  };

  const handleToggleLanguage = (lang: Language) => {
    setLanguage(lang);
    setProfile((prev) => ({ ...prev, language: lang }));
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-sm font-medium text-slate-500">Loading LockFin...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        onSignIn={handleSignIn}
        signingIn={signingIn}
        error={authError}
      />
    );
  }

  const t = UI_TEXT[language];
  const viewTitles: Record<NavView, string> = {
    overview: t.overviewTitle,
    devices: t.devicesTitle,
    enroll: t.enrollTitle,
    simulator: t.simulatorTitle,
    payments: t.paymentsTitle,
    audit: t.auditTitle,
    settings: t.settingsTitle,
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar
        activeView={activeView}
        onNavigate={setActiveView}
        language={language}
        onToggleLanguage={handleToggleLanguage}
        userEmail={user.email || ''}
        shopName={profile.shopName}
        lockedCount={lockedCount}
        onSignOut={handleSignOut}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Contextual Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-lg font-semibold text-slate-900 truncate">
              {viewTitles[activeView]}
            </h1>
          </div>

          {activeView !== 'enroll' && (
            <button
              type="button"
              onClick={() => setActiveView('enroll')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.enrollAction}</span>
            </button>
          )}
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-8 max-w-[1280px] w-full mx-auto">
          {activeView === 'overview' && (
            <OverviewView
              devices={devices}
              events={events}
              loading={dataLoading}
              seeding={seeding}
              currencySymbol={profile.currencySymbol}
              language={language}
              onNavigate={setActiveView}
              onSeedDemo={handleSeedDemo}
              onQuickLockToggle={handleQuickLockToggle}
              onOpenPayment={(d) => setPaymentDevice(d)}
              onPreviewDevice={handlePreviewDevice}
            />
          )}

          {activeView === 'devices' && (
            <DevicesView
              devices={devices}
              currencySymbol={profile.currencySymbol}
              language={language}
              onSelectDevice={(d) => setDrawerDeviceId(d.id)}
              onQuickLockToggle={handleQuickLockToggle}
              onOpenPayment={(d) => setPaymentDevice(d)}
              onPreviewDevice={handlePreviewDevice}
              onGoEnroll={() => setActiveView('enroll')}
            />
          )}

          {activeView === 'enroll' && (
            <EnrollView
              ownerId={user.uid}
              profile={profile}
              existingImeis={existingImeis}
              onEnroll={handleEnrollDevice}
            />
          )}

          {activeView === 'simulator' && (
            <PhoneSimulatorView
              devices={devices}
              selectedDeviceId={simulatorDeviceId}
              onSelectDeviceId={setSimulatorDeviceId}
              profile={profile}
              language={language}
              onLockChange={handleLockChange}
            />
          )}

          {activeView === 'payments' && (
            <PaymentsView
              payments={payments}
              devices={devices}
              currencySymbol={profile.currencySymbol}
              onRecordPaymentFor={(d) => setPaymentDevice(d)}
            />
          )}

          {activeView === 'audit' && (
            <AuditView events={events} language={language} />
          )}

          {activeView === 'settings' && (
            <SettingsView profile={profile} onSave={handleSaveSettings} />
          )}
        </main>
      </div>

      {/* Overlays */}
      <DeviceDrawer
        device={activeDrawerDevice}
        profile={profile}
        language={language}
        onClose={() => setDrawerDeviceId(null)}
        onLockChange={handleLockChange}
        onSendReminder={handleSendReminder}
        onUpdatePolicies={handleUpdatePolicies}
        onRotateKey={handleRotateKey}
        onOpenPayment={(d) => setPaymentDevice(d)}
        onPreviewDevice={handlePreviewDevice}
        onDeleteDevice={handleDeleteDevice}
      />

      <PaymentModal
        device={paymentDevice}
        currencySymbol={profile.currencySymbol}
        onClose={() => setPaymentDevice(null)}
        onSubmit={async (params) => {
          await recordInstallmentPayment(params);
          notify(`Payment of ${profile.currencySymbol}${params.amount} recorded.`);
        }}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-lg shadow-lg border text-xs font-medium ${
            toast.type === 'success'
              ? 'bg-slate-900 border-slate-800 text-white'
              : 'bg-red-700 border-red-800 text-white'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-white shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LockFinApp />
    </ErrorBoundary>
  );
}
