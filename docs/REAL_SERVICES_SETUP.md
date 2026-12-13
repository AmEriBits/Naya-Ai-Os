# GoShop live service configuration

The API reads secrets only from its server environment. Do not put provider
secrets in `apps/web/.env.local`, mobile configuration, source code, or chat.

## 1. Configure the Supabase API credentials

The project is linked to `rnvipvgpfizqiglamyuj`. In Supabase Dashboard, open
**Project Settings → API Keys**, rotate the secret key that was shared in chat,
and put the replacement in `apps/api/.env`:

```dotenv
SUPABASE_SECRET_KEY=<new-rotated-secret-key>
```

The secret key bypasses row-level security. The API uses it only
for verified provider webhooks and trusted server-side writes; normal household
and vendor reads continue to use the caller's Firebase token and Supabase RLS.

## 2. Apply the database migrations

Install the Supabase CLI with Homebrew if it is not installed:

```sh
brew install supabase/tap/supabase
```

Then from the repository root:

```sh
supabase migration list --remote --workdir backend
supabase db push --remote --workdir backend
```

The push command applies pending files in `backend/supabase/migrations` to the
linked GoShop project. Review the target printed by the CLI before accepting.
The latest migration adds review and decision history, credit and repayment
ledger records, one-time checkout redemption audit, vendor-managed branches,
and settlement reconciliation records and API routes.

## 3. Configure Paystack test mode

In the Paystack dashboard, switch to **Test mode** and copy the secret key
(`sk_test_...`). Add it only to the API server environment:

```dotenv
PAYSTACK_SECRET_KEY=sk_test_...
```

Configure the webhook URL as `https://<api-host>/api/v1/webhooks/paystack`.
Paystack sends the signature in `x-paystack-signature`; GoShop verifies it
against the raw request body and independently verifies successful charges.
Keep test and live keys separate; switching to live requires a deliberate
deployment change.

## 4. Configure MarketMate AI

Create an OpenAI API key for the server and set:

```dotenv
OPENAI_API_KEY=<server-api-key>
OPENAI_MODEL=gpt-4o-mini
```

AI calls are quota-checked against the authenticated GoShop profile. If no key
is configured, the API returns a service-unavailable error and does not return
sample interpretations.

Restart the API after editing `apps/api/.env`. Production deployments must set
the same values in the host's encrypted environment/secrets settings.

## Workflow limits in this V1

KYC and employment records are persisted and can be reviewed through the
admin-only API routes. They are not yet connected to an identity bureau,
employer payroll, or government verification service. GoShop Flex applications
are explicitly reviewed by an admin; the V1 does not make automated lending
decisions. Repayment mandates are recorded as pending until a debit-mandate
provider is connected. Settlement records are real database records but need a
settlement process to generate them. Group buying needs its own contribution,
participant, and closing workflow before checkout can be enabled.
