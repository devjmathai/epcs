# Database Seeding Guide

This guide explains how to populate the EPCS database with comprehensive seed data for development and demonstration purposes.

## Overview

The seed data provides a complete, realistic dataset including:

- **8 Government Ministries** with 19 agencies
- **Hierarchical Locations** (8 states, 8 districts, 6 blocks)
- **10 Realistic Events** (3 upcoming, 2 ongoing, 5 completed)
- **30 Participants** with Indian names and demographics
- **130+ Event Registrations** across all events
- **15+ Attendance Records** (AI + Manual) for events
- **Demo Users** (Admins, Ministry users, Managers, Participants)
- **Event Assignments** linking managers to events
- **Media Assets** and AI analysis snapshots

## Quick Setup

### 1. Apply Database Migrations

```bash
# Navigate to the infra/supabase directory
cd infra/supabase

# Apply all migrations including seed data
supabase db reset

# Or apply individual migrations
supabase migration up
```

### 2. Create Demo Users

```bash
# Install dependencies (from project root)
cd /path/to/event-participants-count-system
pnpm install

# Set environment variables
export SUPABASE_URL="your-project-url"
export SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"

# Run the user creation script
node scripts/create-demo-users.js
```

### 3. Test the Application

Start the admin web app and log in with demo accounts:

```bash
cd apps/admin-web
pnpm dev
```

## Demo Login Accounts

### Admin Users
- **Email**: `admin@epcs.gov.in`
- **Password**: `password123`
- **Role**: Admin (full access)

### Ministry Users
- **Email**: `meity@epcs.gov.in`
- **Password**: `password123`
- **Role**: Ministry user (IT & Electronics)

- **Email**: `health@epcs.gov.in`
- **Password**: `password123`
- **Role**: Ministry user (Health & Family Welfare)

### Manager Users
- **Email**: `manager1@epcs.gov.in`
- **Password**: `password123`
- **Role**: Manager (National Informatics Centre)

- **Email**: `manager3@epcs.gov.in`
- **Password**: `password123`
- **Role**: Manager (National Health Authority)

### Participant Users
- **Email**: `participant1@example.com`
- **Password**: `password123`
- **Role**: Participant (self-registration)

## Seed Data Details

### Ministries and Agencies

**Ministry of Electronics & Information Technology**
- National Informatics Centre (NIC)
- Digital India Corporation
- Centre for Development of Advanced Computing (C-DAC)
- Standardisation Testing and Quality Certification (STQC)

**Ministry of Health & Family Welfare**
- National Health Authority (NHA)
- All Institute of Medical Sciences (AIIMS)
- Indian Council of Medical Research (ICMR)
- Food Safety and Standards Authority of India (FSSAI)

**Ministry of Education**
- University Grants Commission (UGC)
- All India Council for Technical Education (AICTE)
- National Council of Educational Research and Training (NCERT)
- Central Board of Secondary Education (CBSE)

*Plus 5 more ministries with their respective agencies*

### Sample Events

**Upcoming Events:**
- **Digital India Summit 2025** (2,500 expected participants)
- **National eHealth Conference** (1,800 expected participants)
- **National Education Technology Forum** (1,200 expected participants)

**Ongoing Events:**
- **Rural Development Congress** (1,500 expected participants)
- **AgriTech Innovation Expo** (2,200 expected participants)

**Completed Events:**
- **National Skill Development Workshop** (800 participants, AI count: 847-892)
- **Women Entrepreneurship Summit** (1,100 participants, AI count: 1,089-1,156)
- **Science & Technology Innovation Conference** (1,650 participants, AI count: 1,678)

### Location Hierarchy

**States**: Delhi, Maharashtra, Karnataka, Tamil Nadu, Gujarat, Rajasthan, West Bengal, Uttar Pradesh

**Districts** (sample):
- Delhi: New Delhi, Central Delhi, South Delhi
- Maharashtra: Mumbai City, Pune, Nagpur
- Karnataka: Bengaluru Urban, Mysore

**Blocks** (sample):
- New Delhi: Connaught Place, Khan Market
- Mumbai City: Bandra, Andheri
- Bengaluru Urban: Koramangala, Whitefield

### Participants Demographics

- **30 realistic participants** with Indian names
- **Diverse age groups**: 24-42 years
- **Gender distribution**: Mixed male/female
- **Categories**: General, SC/ST, Youth, Women
- **Contact details**: Realistic mobile numbers and emails

### Attendance & AI Data

- **AI Headcount Records**: Confidence scores 89-96%
- **Manual Counts**: For comparison with AI counts
- **Media Assets**: Sample storage paths for uploaded images
- **GPS Coordinates**: Realistic latitude/longitude for venues
- **Temporal Data**: Records spread across appropriate time periods

## Advanced Setup

### Custom Seed Data

To modify or extend the seed data:

1. Edit `infra/supabase/migrations/0015_comprehensive_seed_data.sql`
2. Adjust user profiles in `infra/supabase/migrations/0016_demo_users_and_assignments.sql`
3. Update the user creation script in `scripts/create-demo-users.js`

### Environment-Specific Data

For different environments (dev, staging, prod), you can:

1. Create environment-specific migration files
2. Use conditional logic in migrations based on environment variables
3. Maintain separate user creation scripts

### Cleanup

To reset and re-seed the database:

```bash
# Reset database (removes all data)
supabase db reset

# Or manually clear specific tables
supabase sql --file scripts/cleanup-seed-data.sql
```

## Data Relationships

The seed data maintains referential integrity:

```
Ministries → Agencies → Users (Ministry/Manager roles)
Events → Ministries (ministry_id)
Events → Locations (location_id)
Events → Assignments → Users (Managers)
Events → Registrations → Participants
Events → Attendance Records → Users (recorded_by)
Events → Media Assets → Users (uploaded_by)
Media Assets → AI Snapshots (analysis results)
```

## Troubleshooting

### Common Issues

1. **Foreign Key Violations**: Ensure migrations run in order
2. **User Creation Fails**: Check SUPABASE_SERVICE_ROLE_KEY permissions
3. **Authentication Issues**: Verify user emails are confirmed
4. **Missing Data**: Check if all migrations applied successfully

### Verification Queries

```sql
-- Check ministry and agency counts
SELECT m.name, COUNT(a.id) as agency_count
FROM ministries m
LEFT JOIN agencies a ON m.id = a.ministry_id
GROUP BY m.id, m.name;

-- Check event distribution by status
SELECT status, COUNT(*) FROM events GROUP BY status;

-- Check user role distribution
SELECT role, COUNT(*) FROM profiles GROUP BY role;

-- Check attendance records summary
SELECT
  e.title,
  COUNT(ar.id) as record_count,
  AVG(ar.count) as avg_count,
  AVG(ar.confidence) as avg_confidence
FROM events e
LEFT JOIN attendance_records ar ON e.id = ar.event_id
GROUP BY e.id, e.title;
```

This comprehensive seed data provides a realistic foundation for testing all aspects of the EPCS admin application.