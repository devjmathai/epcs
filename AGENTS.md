# Repository Guidelines

## Project Structure & Module Organization
- Monorepo using workspaces and Turborepo.
- Apps: `apps/admin-web` (single web app hosting both Admin and Ministry roles), `apps/manager-mobile` (Flutter), `apps/participant-mobile` (Flutter).
- Packages: reserved for shared code (e.g., `packages/types`, `packages/ui-react`).
- Infra: Supabase schema and Edge Functions under `infra/supabase/`.
- Keep API clients in `packages/` (e.g., `api-client-ts`) and web app services under `apps/*/services/`.

## Build, Test, and Development Commands
- Root: `pnpm dev|build|test` (via Turborepo). App-specific: run inside each app (e.g., `apps/admin-web`: `pnpm dev`).
- Supabase: `supabase db reset`, `supabase functions deploy ai-headcount` (see `infra/supabase/README.md`).
- Add lint/test scripts when tooling is introduced; default to `eslint --fix` / `prettier --write`.

### Edge Functions Deployment
- A helper script exists to deploy all Edge Functions at once: `scripts/deploy-edge-functions.sh`.
- Preferred usage:
  - `SUPABASE_PROJECT_REF=<project_ref> bash scripts/deploy-edge-functions.sh`
  - Or `bash scripts/deploy-edge-functions.sh -p <project_ref>`
- A package script is also available: `pnpm run deploy:functions` (requires `SUPABASE_PROJECT_REF` env var).
- Use this script for every deployment instead of deploying functions one-by-one.

## Coding Style & Naming Conventions
- TypeScript, 2-space indentation, functional React components.
- Components: `PascalCase.tsx`; utilities/hooks: `camelCase.ts`.
- Keep UI components presentation-only; use Tailwind utility classes in JSX.
- Prefer named exports; avoid anonymous default exports for shared packages.

## Testing Guidelines
- Use Vitest/Jest for unit tests under `tests/`, mirroring source paths (`tests/pages/admin/EventList.test.tsx`).
- Name tests `*.test.ts(x)`; cover auth, reporting, and headcount flows.
- Target ≥70% coverage on new modules; enforce via CI when added.

## Commit & Pull Request Guidelines
- Conventional Commits (`feat:`, `fix:`, `chore:`) with scope (e.g., `feat(admin): drilldown report`).
- One logical change per commit; include tests or screenshots for UI changes.
- PRs must include intent, summary, test evidence, and link to `TASKS.md`/`FEATURES.md` items.
- Ensure affected apps build locally before requesting review.

## Security & Configuration Tips
- Never commit secrets. Store keys (e.g., `GEMINI_API_KEY`) in environment or Supabase secrets.
- Enforce role-based access via RLS (see `infra/supabase/migrations`).
- Sanitize and validate uploaded media and metadata.
