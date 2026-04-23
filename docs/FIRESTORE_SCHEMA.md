# Firestore Schema (Production)

This is the canonical database scheme for GYM OS (India + Firebase rollout).

## Collections

- `users/{uid}`
  - `uid`, `email`, `name`, `role` (`member|admin|superadmin`)
  - optional `gymName` (commonly set for `admin` accounts created by superadmin)
  - `locale` (`en-IN`), `timezone` (`Asia/Kolkata`)
  - `createdAt`, `updatedAt`

- `pendingAdmins/{emailId}`
  - optional `uid` (Firebase Auth user id for the created admin)
  - optional `gymName`
  - `name`, `email`
  - `role` (`admin`)
  - `subscriptionActive`, `subscriptionMonths`, `subscriptionAmount`
  - `subscriptionStartedAt`, `subscriptionEndsAt`
  - `status` (`pending|active|expired`)
  - `onboardedAt`, `createdAt`, `updatedAt`

- `plans/{planId}`
  - `id`, `name`, `price`, `cycle`, `durationMonths`
  - `description`, `features[]`

- `subscriptions/{userId}`
  - `userId`, `planId`

- `members/{memberId}`
  - member profile (`name`, `email`, `phone`, `plan`, `status`, `joined`, `renews`, etc.)

- `invoices/{invoiceId}`
  - `id`, `member`, `amount`, `issued`, `due`, `status`
  - Recommended extension for GST: `gstRate`, `taxable`, `cgst`, `sgst`, `igst`

- `notifications/{notificationId}`
  - `audience`, `recipientName?`, `title`, `body`, `kind`, `read`, `time`

- `trainers/{trainerId}`, `classes/{classId}`, `slots/{slotId}`
  - operational scheduling and trainer management

- `inventory/{itemId}`, `payments/{paymentId}`
  - stock and payment records

- `assignments/{id}`, `salaryRecords/{id}`
  - trainer/member assignments and payroll history

- `appSettings/{id}`
  - global app state (e.g., admin subscription, health checks)

## Rules/Indexes

- Rules: `firestore.rules`
- Indexes: `firestore.indexes.json`
- Firebase project mapping: `.firebaserc`
- Firebase config binding: `firebase.json`

## Runtime typing

Typed schema model is defined in:
- `src/lib/models/firestore.ts`

Use these types when creating/updating Firestore docs to keep consistency across routes and providers.
