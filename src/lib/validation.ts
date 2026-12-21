// Constants mirrored verbatim from firebase-blueprint.json for Validation Synchronicity
export const PATTERNS = {
  id: /^[a-zA-Z0-9_\-]+$/,
  imei: /^[0-9]{15}$/,
  optionalImei: /^([0-9]{15})?$/,
  phone: /^[0-9+\-\s]{6,24}$/,
  optionalPhone: /^([0-9+\-\s]{6,24})?$/,
  date: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  recoveryKey: /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/,
} as const;

export const LIMITS = {
  brandMax: 40,
  modelMax: 80,
  customerNameMin: 2,
  customerNameMax: 100,
  customerNidMax: 32,
  phoneMax: 24,
  simSerialMax: 32,
  lockReasonMax: 160,
  lockMessageMax: 300,
  referenceMax: 64,
  noteMax: 240,
  shopNameMin: 2,
  shopNameMax: 80,
  currencySymbolMax: 8,
  priceMax: 5000000,
  installmentsMin: 1,
  installmentsMax: 60,
} as const;

/**
 * Validates a 15-digit IMEI using the standard Luhn (mod-10) algorithm.
 */
export function isValidImeiFormat(imei: string): boolean {
  return PATTERNS.imei.test(imei);
}

export function isValidImeiLuhn(imei: string): boolean {
  const digits = imei.trim();
  if (!PATTERNS.imei.test(digits)) return false;

  let sum = 0;
  for (let i = 0; i < 15; i++) {
    let digit = Number(digits[i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

/**
 * Generates a valid Luhn check digit for a 14-digit TAC + Serial prefix.
 */
export function computeImeiWithCheckDigit(first14: string): string {
  const clean = first14.replace(/\D/g, '').slice(0, 14).padEnd(14, '0');
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    let digit = Number(clean[i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  const check = (10 - (sum % 10)) % 10;
  return `${clean}${check}`;
}

/**
 * Generates a BitLocker-style 16-character recovery key (XXXX-XXXX-XXXX-XXXX)
 * using crypto.getRandomValues for unpredictable offline emergency unlocks.
 */
export function generateRecoveryKey(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
  return `${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}-${chars.slice(12, 16)}`;
}

export function makeSafeId(prefix: string): string {
  const rand = crypto.getRandomValues(new Uint8Array(6));
  const hex = Array.from(rand, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${Date.now().toString(36)}_${hex}`.replace(/[^a-zA-Z0-9_\-]/g, '');
}

export function formatImei(imei: string): string {
  const clean = imei.replace(/\D/g, '');
  if (clean.length !== 15) return imei;
  return `${clean.slice(0, 2)} ${clean.slice(2, 8)} ${clean.slice(8, 14)} ${clean.slice(14)}`;
}

export function formatCurrency(amount: number, symbol = '৳'): string {
  return `${symbol}${Math.round(amount).toLocaleString('en-US')}`;
}

export function addMonthsToDateStr(dateStr: string, months: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1 + months, d));
  const yy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getTodayDateStr(): string {
  const now = new Date();
  const yy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function isDateOverdue(dateStr: string): boolean {
  return dateStr < getTodayDateStr();
}

export function buildAndroidEnterpriseQrPayload(params: {
  imei1: string;
  shopName: string;
  helplinePhone: string;
  deviceId: string;
  factoryResetBlocked: boolean;
  usbDebugBlocked: boolean;
  simSwapAlert: boolean;
}): string {
  const payload = {
    'android.app.extra.PROVISIONING_DEVICE_ADMIN_COMPONENT_NAME':
      'com.lockfin.dpc/.DeviceAdminReceiver',
    'android.app.extra.PROVISIONING_DEVICE_ADMIN_PACKAGE_CHECKSUM':
      'lockfin-mdm-sha256-placeholder-replace-with-apk-hash',
    'android.app.extra.PROVISIONING_SKIP_ENCRYPTION': false,
    'android.app.extra.PROVISIONING_LEAVE_ALL_SYSTEM_APPS_ENABLED': true,
    'android.app.extra.PROVISIONING_ADMIN_EXTRAS_BUNDLE': {
      deviceId: params.deviceId,
      imei1: params.imei1,
      merchant: params.shopName,
      helpline: params.helplinePhone,
      frpEnabled: params.factoryResetBlocked,
      blockUsbDebug: params.usbDebugBlocked,
      simSwapLock: params.simSwapAlert,
    },
  };
  return JSON.stringify(payload, null, 2);
}

export function sanitizeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  const trimmed = str.replace(/[\r\n]+/g, ' ');
  const neutralized = /^[=+\-@\t]/.test(trimmed) ? `'${trimmed}` : trimmed;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export const POPULAR_BRANDS = [
  'Samsung',
  'Xiaomi',
  'Realme',
  'Vivo',
  'Oppo',
  'Tecno',
  'Infinix',
  'OnePlus',
  'Motorola',
  'Walton',
] as const;

export function maskNid(nid: string): string {
  if (!nid) return '—';
  if (nid.length <= 4) return nid;
  return `•••• •••• ${nid.slice(-4)}`;
}
