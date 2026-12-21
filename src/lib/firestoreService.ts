import {
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  deleteDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  DeviceRecord,
  DeviceStatus,
  Language,
  PaymentMethod,
  ShopProfile,
} from './types';
import {
  addMonthsToDateStr,
  generateRecoveryKey,
  getTodayDateStr,
  LIMITS,
  makeSafeId,
} from './validation';

export interface CreateDeviceInput {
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
  totalInstallments: number;
  nextDueDate: string;
  status: 'pending_enrollment' | 'active';
  lockMessage: string;
  simSerial: string;
  factoryResetBlocked: boolean;
  usbDebugBlocked: boolean;
  simSwapAlert: boolean;
  uninstallProtected: boolean;
  recoveryKey: string;
}

export async function createDeviceWithEvent(input: CreateDeviceInput): Promise<string> {
  const deviceId = makeSafeId('dev');
  const eventId = makeSafeId('evt');
  const financedAmount = Math.max(0, Math.round(input.retailPrice - input.downPayment));
  const totalInst = Math.max(1, Math.min(60, Math.round(input.totalInstallments)));
  const installmentAmount = totalInst > 0 ? Math.ceil(financedAmount / totalInst) : 0;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'devices', deviceId), {
      ownerId: input.ownerId,
      imei1: input.imei1.trim(),
      imei2: input.imei2.trim(),
      brand: input.brand.trim().slice(0, LIMITS.brandMax),
      model: input.model.trim().slice(0, LIMITS.modelMax),
      customerName: input.customerName.trim().slice(0, LIMITS.customerNameMax),
      customerPhone: input.customerPhone.trim().slice(0, LIMITS.phoneMax),
      customerNid: input.customerNid.trim().slice(0, LIMITS.customerNidMax),
      retailPrice: Math.round(input.retailPrice),
      downPayment: Math.round(input.downPayment),
      financedAmount,
      totalInstallments: totalInst,
      paidInstallments: 0,
      installmentAmount,
      paidAmount: 0,
      remainingBalance: financedAmount,
      nextDueDate: input.nextDueDate,
      status: input.status,
      lockReason: '',
      lockMessage: input.lockMessage.trim().slice(0, LIMITS.lockMessageMax),
      recoveryKey: input.recoveryKey,
      simSerial: input.simSerial.trim().slice(0, LIMITS.simSerialMax),
      factoryResetBlocked: input.factoryResetBlocked,
      usbDebugBlocked: input.usbDebugBlocked,
      simSwapAlert: input.simSwapAlert,
      uninstallProtected: input.uninstallProtected,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'lockEvents', eventId), {
      ownerId: input.ownerId,
      deviceId,
      imei1: input.imei1.trim(),
      action: 'enrolled',
      note: `Enrolled ${input.brand.trim()} ${input.model.trim()} for ${input.customerName.trim()}`.slice(
        0,
        LIMITS.noteMax
      ),
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return deviceId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `devices/${deviceId}`);
  }
}

export async function updateDeviceStatus(params: {
  device: DeviceRecord;
  nextStatus: DeviceStatus;
  lockReason: string;
  lockMessage?: string;
  eventNote: string;
}): Promise<void> {
  const { device, nextStatus, lockReason, lockMessage, eventNote } = params;
  const eventId = makeSafeId('evt');
  const actionMap: Record<DeviceStatus, 'locked' | 'unlocked' | 'grace_started' | 'released'> = {
    locked: 'locked',
    active: 'unlocked',
    pending_enrollment: 'unlocked',
    grace: 'grace_started',
    released: 'released',
  };

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'devices', device.id), {
      status: nextStatus,
      lockReason: lockReason.trim().slice(0, LIMITS.lockReasonMax),
      lockMessage: (lockMessage ?? device.lockMessage).trim().slice(0, LIMITS.lockMessageMax),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'lockEvents', eventId), {
      ownerId: device.ownerId,
      deviceId: device.id,
      imei1: device.imei1,
      action: actionMap[nextStatus],
      note: eventNote.trim().slice(0, LIMITS.noteMax),
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `devices/${device.id}`);
  }
}

