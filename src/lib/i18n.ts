import { Language } from './types';

export const STATUS_LABELS: Record<
  Language,
  {
    pending_enrollment: string;
    active: string;
    grace: string;
    locked: string;
    released: string;
  }
> = {
  en: {
    pending_enrollment: 'Pending Setup',
    active: 'Active',
    grace: 'Grace Period',
    locked: 'Locked',
    released: 'Released',
  },
  bn: {
    pending_enrollment: 'সেটআপ বাকি',
    active: 'সক্রিয়',
    grace: 'গ্রেস পিরিয়ড',
    locked: 'লকড',
    released: 'মুক্ত (পরিশোধিত)',
  },
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  bkash: 'bKash',
  nagad: 'Nagad',
  rocket: 'Rocket',
  cash: 'Cash',
  bank: 'Bank Transfer',
};

export const EVENT_ACTION_LABELS: Record<Language, Record<string, string>> = {
  en: {
    enrolled: 'Device Enrolled',
    locked: 'Device Locked',
    unlocked: 'Device Unlocked',
    grace_started: 'Grace Period Started',
    reminder_sent: 'Payment Reminder Sent',
    payment_recorded: 'Payment Recorded',
    released: 'Loan Released',
    policy_updated: 'Policy Updated',
    recovery_key_rotated: 'Recovery Key Rotated',
  },
  bn: {
    enrolled: 'ডিভাইস যুক্ত হয়েছে',
    locked: 'ডিভাইস লক করা হয়েছে',
    unlocked: 'ডিভাইস আনলক হয়েছে',
    grace_started: 'গ্রেস পিরিয়ড শুরু',
    reminder_sent: 'পেমেন্ট রিমাইন্ডার পাঠানো হয়েছে',
    payment_recorded: 'কিস্তি জমা হয়েছে',
    released: 'স্থায়ীভাবে আনলক (পরিশোধিত)',
    policy_updated: 'পলিসি আপডেট হয়েছে',
    recovery_key_rotated: 'রিকভারি কী পরিবর্তন হয়েছে',
  },
};

export const UI_TEXT = {
  en: {
    nav: {
      overview: 'Overview',
      devices: 'Devices',
      enroll: 'Enroll Device',
      simulator: 'Phone Preview',
      payments: 'Payments',
      audit: 'Audit Log',
      settings: 'Settings',
    },
    signOut: 'Sign Out',
    enrollAction: 'Enroll Device',
    exportCsv: 'Export CSV',
    searchPlaceholder: 'Search IMEI, customer, phone or model...',
    all: 'All',
    overviewTitle: 'Overview',
    devicesTitle: 'Enrolled Devices',
    enrollTitle: 'Enroll New Device',
    simulatorTitle: 'Customer Phone Preview',
    paymentsTitle: 'Payment Ledger',
    auditTitle: 'Audit Log',
    settingsTitle: 'Shop Settings',
    metrics: {
      enrolledDevices: 'Enrolled Devices',
      lockedNow: 'Currently Locked',
      totalCollected: 'Total Collected',
      outstanding: 'Outstanding Balance',
    },
    emptyDevicesTitle: 'No financed devices enrolled yet',
    emptyDevicesBody:
      'Enroll your first customer smartphone using its 15-digit IMEI number to generate an Android Enterprise setup QR and BitLocker-style recovery key, or load 5 realistic sample devices to explore the portal.',
    loadDemoData: 'Load Sample Data (5 Phones)',
    lockDevice: 'Lock Phone',
    unlockDevice: 'Unlock Phone',
    recordPayment: 'Record Payment',
    sendReminder: 'Send Reminder',
    releaseDevice: 'Release Permanently',
    gracePeriod: 'Start Grace',
    previewScreen: 'Preview Lock Screen',
    cancel: 'Cancel',
    save: 'Save Changes',
  },
  bn: {
    nav: {
      overview: 'সারসংক্ষেপ',
      devices: 'ডিভাইসসমূহ',
      enroll: 'নতুন ফোন যুক্ত করুন',
      simulator: 'ফোন স্ক্রিন প্রিভিউ',
      payments: 'কিস্তি হিসাব',
      audit: 'অডিট লগ',
      settings: 'দোকান সেটিংস',
    },
    signOut: 'সাইন আউট',
    enrollAction: 'ডিভাইস যুক্ত করুন',
    exportCsv: 'CSV ডাউনলোড',
    searchPlaceholder: 'IMEI, কাস্টমার নাম, ফোন বা মডেল খুঁজুন...',
    all: 'সবগুলো',
    overviewTitle: 'সারসংক্ষেপ',
    devicesTitle: 'নিবন্ধিত ডিভাইসসমূহ',
    enrollTitle: 'নতুন ডিভাইস যুক্ত করুন',
    simulatorTitle: 'কাস্টমার ফোন লক প্রিভিউ',
    paymentsTitle: 'কিস্তি ও পেমেন্ট হিসাব',
    auditTitle: 'কার্যক্রমের অডিট লগ',
    settingsTitle: 'দোকান ও পেমেন্ট সেটিংস',
    metrics: {
      enrolledDevices: 'মোট নিবন্ধিত ফোন',
      lockedNow: 'বর্তমানে লকড',
      totalCollected: 'মোট আদায়',
      outstanding: 'মোট বকেয়া',
    },
    emptyDevicesTitle: 'এখনও কোনো ফোন যুক্ত করা হয়নি',
    emptyDevicesBody:
      'কাস্টমারের ১৫-সংখ্যার IMEI নম্বর দিয়ে প্রথম ফোন যুক্ত করুন, অথবা সিস্টেমটি পরীক্ষা করতে ৫টি নমুনা ফোন লোড করুন।',
    loadDemoData: 'নমুনা ডেটা লোড করুন (৫টি ফোন)',
    lockDevice: 'ফোন লক করুন',
    unlockDevice: 'আনলক করুন',
    recordPayment: 'কিস্তি জমা নিন',
    sendReminder: 'রিমাইন্ডার পাঠান',
    releaseDevice: 'স্থায়ীভাবে মুক্ত করুন',
    gracePeriod: 'গ্রেস পিরিয়ড',
    previewScreen: 'লক স্ক্রিন দেখুন',
    cancel: 'বাতিল',
    save: 'সংরক্ষণ করুন',
  },
} as const;
