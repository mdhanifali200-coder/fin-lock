import React, { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { DeviceRecord, PaymentMethod } from '../lib/types';
import { formatCurrency, formatImei } from '../lib/validation';
import { PAYMENT_METHOD_LABELS } from '../lib/i18n';

interface PaymentModalProps {
  device: DeviceRecord | null;
  currencySymbol: string;
  onClose: () => void;
  onSubmit: (params: {
    device: DeviceRecord;
    amount: number;
    method: PaymentMethod;
    reference: string;
    autoUnlock: boolean;
  }) => Promise<void>;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  device,
  currencySymbol,
  onClose,
  onSubmit,
}) => {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('bkash');
  const [reference, setReference] = useState('');
  const [autoUnlock, setAutoUnlock] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (device) {
      const suggested = Math.min(device.installmentAmount, device.remainingBalance);
      setAmount(String(suggested || device.remainingBalance));
      setReference('');
      setAutoUnlock(true);
      setError(null);
    }
  }, [device]);

  if (!device) return null;

  const numericAmount = Number(amount) || 0;
  const willFullyPay = numericAmount >= device.remainingBalance && device.remainingBalance > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (numericAmount <= 0 || numericAmount > device.remainingBalance) {
      setError(
        `Amount must be between ${currencySymbol}1 and ${formatCurrency(
          device.remainingBalance,
          currencySymbol
        )}.`
      );
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        device,
        amount: numericAmount,
        method,
        reference,
        autoUnlock,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not record payment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-900/40"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl z-10 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Record Installment Payment
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {device.customerName} ·{' '}
              <span className="font-mono tabular-nums">{formatImei(device.imei1)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex items-center justify-between text-sm pb-3 border-b border-slate-100">
            <span className="text-slate-500">Remaining Balance</span>
            <span className="font-mono font-semibold tabular-nums text-slate-900">
              {formatCurrency(device.remainingBalance, currencySymbol)}
            </span>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Payment Amount ({currencySymbol})
            </label>
            <input
              type="number"
              min={1}
              max={device.remainingBalance}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Payment Method
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['bkash', 'nagad', 'rocket', 'cash', 'bank'] as PaymentMethod[]).map(
                (m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethod(m)}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      method === m
                        ? 'border-blue-600 bg-blue-50 text-blue-800'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {PAYMENT_METHOD_LABELS[m]}
                  </button>
                )
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Transaction ID / Reference (optional)
            </label>
            <input
              type="text"
              maxLength={64}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="e.g., BKS89L2P4Q"
              className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {!willFullyPay && (device.status === 'locked' || device.status === 'grace') && (
            <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={autoUnlock}
                onChange={(e) => setAutoUnlock(e.target.checked)}
                className="w-4 h-4 accent-blue-700 cursor-pointer"
              />
              <span>Automatically unlock phone once this payment is saved</span>
            </label>
          )}

          {willFullyPay && (
            <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
              This payment settles the full balance. The device will be permanently released from financial lock.
            </p>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg p-3"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-lg cursor-pointer whitespace-nowrap"
            >
              {submitting ? 'Saving...' : 'Confirm Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
