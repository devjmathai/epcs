# User Stories — Event Participants Count System (Current Progress)

This document tracks user stories aligned with the implemented features to date. It will evolve as we replace mocks with live APIs and complete mobile apps.

## DONE (Frontend)
- Auth: Sign-in across roles (Supabase); password reset UI; ministry invite-accept UI stub.
- Events: List with filters + pagination + query params; create/update; delete; publish/archive; details view; success/error toasts.
- Assignments: View + assign/unassign managers in Event View.
- Reports: Event Participants Count (filters + drilldown modal); Self-Registered list; CSV exports with success/error toasts.
- Ministries & Agencies: CRUD (create/edit/delete) wired to API with toasts.
- Global confirm dialogs: destructive actions show consistent confirmation (delete/archive/unassign).
- Toast helper: useNotify hook provides success/error/info shortcuts; used across Events, Reports, Ministries & Agencies, and Registration.

## Authentication & Roles
- As a user, I can sign in with email and password so that I receive a JWT.
  - Status: Completed (Supabase Auth; password-only login wired across roles).
- As a user, I can reset my password so that I can regain access if I forget it.
  - Status: Frontend Completed (Reset UI in all role logins using Supabase reset link flow). Backend SMTP/config pending.
- As an invited Ministry User, I can accept an invitation and set my password/name.
  - Status: Backend Completed — Code-based acceptance implemented via `invite-accept` Edge Function; `ministry-users` returns `code` and `acceptLink` on invite/resend. Frontend UI is stubbed and can now call backend.
- As an Admin/Ministry/Manager/Participant, my role is enforced by RLS so that I only access permitted data.
  - Status: Completed. RLS (migration 0002) + profiles fallback (migration 0003) so roles persist without editing JWT. Role indicator added in UI.

## Admin — Events
- As an Admin, I can view a list of events with filters and sorting.
  - Status: Completed (Edge Function `events` list + UI wired; graceful mock fallback).
- As an Admin/Ministry, I can create and update events.
  - Status: Completed (Edge Function `events` create/update + UI wired in EventForm).
- As an Admin/Ministry, I can delete, publish, and archive events.
  - Status: Delete, Publish, Archive wired (UI) with optimistic updates; backend effects via Edge Functions.
- As an Admin/Ministry, I can view event details.
  - Status: Completed (Edge Function `events` get + UI wired in EventView).

## Admin/Ministry — Assignments
- As an Admin/Ministry, I can list assigned managers for an event.
  - Status: Completed (Edge Function `assignments` list + UI wired in EventView). Names/emails now included via profiles join (backend).
- As an Admin/Ministry, I can assign and unassign managers for an event.
  - Status: Completed (Edge Function `assignments` assign/unassign + UI wired in EventView).
- As an Admin/Ministry, I can bulk-commit a set of assignments.
  - Status: Completed (UI) — CSV upload → server preview → commit; toasts for success/error; requires saved event id.

## Participants — Self Registration
- As a Participant, I can self-register for an event by providing name and contact details.
  - Status: Completed — Registration UI wired to backend; validation, loading, and toasts added.
- As an Admin/Ministry, I can view a paginated list of self-registered participants for a given event.
  - Status: Completed (Edge Functions `registrations` list / `reports` selfRegistered + UI wired in Reports tab).
 - As an Admin/Ministry, I can export the self-registered list as CSV.
   - Status: Completed. UI calls server export (`reports` action exportSelfRegisteredCSV).

## Reports & Analytics
- As an Admin/Ministry, I can view the Event Participants Count report with Expected, Self-Registered, and AI Headcount.
  - Status: Completed (Edge Function `reports` eventParticipantsCount + UI wired).
- As an Admin/Ministry, I can drill down by Location to see AI headcount distribution.
  - Status: Completed — Edge Function `reports` drilldown returns both `byLocation` and `byAgency` distributions. Schema/view `v_event_ai_by_agency` added; UI modal can render by-agency.
 - As an Admin/Ministry, I can export the Event Participants Count as CSV.
   - Status: Completed. UI calls server export (`reports` action exportEventParticipantsCountCSV); exports respect live ministry/date filters.

## Storage & Media
- As an Admin/Manager, I can upload event banners and media with secure policies.
  - Status: Event banners completed — signed upload via `storage` Edge Function, preview + remove, public URL shown, and banner path persisted on the event record. Media flow (manager) pending.

## Ministries & Agencies
- As an Admin, I can manage ministries and agencies.
  - Status: Completed (UI CRUD) — Create/Edit/Delete wired to Edge Functions `ministries` and `agencies`; writes allowed for admin via RLS (migration 0004).
- As an Admin, I can select ministry/agency when creating an event.
  - Status: Completed — EventForm selects wired to live Ministries/Agencies APIs.
 - As an Admin, I can bulk import agencies via CSV/JSON with preview and commit.
   - Status: Backend Completed — `agencies` Edge Function supports `bulkPreview` and `bulkCommit` actions. UI pending.

