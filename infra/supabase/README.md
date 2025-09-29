# Supabase Infrastructure

This folder contains database schema, policies, and Edge Functions for the Event Participants Count System.

Edge Functions live under `infra/supabase/functions/*` and are deployed using the helper script below. The legacy `supabase/functions/*` path is deprecated.

Quick start (requires Supabase CLI):
- `supabase start` – launch local stack
- `supabase db reset` – apply migrations
- Preferred: deploy all functions at once
  - `SUPABASE_PROJECT_REF=<project_ref> bash scripts/deploy-edge-functions.sh`
  - or `bash scripts/deploy-edge-functions.sh -p <project_ref>`

- Individual deploys (advanced):
  - `supabase functions deploy ai-headcount`
  - `supabase functions deploy events`
  - `supabase functions deploy assignments`
  - `supabase functions deploy registrations`
- `supabase functions deploy reports`
  - `supabase functions deploy ministries`
  - `supabase functions deploy agencies`
  - `supabase functions deploy storage`
- `supabase functions deploy profiles-admin`
- `supabase functions deploy ai-submit`
- `supabase functions deploy users-admin`
- `supabase functions deploy reports-refresh`
 - `supabase functions deploy invite-accept`

Secrets:
- Set `GEMINI_API_KEY` for the `ai-headcount` Edge Function.
  (Use: `supabase secrets set GEMINI_API_KEY=...`)
 - Set `APP_ORIGIN` (e.g., `https://admin.example.com`) for invite links returned by `ministry-users` when inviting/resending. Optional.

Auth & JWT:
- Functions require a Bearer token. Use supabase-js `supabase.functions.invoke()` from a signed-in session.
- App-specific claims expected in JWT app_metadata:
  - `app_role`: `admin|ministry|manager|participant`
  - `ministry_id`: UUID when `app_role = 'ministry'`

Scheduling (optional):
- If `pg_cron` is not available/enabled in your project tier, schedule `reports-refresh` Edge Function hourly via the Dashboard → Edge Functions → Schedules.
- Set a secret header for the schedule:
  - Set project secret `CRON_SECRET=<random>` (Secrets tab), then configure the schedule to send header `x-cron-secret: <same random>`.
- The function calls `refresh_report_materialized_views()` to refresh MVs used by reporting.

Invites & Acceptance
- `ministry-users` exposes `invite` and `resendInvite` (admin-only) and now also returns a code and `acceptLink` when `APP_ORIGIN` is set.
- `invite-accept` accepts code-based invitations without requiring a user session:
  - Request: `{ code: string, name: string, password: string }`
  - Effect: sets the user's password (admin API), upserts `profiles` with `full_name`, role `ministry`, `ministry_id` from invite, marks invite used.
  - Response: `{ ok: true }`
  - Table: `user_invites` tracks `{ code, user_id, ministry_id, expires_at, used_at }`. Only service role may access it.

Reports
- The `reports` Edge Function supports:
  - `eventParticipantsCount` (paginated list via view `v_event_summary`)
  - `drilldown` (returns `{ byLocation, byAgency }` for a given `eventId`)
    - By-location via `v_event_ai_by_location`
    - By-agency via `v_event_ai_by_agency` (joins `attendance_records` with `event_assignments.agency_id`)

Storage helper actions (storage function):
- `signBanner` → returns `{ uploadUrl?, path }` for `event-banners/` bucket
- `signMedia` → returns `{ uploadUrl?, path }` for `event-media/<eventId>/...`
- `registerMediaAsset` → inserts a row into `media_assets` after upload
- `registerBanner` → persists the uploaded banner path to `events.banner_path`
  - Request: `{ action: "registerBanner", eventId: "<uuid>", storagePath: "event-banners/<file>" }`
  - Validates object exists in `event-banners` bucket, then updates the event
