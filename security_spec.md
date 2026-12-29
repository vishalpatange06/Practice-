# Security Specification — Velvet Crumb Bakery Ledger

## 1. Data Invariants
1. **Strict Tenant Isolation**: Every document under `/users/{userId}` and its subcollections (`entries`, `budgets`, `closings`) belongs exclusively to `userId` (`ownerId == userId`). Only `request.auth.uid == userId` may read or write.
2. **Email Verification Gate**: All create/update/delete writes require `request.auth.token.email_verified == true`.
3. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` can never be mutated after document creation. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
4. **Currency & Numeric Integrity**: `currency` is strictly `'INR'`. Entry `amount` must be strictly positive (`> 0 && <= 10000000`). Budget `monthlyLimit` must be `>= 0 && <= 10000000`.
5. **Exact Key Allowlisting**: Create enforces `hasAll` + `hasOnly`; update enforces `diff(existing()).affectedKeys().hasOnly(...)` combined with the entity's full `isValid*()` helper.
6. **Parent Existence (Master Gate)**: Subcollection writes verify the parent `/users/{userId}` document exists with `ownerId == request.auth.uid` (Wait: to allow atomic batch writes or single first-time seed, we use `exists(/users/$(userId)) || existsAfter(/users/$(userId))` for relational sync).
7. **ID Poisoning Guard**: Every single-doc operation validates `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, length 1–128).
8. **Secure List Queries**: Every `allow list` verifies `resource.data.ownerId == request.auth.uid` and `request.auth.uid == userId`.

## 2. The "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)
1. **Cross-user Read/Write**: User A tries to read/write `/users/{userB}/entries/e1`.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` creates a ledger entry.
3. **Spoofed `ownerId` on Create**: User A writes `/users/{userA}/entries/e1` with `ownerId: userB`.
4. **Shadow Field Injection on Create**: Valid ledger entry plus `isAdmin: true`.
5. **Shadow Field Injection on Update**: Valid update plus `verified: true`.
6. **Mutating `ownerId` on Update**: Updating `ownerId` to another UID.
7. **Mutating `createdAt` on Update**: Backdating `createdAt`.
8. **Client-Spoofed Timestamp**: Passing a client timestamp instead of `request.time`.
9. **Negative or Zero Expense Amount**: `amount: -500` or `amount: 0`.
10. **Malformed Date String**: `date: "28-12-2026"` instead of `YYYY-MM-DD`.
11. **Oversized Note / String Poisoning**: `notes` exceeding 300 characters or `entryId` exceeding 128 characters / invalid chars (`../bad`).
12. **Unscoped List Query / Blank Currency**: Listing another user's subcollection or setting `currency: "USD"` on profile.
