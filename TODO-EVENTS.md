# Events & Ticketing Roadmap — PRINT X ADS.LK

Separate tracking list for the **Events & Ticketing** module (`frontend/src/app/events/*`, `frontend/src/app/tickets/*`, `frontend/src/app/admin/*`, and `backend/src/modules/{events,ticketing,payments,ledger,settlements,organizers}`).

---

## Completed Features

### Public / Buyer Experience
- [x] **Event Listing & Detail Pages** (`frontend/src/app/events/page.tsx`, `frontend/src/app/events/[slug]/page.tsx`) — Live event catalog from NestJS + PostgreSQL (`GET /v1/events`, `GET /v1/events/:slug`) with cover images (`Event.imageUrl`), tier prices, and remaining/sold-out badges.
- [x] **10-Minute Atomic Ticket Holds** (`frontend/src/app/events/[slug]/TicketPicker.tsx`, `POST /v1/ticketing/holds`) — Conditional atomic SQL decrement (`available >= qty`), live `MM:SS` countdown timer, and automatic 1-minute `@Cron` expired-hold release (`HoldReleaseService`).
- [x] **Guest Checkout & Idempotency** (`frontend/src/app/api/events/checkout/route.ts`, `POST /v1/ticketing/checkout`) — Server-side price recomputation, `Idempotency-Key` duplicate prevention, hold validation, and Brevo confirmation emails.
- [x] **PayHere Sandbox Card Portal Redirect** (`POST /v1/payments/session`, `frontend/src/app/checkout/return/CheckoutReturnContent.tsx`) — Signed PayHere MD5 session generation, form POST redirect to `https://sandbox.payhere.lk/pay/checkout`, and return status polling.
- [x] **Bank Transfer Receipt Upload** (`/api/storage/upload`, `Payment.receiptUrl`) — Uploads bank slip/PDF and persists booking as `PENDING_MANUAL_REVIEW` / `MANUAL_REVIEW` until staff reconciliation.
- [x] **Self-Service Ticket Viewer & Signed QR Codes** (`frontend/src/app/tickets/[reference]/TicketViewer.tsx`, `POST /v1/ticketing/booking/lookup`) — Booking lookup by `reference + email`, HMAC-signed QR tokens served only after `CONFIRMED`, and WhatsApp share link.
- [x] **OTP Booking Recovery** (`frontend/src/app/tickets/recover/RecoveryFlow.tsx`, `POST /v1/ticketing/recovery/request` & `/verify`) — 6-digit email OTP with attempt/rate limiting to recover all bookings for an email address.

### Admin & Backend Core
- [x] **Staff Authentication & RBAC** (`backend/src/modules/identity/identity.module.ts`, `backend/src/common/auth.guard.ts`, `frontend/src/app/api/admin/auth/route.ts`) — Argon2id staff login, `px_staff_session` cookie bridging, role enforcement (`SUPER_ADMIN`, `EVENT_MANAGER`, `FINANCE_STAFF`, `CHECKIN_OPERATOR`), and audit logging.
- [x] **Admin Events Management** (`frontend/src/app/admin/events/page.tsx`) — Create/edit events, cover image upload, publish/unpublish toggle, add/edit/delete tiers, per-event **Stats** modal (`GET /v1/admin/events/:id/stats`), and manual expired-hold release.
- [x] **Admin Bookings Management** (`frontend/src/app/admin/bookings/page.tsx`) — Filter/search bookings, inspect bank receipts, confirm/reconcile payments (`POST /v1/payments/:id/reconcile`), and cancel bookings with automatic inventory restoration (`POST /v1/ticketing/admin/bookings/:id/cancel`).
- [x] **Admin Attendees & Gate Check-In** (`frontend/src/app/admin/attendees/page.tsx`) — Attendee filtering, one-click check-in (`POST /v1/ticketing/admin/tickets/:id/checkin`), and QR token / ticket code scanner input (`POST /v1/ticketing/checkin`) with atomic duplicate-scan prevention.
- [x] **Organizers, Ledger & Settlements Backend** (`organizers.module.ts`, `ledger.module.ts`, `settlements.module.ts`) — Organizer CRUD (`/admin/settings`), PayHere IPN handler (`POST /v1/payments/payhere-notify`), immutable double-entry ledger (`CASH_CLEARING`, `PLATFORM_COMMISSION`, `ORGANIZER_PAYABLE`), and `/v1/settlements` APIs.
- [x] **Automated Unit & Integration Tests** (`backend/src/events-ticketing.integration.spec.ts`, `frontend/src/lib/events-checkout-integration.test.ts`, `frontend/src/lib/events-acid.test.ts`).

---

## Remaining Tasks (To Do)

