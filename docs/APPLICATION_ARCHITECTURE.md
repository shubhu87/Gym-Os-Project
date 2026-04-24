# GYM OS Application Architecture and Data Document

## 1. Purpose

This document describes the complete current architecture of the `gym-os` frontend application, including:

- Technology stack and runtime model
- Application structure and routing
- State management and data flow
- Functional modules by feature area
- Data models and seeded datasets
- Build/deploy behavior and environment usage
- Known implementation constraints and backend integration points

This document reflects the current codebase state of `zen-gym-front-main`.

---

## 2. High-Level System Overview

GYM OS is a frontend-first Gym ERP built with React and TanStack Router/Start.  
The app currently runs primarily on mock and in-memory data providers, with UI flows implemented end-to-end so the product behaves like a working ERP before backend/Firebase wiring.

### 2.1 Application domains

- **Public marketing site** (`/`)
- **Admin app** (`/admin/*`) for operations workflows
- **Member portal** (`/portal/*`) for member self-service
- **Authentication screens** (`/login/admin`, `/login/member`)

### 2.2 Runtime style

- SSR-capable TanStack Start app with client hydration
- Route-based code splitting via file-based routes
- Provider-driven client state for auth, notifications, invoices, and theme
- Mock/static datasets for business entities

---

## 3. Technology Stack

## 3.1 Core framework

- React 19
- TanStack Router + TanStack Start
- Vite 7
- TypeScript 5

## 3.2 UI layer

- Tailwind CSS 4
- Radix UI primitives (dialogs, popovers, selects, tabs, etc.)
- Lucide icons
- Recharts for analytics and KPI visualizations
- Sonner for toast notifications

## 3.3 Tooling

- ESLint + Prettier
- Vite build (`npm run build`) for client + SSR bundles

---

## 4. Repository Structure

Primary folders:

- `src/routes`: file-based route modules (public, admin, member, auth)
- `src/components`: reusable layout and feature components
- `src/components/ui`: shared design-system primitives
- `src/lib`: domain/state modules (`auth`, `invoicesStore`, `notifications`, `checkin`, `mock`)
- `src/hooks`: cross-cutting hooks (`use-theme`, `use-mobile`)
- `src/assets`: static image assets (including landing hero screenshot)

Generated route tree:

- `src/routeTree.gen.ts` (auto-generated, not manually edited)

---

## 5. Routing and Navigation Architecture

The app uses TanStack file routes.

## 5.1 Root

- `src/routes/__root.tsx`
  - Registers global metadata and font/css links
  - Wraps app with providers:
    - `ThemeProvider`
    - `AuthProvider`
    - `NotificationProvider`
    - `InvoicesProvider`
  - Mounts global `Toaster`
  - Handles not-found rendering

## 5.2 Public routes

- `/` -> marketing landing page (`src/routes/index.tsx`)

## 5.3 Authentication routes

- `/login/admin` -> admin sign-in
- `/login/member` -> member sign-in

## 5.4 Admin protected area

- Layout route: `/admin` (`src/routes/admin.tsx`)
- Access control: redirects to `/login/admin` unless authenticated admin
- Sidebar navigation + content outlet

Admin child routes:

- `/admin` (dashboard)
- `/admin/reports`
- `/admin/members`
- `/admin/staff`
- `/admin/classes`
- `/admin/assignments`
- `/admin/check-in`
- `/admin/slots`
- `/admin/inventory`
- `/admin/billing`
- `/admin/payments`
- `/admin/salary`
- `/admin/notifications`

## 5.5 Member protected area

- Layout route: `/portal` (`src/routes/portal.tsx`)
- Access control: redirects to `/login/member` unless authenticated member

Member child routes:

- `/portal` (member home)
- `/portal/check-ins`
- `/portal/classes`
- `/portal/billing`
- `/portal/payments`
- `/portal/notifications`

---

## 6. Global State and Context Providers

## 6.1 Auth (`src/lib/auth.tsx`)

Provides:

- `user` (`id`, `email`, `name`, `role`)
- `isLoading`
- `signIn({ email, password, role })`
- `signOut()`

Storage:

- localStorage key: `forma.auth.user` (legacy key name, still functional)

Behavior:

- Mock auth validates password length (`>=4`)
- Derives display name from email prefix
- Stores session locally for app reload continuity

## 6.2 Theme (`src/hooks/use-theme.tsx`)

Provides:

- `theme` (`light` | `dark` | `system`)
- `setTheme(...)`

Storage:

- localStorage key: `gymos.theme`

Behavior:

- Adds/removes `dark` class on `document.documentElement`
- Uses system preference when theme is `system`

## 6.3 Notifications (`src/lib/notifications.tsx`)

Provides:

- `items`
- `unread(audience)`
- `markAllRead(audience)`
- `toggleRead(id)`
- `push(notification)`

Data source:

- Initialized from `notificationsSeed` in `src/lib/mock.ts`

## 6.4 Invoices (`src/lib/invoicesStore.tsx`)

Provides:

- `invoices`
- `setStatus(id, status)`

Data source:

- Initialized from invoice seed in `src/lib/mock.ts`
- Maintained in component state in-memory for runtime session

---

## 7. Domain Data and Models

Primary business data lives in `src/lib/mock.ts`.

### 7.1 Entity sets

- Members
- Trainers
- Staff
- Classes
- Slots
- Invoices
- Inventory
- Notifications
- Reporting/chart series (`revenue30d`, `checkInsByHour`, `planMix`, `retention12m`)

