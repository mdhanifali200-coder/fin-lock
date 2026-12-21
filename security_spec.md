# Security Specification — LockFin (Mobile Financial Lock System)

## 1. Data Invariants
1. **Strict Tenant Isolation**: Every document in `devices`, `payments`, `lockEvents`, and `shopProfiles` is strictly scoped to its owning merchant (`ownerId == request.auth.uid`). No merchant can read, list, create, update, or delete another merchant's customer PII or IMEI lock records.
2. **Verified Identity Gate**: All writes require `request.auth != null` and `request.auth.token.email_verified == true`.
3. **IMEI & ID Hardening**: Primary IMEI (`imei1`) must match `^[0-9]{15}$`, recovery key must match `^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$`, and every document ID must pass `isValidId()` (`^[a-zA-Z0-9_\\-]+$`, length `<= 128`).
4. **Immutable Financial & Audit Ledgers**: `payments` and `lockEvents` cannot be updated or deleted once created.
5. **Relational Atomicity**: Every `Payment` and `LockEvent` must reference an existing (or same-batch-created) `Device` owned by `request.auth.uid`, enforced with `existsAfter()` / `getAfter()`.
6. **Terminal State Locking**: Once a device reaches `status == 'released'`, no further updates are permitted on that device record.
7. **Temporal Integrity**: `createdAt`, `updatedAt`, and `paidAt` must equal `request.time`.

## 2. The Dirty Dozen Adversarial Payloads
1. **Cross-Tenant Device Read**: Merchant B calls `get('/devices/dev_merchant_a')`. Expected: `PERMISSION_DENIED`.
2. **Unscoped List Query**: Merchant calls `getDocs(collection(db, 'devices'))` without `where('ownerId', '==', uid)`. Expected: `PERMISSION_DENIED`.
3. **Owner Spoofing on Create**: Merchant A creates `/devices/d1` with `ownerId: 'merchant_b_uid'`. Expected: `PERMISSION_DENIED`.
4. **Unverified Admin Email Spoof**: Signed-in token has `email_verified: false`. Any write. Expected: `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: Creating `/devices/d1` with extra field `isAdminBypass: true`. Expected: `PERMISSION_DENIED`.
6. **Oversized ID Poisoning**: Creating `/devices/` with a 500-character ID or invalid chars (`../bad`). Expected: `PERMISSION_DENIED`.
7. **Malformed IMEI**: Creating `/devices/d1` with `imei1: '12345abc'`. Expected: `PERMISSION_DENIED`.
8. **Value Poisoning on Update**: Updating `status` to a 10KB string or boolean. Expected: `PERMISSION_DENIED`.
9. **Post-Release Re-lock**: Updating a device whose `existing().status == 'released'` back to `status: 'locked'`. Expected: `PERMISSION_DENIED`.
10. **Immutable Field Mutation**: Updating `imei1`, `ownerId`, or `createdAt` on an existing device. Expected: `PERMISSION_DENIED`.
11. **Orphan Payment**: Creating a `Payment` referencing a non-existent `deviceId` or another merchant's device. Expected: `PERMISSION_DENIED`.
12. **Payment Ledger Tampering**: Calling `updateDoc` or `deleteDoc` on `/payments/pay_1` or `/lockEvents/evt_1`. Expected: `PERMISSION_DENIED`.
