import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  addMonthsToDateStr,
  computeImeiWithCheckDigit,
  generateRecoveryKey,
  getTodayDateStr,
  makeSafeId,
} from './validation';

/**
 * User-triggered one-time demo seed (<= 10 total writes in one atomic batch)
 * featuring 5 realistic financed smartphones with Luhn-valid IMEIs.
 */
export async function seedSampleDevices(ownerId: string, shopName: string): Promise<void> {
  const today = getTodayDateStr();
  const samples = [
    {
      brand: 'Samsung',
      model: 'Galaxy A15 5G (8/128GB)',
      imei1: computeImeiWithCheckDigit('35498211402381'),
      imei2: computeImeiWithCheckDigit('35498211402382'),
      customerName: 'Rafiqul Islam',
      customerPhone: '+880 1711-284910',
      customerNid: '1994261490823',
      retailPrice: 24500,
      downPayment: 6500,
      totalInstallments: 6,
      paidInstallments: 2,
      status: 'locked' as const,
      dueOffsetMonths: -1,
      lockReason: 'Installment #3 overdue by 14 days',
      lockMessage: `Your EMI installment is overdue. Please pay via bKash or Nagad to restore full device access from ${shopName}.`,
      simSerial: '8988001711284910F',
    },
    {
      brand: 'Xiaomi',
      model: 'Redmi Note 13 (6/128GB)',
      imei1: computeImeiWithCheckDigit('86724506119204'),
      imei2: computeImeiWithCheckDigit('86724506119205'),
      customerName: 'Sadia Afrin',
      customerPhone: '+880 1819-440218',
      customerNid: '1997269041257',
      retailPrice: 21000,
      downPayment: 5000,
      totalInstallments: 8,
      paidInstallments: 4,
      status: 'active' as const,
      dueOffsetMonths: 1,
      lockReason: '',
      lockMessage: `Please keep your EMI payments on schedule to avoid automatic device restriction.`,
      simSerial: '8988001819440218F',
    },
    {
      brand: 'Realme',
      model: 'C67 4G (8/128GB)',
      imei1: computeImeiWithCheckDigit('86901205882134'),
      imei2: '',
      customerName: 'Tanvir Ahmed',
      customerPhone: '+880 1912-776340',
      customerNid: '1992265103394',
      retailPrice: 22990,
      downPayment: 4990,
      totalInstallments: 6,
      paidInstallments: 3,
      status: 'grace' as const,
      dueOffsetMonths: 0,
      lockReason: 'Due date approaching — 3-day grace window active',
      lockMessage: `Friendly reminder: your next installment is due soon. Pay before the grace period expires to prevent lock.`,
      simSerial: '8988001912776340F',
    },
    {
      brand: 'Vivo',
      model: 'Y28 (6/128GB)',
      imei1: computeImeiWithCheckDigit('86441007290341'),
      imei2: computeImeiWithCheckDigit('86441007290342'),
      customerName: 'Mehedi Hasan',
      customerPhone: '+880 1675-883012',
      customerNid: '1995263098812',
      retailPrice: 20500,
      downPayment: 5500,
      totalInstallments: 5,
      paidInstallments: 5,
      status: 'released' as const,
      dueOffsetMonths: 0,
      lockReason: '',
      lockMessage: `Loan fully settled. Device management policies have been permanently removed.`,
      simSerial: '8988001675883012F',
    },
    {
      brand: 'Tecno',
      model: 'Spark 20 Pro (8/256GB)',
      imei1: computeImeiWithCheckDigit('35812009445120'),
      imei2: '',
      customerName: 'Nusrat Jahan',
      customerPhone: '+880 1755-601982',
      customerNid: '1999267845103',
      retailPrice: 19500,
      downPayment: 4500,
      totalInstallments: 6,
      paidInstallments: 0,
      status: 'pending_enrollment' as const,
      dueOffsetMonths: 1,
      lockReason: '',
      lockMessage: `Scan the Android Enterprise QR code during first-time setup to activate device protection.`,
      simSerial: '',
    },
  ];

  try {
    const batch = writeBatch(db);
    samples.forEach((s, index) => {
      const deviceId = makeSafeId(`dev_s${index + 1}`);
      const financedAmount = s.retailPrice - s.downPayment;
      const installmentAmount = Math.ceil(financedAmount / s.totalInstallments);
      const paidAmount =
        s.status === 'released'
          ? financedAmount
          : Math.min(financedAmount, s.paidInstallments * installmentAmount);
      const remainingBalance = Math.max(0, financedAmount - paidAmount);

      batch.set(doc(db, 'devices', deviceId), {
        ownerId,
        imei1: s.imei1,
        imei2: s.imei2,
        brand: s.brand,
        model: s.model,
        customerName: s.customerName,
        customerPhone: s.customerPhone,
        customerNid: s.customerNid,
        retailPrice: s.retailPrice,
        downPayment: s.downPayment,
        financedAmount,
        totalInstallments: s.totalInstallments,
        paidInstallments: s.paidInstallments,
        installmentAmount,
        paidAmount,
        remainingBalance,
        nextDueDate: addMonthsToDateStr(today, s.dueOffsetMonths),
        status: s.status,
        lockReason: s.lockReason,
        lockMessage: s.lockMessage,
        recoveryKey: generateRecoveryKey(),
        simSerial: s.simSerial,
        factoryResetBlocked: true,
        usbDebugBlocked: true,
        simSwapAlert: true,
        uninstallProtected: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const eventId = makeSafeId(`evt_s${index + 1}`);
      batch.set(doc(db, 'lockEvents', eventId), {
        ownerId,
        deviceId,
        imei1: s.imei1,
        action:
          s.status === 'locked'
            ? 'locked'
            : s.status === 'released'
              ? 'released'
              : s.status === 'grace'
                ? 'grace_started'
                : 'enrolled',
        note:
          s.status === 'locked'
            ? `Sample handset locked — ${s.lockReason}`
            : `Sample ${s.brand} ${s.model} loaded for ${s.customerName}`,
        createdAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'devices');
  }
}
