# Firebase Production Checklist (India Rollout)

## 1) Environment setup

- Copy `.env.example` to `.env`.
- Set `VITE_USE_FIREBASE_BACKEND=true`.
- Fill all `VITE_FIREBASE_*` keys from the Firebase project.
- Keep separate Firebase projects for `dev` and `prod`.

## 2) Data seeding

- Enable backend flag in local environment.
- Open browser console in dev mode and run:
  - `import("/src/lib/firebase/seed.ts").then((m) => m.seedFirestoreFromMock())`
- Verify collections are created:
  - `users`, `members`, `plans`, `subscriptions`, `invoices`, `notifications`
  - `trainers`, `classes`, `slots`, `checkins`, `inventory`, `payments`, `assignments`, `salaryRecords`

## 3) Security deployment

- Deploy `firestore.rules`.
- Deploy `firestore.indexes.json`.
- Verify role access:
  - member cannot write admin resources
  - member only accesses own profile/subscription data
  - admin can manage operational collections

## 4) India localization verification

- Currency shown as INR (Indian locale formatting).
- Date labels use IST expectations for renewals and deadlines.
- GST helpers available in `src/lib/india.ts` for invoice totals.
- Phone and pincode validators available for India-first profile flows.

## 5) QA matrix

- Auth
  - Admin sign in and profile update
  - Member sign in and protected route access
  - Password update and sign-out persistence
- Plans/Billing
  - Plan reads from Firestore
  - Plan switch persists and reflects in settings/billing/dashboard
  - Invoice status updates persist
- Notifications
  - Send notification from admin
  - Member filtering by recipient works
  - Mark all read/toggle read persists
- Core dashboards
  - Admin and member routes render with backend flag on
  - No runtime errors if Firebase config is missing (fallback mode)

## 6) Cutover strategy

- Stage 1: Enable Firebase in dev only.
- Stage 2: Validate all QA checklist items.
- Stage 3: Enable for pilot gym on prod project.
- Stage 4: Monitor errors and query/index performance.
- Stage 5: Remove fallback mock dependencies route-by-route after stabilization.