export async function logReminderSent(device: DeviceRecord, message: string): Promise<void> {
  const eventId = makeSafeId('evt');
  try {
    await setDoc(doc(db, 'lockEvents', eventId), {
      ownerId: device.ownerId,
      deviceId: device.id,
      imei1: device.imei1,
      action: 'reminder_sent',
      note: message.trim().slice(0, LIMITS.noteMax),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `lockEvents/${eventId}`);
  }
}

export async function recordInstallmentPayment(params: {
  device: DeviceRecord;
  amount: number;
  method: PaymentMethod;
  reference: string;
  autoUnlock: boolean;
}): Promise<void> {
  const { device, amount, method, reference, autoUnlock } = params;
  const cleanAmount = Math.round(amount);
  const paymentId = makeSafeId('pay');
  const eventId = makeSafeId('evt');

  const newPaidAmount = Math.min(device.financedAmount, device.paidAmount + cleanAmount);
  const newRemaining = Math.max(0, device.financedAmount - newPaidAmount);
  const newPaidInstallments = Math.min(
    device.totalInstallments,
    newRemaining === 0 ? device.totalInstallments : device.paidInstallments + 1
  );
  const isFullyPaid = newRemaining === 0;
  const nextStatus: DeviceStatus = isFullyPaid
    ? 'released'
    : autoUnlock && (device.status === 'locked' || device.status === 'grace')
      ? 'active'
      : device.status;
  const nextDueDate = isFullyPaid
    ? device.nextDueDate
    : addMonthsToDateStr(device.nextDueDate || getTodayDateStr(), 1);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'payments', paymentId), {
      ownerId: device.ownerId,
      deviceId: device.id,
      imei1: device.imei1,
      customerName: device.customerName,
      amount: cleanAmount,
      method,
      reference: reference.trim().slice(0, LIMITS.referenceMax),
      installmentNumber: newPaidInstallments,
      paidAt: serverTimestamp(),
    });

    batch.update(doc(db, 'devices', device.id), {
      paidInstallments: newPaidInstallments,
      paidAmount: newPaidAmount,
      remainingBalance: newRemaining,
      nextDueDate,
      status: nextStatus,
      lockReason:
        nextStatus === 'active' || nextStatus === 'released' ? '' : device.lockReason,
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'lockEvents', eventId), {
      ownerId: device.ownerId,
      deviceId: device.id,
      imei1: device.imei1,
      action: isFullyPaid ? 'released' : 'payment_recorded',
      note: isFullyPaid
        ? `Final payment of ${cleanAmount} via ${method}. Handset permanently released.`
        : `Recorded installment #${newPaidInstallments} (${cleanAmount}) via ${method}${reference ? ` · Ref: ${reference}` : ''}.`.slice(
            0,
            LIMITS.noteMax
          ),
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `payments/${paymentId}`);
  }
}

export async function updateDevicePolicies(
  device: DeviceRecord,
  policies: {
    factoryResetBlocked: boolean;
    usbDebugBlocked: boolean;
    simSwapAlert: boolean;
    uninstallProtected: boolean;
    simSerial: string;
  }
): Promise<void> {
  const eventId = makeSafeId('evt');
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'devices', device.id), {
      factoryResetBlocked: policies.factoryResetBlocked,
      usbDebugBlocked: policies.usbDebugBlocked,
      simSwapAlert: policies.simSwapAlert,
      uninstallProtected: policies.uninstallProtected,
      simSerial: policies.simSerial.trim().slice(0, LIMITS.simSerialMax),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'lockEvents', eventId), {
      ownerId: device.ownerId,
      deviceId: device.id,
      imei1: device.imei1,
      action: 'policy_updated',
      note: `Updated DPC protection policies (FRP: ${policies.factoryResetBlocked ? 'On' : 'Off'}, USB: ${policies.usbDebugBlocked ? 'Blocked' : 'Allowed'}, SIM Alert: ${policies.simSwapAlert ? 'On' : 'Off'}).`.slice(
        0,
        LIMITS.noteMax
      ),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `devices/${device.id}`);
  }
}

export async function rotateDeviceRecoveryKey(device: DeviceRecord): Promise<string> {
  const newKey = generateRecoveryKey();
  const eventId = makeSafeId('evt');
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'devices', device.id), {
      recoveryKey: newKey,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'lockEvents', eventId), {
      ownerId: device.ownerId,
      deviceId: device.id,
      imei1: device.imei1,
      action: 'recovery_key_rotated',
      note: 'Generated a new BitLocker-style offline recovery key.',
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return newKey;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `devices/${device.id}`);
  }
}

export async function deleteDeviceRecord(device: DeviceRecord): Promise<void> {
  try {
    await deleteDoc(doc(db, 'devices', device.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `devices/${device.id}`);
  }
}

export async function saveShopProfile(
  ownerId: string,
  profileExists: boolean,
  data: {
    shopName: string;
    helplinePhone: string;
    bkashNumber: string;
    nagadNumber: string;
    defaultLockMessage: string;
    currencySymbol: string;
    language: Language;
  }
): Promise<ShopProfile | null> {
  const path = `shopProfiles/${ownerId}`;
  const payload = {
    ownerId,
    shopName: data.shopName.trim().slice(0, LIMITS.shopNameMax),
    helplinePhone: data.helplinePhone.trim().slice(0, LIMITS.phoneMax),
    bkashNumber: data.bkashNumber.trim().slice(0, LIMITS.phoneMax),
    nagadNumber: data.nagadNumber.trim().slice(0, LIMITS.phoneMax),
    defaultLockMessage: data.defaultLockMessage.trim().slice(0, LIMITS.lockMessageMax),
    currencySymbol: data.currencySymbol.trim().slice(0, LIMITS.currencySymbolMax) || '৳',
    language: data.language,
    updatedAt: serverTimestamp(),
  };

  try {
    if (profileExists) {
      await updateDoc(doc(db, 'shopProfiles', ownerId), {
        shopName: payload.shopName,
        helplinePhone: payload.helplinePhone,
        bkashNumber: payload.bkashNumber,
        nagadNumber: payload.nagadNumber,
        defaultLockMessage: payload.defaultLockMessage,
        currencySymbol: payload.currencySymbol,
        language: payload.language,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'shopProfiles', ownerId), payload);
    }
    return { ...payload, updatedAt: null };
  } catch (error) {
    handleFirestoreError(error, profileExists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}
