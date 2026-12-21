import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  X,
  Lock,
  Unlock,
  Clock,
  Copy,
  Check,
  RefreshCw,
  ShieldCheck,
  Receipt,
  Bell,
  Trash2,
  MonitorSmartphone,
} from 'lucide-react';
import { DeviceRecord, Language, ShopProfile } from '../lib/types';
import {
  buildAndroidEnterpriseQrPayload,
  formatCurrency,
  formatImei,
  maskNid,
} from '../lib/validation';
import { StatusLabel } from './StatusLabel';

interface DeviceDrawerProps {
  device: DeviceRecord | null;
  profile: ShopProfile;
  language: Language;
  onClose: () => void;
  onLockChange: (
    device: DeviceRecord,
    status: DeviceRecord['status'],
    reason: string,
    message: string
  ) => Promise<void>;
  onSendReminder: (device: DeviceRecord, note: string) => Promise<void>;
  onUpdatePolicies: (
    device: DeviceRecord,
    policies: {
      factoryResetBlocked: boolean;
      usbDebugBlocked: boolean;
      simSwapAlert: boolean;
      uninstallProtected: boolean;
      simSerial: string;
    }
  ) => Promise<void>;
  onRotateKey: (device: DeviceRecord) => Promise<void>;
  onOpenPayment: (device: DeviceRecord) => void;
  onPreviewDevice: (device: DeviceRecord) => void;
  onDeleteDevice: (device: DeviceRecord) => Promise<void>;
}

