# Infrastructure

Deployment configuration and environment-specific operations belong here. The Supabase project definition, migrations, and deployable backend functions are under `backend/supabase/`; run Supabase CLI commands with `--workdir backend`. The household/vendor web app (`apps/web/`) and restricted operations console (`apps/admin/`) are separate deployable Next.js applications.

Never commit production secrets. Frontend variables prefixed with `NEXT_PUBLIC_` are public client configuration, not secrets. Model-provider keys belong only in Supabase Edge Function secrets, never in either web app's environment.

The `apps/api/` modular-monolith scaffold has a local Docker image and PostgreSQL/Redis services in the root `docker-compose.yml`. The API container runs Prisma migrations before starting.

Production deployment remains an architecture decision:

- Keep the current Supabase-backed web/admin flows isolated from the NestJS API until a workflow is migrated.
- Store API secrets in the selected cloud secret manager.
- Configure PostgreSQL backups, Redis persistence, health probes, logs, and alerts.
- Use a managed PostgreSQL service and a managed Redis service for production.
- Deploy the mobile app through EAS Build and keep the API URL in `EXPO_PUBLIC_API_URL`.
