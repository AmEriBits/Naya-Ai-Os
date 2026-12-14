# GoShop OS

Mobile-first household marketplace foundation built from the GoShop Lovable preview, supplied data model, and payment event design. It deliberately starts with a real household request → verified vendor quote → household acceptance workflow and loads no sample marketplace records.

## Repository layout

- `apps/web/`: Next.js App Router application for the public site and household/vendor workspaces.
- `apps/mobile/`: Expo/React Native customer application with Expo Router, TanStack Query, and Zustand.
- `apps/admin/`: separately built and deployed Next.js operator console. Access is confirmed by Supabase database authorization, not by the app URL.
- `apps/api/`: NestJS modular-monolith API scaffold with domain modules, Prisma/PostgreSQL, Redis/BullMQ, JWT access/refresh tokens, and OpenAPI.
- `packages/`: shared types, Zod validation, API client, business rules, design tokens, and web/mobile UI packages.
- `backend/supabase/`: existing Supabase migrations, RLS/RPC logic, Edge Functions, and project configuration.
- `infrastructure/`: deployment and environment operations documentation.
- Root `pnpm-workspace.yaml` and `turbo.json`: pnpm/Turborepo workspace orchestration.

This is a monorepo: the web, mobile, admin, and API applications are independently deployable, while shared packages are maintained in one repository. The API is a modular monolith: domain modules compile into one service and can be split later without changing the repository boundary.

## Vercel web deployment

The GoShop web app lives in `apps/web`. In the Vercel project settings, set **Root Directory** to `apps/web`, choose the **Next.js** framework preset, and leave Output Directory at the framework default (`.next`). The app's `vercel.json` runs the workspace install and web build from the repository root. Add the web app's environment variables in Vercel; never add `.env.local` files or server secrets to Git.

The household/vendor web application uses Firebase Authentication and the NestJS API for profile, workspace, and shopping operations. The API forwards each Firebase token to Supabase, where existing row-level security and transactional RPCs remain in force. The separate admin application under `apps/admin` still uses its existing Supabase client.

## Local setup

Requirements: Node 22 or newer, pnpm 11, a Firebase project, and a Supabase project.

1. Use the configured Supabase project and apply all migrations in order from `backend/supabase/migrations/`.
2. Copy `apps/web/.env.example` to `apps/web/.env.local` and set the Firebase web configuration, `NEXT_PUBLIC_API_URL=http://localhost:3002/api`, and `NEXT_PUBLIC_ADMIN_URL=http://localhost:3001`. The web app does not need Supabase credentials. Copy `.env.example` to `apps/admin/.env.local` and set its Supabase URL/key for the separate admin app.
3. Install dependencies from the repository root with `pnpm install`.
4. Copy `apps/api/.env.example` to `apps/api/.env` and configure the Firebase project ID, Supabase URL and publishable key, plus any server-only integration keys you use.
5. Add a Firebase Admin service-account JSON outside the repository, then set `GOOGLE_APPLICATION_CREDENTIALS` in `apps/api/.env` to its absolute path. The API uses this credential to add the Supabase `authenticated` claim after Firebase verifies the user; no Firebase Cloud Function is required. Never commit or share this credential.
6. Run the API with `pnpm dev:api` at `http://localhost:3002/api` and the household/vendor web app with `pnpm dev` at `http://localhost:3000`.
7. Enable Email/Password and Google providers in Firebase Authentication, add local and staging domains to Firebase Authorized domains, and configure Firebase as a third-party provider in Supabase Authentication. Household users create their household after sign-in; vendor applicants remain pending until an operator verifies them. Signup draft data only prefills onboarding and never grants access.
8. Set `OPENAI_API_KEY` and optional `OPENAI_MODEL` in `apps/api/.env` for MarketMate AI; the browser never receives the AI key. A database-enforced limit allows 30 list interpretations per authenticated user each UTC day.
9. Grant admin access only to a trusted operator, using the Supabase SQL editor after confirming the user ID: `insert into public.admin_users (user_id, granted_by) values ('<operator-user-uuid>', '<granting-operator-uuid>');`. The admin role cannot be self-selected or self-granted.

Add the local development URL and the exact staging URL to Supabase Auth's redirect allowlist. Use the Supabase CLI with the backend work directory, for example `supabase --workdir backend link --project-ref <project-ref>`, followed by `supabase --workdir backend db push`.

