import React, { useState, useEffect } from 'react';
import {
  Lock,
  Unlock,
  Phone,
  ShieldCheck,
  Clock,
  KeyRound,
  AlertTriangle,
  Wifi,
  BatteryFull,
  CheckCircle2,
  Signal,
} from 'lucide-react';
import { DeviceRecord, Language, ShopProfile } from '../lib/types';
import { formatCurrency, formatImei } from '../lib/validation';
import { StatusLabel } from './StatusLabel';

interface PhoneSimulatorViewProps {
  devices: DeviceRecord[];
  selectedDeviceId: string | null;
  onSelectDeviceId: (id: string) => void;
  profile: ShopProfile;
  language: Language;
  onLockChange: (
    device: DeviceRecord,
    status: DeviceRecord['status'],
    reason: string,
    message: string
  ) => Promise<void>;
}

export const PhoneSimulatorView: React.FC<PhoneSimulatorViewProps> = ({
  devices,
  selectedDeviceId,
  onSelectDeviceId,
  profile,
  language,
  onLockChange,
}) => {
  const device =
    devices.find((d) => d.id === selectedDeviceId) || devices[0] || null;

  const [recoveryInput, setRecoveryInput] = useState('');
  const [unlockFeedback, setUnlockFeedback] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);
  const [simSwapSimulated, setSimSwapSimulated] = useState(false);
  const [showEmergencyCall, setShowEmergencyCall] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setRecoveryInput('');
    setUnlockFeedback(null);
    setSimSwapSimulated(false);
    setShowEmergencyCall(false);
  }, [device?.id]);

  if (!device) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
        <p className="text-sm font-medium text-slate-900">
          No devices available to preview
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Enroll a handset or load sample data from Overview to simulate the customer lock screen.
        </p>
      </div>
    );
  }

  const effectiveLocked = device.status === 'locked' || simSwapSimulated;

  const handleRecoveryUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockFeedback(null);
    const cleaned = recoveryInput.trim().toUpperCase();
    if (cleaned !== device.recoveryKey) {
      setUnlockFeedback({
        type: 'error',
        text: 'Invalid recovery key. Please contact the shop helpline.',
      });
      return;
    }

    setSimSwapSimulated(false);
    if (device.status === 'locked') {
      setBusy(true);
      try {
        await onLockChange(
          device,
          'active',
          '',
          'Unlocked offline using verified recovery key.'
        );
        setUnlockFeedback({
          type: 'success',
          text: 'Recovery key verified. Handset unlocked.',
        });
        setRecoveryInput('');
      } finally {
        setBusy(false);
      }
    } else {
      setUnlockFeedback({
        type: 'success',
        text: 'Recovery key verified. SIM swap lock cleared.',
      });
      setRecoveryInput('');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Control Console */}
      <div className="lg:col-span-5 space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Select Enrolled Handset
          </h2>
          <select
            value={device.id}
            onChange={(e) => onSelectDeviceId(e.target.value)}
            className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {devices.map((d) => (
              <option key={d.id} value={d.id}>
                {d.customerName} — {d.brand} {d.model} ({d.imei1.slice(-4)})
              </option>
            ))}
          </select>

          <div className="pt-2 border-t border-slate-100 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">IMEI 1</span>
              <span className="font-mono tabular-nums text-slate-900">
                {formatImei(device.imei1)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Current State</span>
              <StatusLabel status={device.status} language={language} />
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Due Balance</span>
              <span className="font-mono font-semibold tabular-nums text-slate-900">
                {formatCurrency(device.remainingBalance, profile.currencySymbol)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Offline Key</span>
              <code className="font-mono text-slate-800 tabular-nums">
                {device.recoveryKey}
              </code>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Live Lock & Security Test
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Trigger real Firestore lock state changes to see exactly how the customer phone responds, or test the offline BitLocker-style recovery key directly on the phone screen.
          </p>

          {device.status !== 'released' ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setSimSwapSimulated(false);
                  onLockChange(
                    device,
                    'locked',
                    'Overdue EMI payment',
                    device.lockMessage || profile.defaultLockMessage
                  );
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-lg cursor-pointer disabled:opacity-60"
              >
                <Lock className="w-3.5 h-3.5" />
                Lock Phone
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setSimSwapSimulated(false);
                  onLockChange(device, 'active', '', device.lockMessage);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer disabled:opacity-60"
              >
                <Unlock className="w-3.5 h-3.5" />
                Unlock Phone
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setSimSwapSimulated(false);
                  onLockChange(
                    device,
                    'grace',
                    'Upcoming EMI due date',
                    device.lockMessage || profile.defaultLockMessage
                  );
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-lg cursor-pointer disabled:opacity-60"
              >
                <Clock className="w-3.5 h-3.5" />
                Grace Warning
              </button>
              <button
                type="button"
                onClick={() => setSimSwapSimulated((v) => !v)}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
                  simSwapSimulated
                    ? 'border-red-600 bg-red-50 text-red-800'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                {simSwapSimulated ? 'Clear SIM Alert' : 'Simulate SIM Swap'}
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
              This device is permanently released and cannot be re-locked.
            </p>
          )}
        </div>
      </div>

      {/* Right: Realistic Smartphone Bezel Preview */}
      <div className="lg:col-span-7 flex justify-center">
        <div className="w-[330px] sm:w-[352px] rounded-[42px] bg-slate-900 p-3 shadow-2xl border border-slate-700">
          <div className="rounded-[32px] overflow-hidden bg-slate-950 text-white min-h-[640px] flex flex-col relative">
            {/* Phone Status Bar */}
            <div className="h-9 px-6 flex items-center justify-between text-[11px] font-mono text-slate-200 shrink-0">
              <span>09:41</span>
              <div className="w-20 h-4 bg-black rounded-full" aria-hidden="true" />
              <div className="flex items-center gap-1.5">
                <Signal className="w-3 h-3" />
                <Wifi className="w-3 h-3" />
                <BatteryFull className="w-3.5 h-3.5" />
              </div>
            </div>

            {/* Locked Screen */}
            {effectiveLocked ? (
              <div className="flex-1 px-6 pt-5 pb-7 flex flex-col justify-between bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950">
                <div className="text-center space-y-3">
                  <div className="mx-auto w-14 h-14 rounded-2xl bg-red-600/20 border border-red-500/40 flex items-center justify-center text-red-400">
                    <Lock className="w-7 h-7" />
                  </div>
                  <div>
                    <p className="font-display text-lg font-bold tracking-tight text-white">
                      {simSwapSimulated ? 'Unauthorized SIM Detected' : 'Device Locked'}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Managed by {profile.shopName}
                    </p>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed bg-white/5 border border-white/10 rounded-xl p-3.5 text-left">
                    {simSwapSimulated
                      ? 'The original bound SIM card was removed. Re-insert the registered SIM or enter your offline recovery key to unlock.'
                      : device.lockMessage || profile.defaultLockMessage}
                  </p>
                </div>

                {/* Amount & Payment Details */}
                <div className="space-y-3 my-4">
                  <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Due Installment</span>
                      <span className="font-mono font-semibold text-white tabular-nums">
                        {formatCurrency(
                          Math.min(device.installmentAmount, device.remainingBalance),
                          profile.currencySymbol
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Total Balance</span>
                      <span className="font-mono text-slate-200 tabular-nums">
                        {formatCurrency(device.remainingBalance, profile.currencySymbol)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">IMEI</span>
                      <span className="font-mono text-slate-300 tabular-nums">
                        {device.imei1}
                      </span>
                    </div>
                    {(profile.bkashNumber || profile.nagadNumber) && (
                      <div className="pt-2 border-t border-white/10 space-y-1">
                        {profile.bkashNumber && (
                          <div className="flex justify-between">
                            <span className="text-slate-400">bKash</span>
                            <span className="font-mono text-slate-200">
                              {profile.bkashNumber}
                            </span>
                          </div>
                        )}
                        {profile.nagadNumber && (
                          <div className="flex justify-between">
                            <span className="text-slate-400">Nagad</span>
                            <span className="font-mono text-slate-200">
                              {profile.nagadNumber}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Offline Recovery Key Form */}
                  <form onSubmit={handleRecoveryUnlock} className="space-y-2">
                    <label className="flex items-center gap-1.5 text-[11px] text-slate-400">
                      <KeyRound className="w-3 h-3" />
                      Offline Unlock Recovery Key
                    </label>
                    <input
                      type="text"
                      value={recoveryInput}
                      onChange={(e) => setRecoveryInput(e.target.value.toUpperCase())}
                      placeholder="XXXX-XXXX-XXXX-XXXX"
                      className="w-full px-3 py-2 text-xs font-mono text-center tracking-wider bg-slate-900 border border-slate-700 rounded-lg text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 rounded-lg text-white transition-colors cursor-pointer"
                    >
                      Verify & Unlock Offline
                    </button>
                    {unlockFeedback && (
                      <p
                        className={`text-[11px] text-center ${
                          unlockFeedback.type === 'error'
                            ? 'text-red-400'
                            : 'text-emerald-400'
                        }`}
                      >
                        {unlockFeedback.text}
                      </p>
                    )}
                  </form>
                </div>

                {/* Emergency / Helpline Action */}
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setShowEmergencyCall((v) => !v)}
                    className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-medium flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Call Helpline: {profile.helplinePhone}
                  </button>
                  {showEmergencyCall && (
                    <p className="text-[11px] text-center text-emerald-400">
                      Emergency & merchant helpline dialing enabled during lock.
                    </p>
                  )}
                </div>
              </div>
            ) : device.status === 'grace' ? (
              /* Grace Warning Home Screen */
              <div className="flex-1 px-6 py-6 flex flex-col justify-between bg-gradient-to-b from-slate-100 to-slate-200 text-slate-900">
                <div>
                  <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 space-y-2 shadow-sm">
                    <div className="flex items-center gap-2 text-amber-800">
                      <Clock className="w-4 h-4 shrink-0" />
                      <p className="text-xs font-semibold">Payment Due Soon</p>
                    </div>
                    <p className="text-xs text-amber-900 leading-relaxed">
                      Installment of{' '}
                      <span className="font-mono font-semibold">
                        {formatCurrency(
                          Math.min(device.installmentAmount, device.remainingBalance),
                          profile.currencySymbol
                        )}
                      </span>{' '}
                      is due on {device.nextDueDate}. Settle soon to avoid automatic lock.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-3 my-auto py-8 opacity-75">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div
                      key={i}
                      className="aspect-square rounded-2xl bg-slate-300/90 border border-slate-400/20"
                    />
                  ))}
                </div>
                <p className="text-[11px] text-center text-slate-500">
                  {profile.shopName} · Device remains usable during grace window
                </p>
              </div>
            ) : device.status === 'released' ? (
              /* Permanently Released Screen */
              <div className="flex-1 px-6 py-10 flex flex-col items-center justify-center text-center bg-gradient-to-b from-emerald-50 to-white text-slate-900 space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <ShieldCheck className="w-8 h-8" />
                </div>
                <div>
                  <p className="font-display text-lg font-bold text-slate-900">
                    Loan Fully Paid
                  </p>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                    Congratulations, {device.customerName}. LockFin policies have been permanently removed from this handset.
                  </p>
                </div>
                <p className="text-[11px] font-mono text-slate-400 pt-2">
                  IMEI {device.imei1}
                </p>
              </div>
            ) : (
              /* Normal Active Phone Screen */
              <div className="flex-1 px-6 py-8 flex flex-col justify-between bg-gradient-to-b from-slate-100 to-slate-200 text-slate-900">
                <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-1.5">
                  <div className="flex items-center gap-2 text-emerald-700">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <p className="text-xs font-semibold">Protected & Active</p>
                  </div>
                  <p className="text-xs text-slate-600">
                    Next EMI due{' '}
                    <span className="font-mono font-medium text-slate-900">
                      {device.nextDueDate}
                    </span>{' '}
                    · {device.paidInstallments}/{device.totalInstallments} settled.
                  </p>
                </div>

                <div className="grid grid-cols-4 gap-3 my-auto py-8 opacity-80">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div
                      key={i}
                      className="aspect-square rounded-2xl bg-white border border-slate-200 shadow-xs"
                    />
                  ))}
                </div>

                <p className="text-[11px] text-center text-slate-500">
                  Normal device access enabled · {device.brand} {device.model}
                </p>
              </div>
            )}

            {/* Home Gesture Bar */}
            <div className="h-5 flex items-center justify-center bg-transparent shrink-0 absolute bottom-1 inset-x-0 pointer-events-none">
              <div
                className={`w-28 h-1 rounded-full ${
                  effectiveLocked ? 'bg-white/30' : 'bg-slate-900/20'
                }`}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
