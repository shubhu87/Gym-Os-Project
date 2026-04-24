# Firestore Schema

This is the canonical Firebase backend plan for GymOS.

The structure is designed for:

- Firebase Authentication for logins and signups
- Firestore for business data
- Multi-gym tenancy
- Separate auth users vs gym business entities
- Clear revenue, membership, billing, staff, and inventory tracking

## Design Principles

- `users` stores authenticated account profiles only.
- `gyms` is the tenant root for each client gym.
- `members`, `staff`, `trainers`, `inventory`, `payments`, and `revenue` are business records tied to a `gymId`.
- `plans` defines membership plans.
- `memberships` stores a member's actual purchased membership lifecycle.
- `subscriptions` is reserved for the gym's own SaaS subscription to GymOS.
- `superAdmins` stores platform-level operators.
- `pendingAdmins` tracks gym onboarding before or during activation.

## Core Collections

### `users/{uid}`

Authenticated profile for every signed-in account.

Recommended fields:

- `uid`
- `email`
- `name`
- `role`: `superadmin | admin | member | trainer | staff`
- `gymId?`
- `phone?`
- `avatarUrl?`
- `status`: `active | inactive | archived | suspended`
- `locale`
- `timezone`
- `lastLoginAt?`
- `createdAt`
- `updatedAt`

Notes:

- Firebase Auth is the source of credentials.
- Firestore `users` is the source of app role and tenant mapping.

### `superAdmins/{id}`

Platform operators who manage all gyms.

Recommended fields:

- `id`
- `userId`
- `email`
- `name`
- `permissions[]`
- `status`
- `notes?`
- `createdAt`
- `updatedAt`

### `gyms/{gymId}`

The top-level gym/client record.

Recommended fields:

- `id`
- `name`
- `slug`
- `legalName?`
- `brandName?`
- `ownerAdminUid?`
- `status`: `draft | active | paused | closed`
- `contactEmail`
- `contactPhone?`
- `addressLine1?`
- `addressLine2?`
- `city?`
- `state?`
- `postalCode?`
- `country`
- `timezone`
- `currency`
- `taxId?`
- `openingDate?`
- `createdAt`
- `updatedAt`

### `pendingAdmins/{emailId}`

Gym onboarding pipeline for admin creation and subscription activation.

Recommended fields:

- `uid?`
- `gymId?`
- `gymName?`
- `name`
- `email`
- `role`: `admin`
- `subscriptionActive`
- `subscriptionMonths`
- `subscriptionAmount`
- `subscriptionStartedAt?`
- `subscriptionEndsAt?`
- `onboardedAt?`
- `status`: `pending | active | expired`
- `createdAt`
- `updatedAt`

## Membership Data

### `plans/{planId}`

Membership plan definitions.

Recommended fields:

- `id`
- `gymId?`
- `name`
- `price`
- `cycle`
- `durationMonths`
- `description`
- `features[]`
- `status`
- `admissionFee?`
- `sessionLimit?`
- `freezeLimitDays?`
- `taxRate?`
- `createdAt`
- `updatedAt`

### `members/{memberId}`

Member master profile.

Recommended fields:

- `id`
- `gymId`
- `userId?`
- `memberCode`
- `name`
- `email`
- `phone?`
- `planId?`
- `planName?`
- `membershipId?`
- `status`: `trial | active | paused | expired | cancelled`
- `joinedAt`
- `renewsAt?`
- `trainerId?`
- `emergencyContactName?`
- `emergencyContactPhone?`
- `notes?`
- `createdAt`
- `updatedAt`

### `memberships/{membershipId}`

The real commercial contract/history record for a member.

Recommended fields:

- `id`
- `gymId`
- `memberId`
- `planId`
- `status`
- `startsAt`
- `endsAt`
- `billingCycle`
- `autoRenew`
- `price`
- `discountAmount?`
- `taxAmount?`
- `finalAmount`
- `nextBillingAt?`
- `freezeStartAt?`
- `freezeEndAt?`
- `source`: `walk_in | online | admin`
- `createdAt`
- `updatedAt`

## Billing And Revenue

### `subscriptions/{subscriptionId}`

GymOS SaaS subscription for a client gym, not member memberships.

Recommended fields:

- `id`
- `gymId`
- `adminUid`
- `planId`
- `status`: `trial | active | past_due | cancelled | expired`
- `billingCycle`
- `amount`
- `startsAt`
- `endsAt`
- `autoRenew`
- `createdAt`
- `updatedAt`

### `invoices/{invoiceId}`

Invoice documents for member dues or other charges.

Current app already uses:

- `id`
- `member`
- `amount`
- `issued`
- `due`
- `status`

Recommended future extensions:

- `gymId`
- `memberId`
- `membershipId`
- `lineItems[]`
- `subtotal`
- `discountAmount`
- `taxAmount`
- `total`
- `currency`

### `payments/{paymentId}`

Payment transactions.

Recommended fields:

- `id`
- `gymId`
- `memberId?`
- `membershipId?`
- `invoiceId?`
- `revenueId?`
- `amount`
- `currency`
- `mode`: `cash | upi | card | net_banking | wallet | bank_transfer | other`
- `status`: `pending | paid | failed | refunded | partial`
- `paidAt?`
- `transactionRef?`
- `collectedByUid?`
- `notes?`
- `createdAt`
- `updatedAt`

### `revenue/{revenueId}`

Normalized revenue ledger for dashboards and reports.

Recommended fields:

- `id`
- `gymId`
- `memberId?`
- `membershipId?`
- `paymentId?`
- `source`: `membership | admission_fee | personal_training | class_booking | product_sale | other`
- `sourceRefId?`
- `grossAmount`
- `discountAmount`
- `taxAmount`
- `netAmount`
- `recognizedOn`
- `currency`
- `createdAt`
- `updatedAt`

## Operations

### `staff/{staffId}`

Non-member gym staff.

Recommended fields:

- `id`
- `gymId`
- `userId?`
- `staffCode`
- `name`
- `email`
- `phone`
- `role`: `manager | front_desk | trainer | nutritionist | cleaner | sales | owner | other`
- `shift`
- `salary`
- `salaryType`
- `status`
- `joinedAt`
- `createdAt`
- `updatedAt`

### `trainers/{trainerId}`

Trainer professional profiles.

Recommended fields:

- `id`
- `gymId`
- `userId?`
- `staffId?`
- `name`
- `specialty`
- `load`
- `rating`
- `email`
- `phone`
- `joinedAt`
- `salary`
- `paid`
- `status`
- `createdAt`
- `updatedAt`

### `salaryRecords/{salaryRecordId}`

Payroll history.

Recommended fields:

- `id`
- `gymId`
- `staffId?`
- `trainerId?`
- `month`
- `amount`
- `paidAmount`
- `status`
- `paidAt?`
- `createdAt`
- `updatedAt`

### `assignments/{assignmentId}`

Member-trainer allocation.

Recommended fields:

- `id`
- `gymId`
- `memberId`
- `trainerId`
- `assignedAt`

### `classes/{classId}`

Scheduled group sessions.

Recommended fields:

- `id`
- `gymId`
- `name`
- `trainerId`
- `slotId?`
- `capacity`
- `booked`
- `status`
- `startsAt`
- `endsAt`
- `createdAt`
- `updatedAt`

### `classBookings/{bookingId}`

Member booking records for classes.

Recommended fields:

- `id`
- `gymId`
- `classId`
- `memberId`
- `status`
- `bookedAt`
- `createdAt`
- `updatedAt`

### `slots/{slotId}`

Time/space allocations for classes or training.

Current app fields:

- `id`
- `day`
- `start`
- `end`
- `zone`
- `capacity`
- `booked`
- `trainerId?`

### `checkins/{checkinId}`

Entry/exit events.

Recommended fields:

- `id`
- `gymId`
- `memberId`
- `membershipId?`
- `checkedInAt`
- `checkedOutAt?`
- `method`
- `status`
- `performedByUid?`
- `createdAt`
- `updatedAt`

## Inventory

### `inventory/{itemId}`

Inventory master data.

Recommended fields:

- `id`
- `gymId`
- `sku?`
- `name`
- `category`
- `stock`
- `reorderAt`
- `unitCost`
- `supplier`
- `status`
- `lastRestockedAt?`
- `createdAt`
- `updatedAt`

### `inventoryMovements/{movementId}`

Inventory movement ledger.

Recommended fields:

- `id`
- `gymId`
- `itemId`
- `type`: `purchase | sale | adjustment | damage | transfer`
- `quantity`
- `unitCost?`
- `totalCost?`
- `vendorName?`
- `referenceId?`
- `notes?`
- `createdAt`
- `updatedAt`

## System Collections

### `notifications/{notificationId}`

App notifications for admins and members.

### `auditLogs/{logId}`

Append-only change tracking.

Recommended fields:

- `id`
- `actorUid`
- `actorRole`
- `gymId?`
- `action`
- `entity`
- `entityId`
- `changes?`
- `createdAt`

### `appSettings/{id}`

Low-volume application settings and operational flags.

## Collection Ownership Summary

- Platform level: `superAdmins`, `gyms`, `pendingAdmins`, `subscriptions`
- Gym level: `plans`, `members`, `memberships`, `payments`, `revenue`, `staff`, `trainers`, `classes`, `classBookings`, `checkins`, `inventory`, `inventoryMovements`, `salaryRecords`, `assignments`
- Global auth profile: `users`

## Rules And Indexes

- Security rules: `firestore.rules`
- Indexes: `firestore.indexes.json`
- Typed schema: `src/lib/models/firestore.ts`
- Collection names: `src/lib/firebase/collections.ts`

## Recommended Next Backend Step

If you want this schema to become the actual working backend, the next implementation step should be:

1. Create repository/service layers for `gyms`, `memberships`, `payments`, `revenue`, and `staff`.
2. Refactor current screens to read `gymId`-scoped Firestore data instead of mock-only fields.
3. Add privileged admin/member creation through Firebase Admin SDK or Cloud Functions for secure signups.
