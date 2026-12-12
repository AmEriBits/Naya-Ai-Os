# Backend API and Database Evolution

**Status:** a NestJS modular-monolith scaffold is present, but production workflow migration still requires an explicit boundary decision.

## Recommendation

Add NestJS as a gradual, versioned business API if GoShop expects the web app, admin app, mobile clients, and external integrations to share stable workflows. Do not make it a second database layer with parallel business rules.

Keep Supabase as the owner of the current web/admin flows: Postgres, Auth, Storage, Realtime, SQL migrations, row-level security (RLS), and transactional RPCs. The new modular-monolith scaffold uses PostgreSQL through Prisma as an independent migration target. Before production, decide whether NestJS will call Supabase with the caller's access token or own a separately governed PostgreSQL schema; never dual-write a workflow through both paths.

The repository now contains a NestJS scaffold at `apps/api/`. The web and admin clients still call Supabase tables and RPCs directly. NestJS Swagger documents only the new API routes, not those direct Supabase calls. Establish the intended boundary first, then move one complete workflow at a time; avoid a big-bang rewrite or two competing write paths.

## Current implementation compared with the diagrams

Statuses below describe the repository migrations and code. They do not prove that the migrations are applied to a hosted Supabase project.

| Diagram entity           | Repository status                                        | Current boundary or gap                                                                                                                           |
| ------------------------ | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `USERS`                  | Implemented through Supabase Auth plus `public.profiles` | Do not add a duplicate `public.users` table. Auth owns credentials and account identity.                                                          |
| `HOUSEHOLDS`             | Implemented                                              | Uses a text `service_area`; there is no `location geography` or map-based matching.                                                               |
| `HOUSEHOLD_MEMBERS`      | Implemented                                              | Membership and spending approval fields exist; household access is enforced by RLS/RPCs.                                                          |
| `AGENT_PROFILES`         | Partial                                                  | Applications are manually reviewed. `rating_average` exists, but there is no review workflow or business-document evidence model.                 |
| `RIDER_PROFILES`         | Not implemented                                          | Add only with an approved rider onboarding, verification, dispatch, and support workflow.                                                         |
| `NOTIFICATIONS`          | Partial                                                  | The table stores in-app event payloads and read state. Push/SMS scheduling, delivery attempts, retries, and an outbox are not implemented.        |
| `SHOPPING_REQUESTS`      | Implemented                                              | Supports the current request flow and optional budget. Requests do not link to meal plans.                                                        |
| `REQUEST_ITEMS`          | Implemented                                              | Normalized item rows include quantity, unit, brand preference, and substitution preference.                                                       |
| `QUOTES` and quote items | Implemented for the beta                                 | `quotes` and normalized `quote_items` store item prices, availability, ETA, and expiry. The current total is the sum of item prices.              |
| `ORDERS`                 | Partial                                                  | Acceptance creates one order in `awaiting_payment`. There are no separate delivery-fee or platform-fee fields and no payment-provider transition. |
| `ESCROW_PAYMENTS`        | Schema only                                              | A table exists, but no provider, safeguarded-funds arrangement, or collection flow is connected.                                                  |
| `AGENT_PAYOUTS`          | Schema only                                              | A table exists, but no payout provider or payout workflow is connected.                                                                           |
| `REFUNDS`                | Schema only                                              | A table exists, but dispute resolution does not execute or reconcile a provider refund.                                                           |
| `PAYMENT_TRANSACTIONS`   | Schema only                                              | Append-only provider-event scaffolding exists. It is not a double-entry accounting ledger and does not prove that money moved.                    |
| `QUALITY_CHECKS`         | Not implemented                                          | No quality-check workflow or evidence lifecycle exists.                                                                                           |
| `DELIVERIES`             | Not implemented                                          | No delivery/rider workflow or delivery-proof storage exists.                                                                                      |
| `DISPUTES`               | Partial                                                  | Disputes and operator resolution notes exist. Resolution does not itself issue a refund.                                                          |
| `REVIEWS`                | Not implemented                                          | There is no review table or completed-order review flow. Do not present `rating_average` as a user-validated rating.                              |
| `HOUSEHOLD_MEMORY`       | Not implemented                                          | Requires explicit consent, retention, correction, and deletion rules before storing inferred household preferences.                               |
| `MEAL_PLANS`             | Not implemented                                          | A future product capability; no household meal-plan workflow or request linkage exists.                                                           |
| `BUDGETS` and `EXPENSES` | Not implemented                                          | A request budget is not a budget ledger or a recorded household expense.                                                                          |
| `BILLS`                  | Not implemented                                          | No bill schedule, reminder, or payment-record workflow exists.                                                                                    |
| `FAMILY_EVENTS`          | Not implemented                                          | No calendar, recurrence, or reminder workflow exists.                                                                                             |
| `SERVICE_REQUESTS`       | Not implemented                                          | No home-service or errands workflow exists.                                                                                                       |

Supporting tables already in the migrations but not prominent in the diagrams include `request_inputs`, `ai_request_usage`, `admin_users`, `order_events`, and `order_basket_changes`.

## Reconcile the diagrams before adding schema

