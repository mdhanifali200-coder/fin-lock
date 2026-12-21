import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Wand2,
  ShieldCheck,
} from 'lucide-react';
import { ShopProfile } from '../lib/types';
import {
  addMonthsToDateStr,
  buildAndroidEnterpriseQrPayload,
  computeImeiWithCheckDigit,
  formatCurrency,
  generateRecoveryKey,
  getTodayDateStr,
  isValidImeiLuhn,
  PATTERNS,
  POPULAR_BRANDS,
} from '../lib/validation';
import { CreateDeviceInput } from '../lib/firestoreService';

interface EnrollViewProps {
  ownerId: string;
  profile: ShopProfile;
  existingImeis: string[];
  onEnroll: (input: CreateDeviceInput) => Promise<void>;
}

export const EnrollView: React.FC<EnrollViewProps> = ({
  ownerId,
  profile,
  existingImeis,
  onEnroll,
}) => {
  const [imei1, setImei1] = useState('');
  const [imei2, setImei2] = useState('');
  const [brand, setBrand] = useState('Samsung');
  const [model, setModel] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('+880 ');
  const [customerNid, setCustomerNid] = useState('');
  const [retailPrice, setRetailPrice] = useState('22000');
  const [downPayment, setDownPayment] = useState('5000');
  const [totalInstallments, setTotalInstallments] = useState('6');
  const [nextDueDate, setNextDueDate] = useState(
    addMonthsToDateStr(getTodayDateStr(), 1)
  );
  const [initialStatus, setInitialStatus] = useState<'pending_enrollment' | 'active'>(
    'pending_enrollment'
  );
  const [simSerial, setSimSerial] = useState('');
  const [lockMessage, setLockMessage] = useState(profile.defaultLockMessage);
  const [factoryResetBlocked, setFactoryResetBlocked] = useState(true);
  const [usbDebugBlocked, setUsbDebugBlocked] = useState(true);
  const [simSwapAlert, setSimSwapAlert] = useState(true);
  const [uninstallProtected, setUninstallProtected] = useState(true);
  const [recoveryKey, setRecoveryKey] = useState(() => generateRecoveryKey());

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const imei1Clean = imei1.replace(/\D/g, '');
  const imei2Clean = imei2.replace(/\D/g, '');
  const imei1Valid = isValidImeiLuhn(imei1Clean);
  const imei2Valid = imei2Clean.length === 0 || isValidImeiLuhn(imei2Clean);
  const isDuplicateImei = imei1Clean.length === 15 && existingImeis.includes(imei1Clean);

  const priceNum = Number(retailPrice) || 0;
  const downNum = Number(downPayment) || 0;
  const financed = Math.max(0, priceNum - downNum);
  const instCount = Math.max(1, Math.min(60, Number(totalInstallments) || 1));
  const monthlyEmi = Math.ceil(financed / instCount);

  const qrPreview = useMemo(
    () =>
      buildAndroidEnterpriseQrPayload({
        imei1: imei1Clean || '000000000000000',
        shopName: profile.shopName,
        helplinePhone: profile.helplinePhone,
        deviceId: 'pending-enrollment',
        factoryResetBlocked,
        usbDebugBlocked,
        simSwapAlert,
      }),
    [
      imei1Clean,
      profile.shopName,
      profile.helplinePhone,
      factoryResetBlocked,
      usbDebugBlocked,
      simSwapAlert,
    ]
  );

  const handleGenerateTestImei = () => {
    const tacPrefixes = ['35498211', '86724506', '86901205', '35812009'];
    const tac = tacPrefixes[Math.floor(Math.random() * tacPrefixes.length)];
    const rand6 = String(Math.floor(100000 + Math.random() * 899999));
    setImei1(computeImeiWithCheckDigit(tac + rand6));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!imei1Valid) {
      setError('Please enter a valid 15-digit IMEI 1 (Luhn checksum failed).');
      return;
    }
    if (isDuplicateImei) {
      setError('This IMEI is already enrolled in your account.');
      return;
    }
    if (!imei2Valid) {
      setError('IMEI 2 must be empty or a valid 15-digit Luhn IMEI.');
      return;
    }
    if (model.trim().length < 2) {
      setError('Please enter the smartphone model name.');
      return;
    }
    if (customerName.trim().length < 2) {
      setError('Please enter the customer full name.');
      return;
    }
    if (!PATTERNS.phone.test(customerPhone.trim())) {
      setError('Please enter a valid customer phone number.');
      return;
    }
    if (priceNum <= 0 || downNum < 0 || downNum > priceNum) {
      setError('Down payment must be between 0 and the handset retail price.');
      return;
    }

    setSubmitting(true);
    try {
      await onEnroll({
        ownerId,
        imei1: imei1Clean,
        imei2: imei2Clean,
        brand,
        model,
        customerName,
        customerPhone,
        customerNid,
        retailPrice: priceNum,
        downPayment: downNum,
        totalInstallments: instCount,
        nextDueDate,
        status: initialStatus,
        lockMessage,
        simSerial,
        factoryResetBlocked,
        usbDebugBlocked,
        simSwapAlert,
        uninstallProtected,
        recoveryKey,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to enroll device.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
    >
      {/* Left 7 cols: Form Fields */}
      <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-8">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            01. Handset Identity & IMEI
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Dial <code className="font-mono">*#06#</code> on the customer handset to read the 15-digit IMEI.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <div className="sm:col-span-2">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-700">
                  Primary IMEI 1 (15 digits) *
                </label>
                <button
                  type="button"
                  onClick={handleGenerateTestImei}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                >
                  <Wand2 className="w-3 h-3" />
                  Generate valid test IMEI
                </button>
              </div>
              <input
                type="text"
                inputMode="numeric"
                maxLength={15}
                value={imei1}
                onChange={(e) => setImei1(e.target.value.replace(/\D/g, '').slice(0, 15))}
                placeholder="354982114023819"
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {imei1Clean.length > 0 && (
                <p
                  className={`mt-1.5 text-xs flex items-center gap-1.5 ${
                    imei1Valid && !isDuplicateImei
                      ? 'text-emerald-700'
                      : 'text-red-700'
                  }`}
                >
                  {imei1Valid && !isDuplicateImei ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Valid 15-digit Luhn IMEI
                    </>
                  ) : isDuplicateImei ? (
                    <>
                      <AlertCircle className="w-3.5 h-3.5" />
                      IMEI already registered in your account
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-3.5 h-3.5" />
                      {imei1Clean.length < 15
                        ? `${imei1Clean.length}/15 digits entered`
                        : 'Invalid Luhn check digit'}
                    </>
                  )}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Brand *
              </label>
              <select
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {POPULAR_BRANDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Model *
              </label>
              <input
                type="text"
                maxLength={80}
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="Galaxy A15 5G (8/128GB)"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Secondary IMEI 2 (optional)
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={15}
                value={imei2}
                onChange={(e) => setImei2(e.target.value.replace(/\D/g, '').slice(0, 15))}
                placeholder="Optional 15-digit IMEI"
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Bound SIM Serial (optional)
              </label>
              <input
                type="text"
                maxLength={32}
                value={simSerial}
                onChange={(e) => setSimSerial(e.target.value)}
                placeholder="ICCID serial"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-200">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            02. Customer Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Customer Full Name *
              </label>
              <input
                type="text"
                maxLength={100}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g., Karim Uddin"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Mobile Number *
              </label>
              <input
                type="text"
                maxLength={24}
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+880 17XX-XXXXXX"
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                National ID / NID (optional)
              </label>
              <input
                type="text"
                maxLength={32}
                value={customerNid}
                onChange={(e) => setCustomerNid(e.target.value)}
                placeholder="10 or 17 digit NID"
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-200">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            03. Installment Plan (EMI)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Retail Price ({profile.currencySymbol}) *
              </label>
              <input
                type="number"
                min={1}
                value={retailPrice}
                onChange={(e) => setRetailPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Down Payment ({profile.currencySymbol}) *
              </label>
              <input
                type="number"
                min={0}
                value={downPayment}
                onChange={(e) => setDownPayment(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Total Installments (1–60)
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={totalInstallments}
                onChange={(e) => setTotalInstallments(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                First EMI Due Date
              </label>
              <input
                type="date"
                value={nextDueDate}
                onChange={(e) => setNextDueDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Initial Status
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setInitialStatus('pending_enrollment')}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    initialStatus === 'pending_enrollment'
                      ? 'border-blue-600 bg-blue-50 text-blue-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Pending QR Setup
                </button>
                <button
                  type="button"
                  onClick={() => setInitialStatus('active')}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    initialStatus === 'active'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Active Immediately
                </button>
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Default Lock Screen Message
              </label>
              <textarea
                rows={2}
                maxLength={300}
                value={lockMessage}
                onChange={(e) => setLockMessage(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"
              />
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-200">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            04. Protection Policies
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 text-sm">
            {[
              {
                label: 'Block Factory Reset (FRP)',
                checked: factoryResetBlocked,
                onChange: setFactoryResetBlocked,
              },
              {
                label: 'Disable USB Debugging / ADB',
                checked: usbDebugBlocked,
                onChange: setUsbDebugBlocked,
              },
              {
                label: 'SIM Swap Alert & Lock',
                checked: simSwapAlert,
                onChange: setSimSwapAlert,
              },
              {
                label: 'Protect DPC App Uninstall',
                checked: uninstallProtected,
                onChange: setUninstallProtected,
              },
            ].map((item) => (
              <label
                key={item.label}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50"
              >
                <span className="text-slate-800">{item.label}</span>
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) => item.onChange(e.target.checked)}
                  className="w-4 h-4 accent-blue-700 cursor-pointer"
                />
              </label>
            ))}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3.5 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full sm:w-auto px-6 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          {submitting ? 'Enrolling Device...' : 'Enroll Device & Lock Profile'}
        </button>
      </div>

      {/* Right 5 cols: Live Financing Summary, Recovery Key & QR Provisioning */}
      <div className="xl:col-span-5 space-y-6 xl:sticky xl:top-24">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            EMI Schedule Summary
          </h3>
          <div className="divide-y divide-slate-100 text-sm">
            <div className="py-2 flex justify-between">
              <span className="text-slate-500">Financed Amount</span>
              <span className="font-mono font-semibold tabular-nums text-slate-900">
                {formatCurrency(financed, profile.currencySymbol)}
              </span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-slate-500">Installments</span>
              <span className="font-mono tabular-nums text-slate-900">
                {instCount} months
              </span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-slate-500">Monthly Installment</span>
              <span className="font-mono font-semibold tabular-nums text-blue-700">
                {formatCurrency(monthlyEmi, profile.currencySymbol)} / mo
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              BitLocker-Style Recovery Key
            </h3>
            <button
              type="button"
              onClick={() => setRecoveryKey(generateRecoveryKey())}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              New Key
            </button>
          </div>
          <div className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg text-center">
            <code className="font-mono text-base font-semibold tracking-widest text-slate-900 tabular-nums">
              {recoveryKey}
            </code>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Keep this key safe in your merchant records. Customers can enter it offline to unlock the device during emergencies.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Android Enterprise Setup QR
          </h3>
          <div className="flex justify-center p-4 bg-white border border-slate-200 rounded-lg">
            <QRCodeSVG value={qrPreview} size={168} level="M" />
          </div>
          <div className="flex items-start gap-2.5 text-xs text-slate-600 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
            <span>
              In production, a companion Android Device Policy Controller (DPC) APK binds this QR payload at first-time device setup to enforce hardware-level factory reset and lockscreen policies.
            </span>
          </div>
        </div>
      </div>
    </form>
  );
};
