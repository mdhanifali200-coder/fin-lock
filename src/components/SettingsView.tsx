import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { Language, ShopProfile } from '../lib/types';
import { PATTERNS } from '../lib/validation';

interface SettingsViewProps {
  profile: ShopProfile;
  onSave: (data: {
    shopName: string;
    helplinePhone: string;
    bkashNumber: string;
    nagadNumber: string;
    defaultLockMessage: string;
    currencySymbol: string;
    language: Language;
  }) => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ profile, onSave }) => {
  const [shopName, setShopName] = useState(profile.shopName);
  const [helplinePhone, setHelplinePhone] = useState(profile.helplinePhone);
  const [bkashNumber, setBkashNumber] = useState(profile.bkashNumber);
  const [nagadNumber, setNagadNumber] = useState(profile.nagadNumber);
  const [currencySymbol, setCurrencySymbol] = useState(profile.currencySymbol);
  const [defaultLockMessage, setDefaultLockMessage] = useState(
    profile.defaultLockMessage
  );
  const [language, setLanguage] = useState<Language>(profile.language);

  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    setShopName(profile.shopName);
    setHelplinePhone(profile.helplinePhone);
    setBkashNumber(profile.bkashNumber);
    setNagadNumber(profile.nagadNumber);
    setCurrencySymbol(profile.currencySymbol);
    setDefaultLockMessage(profile.defaultLockMessage);
    setLanguage(profile.language);
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);

    if (shopName.trim().length < 2) {
      setStatus({ type: 'error', text: 'Shop name must be at least 2 characters.' });
      return;
    }
    if (!PATTERNS.phone.test(helplinePhone.trim())) {
      setStatus({ type: 'error', text: 'Enter a valid helpline phone number.' });
      return;
    }
    if (bkashNumber.trim() && !PATTERNS.optionalPhone.test(bkashNumber.trim())) {
      setStatus({ type: 'error', text: 'bKash number format is invalid.' });
      return;
    }
    if (nagadNumber.trim() && !PATTERNS.optionalPhone.test(nagadNumber.trim())) {
      setStatus({ type: 'error', text: 'Nagad number format is invalid.' });
      return;
    }

    setSaving(true);
    try {
      await onSave({
        shopName,
        helplinePhone,
        bkashNumber,
        nagadNumber,
        defaultLockMessage,
        currencySymbol: currencySymbol.trim() || '৳',
        language,
      });
      setStatus({ type: 'success', text: 'Shop branding and lock screen settings saved.' });
    } catch (err) {
      setStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-2xl bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
    >
      <div>
        <h2 className="font-display text-lg font-semibold text-slate-900">
          Merchant Branding & Payment Channels
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          These details appear directly on customers&apos; locked handset screens so they know where to pay and call.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Shop / Business Name *
          </label>
          <input
            type="text"
            maxLength={80}
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Helpline Phone *
          </label>
          <input
            type="text"
            maxLength={24}
            value={helplinePhone}
            onChange={(e) => setHelplinePhone(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Currency Symbol
          </label>
          <select
            value={currencySymbol}
            onChange={(e) => setCurrencySymbol(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="৳">৳ (BDT)</option>
            <option value="₹">₹ (INR)</option>
            <option value="$">$ (USD)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            bKash Merchant / Personal Number
          </label>
          <input
            type="text"
            maxLength={24}
            value={bkashNumber}
            onChange={(e) => setBkashNumber(e.target.value)}
            placeholder="017XX-XXXXXX"
            className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Nagad Merchant / Personal Number
          </label>
          <input
            type="text"
            maxLength={24}
            value={nagadNumber}
            onChange={(e) => setNagadNumber(e.target.value)}
            placeholder="018XX-XXXXXX"
            className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Default Lock Screen Notice
          </label>
          <textarea
            rows={3}
            maxLength={300}
            value={defaultLockMessage}
            onChange={(e) => setDefaultLockMessage(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Default Interface Language
          </label>
          <div className="grid grid-cols-2 gap-2 max-w-xs">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-3 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
                language === 'en'
                  ? 'border-blue-600 bg-blue-50 text-blue-800'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('bn')}
              className={`px-3 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
                language === 'bn'
                  ? 'border-blue-600 bg-blue-50 text-blue-800'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              বাংলা
            </button>
          </div>
        </div>
      </div>

      {status && (
        <div
          role="alert"
          className={`flex items-center gap-2 text-xs p-3 rounded-lg border ${
            status.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {status.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{status.text}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={saving}
        className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
      >
        {saving ? 'Saving...' : 'Save Settings'}
      </button>
    </form>
  );
};