export const DeviceDrawer: React.FC<DeviceDrawerProps> = ({
  device,
  profile,
  language,
  onClose,
  onLockChange,
  onSendReminder,
  onUpdatePolicies,
  onRotateKey,
  onOpenPayment,
  onPreviewDevice,
  onDeleteDevice,
}) => {
  const [reason, setReason] = useState('');
  const [customMessage, setCustomMessage] = useState('');
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedQr, setCopiedQr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmRelease, setConfirmRelease] = useState(false);

  const [factoryResetBlocked, setFactoryResetBlocked] = useState(true);
  const [usbDebugBlocked, setUsbDebugBlocked] = useState(true);
  const [simSwapAlert, setSimSwapAlert] = useState(true);
  const [uninstallProtected, setUninstallProtected] = useState(true);
  const [simSerial, setSimSerial] = useState('');

  useEffect(() => {
    if (device) {
      setReason(device.lockReason || 'Overdue installment payment');
      setCustomMessage(device.lockMessage || profile.defaultLockMessage);
      setFactoryResetBlocked(device.factoryResetBlocked);
      setUsbDebugBlocked(device.usbDebugBlocked);
      setSimSwapAlert(device.simSwapAlert);
      setUninstallProtected(device.uninstallProtected);
      setSimSerial(device.simSerial || '');
      setConfirmDelete(false);
      setConfirmRelease(false);
    }
  }, [device, profile.defaultLockMessage]);

  if (!device) return null;

  const isReleased = device.status === 'released';
  const qrPayload = buildAndroidEnterpriseQrPayload({
    imei1: device.imei1,
    shopName: profile.shopName,
    helplinePhone: profile.helplinePhone,
    deviceId: device.id,
    factoryResetBlocked,
    usbDebugBlocked,
    simSwapAlert,
  });

  const handleCopy = async (text: string, which: 'key' | 'qr') => {
    await navigator.clipboard.writeText(text);
    if (which === 'key') {
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 1800);
    } else {
      setCopiedQr(true);
      setTimeout(() => setCopiedQr(false), 1800);
    }
  };

  const runAction = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-900/35"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col z-10">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-slate-900 truncate">
              {device.brand} {device.model}
            </h2>
            <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
              <span className="font-mono tabular-nums">{formatImei(device.imei1)}</span>
              <span aria-hidden="true">·</span>
              <StatusLabel status={device.status} language={language} />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Customer & EMI Summary */}
          <div className="grid grid-cols-2 gap-4 pb-6 border-b border-slate-200 text-sm">
            <div>
              <p className="text-xs text-slate-500">Customer</p>
              <p className="font-medium text-slate-900 mt-0.5">{device.customerName}</p>
              <p className="text-xs font-mono tabular-nums text-slate-600 mt-0.5">
                {device.customerPhone}
              </p>
              {device.customerNid && (
                <p className="text-xs font-mono tabular-nums text-slate-400 mt-0.5">
                  NID: {maskNid(device.customerNid)}
                </p>
              )}
            </div>
            <div>
              <p className="text-xs text-slate-500">Balance & Schedule</p>
              <p className="font-mono text-lg font-semibold tabular-nums text-slate-900 mt-0.5">
                {formatCurrency(device.remainingBalance, profile.currencySymbol)}
              </p>
              <p className="text-xs font-mono tabular-nums text-slate-600 mt-0.5">
                {device.paidInstallments}/{device.totalInstallments} EMIs · Due{' '}
                {isReleased ? 'Settled' : device.nextDueDate}
              </p>
              {device.imei2 && (
                <p className="text-xs font-mono tabular-nums text-slate-400 mt-0.5">
                  IMEI 2: {formatImei(device.imei2)}
                </p>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onPreviewDevice(device)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap cursor-pointer"
            >
              <MonitorSmartphone className="w-3.5 h-3.5" />
              Preview Phone Screen
            </button>
            {!isReleased && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenPayment(device)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap cursor-pointer"
                >
                  <Receipt className="w-3.5 h-3.5" />
                  Record Payment
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(() =>
                      onSendReminder(
                        device,
                        `Payment reminder sent to ${device.customerPhone} for due date ${device.nextDueDate}`
                      )
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  <Bell className="w-3.5 h-3.5" />
                  Log Reminder
                </button>
              </>
            )}
          </div>

          {/* Remote Lock Controls */}
          {!isReleased ? (
            <div className="space-y-4 border border-slate-200 rounded-xl p-5 bg-slate-50/50">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Lock State Control
              </h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Lock Reason (internal audit note)
                  </label>
                  <input
                    type="text"
                    value={reason}
                    maxLength={160}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Message Displayed on Locked Phone
                  </label>
                  <textarea
                    rows={2}
                    value={customMessage}
                    maxLength={300}
                    onChange={(e) => setCustomMessage(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {device.status !== 'locked' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(() =>
                        onLockChange(
                          device,
                          'locked',
                          reason || 'Overdue installment',
                          customMessage
                        )
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Lock Device
                  </button>
                )}
                {device.status !== 'grace' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(() =>
                        onLockChange(
                          device,
                          'grace',
                          reason || 'Grace period reminder active',
                          customMessage
                        )
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    Grace Period
                  </button>
                )}
                {device.status !== 'active' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(() =>
                        onLockChange(device, 'active', '', customMessage)
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    Unlock Device
                  </button>
                )}
                {!confirmRelease ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmRelease(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Release Loan
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(() =>
                        onLockChange(
                          device,
                          'released',
                          '',
                          'Loan fully settled. Lock policies removed.'
                        )
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    Confirm Permanent Release
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-700 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-slate-900">
                  Permanently Released (Terminal State)
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  This handset has been fully released from financial lock and can no longer be locked.
                </p>
              </div>
            </div>
          )}

          {/* BitLocker-style Offline Recovery Key */}
          <div className="border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Offline Recovery Key
              </h3>
              {!isReleased && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction(() => onRotateKey(device))}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className="w-3 h-3" />
                  Rotate Key
                </button>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Use this 16-character key to unlock the handset offline when the customer has no internet connection.
            </p>
            <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg">
              <code className="font-mono text-sm font-semibold tracking-wider text-slate-900 tabular-nums">
                {device.recoveryKey}
              </code>
              <button
                type="button"
                onClick={() => handleCopy(device.recoveryKey, 'key')}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap cursor-pointer"
              >
                {copiedKey ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Device Owner Protection Policies */}
          {!isReleased && (
            <div className="border border-slate-200 rounded-xl p-5 space-y-4">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Device Policy Flags (DPC)
              </h3>
              <div className="space-y-2.5 text-sm">
                {[
                  {
                    label: 'Block Factory Reset (FRP)',
                    checked: factoryResetBlocked,
                    onChange: setFactoryResetBlocked,
                  },
                  {
                    label: 'Block USB Debugging / ADB',
                    checked: usbDebugBlocked,
                    onChange: setUsbDebugBlocked,
                  },
                  {
                    label: 'SIM Swap Alert & Lock',
                    checked: simSwapAlert,
                    onChange: setSimSwapAlert,
                  },
                  {
                    label: 'Prevent DPC App Uninstall',
                    checked: uninstallProtected,
                    onChange: setUninstallProtected,
                  },
                ].map((item) => (
                  <label
                    key={item.label}
                    className="flex items-center justify-between gap-3 py-1 cursor-pointer"
                  >
                    <span className="text-slate-700">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={(e) => item.onChange(e.target.checked)}
                      className="w-4 h-4 accent-blue-700 rounded cursor-pointer"
                    />
                  </label>
                ))}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Bound SIM Serial (ICCID)
                </label>
                <input
                  type="text"
                  value={simSerial}
                  maxLength={32}
                  onChange={(e) => setSimSerial(e.target.value)}
                  placeholder="Optional ICCID serial"
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(() =>
                    onUpdatePolicies(device, {
                      factoryResetBlocked,
                      usbDebugBlocked,
                      simSwapAlert,
                      uninstallProtected,
                      simSerial,
                    })
                  )
                }
                className="px-4 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer disabled:opacity-60"
              >
                Save Policy Flags
              </button>
            </div>
          )}

          {/* Android Enterprise Zero-Touch QR */}
          <div className="border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Android Enterprise Setup QR
              </h3>
              <button
                type="button"
                onClick={() => handleCopy(qrPayload, 'qr')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
              >
                {copiedQr ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Copied JSON
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy JSON
                  </>
                )}
              </button>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-5">
              <div className="p-3 bg-white border border-slate-200 rounded-lg shrink-0">
                <QRCodeSVG value={qrPayload} size={132} level="M" />
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                On a factory-reset Android phone, tap the welcome screen 6 times to open the QR scanner and scan this code. Note: replace the DPC package checksum with your signed Android Device Policy Controller APK before field deployment.
              </p>
            </div>
          </div>

          {/* Delete Record */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Remove this handset record from your portal
            </span>
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 hover:text-red-800 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Record
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction(() => onDeleteDevice(device))}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-md cursor-pointer"
                >
                  Confirm Delete
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
