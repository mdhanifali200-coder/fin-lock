import React, { useState } from 'react';
import { Lock, QrCode, KeyRound, ShieldCheck, AlertCircle, Smartphone } from 'lucide-react';

interface AuthScreenProps {
  onSignIn: () => Promise<void>;
  signingIn: boolean;
  error: string | null;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onSignIn,
  signingIn,
  error,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 grid lg:grid-cols-12 items-stretch">
      {/* Visual Editorial Column */}
      <div className="relative hidden lg:flex lg:col-span-6 bg-slate-900 overflow-hidden items-stretch">
        {!imgFailed ? (
          <img
            src="/src/assets/images/auth_device_hero_1797846340143.jpg"
            alt="Matte black smartphone resting on an architectural stone plinth"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 flex items-center justify-center">
            <Smartphone className="w-24 h-24 text-slate-600" strokeWidth={1.25} />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/15" />
        <div className="absolute inset-x-0 bottom-0 p-10 text-white">
          <p className="font-display text-2xl font-semibold tracking-tight leading-snug max-w-md text-balance">
            Protect every financed handset with IMEI-bound lock policies.
          </p>
          <p className="mt-3 text-sm text-slate-200 max-w-md leading-relaxed">
            Built for mobile shops and EMI financiers—manage enrollment QR codes,
            offline recovery keys, installment schedules, and lock screen previews
            from one workspace.
          </p>
        </div>
      </div>

      {/* Sign-In Action Column */}
      <div className="lg:col-span-6 flex flex-col justify-between p-8 sm:p-12 lg:p-16 bg-white">
        <div className="flex items-center justify-between">
          <span className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap">
            LockFin
          </span>
          <span className="text-xs text-slate-500 whitespace-nowrap">
            EMI Device Console
          </span>
        </div>

        <div className="max-w-md w-full mx-auto py-12">
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 text-balance">
            Sign in to your merchant lock console
          </h1>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            Your enrolled customer phones, IMEI records, recovery keys, and
            installment ledger are kept strictly private to your Google account.
          </p>

          <div className="mt-8 space-y-4 border-y border-slate-200 py-6">
            <div className="flex items-start gap-3">
              <QrCode className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Android Enterprise QR Setup
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Luhn-verified 15-digit IMEI enrollment with device-owner provisioning payload.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <KeyRound className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-900">
                  BitLocker-Style Recovery Keys
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Generate and rotate 16-character offline emergency unlock keys per handset.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Lock className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Live Lock Screen Simulation & Ledger
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Preview what customers see when overdue, record bKash/Nagad/Cash payments, and release paid phones.
                </p>
              </div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 p-3.5 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            onClick={onSignIn}
            disabled={signingIn}
            className="mt-6 w-full inline-flex items-center justify-center gap-3 px-5 py-3 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 whitespace-nowrap cursor-pointer"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.18v2.73h5.51c-.24 1.28-.96 2.36-2.04 3.09v2.56h3.3c1.93-1.78 3.04-4.4 3.04-7.5 0-.62-.05-1.22-.16-1.88z"
              />
              <path
                fill="currentColor"
                opacity="0.88"
                d="M12.17 22c2.76 0 5.08-.91 6.77-2.48l-3.3-2.56c-.91.61-2.08.98-3.47.98-2.67 0-4.93-1.8-5.74-4.22H3.03v2.65C4.71 19.7 8.17 22 12.17 22z"
              />
              <path
                fill="currentColor"
                opacity="0.72"
                d="M6.43 13.72a5.88 5.88 0 0 1 0-3.74V7.33H3.03a9.99 9.99 0 0 0 0 9.04l3.4-2.65z"
              />
              <path
                fill="currentColor"
                opacity="0.85"
                d="M12.17 5.76c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.24 2.71 14.93 1.7 12.17 1.7 8.17 1.7 4.71 4 3.03 7.33l3.4 2.65c.81-2.42 3.07-4.22 5.74-4.22z"
              />
            </svg>
            {signingIn ? 'Signing in...' : 'Continue with Google'}
          </button>

          <p className="mt-4 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Each merchant account is isolated via Firestore security rules.</span>
          </p>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>LockFin</span>
          <span>English & বাংলা Ready</span>
        </div>
      </div>
    </div>
  );
};