1. **Keep one identity source.** Map the diagram's `USERS` to `auth.users` plus `public.profiles`; do not duplicate Supabase Auth users.
2. **Keep quote items relational.** The diagram's JSON `item_breakdown` is not the current model. `quote_items` provides constraints and item-level availability; keep it authoritative.
3. **Be precise about totals.** Current quote totals are item-price sums. There is no separately quoted delivery fee, so do not label them guaranteed all-in totals. Add fees only with a reviewed quote contract, server-side calculation, snapshot, and household-facing disclosure.
4. **Treat payment tables as scaffolding.** The escrow, payout, refund, and payment-transaction tables do not implement escrow. The payment-event table is an append-only integration history, not a financial ledger. Select the provider and obtain the required legal/compliance review before enabling collection, release, refunds, or payouts.
5. **Do not imply document verification.** The current vendor state represents GoShop's manual application review. A future verification system should record each check and its evidence separately, with private storage and an audit trail; CAC registration is one possible check, not a requirement for every informal business.
6. **Treat geography as a product and privacy change.** Current matching uses service-area text. Geocoding or PostGIS matching needs a defined location source, consent, precision/retention policy, index strategy, and fallback for vendors without map coordinates.
7. **Promote tables with workflows.** Every new entity needs an owner, lifecycle, authorization rules, audit/retention policy, constraints, indexes, and tests—not only columns copied from a diagram.

## Proposed API boundary

- Add a NestJS workspace application (for example `apps/api`) only after the boundary is agreed. Use `/v1` business routes and generate OpenAPI/Swagger from the NestJS DTOs and route decorators.
- Start with health/readiness and authenticated identity endpoints, then document and migrate one request-to-quote workflow. Candidate operations include household request creation/listing, quotes for a request, vendor quote submission, and household quote acceptance.
- Have the API validate Supabase bearer tokens and make user-scoped Supabase calls. Keep `create_shopping_request`, `submit_quote`, `accept_quote`, and other database RPCs as the transaction and authorization boundary until a replacement is designed and proven equivalent.
- Keep Supabase Realtime subscriptions during migration if needed, but move writes for a migrated workflow behind NestJS so there is one supported command path. Do not dual-write from the browser and API.
- Document authentication, request/response DTOs, pagination, status transitions, and a consistent error format in Swagger. Generate a typed frontend client only after the first contract is stable.
- Do not choose an ORM or direct database connection for the first slice. Existing SQL migrations, RLS policies, and RPCs are authoritative; an ORM must not silently bypass or duplicate them.
- Decide hosting, secrets, CORS, rate limits, structured logging, and alerting before deploying the service. Swagger UI should not expose operational secrets or privileged internal routes.

## Phased rollout

### Phase 0 — Inventory and architecture decision

- Keep this document as the schema/API baseline.
- Decide whether NestJS becomes the canonical business API, with Supabase remaining the data/auth platform.
- Select the first end-to-end workflow and define its OpenAPI contract, authorization rules, and parity tests.
- Make no schema changes in this phase.

### Phase 1 — NestJS foundation

- Create the NestJS workspace app and generated Swagger/OpenAPI document.
- Add health/readiness, Supabase token validation, a minimal authenticated `GET /v1/me`, DTO validation, consistent errors, request IDs, and safe configuration.
- Add unit/e2e coverage for missing, invalid, and valid sessions; verify that a household cannot access another household's records.
- Keep existing application flows on Supabase until the foundation and deployment are verified.

### Phase 2 — Request-to-quote vertical slice

- Move one complete flow behind NestJS: household requests, vendor quote submission, quote comparison data, and quote acceptance.
- Call the existing RLS-protected queries/RPCs with the caller's identity; retain database transactions for quote expiry and one-order-only acceptance.
- Keep Realtime where it currently provides updates. Remove the browser's direct writes for each migrated command only after parity and failure behavior are tested.
- Publish Swagger as the contract and check the generated frontend types against it.

### Phase 3 — Trust and operational reliability

- Replace generic “verified” implications with explicit manual-approval language and documented checks.
- Add private vendor evidence and auditable check outcomes before introducing CAC or other identity badges.
- Add a notification outbox with idempotent enqueueing, provider attempts, retry/backoff, and delivery state before promising push/SMS.
- Add reviews only after completed orders, with one review policy, eligibility checks, moderation, and a count-backed aggregate.

### Phase 4 — Fulfillment

- Define vendor delivery versus customer pickup, then rider dispatch and operational ownership.
- Add delivery, rider, quality-check, and proof-of-delivery records together with RLS, evidence storage, transitions, and support procedures.
- Do not create rider tables before the corresponding workflow can be operated and supported.

### Phase 5 — Payments

- Choose a provider and confirm the permitted funding/settlement model with the provider and appropriate local counsel.
- Map signed webhooks, idempotency, retries, reconciliation, partial refunds, payout failures, and post-payout disputes to the existing scaffolding.
- Decide whether a separate double-entry accounting ledger is required; do not treat `payment_transactions` as one.
- Enable money movement only after sandbox, failure, and reconciliation tests pass.

### Phase 6 — Household roadmap

Design meal plans, budgets/expenses, bills, family events, household memory, and home-service requests as separate product increments. Define consent, data minimization, retention, deletion, and access rules for each before adding tables or AI behavior.

## Decision still open

The NestJS scaffold exists, but the repository remains Supabase-first for the current web/admin flows. The next implementation decision should be the API boundary and the request-to-quote slice—not which tables can be copied from the diagrams.

![alt text](<GOSHOP ai-2026-11-19-155122.png>) ![alt text](<GOSHOP ai-2026-11-19-155045.png>) ![alt text](<GOSHOP ai-2026-11-19-155004.png>)

[text](<../../Downloads/GOSHOP ai-2026-11-19-155129.mmd>)
[text](<../../Downloads/GOSHOP ai-2026-11-19-155053.mmd>) [text](<../../Downloads/GOSHOP ai-2026-11-19-155014.mmd>)