## Mobile Apps
- As a Manager, I can log in and submit AI headcount for assigned events.
  - Status: Manager mobile app is a stub; admin-web has an AI headcount page that uses a mocked Edge Function.

## Manager Mobile App (Flutter) — In Progress

### Authentication & Profile
- As a Manager, I can log in with my assigned credentials to access the mobile app.
  - Status: Login UI implemented in admin-web (`ManagerLogin.tsx`); mobile app needs Flutter implementation.
- As a Manager, I can reset my password if I forget it.
  - Status: Password reset flow exists in admin-web; mobile app needs Flutter implementation.
- As a Manager, I can view and update my profile information.
  - Status: Profile page exists in admin-web (`pages/manager/Profile.tsx`); mobile app needs Flutter implementation.
- As a Manager, I can log out securely from the mobile app.
  - Status: Logout functionality exists in admin-web; mobile app needs Flutter implementation.

### Event Management & Assignment
- As a Manager, I can view a list of events assigned to me with filtering options (upcoming, today, completed).
  - Status: Dashboard with filtering implemented in admin-web (`ManagerDashboard.tsx`); mobile app needs Flutter implementation.
- As a Manager, I can see event details including title, ministry, date, location, expected participants, and banner.
  - Status: Event card display implemented in admin-web; mobile app needs Flutter implementation.
- As a Manager, I can view events I'm assigned to manage based on my role and ministry permissions.
  - Status: Backend RLS enforces assignment-based access; mobile app needs implementation.

### Event Information Updates
- As a Manager, I can update event information and details for events I'm assigned to manage.
  - Status: Update info functionality exists in admin-web with routing to `/event/{id}/update-info`; mobile app needs implementation.
- As a Manager, I can view and modify event status for assigned events.
  - Status: Event status management exists in admin-web; mobile app needs implementation.

### Media Capture & Management
- As a Manager, I can capture photos/videos during events using the mobile device camera.
  - Status: Not implemented; mobile-first feature requiring camera integration.
- As a Manager, I can attach GPS coordinates and timestamps to captured media automatically.
  - Status: Not implemented; requires mobile device location and metadata services.
- As a Manager, I can upload captured media to the event's media gallery with secure storage.
  - Status: Backend media upload via `storage` Edge Function exists; mobile UI needed.
- As a Manager, I can queue media uploads for later when offline and sync when connectivity returns.
  - Status: Not implemented; requires offline storage and sync mechanism.

### AI-Powered Headcount
- As a Manager, I can take photos of event crowds and submit them for AI headcount analysis.
  - Status: AI headcount service exists (`geminiService.ts` calls `ai-headcount` Edge Function); mobile UI needed.
- As a Manager, I can view AI headcount results with confidence scores for submitted photos.
  - Status: Response handling exists in admin-web; mobile UI for results display needed.
- As a Manager, I can submit multiple photos for the same event to improve accuracy.
  - Status: Backend supports multiple submissions; mobile batch upload UI needed.
- As a Manager, I can review and confirm AI headcount results before finalizing attendance numbers.
  - Status: Not implemented; requires confirmation workflow in mobile app.

### Manual Attendance Tracking
- As a Manager, I can manually input participant counts when AI analysis is not suitable.
  - Status: Not implemented; requires manual count input form in mobile app.
- As a Manager, I can record attendance by location/section within an event venue.
  - Status: Not implemented; requires location-based counting interface.
- As a Manager, I can edit and update manual attendance counts before submission.
  - Status: Not implemented; requires draft/edit functionality for manual counts.

### Offline Capabilities
- As a Manager, I can use the app in areas with poor connectivity and sync data later.
  - Status: Not implemented; requires offline data storage and sync mechanism.
- As a Manager, I can queue attendance submissions and media uploads for automatic sync when online.
  - Status: Not implemented; requires background sync service.
- As a Manager, I can view cached event information while offline.
  - Status: Not implemented; requires local data caching strategy.

### Reports & Analytics Access
- As a Manager, I can view basic attendance statistics for events I manage.
  - Status: Not planned for mobile app; admin-web provides comprehensive reporting.
- As a Manager, I can see real-time participation counts during ongoing events.
  - Status: Not implemented; requires real-time data updates in mobile app.

## Next Priorities
- **Manager Mobile App**: Implement Flutter app with core authentication, event listing, media capture, and AI headcount features.
- Admin UI: polish remaining UX (add global error banners where helpful); wire bulk agency import UI to backend.
- Profiles UI for role/ministry edit.
- Assignments list already includes names/emails (backend completed); wire UI as needed.
- Reports: by-agency drilldown completed (backend + API); ensure UI toggle/tab is polished.
- Storage: wire manager media upload + register asset flow (signed upload via `storage` function).