### 1. Admin Portal — Finish Wiring Secondary Pages to NestJS APIs (High Priority)
- [x] **Migrate `/admin/categories` Mutations to NestJS:** Replace `POST /api/events/store` (`action: "update_event_tiers"`, which currently returns `410 Gone`) in `frontend/src/app/admin/categories/page.tsx` with `fetchAdminEvents()`, `addEventTier()`, `updateEventTier()`, and `deleteEventTier()` from `frontend/src/lib/admin-api.ts`.
- [x] **Migrate `/admin/payments` Event Actions to NestJS:** Replace `POST /api/events/store` (`confirm_booking` / `reject_booking`, which currently returns `410 Gone`) in `frontend/src/app/admin/payments/page.tsx` with `fetchAllPayments()`, `reconcilePayment()`, and `cancelAdminBooking()` from `frontend/src/lib/admin-api.ts` (while keeping invitation order confirmations on `/api/orders/store`).
- [x] **Migrate `/admin` Dashboard & `/admin/reports` Direct Reads:** Switch `frontend/src/app/admin/page.tsx` and `frontend/src/app/admin/reports/page.tsx` from the legacy `GET /api/events/store?bookings=1` proxy directly to `fetchAdminEvents()` and `fetchAdminBookings()` in `frontend/src/lib/admin-api.ts`, then remove `/api/events/store` and `/api/events/cart-interest`.

### 2. Data Consistency & Production Payment Hardening (High Priority)
- [x] **Remove R2 Booking Write Fallback in Checkout:** Remove the `commitTicketBookingTransaction` R2 fallback in `frontend/src/app/api/events/checkout/route.ts` (or restrict R2 fallback strictly to read-only event display) so bookings are never split between R2 and PostgreSQL where `TicketViewer` and `RecoveryFlow` cannot find them.
- [x] **Disable Sandbox Simulation Buttons in Production:** Gate the local `Simulate Success` / `Simulate Failure` buttons in `frontend/src/app/events/[slug]/TicketPicker.tsx` behind `NEXT_PUBLIC_PAYMENT_SANDBOX === "true"` so production visitors only see the real PayHere card checkout and Bank Transfer options.
- [ ] **Configure Live PayHere & Public IPN Webhook (`payhere-notify`):**
  - Switch `PAYMENT_SANDBOX=false` and set production `PAYHERE_MERCHANT_ID`, `PAYHERE_MERCHANT_SECRET`, and strong random `QR_HMAC_SECRET` / `SESSION_SECRET` in Vercel.
  - Set `PAYMENT_NOTIFY_URL=https://<your-domain>/v1/payments/payhere-notify` and verify end-to-end automatic `CONFIRMED` status + Brevo/outbox ticket email delivery upon PayHere `status_code=2` callback.
  - Ensure Vercel `DATABASE_URL` uses the Supabase Transaction Pooler (`:6543/postgres?pgbouncer=true`).

### 3. Refunds, Settlements & Finance Workflows (Medium Priority)
- [x] **Build Admin Organizer Settlements UI:** Add a Settlements & Payouts tab/page in `/admin` wired to the existing helpers in `frontend/src/lib/admin-api.ts` (`fetchSettlements`, `calculateSettlement`, `approveSettlement`, `markSettlementPaid`) so finance staff can calculate net payouts after platform commission and mark organizer settlements paid.
- [x] **Implement Captured-Payment Refund Endpoint & UI:** Add `POST /v1/payments/:id/refund` in `backend/src/modules/payments/payments.module.ts` (and a Refund action in `/admin/bookings` / `/admin/payments`) to mark captured payments/bookings `REFUNDED`, post reversing double-entry `LedgerEntry` rows, invalidate tickets, and optionally restore tier inventory.

### 4. Event-Day Gate Operations & Buyer UX Polish (Nice to Have)
- [x] **Camera QR Scanner at Gate (`/admin/attendees`):** Add device camera barcode/QR scanning (using `BarcodeDetector` / lightweight WebRTC reader) feeding directly into `checkInByQrToken()` (`POST /v1/ticketing/checkin`) for mobile gate staff, alongside the existing text/hardware-scanner input.
- [x] **Downloadable / Printable PDF Ticket Pass:** Add a "Download / Print Ticket PDF" button in `frontend/src/app/tickets/[reference]/TicketViewer.tsx` containing event details, seat/tier info, and high-contrast QR codes for offline venue entry.
- [x] **Automated WhatsApp / SMS Outbox Delivery:** Wire `NotificationsModule` (`backend/src/modules/notifications/notifications.module.ts`) to Twilio WhatsApp or Notify.lk SMS so `TICKETS_ISSUED` notifications send automatically on payment confirmation without requiring manual WhatsApp link clicks.
- [x] **Real PostgreSQL CI E2E Test Job:** Add a GitHub Actions job running `events-ticketing` E2E tests against an ephemeral Postgres service container (`prisma db push` + `jest`) on every pull request.