### 7.2 Check-in domain (`src/lib/checkin.ts`)

Implements runtime check-in state and operations:

- `initializeCheckIns()`
- `getTodayCheckIns()`
- `findMemberById()`
- `checkInMember()`
- `checkOutMember()`
- `toggleCheckInOut()`
- `getCurrentlyCheckedInCount()`
- `getTodayVisitsCount()`
- `getAverageSessionTime()`

Current model:

- In-memory mutable array (`checkInRecords`)
- No backend persistence yet

---

## 8. UI/UX Composition

## 8.1 Shared layout components

- `Topbar`: page title, user quick profile, notifications, theme switch, sign-out
- `AppSidebar`: admin/member navigation trees
- `AuthShell`: shared split-screen shell for login pages

## 8.2 Reusable UI primitives

The `src/components/ui` folder contains Radix/Tailwind composition components:

- Form controls (input/select/textarea/checkbox/radio/switch)
- Overlays (dialog/sheet/popover/alert-dialog)
- Navigation and structure (tabs/sidebar/menubar/dropdown/navigation-menu)
- Data display components (card/table/badge/chart wrappers)

## 8.3 Design system and theming

- Central tokens and theme variables are in `src/styles.css`
- Supports light and dark modes
- Landing page uses additional visual tokens (`landing-surface`, gradients, grain)

---

## 9. Feature Modules (Functional Summary)

## 9.1 Landing page (`/`)

- Marketing copy + CTA
- Header anchor navigation
- Hero image currently uses `src/assets/hero-dashboard.png`
- Theme toggle in header

## 9.2 Admin dashboard (`/admin`)

- Personalized greeting using authenticated user name
- KPI cards, revenue and check-in charts
- Recent check-ins and outstanding invoice panel
- Action buttons wired to logical route destinations

## 9.3 Members, staff, classes, inventory, slots

- CRUD-like local workflows implemented in UI
- Dialog-based create/edit patterns
- Search/filter interactions
- Toast confirmations for actions

## 9.4 Billing and payments

- Shared invoice state via `InvoicesProvider`
- Status updates and action buttons (`mark paid`, reminders, etc.)
- Export behavior implemented in billing view

## 9.5 Check-in operations

- Manual and QR simulation flow
- Check-in/check-out toggle behavior
- Activity timeline and stat cards

## 9.6 Notifications

- Audience-specific streams (admin/member)
- Mark-read, mark-all, and push behavior

## 9.7 Member portal

- Personalized welcome
- Class reservation flow
- Billing and payment views
- Notifications and check-in views

---

## 10. Build, Environment, and Deployment Behavior

## 10.1 Scripts

- `npm run dev` -> Vite dev server
- `npm run lint` -> ESLint
- `npm run format` -> Prettier
- `npm run build` -> production client + SSR build

## 10.2 Build output

- `dist/client` for client assets
- `dist/server` for SSR/worker assets
- Uses `.env` values during SSR build phase

## 10.3 Runtime requirements

- Node version must satisfy Vite 7 requirements
- SSR hydration-sensitive components must render consistently across server/client

---

## 11. Data Flow Summary

1. User loads route -> TanStack Router resolves route component
2. Root providers supply auth/theme/notifications/invoice context
3. Route components pull context + seed data
4. User actions mutate local state or provider state
5. UI updates immediately with optimistic/local-first behavior
6. Toasts provide operation feedback

Current persistence boundaries:

- Auth session persists in localStorage
- Theme preference persists in localStorage
- Most business data is runtime in-memory (until backend integration)

---

## 12. Architecture Constraints and Backend Integration Notes

Current constraints:

- No real backend persistence yet for members/classes/payments/check-ins
- Mock seed datasets are authoritative source at startup
- Some values are still static content in route screens by design

Backend/Firebase integration entry points:

- Replace `AuthProvider` sign-in/sign-out implementation
- Replace `mock.ts` seed usage with API/Firebase reads
- Replace `InvoicesProvider` state with backend source of truth
- Replace `NotificationProvider` push/read mutations with backend notifications
- Replace `checkin.ts` in-memory storage with persisted check-in service

Recommended migration strategy:

1. Keep context APIs stable; swap internals to async calls
2. Introduce typed service layer in `src/lib/services/*`
3. Add loading/error boundaries around all write actions
4. Add optimistic updates only where rollback handling exists

---

## 13. Security and Production Considerations

Before true production release:

- Replace mock auth with secure identity provider
- Move local business mutations to authenticated backend APIs
- Enforce role-based access at API layer (not only UI routing)
- Add input validation and server-side authorization
- Remove development/demo copy and fallback assumptions
- Introduce audit logging for billing/check-in/admin actions

---

## 14. Glossary of Key Files

- Routing root: `src/routes/__root.tsx`
- Router factory: `src/router.tsx`
- Route tree (generated): `src/routeTree.gen.ts`
- Auth state: `src/lib/auth.tsx`
- Invoices state: `src/lib/invoicesStore.tsx`
- Notifications state: `src/lib/notifications.tsx`
- Check-in domain: `src/lib/checkin.ts`
- Mock seed data: `src/lib/mock.ts`
- Global styles/theme: `src/styles.css`
- Admin layout guard: `src/routes/admin.tsx`
- Member layout guard: `src/routes/portal.tsx`

---

## 15. Current Status

The application is now functionally complete as a frontend ERP prototype with coherent UX flows and successful production build outputs.  
It is architected to support a clean migration to Firebase/backend services without redesigning route/UI contracts.
