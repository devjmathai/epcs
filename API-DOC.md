# API Documentation — Event Participants Count System (Draft)

This document specifies the planned HTTP API for the Event Participants Count System (EPCS), derived from TASKS.md. It defines endpoints, request/response JSON, and access notes. This is a draft to guide implementation and OpenAPI generation.

- Base path: `/api/v1`
- Auth: Supabase JWT (Bearer) in `Authorization` header.
- Format: JSON; timestamps are ISO 8601 (UTC).
- Pagination: `page` (1-based), `pageSize` (default 20, max 100). Responses include `total`, `page`, `pageSize`.
- Sorting: `sort` as `field:direction` (e.g., `startAt:desc`). Multiple sorts comma-separated.
- Errors: see Error model.

## Error Model

- 4xx/5xx responses use this shape:
```json
{
  "error": {
    "code": "string",
    "message": "Human-readable message",
    "details": { "optional": "object" }
  }
}
```

## Access Control (high level)

- Admin: full access.
- Ministry: limited to resources of their `ministryId`.
- Manager: limited to assigned events and related resources.
- Participant: limited to own registrations and public reads when allowed.

Role checks are enforced via Supabase RLS and verified in the service layer.

---

## Auth (Supabase)

Handled by Supabase. Client obtains a JWT using Supabase Auth flows. No custom login endpoints are defined here.

- Required header for protected endpoints: `Authorization: Bearer <jwt>`

---

## Events

### List Events
`GET /api/v1/events`

Query params:
- `q` (search by title)
- `ministryId`
- `status` (comma-separated; matches DB enum)
- `dateFrom`, `dateTo` (filter by `startAt`/`endAt` overlap)
- `page`, `pageSize`, `sort` (e.g., `startAt:desc`)

Response 200:
```json
{
  "data": [
    {
      "id": "uuid",
      "title": "string",
      "ministryId": "uuid|null",
      "description": "string|null",
      "venue": "string|null",
      "startAt": "2025-01-20T10:00:00Z",
      "endAt": "2025-01-20T12:00:00Z",
      "status": "draft|pending|approved|published|ongoing|completed|archived",
      "expectedParticipants": 200,
      "locationId": "uuid|null",
      "createdAt": "2025-01-01T08:00:00Z"
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 42
}
```

Access: Admin (all), Ministry (own), Manager (assigned), Participant (public read if policy allows).

### Get Event By ID
`GET /api/v1/events/{eventId}`

Query params:
- `expand` (comma-separated): `assignments,contacts,vc,counts`
  - `assignments` → assigned managers
  - `contacts` → technical/admin contacts (future table)
  - `vc` → VC details (future table)
  - `counts` → aggregates (self-registered, ai headcount)

Response 200:
```json
{
  "id": "uuid",
  "title": "string",
  "ministryId": "uuid|null",
  "description": "string|null",
  "venue": "string|null",
  "startAt": "2025-01-20T10:00:00Z",
  "endAt": "2025-01-20T12:00:00Z",
  "status": "published",
  "expectedParticipants": 200,
  "locationId": "uuid|null",
  "createdAt": "2025-01-01T08:00:00Z",
  "assignments": [
    { "userId": "uuid", "role": "manager" }
  ],
  "contacts": [
    { "type": "tech|admin", "name": "string", "email": "string", "phone": "string" }
  ],
  "vc": { "coordinator": "string", "phone": "string", "link": "string" },
  "counts": {
    "selfRegistered": 123,
    "aiHeadcount": { "count": 150, "confidence": 0.92, "status": "Verified|Review" }
  }
}
```

### Create Event
`POST /api/v1/events`

Request:
```json
{
  "title": "string",
  "ministryId": "uuid|null",
  "description": "string|null",
  "venue": "string|null",
  "startAt": "2025-01-20T10:00:00Z",
  "endAt": "2025-01-20T12:00:00Z",
  "expectedParticipants": 200,
  "locationId": "uuid|null"
}
```
Response 201:
```json
{ "id": "uuid" }
```

### Update Event
`PATCH /api/v1/events/{eventId}`

Request (any subset):
```json
{
  "title": "string",
  "description": "string|null",
  "venue": "string|null",
  "startAt": "2025-01-20T10:30:00Z",
  "endAt": "2025-01-20T12:30:00Z",
  "expectedParticipants": 220,
  "locationId": "uuid|null"
}
```
Response 200:
```json
{ "ok": true }
```

### Delete Event
`DELETE /api/v1/events/{eventId}`

Response 204 (no body).

### Publish Event
`POST /api/v1/events/{eventId}/publish`

Response 200:
```json
{ "status": "published" }
```

### Archive Event
`POST /api/v1/events/{eventId}/archive`

Response 200:
```json
{ "status": "archived" }
```

---

## Manager Assignments

### List Assignments
`GET /api/v1/events/{eventId}/assignments`

Response 200:
```json
{
  "data": [
    {
      "userId": "uuid",
      "role": "manager",
      "name": "string",
      "email": "string",
      "agencyId": "uuid|null"
    }
  ],
  "total": 1
}
```

### Assign Manager
`POST /api/v1/events/{eventId}/assignments`

