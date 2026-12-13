# GoShop API v1

## Direction

The NestJS service is the versioned business API for the web and mobile apps.
Firebase Authentication owns sign-up, sign-in, Google identity, and password
recovery. NestJS verifies Firebase ID tokens. Supabase Postgres remains the
source of truth, and requests carry the caller's Firebase token through the
Supabase Data API so existing row-level security remains active. Do not use a
Supabase service-role key for household or vendor requests.

All business routes are under `/api/v1`. Swagger is available at `/docs`.
Clients send `Authorization: Bearer <Firebase ID token>`. The API must never
accept a household/vendor role supplied in a request body as authorization.

## Implemented foundation

| Endpoint | Purpose |
| --- | --- |
| `POST /api/v1/auth/profile` | Create or retrieve the GoShop profile for the authenticated Firebase identity. |
| `GET /api/v1/me` | Return the caller's profile and accessible household/vendor workspaces. |
| `GET /api/v1/households` | Read the caller's household memberships and household records. |
| `POST /api/v1/households` | Create a persistent household and owner membership. |
| `GET /api/v1/notifications` | Read the caller's persisted notification feed. |
| `PATCH /api/v1/notifications/:id/read` | Mark one caller-owned notification as read. |
| `POST /api/v1/intelligence/interpret-list` | Use the configured OpenAI service and GoShop's daily quota to interpret a real request list. |
| `GET /api/v1/analytics` | Return live household request, order, spend, repayment and credit-account totals from Postgres. |
| `POST /api/v1/orders` | Accept a valid quote and create its order. Repeating the quote acceptance returns the existing order. |
| `GET /api/v1/orders` | List orders visible to the caller. |
| `GET /api/v1/orders/:id` | Read an order and its event timeline. |
| `GET /api/health` | Liveness check. |

The profile bootstrap depends on the Firebase third-party auth configuration
and the `ensure_firebase_profile` Supabase migration being applied.

## V1 routes

| Endpoint | Function and current workflow |
| --- | --- |
| `POST /api/v1/kyc/submissions` | Store consent, document type and masked ID; creates a `pending` manual-review case. Raw ID documents are not stored here. |
| `GET /api/v1/kyc/status` | Return the caller's KYC cases. |
| `POST /api/v1/employment/verifications` | Submit employment type (company, military, police, banker, other), employer and consent for manual review. |
| `GET /api/v1/employment/verifications/:id` | Read a caller-owned verification case. |
| `PATCH /api/v1/admin/kyc/submissions/:id` | Admin-only manual KYC decision. |
| `PATCH /api/v1/admin/employment/verifications/:id` | Admin-only manual employment decision. |
| `GET /api/v1/credit/eligibility` | Report verification/account factors; it does not auto-approve or promise a limit. |
| `GET /api/v1/credit/account` | Read an approved account and available balance. |
| `POST /api/v1/credit/applications` | Submit after verified KYC and employment; remains pending until admin review. |
| `PATCH /api/v1/admin/credit/applications/:id` | Admin decision; approval creates/updates a credit account with the supplied limit. |
| `GET /api/v1/loans` | List caller-owned loans. |
| `GET /api/v1/repayments` | List caller-owned repayment schedule/history. |
| `POST /api/v1/repayment-mandates` | Record masked bank details and consent as a pending mandate; provider activation is not yet connected. Requires `Idempotency-Key`. |
| `GET /api/v1/merchants` | Browse verified and available vendors. |
| `GET /api/v1/merchants/:id/branches` | Browse active branches for a verified vendor. |
| `POST /api/v1/merchants/:id/branches` | Create a branch for the authenticated vendor’s own profile. |
| `PATCH /api/v1/merchants/:id/branches/:branchId` | Update or deactivate a branch owned by the authenticated vendor. |
| `POST /api/v1/orders/:id/checkout-authorisations` | Create Paystack or GoShop Flex checkout. Requires `Idempotency-Key`. Group buying is not enabled until group purchase records exist. |
| `POST /api/v1/checkout/redemptions` | Vendor/admin redeems a short-lived GoShop Flex cashier code. |
| `GET /api/v1/settlements` | Read settlement records scoped to the vendor/admin. |
| `GET /api/v1/admin/settlement-reconciliations` | Read admin reconciliation runs and their line items. |
| `POST /api/v1/admin/settlement-reconciliations` | Start a manual settlement reconciliation period. |
| `POST /api/v1/admin/settlement-reconciliations/:id/items` | Record matched/missing/amount/currency discrepancy rows. |
| `PATCH /api/v1/admin/settlement-reconciliations/:id/complete` | Close a reconciliation run as matched or with differences. |
| `POST /api/v1/webhooks/paystack` | Verify the raw-body HMAC and Paystack transaction before recording payment. This route uses provider authentication, not Firebase. |

The `202612130002_v1_verification_credit_checkout.sql` and
`202612130003_v1_lifecycle_audit_reconciliation.sql` migrations are applied to
the linked project. They define the records, RLS policies, dashboard aggregate,
checkout RPCs, review histories, credit decision snapshots, credit ledger,
repayment transactions, vendor branch management, checkout redemption audit,
and settlement reconciliation. Credit eligibility checks are persisted as
non-binding snapshots; they do not constitute credit approval.
KYC/employment checks are manual-review workflows for now. Credit offers need
an approved admin decision; the system does not calculate creditworthiness.
Bank mandate activation, merchant group purchases, delivery and settlement
generation still require their provider/operations workflows.

## API conventions

- Use Zod schemas for request validation and publish the schemas in Swagger.
- Return stable resource IDs, ISO 8601 timestamps, explicit currency codes,
  and workflow states. Use pagination for list endpoints.
- Order creation is naturally idempotent on the accepted quote, which is unique
  per order. Require an `Idempotency-Key` for checkout authorisation, cashier
  redemption, payment initialization, and mandate creation.
- Use `202 Accepted` for asynchronous verification/application work and expose
  a status resource for polling.
- Use consistent errors: `{ "statusCode": 400, "code": "VALIDATION_ERROR",
  "message": "...", "requestId": "..." }`.
- Enforce ownership and role access through the caller's Firebase token plus
  Supabase RLS. Verify merchant, household, and admin access server-side.
- Keep provider secrets on the server. A client callback is never evidence of
  payment; verify the provider event, amount, currency, reference, and order.
- GoShop Pay now, GoShop Flex / Pay Month End, and GoShop Group Buying are
  distinct payment paths. A Paystack event must not mark a Flex or group-buy
  commitment as paid.

## Local API configuration

Copy `apps/api/.env.example` to `apps/api/.env` and enter the matching Supabase
project URL and publishable/anon key. Firebase project ID is `goshop-dev-1234`.
Paystack checkout/webhooks also require a server-only `PAYSTACK_SECRET_KEY` and
`SUPABASE_SERVICE_ROLE_KEY`; never place these keys in the web/mobile app.
MarketMate AI requires the server-only `OPENAI_API_KEY` (and can use
`OPENAI_MODEL`).
The Firebase token must include the trusted `role: authenticated` claim for
Supabase Data API access.

The API currently has legacy Prisma/JWT scaffold files from the original
prototype. They are not loaded by the Nest application; the Firebase/Supabase
path above is authoritative. Do not run the old Prisma migration against the
GoShop Supabase project.
