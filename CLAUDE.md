# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Event Participants Count System (EPCS) is a monorepo for managing government events and tracking participant attendance through multiple methods including self-registration, AI-powered headcount, and manual counting.

### Architecture

- **Monorepo Structure**: Uses pnpm workspaces and Turbo for orchestration
- **Apps**:
  - `admin-web`: React/Vite admin dashboard for event management
  - `manager-mobile`: Mobile app for event managers (currently only admin-web implemented)
  - `participant-mobile`: Mobile app for participants (currently only admin-web implemented)
- **Packages**:
  - `@epcs/types`: Shared TypeScript types
  - `@epcs/ui-react`: React component library
- **Backend**: Supabase (PostgreSQL + Edge Functions)
- **AI Integration**: Gemini API for headcount analysis

### Key Technologies
- React 19 with Vite
- TypeScript 5.8
- Supabase for backend/auth
- React Query for state management
- Recharts for data visualization
- Lucide React for icons

## Commands

### Development
```bash
# Install dependencies
pnpm install

# Start all apps in development mode (parallel)
pnpm dev

# Start specific app
cd apps/admin-web && pnpm dev
```

### Build & Deploy
```bash
# Build all packages and apps
pnpm build

# Deploy Supabase edge functions (preferred method)
pnpm deploy:functions
# Requires SUPABASE_PROJECT_REF environment variable

# Alternative deployment methods
SUPABASE_PROJECT_REF=<project_ref> bash scripts/deploy-edge-functions.sh
bash scripts/deploy-edge-functions.sh -p <project_ref>
```

### Supabase Management
```bash
# Reset database (from infra/supabase/)
supabase db reset

# Deploy specific edge function
supabase functions deploy ai-headcount
```

### Code Quality
```bash
# Lint all packages (when tooling is added)
pnpm lint

# Run tests (when tooling is added)
pnpm test

# Default linting/formatting commands
eslint --fix
prettier --write
```

## Key Configuration Files

- `turbo.json`: Turbo build pipeline configuration
- `pnpm-workspace.yaml`: Workspace definitions
- `.env.local`: Contains `GEMINI_API_KEY` for AI integration

## Database & Backend

- **Supabase Project**: Handles authentication, database, and edge functions
- **Main Tables**: Events, Participants, Registrations, Ministries, Agencies, Attendance Records
- **Row Level Security (RLS)**: Enforces role-based access (Admin, Ministry, Manager, Participant)
- **Edge Functions**: AI headcount processing using Gemini API

## Admin Web App Features

### Admin Users
- Full event management (CRUD)
- Ministry/agency management
- Event manager assignments with bulk import (Excel/CSV)
- User management for ministry users
- Comprehensive reports and analytics
- AI-powered participant counting

### Ministry Users
- Limited to events within their ministry
- Event management and manager assignment
- Access to reports for their events

## API Structure

- Base path: `/api/v1`
- Authentication: Supabase JWT (Bearer token)
- Comprehensive REST API documented in `API-DOC.md`
- Supports pagination, filtering, and sorting
- Role-based access control via RLS

## Development Guidelines

### Coding Standards
- TypeScript with 2-space indentation
- Functional React components only
- PascalCase for components (`ComponentName.tsx`)
- camelCase for utilities/hooks (`utilityName.ts`)
- Use Tailwind utility classes in JSX
- Prefer named exports; avoid anonymous default exports for shared packages
- Keep UI components presentation-only

### Testing
- Use Vitest/Jest for unit tests under `tests/`
- Mirror source paths (`tests/pages/admin/EventList.test.tsx`)
- Name tests `*.test.ts(x)`
- Target ≥70% coverage on new modules
- Cover auth, reporting, and headcount flows

### Commits & PRs
- Use Conventional Commits (`feat:`, `fix:`, `chore:`) with scope
- Example: `feat(admin): drilldown report`
- One logical change per commit
- Include tests or screenshots for UI changes
- Ensure affected apps build locally before review

### Security
- Never commit secrets (use environment variables or Supabase secrets)
- Enforce role-based access via RLS
- Sanitize and validate uploaded media and metadata

## Current Implementation Status

### Completed Features (Frontend + Backend)
- **Authentication**: Sign-in, password reset, ministry user invitations
- **Events**: Full CRUD with filters, publish/archive, details view
- **Manager Assignments**: View, assign/unassign, bulk import via CSV
- **Reports**: Event participants count with drilldown, CSV exports
- **Ministries & Agencies**: Full CRUD operations
- **Self-Registration**: Participant registration with validation
- **Storage**: Event banner uploads with signed URLs

### In Progress/Planned
- Mobile apps (`manager-mobile`, `participant-mobile`) are Flutter stubs
- Manager media upload flow (backend complete, UI pending)
- Bulk agency import UI (backend complete)
- Additional UX polish and error handling

## Development Notes

- Most features use live APIs with graceful mock fallbacks
- Mock data still used in `apps/admin-web/constants.tsx` for some areas
- The project uses workspace references for internal packages (`@epcs/types`, `@epcs/ui-react`)
- All timestamps use ISO 8601 (UTC) format
- File uploads use Supabase Storage with signed URLs
- Global toast notifications via `useNotify` hook

## Important Files to Understand

- `API-DOC.md`: Complete API specification
- `FEATURES.md`: Feature breakdown by user role
- `USER-STORIES.md`: Current implementation progress
- `AGENTS.md`: Repository guidelines and conventions
- `apps/admin-web/App.tsx`: Main routing and role-based access
- `apps/admin-web/constants.tsx`: Mock data and navigation structure
- `packages/types/src/index.ts`: Shared type definitions
- `infra/supabase/`: Database migrations and edge functions