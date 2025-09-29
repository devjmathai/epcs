# Monorepo Migration Notes

This document summarizes the migration from a single-app repo to a PNPM + Turborepo monorepo with Supabase infra.

## Overview
- Added workspaces and build orchestration.
- Introduced `apps/` (app surfaces) and `packages/` (shared code) folders.
- Scaffolded Supabase schema and an Edge Function for AI headcount.

## New Structure
- Root
  - `package.json`, `turbo.json`, `pnpm-workspace.yaml`
  - `apps/`
    - `admin-web/` (current React UI; hosts both Admin and Ministry roles)
    - `manager-mobile/` (Flutter stub)
    - `participant-mobile/` (Flutter stub)
  - `packages/`
    - `types/` (domain models exported as `@epcs/types`)
    - `ui-react/` (shared UI components exported as `@epcs/ui-react`)
  - `infra/supabase/` (DB schema, RLS, Edge Functions)

## File Moves (selected)
- App shell and routes: `App.tsx` → `apps/admin-web/App.tsx`
- Entrypoints: `index.html`, `index.tsx` → `apps/admin-web/`
- Pages: `pages/**` → `apps/admin-web/pages/**`
- Layouts: `components/layout/**` → `apps/admin-web/components/layout/**`
- UI components: `components/ui/**` → `packages/ui-react/src/**`
- Types: `types.ts` → `packages/types/src/index.ts`
- Services: `services/geminiService.ts` → `apps/admin-web/services/geminiService.ts`

## Supabase
- Schema + RLS: `infra/supabase/migrations/0001_init.sql`
- Edge Function (mocked): `infra/supabase/functions/ai-headcount/`

2025-09-27
- 0009_events_banner_path.sql: Add `banner_path` column to `events` to persist event banner storage path.
 - 0010_reporting_views.sql: Add reporting views (v_event_self_registered_counts, v_event_latest_ai, v_event_ai_by_location, v_event_ai_by_agency) and optional MVs with indexes; include refresh helper.
 - 0011_scheduler_refresh_mvs.sql: Enable pg_cron and schedule hourly refresh of report MVs.
 - 0012_event_summary_view.sql: Add consolidated `v_event_summary` for efficient event list reporting.

## Commands
- Install (workspace): `pnpm install`
- Dev (all): `pnpm dev`
- Dev (admin web): `cd apps/admin-web && pnpm dev`
- Build (all): `pnpm build`

## Notes & Next Steps
- Legacy root `components/`, `pages/`, etc., are preserved for reference and will be removed after validation.
- Admin web now consumes `@epcs/types` and `@epcs/ui-react`; update additional imports as new packages are added.
- Wire Supabase auth, storage, and real APIs; replace mocks in constants and services.
- Ministry experience is consolidated into `apps/admin-web` behind role-based routing and navigation.
- Scaffold Flutter apps using generated OpenAPI clients.

## Consolidation Decision
- The separate `apps/ministry-web` stub was removed. Ministry is served from `apps/admin-web` using `MinistryLayout` and role-gated routes. Security is enforced server-side (RLS), with frontend role checks for UX.

## Breaking Changes
- New import paths: use `@epcs/types` and `@epcs/ui-react` instead of relative imports to `types` and `components/ui`.
- Env: prefer `import.meta.env` in web; avoid `process.env` in browser code.