Request:
```json
{ "userId": "uuid", "role": "manager" }
```
Response 201:
```json
{ "userId": "uuid", "role": "manager" }
```

### Unassign Manager
`DELETE /api/v1/events/{eventId}/assignments/{userId}`

Response 204.

### Bulk Import Managers (Preview)
`POST /api/v1/events/{eventId}/assignments:bulk-preview`

- Accepts CSV/Excel upload or JSON rows.
- Validates, normalizes, and returns a preview list with errors.

Request (JSON alternative to file upload):
```json
{
  "rows": [
    { "name": "string", "email": "user@example.com", "mobile": "string", "agencyId": "uuid|null" }
  ]
}
```
Response 200:
```json
{
  "preview": [
    { "name": "string", "email": "user@example.com", "mobile": "string", "agencyId": "uuid|null", "status": "ok", "normalized": { "userId": "uuid" } }
  ],
  "errors": [
    { "row": 2, "message": "Invalid email" }
  ]
}
```

### Bulk Import Managers (Commit)
`POST /api/v1/events/{eventId}/assignments:bulk-commit`

Request:
```json
{ "userIds": ["uuid", "uuid"] }
```
Response 200:
```json
{ "assigned": 2 }
```

---

## Ministries

### List Ministries
`GET /api/v1/ministries`

Query: `search`, `page`, `pageSize`, `sort`

Response 200:
```json
{ "data": [ { "id": "uuid", "name": "Ministry of X" } ], "page": 1, "pageSize": 20, "total": 3 }
```

### Create Ministry
`POST /api/v1/ministries`

Request:
```json
{ "name": "string" }
```
Response 201:
```json
{ "id": "uuid" }
```

### Update Ministry
`PATCH /api/v1/ministries/{ministryId}`

Request:
```json
{ "name": "string" }
```
Response 200:
```json
{ "ok": true }
```

### Delete Ministry (soft)
`DELETE /api/v1/ministries/{ministryId}`

Response 204.

---

## Agencies

### List Agencies
`GET /api/v1/agencies`

Query: `ministryId` (required to filter), `search`, `page`, `pageSize`, `sort`

Response 200:
```json
{
  "data": [ { "id": "uuid", "name": "Agency A", "ministryId": "uuid" } ],
  "page": 1,
  "pageSize": 20,
  "total": 10
}
```

### Create Agency
`POST /api/v1/agencies`

Request:
```json
{ "name": "string", "ministryId": "uuid" }
```
Response 201:
```json
{ "id": "uuid" }
```

### Update Agency
`PATCH /api/v1/agencies/{agencyId}`

Request:
```json
{ "name": "string" }
```
Response 200:
```json
{ "ok": true }
```

### Delete Agency (soft)
`DELETE /api/v1/agencies/{agencyId}`

Response 204.

---

## Ministry Users (Admin only)

### List Ministry Users
`GET /api/v1/ministry-users`

Query: `ministryId`, `search`, `status`, `page`, `pageSize`

Response 200:
```json
{
  "data": [
    { "id": "uuid", "name": "string", "email": "user@example.com", "ministryId": "uuid", "status": "Active|Inactive" }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 5
}
```

### Create (Invite) Ministry User
`POST /api/v1/ministry-users`

Request:
```json
{ "name": "string", "email": "user@example.com", "ministryId": "uuid" }
```
Response 201:
```json
{ "id": "uuid", "invite": { "sent": true } }
```

### Update Ministry User
`PATCH /api/v1/ministry-users/{id}`

Request:
```json
{ "name": "string", "status": "Active|Inactive" }
```
Response 200:
```json
{ "ok": true }
```

### Resend Invite
`POST /api/v1/ministry-users/{id}/invite:resend`

Response 200:
```json
{ "sent": true }
```

---

## Participants & Registrations

### List Participants (by Event)
`GET /api/v1/events/{eventId}/participants`

Query: `search`, `page`, `pageSize`, `sort`

