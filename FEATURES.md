# Admin Web App — Feature List By Role

This document captures the current UI feature set of the Admin web application, split by user role: Admin User and Ministry User. It is based on the present routes, layouts, and pages in `apps/admin-web`.

## Shared Foundation (Both Roles)
- Role-based navigation and routing (`apps/admin-web/App.tsx`).
- Left sidebar navigation with role-appropriate links (`apps/admin-web/constants.tsx`).
- Dark/light-friendly UI, responsive layout, top bar with notifications and user menu (layouts).
- Reports and dashboards use mocked data sources for now (`apps/admin-web/constants.tsx`).

## Admin User

### Dashboard & Overview
- Metrics: Upcoming, Ongoing, Completed events, and Total Event Managers (`apps/admin-web/pages/admin/Dashboard.tsx`).
- Participation bar chart for completed events: Expected vs Self-Registered vs AI Headcount.
- Recent Activity list and Quick Actions (Add Event, Assign Manager, View Reports).

### Event Management
- Event list with filters and actions (`apps/admin-web/pages/admin/EventList.tsx`).
  - Search by title.
  - Filter by Ministry, Status, and Date.
  - Actions per row: View details, Edit, Delete (UI action present).
- Create/Edit event form (`apps/admin-web/pages/admin/EventForm.tsx`).
  - Fields: Title, Type, Description, Ministry/Department, Venue, Start/End datetime, Expected participants, Banner upload.
  - Assign Event Managers by Agency:
    - Select Ministry → Agency filtered by ministry.
    - Upload Excel/CSV to add managers in bulk (mocked import to preview table).
    - Manage assigned managers list (remove rows).
- Event details view (`apps/admin-web/pages/admin/EventView.tsx`).
  - Summary: Title, Ministry, Date, Location, Expected Participants, Description.
  - Manager Details (tech/admin contacts), VC details (coordinator, phone, link).
  - Assigned Event Managers table (Name, Email, Agency).

### Event Managers
- Manager list and filters (`apps/admin-web/pages/admin/ManagerManagement.tsx`).
  - Search by name, filter by Ministry and Status.
  - Add Manager.
- Create/Edit Manager form (`apps/admin-web/pages/admin/ManagerForm.tsx`).
  - Fields: Name, Email, Mobile, Status.

### Ministry/Dept & Agency Management
- Manage ministries/departments and agencies (`apps/admin-web/pages/admin/MinistryManagement.tsx`).
  - Add Ministry.
  - (List/UI is currently a placeholder.)

### Ministry/Department Users
- Manage ministry/department users (`apps/admin-web/pages/admin/UserManagement.tsx`).
- Create/Edit ministry user (`apps/admin-web/pages/admin/MinistryUserForm.tsx`).
  - Fields: Name, Email, Role (Ministry User), Status.

### Reports & Analytics
- Event Participants Count report (`apps/admin-web/pages/admin/Reports.tsx`).
  - Filters: Search, Ministry, Date.
  - Table: Expected, Self-Registered, AI Headcount.
  - Drill-down modal: Breakdown by Agency and Location with status chips (Verified/Review).
- Self-Registered Participants report.
  - Filter by Event.
  - Table: Name, Mobile, Email, Age, Gender, Category, Registered On.

### Profile & Security
- Profile page to update name; email is read-only (`apps/admin-web/pages/admin/Profile.tsx`).
- Change Password section (Current/New/Confirm).

## Ministry User

### Dashboard & Overview
- Same dashboard as Admin (metrics and participation chart) (`apps/admin-web/App.tsx` routes reuse AdminDashboard).

### Event Management
- Event list with search and filters; create/edit events (`apps/admin-web/App.tsx` routes include `/events`, `/events/new`, `/events/edit/:id`).
- Note: Event details page is not routed for Ministry in current UI.

### Event Managers
- Manager list with search/filters; Add Manager (`apps/admin-web/pages/admin/ManagerManagement.tsx`).

### Reports & Analytics
- Access to Event Participants Count and Self-Registered Participants reports (same as Admin).

### Session
- Logout from user menu. No dedicated Profile/Change Password page in current Ministry layout.

## Role-Based Access Summary
- Only Admin sees: Ministry/Dept & Agency Management, Ministry/Department Users, Profile & Change Password.
- Shared: Dashboard, Event Management, Event Managers, Reports & Analytics.

## Notes & Gaps Observed
- Mock data is used for events, managers, participants, ministries, and agencies (`apps/admin-web/constants.tsx`).
- Components present but not linked in routes (possible future work): Location Management, Participant Management (`apps/admin-web/pages/admin/LocationManagement.tsx`, `apps/admin-web/pages/admin/ParticipantManagement.tsx`).
- Ministry role lacks a routed Event Details page; links in event list may not resolve for Ministry.
