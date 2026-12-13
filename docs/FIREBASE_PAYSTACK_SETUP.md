# Firebase Auth and Paystack Test Setup

This setup keeps the existing Supabase Postgres marketplace and uses Firebase
Authentication for household and vendor sign-in. Paystack checkout is started
server-side and remains in test mode until a separate production review.

## Required project settings

### Firebase

1. Create a Firebase project and register a Web app.
2. Enable Email/Password sign-in. Enable Google sign-in only if it will be used
   for this pilot.
3. Add `localhost` and the staging/production hostnames to Firebase
   Authentication's authorized domains.
4. In the Supabase dashboard, open **Authentication → Third-Party Auth**, add
   Firebase, and enter the project ID `goshop-dev-1234`. The local Supabase
   configuration is already set to trust this Firebase project.
5. Ensure Firebase users receive the `role: "authenticated"` custom claim
   required by Supabase's Data API. This must be set by trusted server code or a
   Firebase Authentication function, never by browser code. GoShop includes a
   Firebase Auth user-created function for this claim. From the repository
   root, deploy it with `firebase deploy --only functions:setSupabaseAuthenticatedRole`.
   Firebase may prompt you to enable billing before deploying Cloud Functions.

Supabase integration needs the `202612130001_firebase_auth.sql` schema migration
before it is enabled. Current
GoShop rows reference Supabase Auth UUIDs and policies use `auth.uid()`, while
Firebase tokens use Firebase UIDs. The migration must preserve existing UUID
record IDs, map Firebase UIDs to GoShop profiles, and update RLS and RPC identity
checks to resolve the authenticated profile. Do not remove or weaken RLS to
make Firebase tokens work.

## Paystack test credentials

1. Create or use a Paystack account and switch to Test Mode.
2. Obtain the test secret key (`sk_test_...`) and create a webhook signing secret
   (`whsec_...`) in the dashboard.
3. Configure the webhook URL after the server endpoint is deployed. Localhost
   cannot receive Paystack webhooks directly; use a staging URL or a secure
   tunnel for development.
4. Copy this app's template to `apps/web/.env.local`, then fill in Firebase's
   Web app values (already entered for the GoShop Dev project) and the Paystack test secrets. Keep `PAYSTACK_SECRET_KEY` and
   `PAYSTACK_WEBHOOK_SECRET` server-only; do not commit `.env.local` or send
   either value in chat.

Paystack initialization must calculate the charge from the accepted order on
the server, use a unique reference, and persist it before returning the checkout
URL. A browser callback is not proof of payment: verify with Paystack and accept
only a verified event with matching reference, NGN amount, and success status.
Do not allow vendor fulfilment to start from a client-side success screen.

## Order-flow boundary

For this first integration, Paystack covers **GoShop Pay now** only. Flex/Pay
Month End and Group Buying remain separate flows and must not be marked paid by
a Paystack callback. Real collection, vendor payouts, refunds, or safeguarded
funds require separate provider, commercial, and legal decisions; test-mode
checkout does not approve the production funds flow.

## Local configuration needed to activate

- Firebase Web app configuration and Firebase Project ID.
- Supabase project URL and publishable/anon key for the matching staging
  project.
- Paystack test secret key and webhook signing secret.
- A deployable Firebase trusted function for the Supabase `authenticated`
  custom claim, unless an existing trusted server already sets it.