Response 200:
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "string",
      "mobile": "string",
      "email": "string|null",
      "age": 28,
      "gender": "Male|Female|Other|Prefer not to say",
      "category": "General|SC/ST|Youth|Women",
      "registrationDate": "2025-01-19T14:00:00Z"
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 100
}
```

### Get Registration Details
`GET /api/v1/registrations/{registrationId}`

Response 200:
```json
{
  "id": "uuid",
  "eventId": "uuid",
  "participantId": "uuid|null",
  "registeredAt": "2025-01-19T14:00:00Z",
  "participant": {
    "id": "uuid",
    "name": "string",
    "email": "string|null",
    "mobile": "string"
  }
}
```

### Create Registration (Self-Registration)
`POST /api/v1/events/{eventId}/registrations`

Request:
```json
{
  "name": "string",
  "mobile": "string",
  "email": "string|null",
  "age": 28,
  "gender": "Male|Female|Other|Prefer not to say",
  "category": "General|SC/ST|Youth|Women"
}
```
Response 201:
```json
{ "registrationId": "uuid" }
```

### Export Self-Registered (CSV)
`GET /api/v1/events/{eventId}/participants:export`

Query: `format=csv` (default)

Response 200: CSV stream (Content-Type: `text/csv`).

---

## Reports

### Event Participants Count
`GET /api/v1/reports/event-participants-count`

Query: `q`, `ministryId`, `dateFrom`, `dateTo`, `page`, `pageSize`, `sort`

Response 200:
```json
{
  "data": [
    {
      "eventId": "uuid",
      "title": "string",
      "ministryId": "uuid|null",
      "date": "2025-01-20",
      "expected": 200,
      "selfRegistered": 123,
      "aiHeadcount": { "count": 150, "confidence": 0.92, "status": "Verified|Review" }
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 10
}
```

### Drill-down by Agency and Location
`GET /api/v1/reports/event-participants-count/{eventId}/drilldown`

Response 200:
```json
{
  "eventId": "uuid",
  "byAgency": [
    { "agencyId": "uuid", "agency": "Agency A", "count": 80, "status": "Verified|Review" }
  ],
  "byLocation": [
    { "locationId": "uuid", "location": "State/District", "count": 70, "status": "Verified|Review" }
  ]
}
```

### Self-Registered Participants Dataset
`GET /api/v1/reports/self-registered`

Query: `eventId` (required), `page`, `pageSize`, `sort`

Response 200:
```json
{
  "data": [
    {
      "participantId": "uuid",
      "name": "string",
      "mobile": "string",
      "email": "string|null",
      "age": 28,
      "gender": "Male|Female|Other|Prefer not to say",
      "category": "General|SC/ST|Youth|Women",
      "registeredAt": "2025-01-19T14:00:00Z"
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 100
}
```

---

## Storage Helpers

Buckets: `event-banners`, `event-media` (Supabase Storage).

### Sign Banner Upload URL
`POST /api/v1/storage/sign/banner`

Request:
```json
{ "fileName": "banner.jpg", "contentType": "image/jpeg" }
```
Response 200:
```json
{ "uploadUrl": "https://...", "expiresIn": 900 }
```

### Sign Media Upload URL
`POST /api/v1/storage/sign/media`

Request:
```json
{ "fileName": "photo.jpg", "contentType": "image/jpeg" }
```
Response 200:
```json
{ "uploadUrl": "https://...", "expiresIn": 900 }
```

### Register Media Asset
`POST /api/v1/events/{eventId}/media/assets`

Request:
```json
{
  "storagePath": "event-media/uuid/photo.jpg",
  "mimeType": "image/jpeg",
  "gpsLat": 12.9716,
  "gpsLng": 77.5946,
  "capturedAt": "2025-01-20T10:05:00Z"
}
```
Response 201:
```json
{ "id": "uuid" }
```

### List Media Assets
`GET /api/v1/events/{eventId}/media/assets`

Query: `page`, `pageSize`, `sort`

Response 200:
```json
{ "data": [ { "id": "uuid", "storagePath": "string", "mimeType": "string", "createdAt": "2025-01-20T10:10:00Z" } ], "page": 1, "pageSize": 20, "total": 3 }
```

---

## AI Headcount

Supabase Edge Function (direct): `POST /functions/v1/ai-headcount`

Service proxy (optional): `POST /api/v1/ai/headcount`

Request:
```json
{ "imageBase64": "string", "mimeType": "image/jpeg" }
```
Response 200:
```json
{ "count": 150, "confidence": 0.92 }
```

### Persist AI Snapshot
`POST /api/v1/events/{eventId}/ai-snapshots`

Request:
```json
{ "mediaAssetId": "uuid", "count": 150, "confidence": 0.92 }
```
Response 201:
```json
{ "id": "uuid" }
```

### List Attendance Records
`GET /api/v1/events/{eventId}/attendance-records`

Query: `mode` (optional: `manual|ai|qr`), `page`, `pageSize`, `sort`

Response 200:
```json
{
  "data": [
    {
      "id": "uuid",
      "mode": "ai",
      "count": 150,
      "confidence": 0.92,
      "locationId": "uuid|null",
      "mediaAssetId": "uuid|null",
      "note": "string|null",
      "createdAt": "2025-01-20T10:15:00Z"
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 4
}
```

### Create Attendance Record (Manual/QR)
`POST /api/v1/events/{eventId}/attendance-records`

Request:
```json
{
  "mode": "manual|qr",
  "count": 120,
  "locationId": "uuid|null",
  "note": "string|null"
}
```
Response 201:
```json
{ "id": "uuid" }
```

---

## Locations

### List Locations
`GET /api/v1/locations`

Query: `level` (`state|district|block`), `parentId` (for children), `search`, `page`, `pageSize`

Response 200:
```json
{ "data": [ { "id": "uuid", "name": "string", "level": "state", "parentId": null } ], "page": 1, "pageSize": 50, "total": 36 }
```

---

## Conventions & Notes

- IDs are UUID strings.
- Nullables indicated by `|null`.
- Soft-deletes should return 204 and hide rows from default queries.
- All list endpoints should support pagination and sorting.
- RLS must enforce per-role access described in TASKS.md.
- This document is a draft; final implementation will be codified in an OpenAPI spec and may adjust field names to match DB.

