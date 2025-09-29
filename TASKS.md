# Project Tasks — Admin Web App (Role-Based)

Derived from the current UI and routes in `apps/admin-web` and the role-based feature list in FEATURES.md.

## Supabase/DB (Backend)
- Design schema for ministries, agencies, events, event_managers, event_manager_assignments, ministry_users, participants, registrations, ai_headcounts, vc_details, contacts; add enums for event status and manager status; create indexes on FK columns and common filters (date, status, ministry_id).
- Author initial migration `infra/supabase/migrations/0001_init.sql` with tables, constraints, and sample data that mirrors mocked constants; include seed script for local dev.
- Implement RLS policies for each table to enforce roles: Admin full access; Ministry scoped to their ministry_id; Manager scoped to assigned events; Participant scoped to own registrations.
- Add database views/materialized views for reporting aggregates (event_counts_by_ministry, ai_headcount_breakdown_by_agency_location) to accelerate dashboards.

## Auth & Roles (Backend)
- Configure Supabase Auth with role claims (admin, ministry, manager, participant) stored in `auth.users` metadata and mapped to RLS checks.
- Implement admin user bootstrap and secure password reset flows; document how to promote a user to admin/ministry.
- Build invitation flow for Ministry Users (email OTP or magic link) from Admin UI; auto-assign ministry_id on accept.

## API (Service Layer)
- Events API: list with filters (search, ministry_id, date, status), get by id (includes contacts, VC details, assigned managers), create/update/delete, publish/archive; enforce per-role permissions.
- Manager assignment API: assign/unassign managers to event, bulk import managers via Excel/CSV upload with validation and preview; returns normalized managers list.
- Ministries/Agencies API: CRUD for ministries and child agencies; search and pagination; soft delete with referential checks.
- Ministry Users API: CRUD, invite, activate/deactivate; role restricted to admin.
- Reports API: event participants count dataset, self-registered participants dataset, drill-down endpoint returning breakdown by agency and location with statuses.
- Participants API: list by event, registration details; export CSV for self-registered list.
- Storage API helpers: issue signed URLs for banner uploads and media attachments; validate mime types and size limits.

## Admin Web (Frontend)
- Replace all mocks with live APIs using React Query in pages: Dashboard, EventList, EventForm, EventView, ManagerManagement, ManagerForm, MinistryManagement, UserManagement, MinistryUserForm, Reports, Profile; add error, loading, and empty states.
- Dashboard: fetch KPI counts and chart series for completed events; wire quick actions to routes; show recent activity from backend logs.
- Event List: implement filters bound to query params; connect row actions (View/Edit/Delete) to API; add delete confirmation and toast feedback.
- Event Form: dynamic Agency select based on Ministry; integrate file input to call bulk manager import API; maintain assigned managers table with remove action; submit create/update to API and redirect.
- Event View: fetch event by id with contacts, VC details, assigned managers; keep Edit CTA; handle not-found with back to list.
- Manager Management: list with filters by ministry and status; Add Manager action routes to form; persist via API.
- Ministry/Agency Management: list ministries and nested agencies; Add Ministry flow; edit/delete actions with validation on dependencies.
- Ministry Users: list with search; Add User and Edit flows; activate/deactivate; invite via backend.
- Reports: participants count table with filters; drill-down modal data from API; self-registered table by event with export CSV.
- Profile: bind to Supabase user profile; update display name; implement Change Password via auth API; keep email read-only.

## Ministry Web (Frontend)
- Ensure ministry routes only include Dashboard, Event Management, Managers, Reports; hide Admin-only nav links; verify role guard on routes and API calls.
- Decide event details behavior: add `events/view/:id` route for ministry or disable the View action in `EventList` for ministry; implement chosen path consistently.

## Edge Functions (AI Headcount)
- Implement `infra/supabase/functions/ai-headcount` to accept media references, validate GPS/timestamp, call AI provider, return count + confidence + breakdown; log processing metadata.
- Add endpoint in API to submit headcount result to `ai_headcounts` table and associate with event; expose in Reports and Event View where applicable.

## Storage & Media (Backend)
- Create Supabase Storage buckets: `event-banners` and `event-media`; set policies for upload/read per role; add lifecycle rules for retention.
- Implement signed URL workflow in Admin Event Form for banner upload; validate on server; store URL on event record.

## Reporting & Analytics
- Create SQL views for KPI metrics used on Dashboard (upcoming, ongoing, completed events, total managers); expose via API endpoints used by charts.
- Implement export endpoints for CSV in Reports (participants count, self-registered list); include filters in export.

## Testing & QA
- Add unit tests for React pages using Vitest to cover data fetching and UI states; target ≥70% coverage on new modules under `apps/admin-web/tests`.
- Add API integration tests (Jest or Vitest) for Events, Ministries/Agencies, Ministry Users, Reports; validate RLS behavior with different role tokens.
- Add E2E tests (Playwright/Cypress) for Admin flows: create event, assign managers, view reports, manage ministry users; add Ministry flow scenarios.

## DevOps & CI/CD
- Configure CI to run lint, type-check, unit/integration tests, and build for `apps/admin-web`; set up Supabase migration checks and seed on preview.
- Manage environment variables and Supabase secrets; document `pnpm dev|build`, `supabase db reset`, `supabase functions deploy ai-headcount`.
- Add preview deployments with seeded demo data for reviewers; include test user roles and credentials in docs.

## Documentation & DX
- Update README with role-based features and how to run Admin vs Ministry experiences; link to FEATURES.md and API docs.
- Generate and publish OpenAPI spec for the service layer; include examples for each endpoint; add Postman/Insomnia collection.
- Maintain MIGRATION.md with new migrations and breaking changes; ensure import paths use `@epcs/types` and `@epcs/ui-react`.