For Firebase Authentication and Paystack test checkout setup, see [`docs/FIREBASE_PAYSTACK_SETUP.md`](docs/FIREBASE_PAYSTACK_SETUP.md). The Supabase profile-mapping migration and API-side Firebase Admin role assignment must be configured before Firebase users can access shared database records. Keep Paystack credentials in the API environment only.

## Modular monolith and mobile development

The API scaffold is available at `apps/api/` and uses PostgreSQL through Prisma, Redis through BullMQ, Zod validation, JWT access/refresh-token rotation, and Swagger at `/docs`.

1. Copy `.env.example` to `.env` and replace the local secrets.
2. Start PostgreSQL and Redis with `docker compose up -d postgres redis`.
3. Run `pnpm install`.
4. Run `pnpm build:packages`.
5. Run `pnpm --filter @naya/api prisma:migrate`.
6. Run `pnpm dev:api` at `http://localhost:3002`.
7. Run `pnpm dev:mobile` for Expo development.

The API modules currently include identity/auth, household, commerce, fulfillment, intelligence/AI, payments, credit, notifications, analytics, and background jobs. Only health, JWT login/refresh/logout, and quote-total calculation are implemented. Other module endpoints intentionally return `501 Not Implemented` until their workflow is migrated.

The mobile app currently provides a health check and local Zustand state. It is a foundation for Expo Router navigation, TanStack Query server state, and EAS builds—not a second implementation of the household/vendor web workflow.

## Implemented

- Firebase email/password and Google sign-in handlers, with Supabase third-party JWT support configured for the GoShop Firebase project.
- Household creation and membership-scoped request access.
- Vendor application and pending verification state.
- AI-assisted typed-list normalization with a human review step.
- Publishing actual shopping requests and reading live vendor responses.
- Per-item available/unavailable vendor pricing, server-computed quote totals, quote expiry, and request-scoped quote acceptance.
- RLS policies and server-side RPC checks for membership, vendor verification, quote submission, and single-order acceptance.
- Exact service-area request matching and realtime request/quote updates.
- Responsive household and vendor workspaces with real empty states and live database records.
- Separate restricted admin application under `apps/admin/`.
- Installable PWA shell for vendor phones/tablets, plus a desktop-friendly admin site. Push notifications are not yet connected, so background hardware alerts are not promised.
- Vendor fulfilment status transitions with an append-only order timeline.
- Vendor basket-change proposals with a household approval gate; declining pauses the order until the vendor revises and resubmits.
- Household delivery confirmation or issue reporting, vendor verification, and admin dispute-resolution notes through guarded RPCs.
- Admin read access to platform queues is gated by operator-granted membership in `admin_users`.
- Household signup and vendor applications through Firebase Authentication. The NestJS API creates the GoShop profile and routes the user to the household or vendor workspace; vendor applications remain pending until admin approval. Signup data prefills onboarding, and household delivery addresses are collected after sign-in.

## Local preview mode

Browser-local preview is disabled. The household/vendor app requires Firebase Authentication and the NestJS API for real accounts and workspaces; use the configured services for persistent, shared data.

## Not connected yet

Quote acceptance creates an order in `awaiting_payment`. Vendor work is blocked at that state: a verified payment backend must advance it to `confirmed` before shopping can start. During shopping, a vendor can propose item or price changes, but fulfilment pauses until a household approves; a decline requires the vendor to revise and resubmit. The app includes operational order states, disputes, and the escrow, payout, refund, and append-only payment event tables, but no payment provider or legally/contractually approved holding arrangement is connected. It therefore does not collect, hold, refund, or pay out funds. Never represent an internal database row or a payment provider's ordinary balance as escrow. Before launch, select a payment partner that explicitly supports the agreed safeguarded-funds flow, implement signed webhooks, idempotent collection/release/refund operations and reconciliation, and obtain appropriate local legal/compliance review.

The private beta is quote-only: accepting a quote creates the `awaiting_payment` record and does not collect payment or start shopping or delivery. The landing walkthrough and future-capability cards are illustrative concepts, not available services. Local preview mode is a separate demonstration and must not be used to represent staging behavior.

The admin verification and dispute tools are implemented for authenticated operator membership. The user ID must be provisioned out of band; do not expose `admin_users` writes to browser clients. The admin UI shows live orders and disputes, and records resolution notes, but an admin resolution does not itself execute a refund.

Before operating with real customers, add a provider-confirmed funding and settlement adapter, vendor delivery-address access only after funding, geocoded service-area matching, push/SMS outbox delivery, proof-of-delivery evidence storage, and a deployed rider/dispatch integration. Review the starter migrations against the existing Supabase project before applying them; they are not an in-place migration for the Lovable backend.
