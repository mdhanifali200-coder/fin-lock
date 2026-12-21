import { Timestamp } from 'firebase/firestore';

export type DeviceStatus =
  | 'pending_enrollment'
  | 'active'
  | 'grace'
  | 'locked'
  | 'released';

export type PaymentMethod = 'bkash' | 'nagad' | 'rocket' | 'cash' | 'bank';

export type LockEventAction =
  | 'enrolled'
  | 'locked'
  | 'unlocked'
  | 'grace_started'
  | 'reminder_sent'
  | 'payment_recorded'
  | 'released'
  | 'policy_updated'
  | 'recovery_key_rotated';

export type Language = 'en' | 'bn';

export interface DeviceRecord {
  id: string;
  ownerId: string;
  imei1: string;
  imei2: string;
  brand: string;
  model: string;
  customerName: string;
  customerPhone: string;
  customerNid: string;
  retailPrice: number;
  downPayment: number;
  financedAmount: number;
  totalInstallments: number;
  paidInstallments: number;
  installmentAmount: number;
  paidAmount: number;
  remainingBalance: number;
  nextDueDate: string;
  status: DeviceStatus;
  lockReason: string;
  lockMessage: string;
  recoveryKey: string;
  simSerial: string;
  factoryResetBlocked: boolean;
  usbDebugBlocked: boolean;
  simSwapAlert: boolean;
  uninstallProtected: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface PaymentRecord {
  id: string;
  ownerId: string;
  deviceId: string;
  imei1: string;
  customerName: string;
  amount: number;
  method: PaymentMethod;
  reference: string;
  installmentNumber: number;
  paidAt: Timestamp | null;
}

export interface LockEventRecord {
  id: string;
  ownerId: string;
  deviceId: string;
  imei1: string;
  action: LockEventAction;
  note: string;
  createdAt: Timestamp | null;
}

export interface ShopProfile {
  ownerId: string;
  shopName: string;
  helplinePhone: string;
  bkashNumber: string;
  nagadNumber: string;
  defaultLockMessage: string;
  currencySymbol: string;
  language: Language;
  updatedAt: Timestamp | null;
}

export type NavView =
  | 'overview'
  | 'devices'
  | 'enroll'
  | 'simulator'
  | 'payments'
  | 'audit'
  | 'settings';
