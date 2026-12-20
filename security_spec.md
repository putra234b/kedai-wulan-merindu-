# Security Specification — Kedai Wulan Merindu

## 1. Data Invariants
1. **Default Deny**: Every unmatched path is denied read and write.
2. **Public Catalog vs Private PII**: Only `settings/public`, `categories`, `menu_items`, `tables`, and `gallery_items` are publicly readable (with bounded `list` limits). None contain customer PII.
3. **Strict Email/Password Provider Lock**: Staff access requires `request.auth.token.firebase.sign_in_provider == 'password'`. OAuth (including Google) and anonymous tokens are rejected for all privileged rules.
4. **UID-Pinned RBAC Source of Truth**: Staff roles (`OWNER`, `ADMIN`, `KASIR`, `DAPUR`) are stored in `/staff/{emailSlug}` (keyed by lowercase email with `_at_` / `_dot_` / `_`). Every active staff check verifies `isActive == true`, `email.lower() == request.auth.token.email.lower()`, AND `uid == request.auth.uid`. `staff.uid` and `staff.email` are immutable after creation.
5. **One-Time Verified Bootstrap Owner**: `apcreative1503@gmail.com` may claim the initial `OWNER` document **once** only when `sign_in_provider == 'password'`, `email_verified == true`, and `!exists(/staff/apcreative1503_at_gmail_dot_com)`. Claiming sets `settings/public.ownerClaimed = true` (which must remain `true` on all subsequent settings writes).
6. **Zero Public Sign-Up & Self-Lockout Guards**: Only an active `OWNER` may create, update, or delete other `/staff` records (provisioning Auth credentials via an ephemeral secondary Firebase app). Owners cannot demote, deactivate, or delete their own account. Passwords are never stored in Firestore.
7. **Kitchen Financial Isolation**: `DAPUR` cannot read or write `/transactions`, `/settings`, `/staff`, `/stock_logs`, and cannot modify `paymentStatus`, `total`, `subtotal`, or `items` on `/orders`. `DAPUR` may ONLY update `status` (to `SEDANG_DIMASAK` or `SIAP_DISAJIKAN`), `kitchenSubStatus`, and `updatedAt` on non-terminal orders.
8. **Cashier Scope**: `KASIR` may read orders and create `/transactions`, update order `paymentStatus` / `status`, and update `/order_status`. `KASIR` cannot edit `/menu_items`, `/categories`, `/tables`, `/gallery_items`, `/settings`, or `/staff`.
9. **Order Creation Integrity**: Customers place orders without sign-in, strictly constrained to `status == 'PESANAN_BARU'`, `paymentStatus == 'BELUM_BAYAR'`, `kitchenSubStatus == 'MENUNGGU'`, bounded `items` (`1 <= size <= 50`), strictly valid fields (`hasOnly`), server timestamps (`createdAt == request.time`), and atomic creation of a matching PII-free `/order_status/{trackingToken}` document via `existsAfter`.
10. **PII-Free Tracking**: `/order_status/{trackingToken}` supports `get` only (no `list`) with token length `>= 12`, and stores zero customer names, phone numbers, or addresses.
11. **Terminal State Locking & Immutable Ledger**: `DAPUR` cannot reopen `SELESAI` or `DIBATALKAN` orders; `/transactions` and `/stock_logs` are append-only (`update: if false`).
12. **Strict Temporal, Path & Size Hardening**: `createdAt == request.time` on create; `createdAt == existing().createdAt` and `updatedAt == request.time` on update. Every single-document ID passes `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars) and every string has explicit `.size()` bounds.

## 2. Attack Payloads (Verified Denied)
1. **Self-Privilege Escalation**: Unprivileged user writes `/staff/{ownSlug}` with `role: "OWNER"`.
2. **Unverified Bootstrap Owner Spoof**: Request with `email: "apcreative1503@gmail.com"`, `sign_in_provider: "password"`, and `email_verified: false`.
3. **Non-Password Provider Bypass**: Request authenticated with `sign_in_provider: "google.com"` attempting to read `/orders` or `/staff`.
4. **UID Mismatch / Pre-Registration Spoof**: Password user whose `uid` does not match pinned `staff/{slug}.uid`.
5. **Owner Self-Demotion / Self-Delete**: Active `OWNER` updating their own `role` to `KASIR`, `isActive` to `false`, or deleting their own `/staff` doc.
6. **Public Order PII Scraping**: Anonymous user calls `list` on `/orders`.
7. **Public Order Single-Doc Read**: Anonymous user calls `get` on `/orders/{orderId}`.
8. **Tracking Token Enumeration**: Anonymous user calls `list` on `/order_status`.
9. **Unbounded Catalog List**: Anonymous user calls `list` on `/categories` without `limit <= 100`.
10. **Pre-Paid Order Forgery**: Anonymous user creates `/orders/{id}` with `paymentStatus: "LUNAS"` or `status: "SELESAI"`.
11. **Shadow Field Injection**: Anonymous or staff user writes `isVerified: true` / `discount: 999999` on `/orders/{id}` or `/menu_items/{id}`.
12. **Kitchen Financial Tampering**: `DAPUR` updates `/orders/{id}` changing `total: 0` or `paymentStatus: "LUNAS"`.
13. **Kitchen Ledger Read**: `DAPUR` reads `/transactions` or `/transactions/{id}`.
14. **Cashier Menu Price Tampering**: `KASIR` updates `/menu_items/{id}` changing `price: 1`.
15. **Terminal Order Reopen by Kitchen**: `DAPUR` updates an order with `status: "SELESAI"` back to `SEDANG_DIMASAK`.
16. **ID Poisoning & Timestamp Spoofing**: Document creation with 500-char ID or backdated `createdAt`.
