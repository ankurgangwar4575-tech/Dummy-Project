# Secret Santa, Sorted — REST API Contract

**Base URL**: `https://<api-id>.execute-api.<region>.amazonaws.com`  
**Auth**: All routes except `GET /health` require `Authorization: Bearer <Cognito_JWT_Token>`.  
User identity (`userId`) is **always** extracted from the verified JWT `sub` claim—never from request bodies or query params.

## Standard Response Formats
**Success**:
```json
{ "success": true, "data": { ... } }
```
**Error** (`400`, `401`, `403`, `404`, `409`, `422`, `500`):
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message",
    "details": []
  }
}
```

---

## Endpoints

### 1. Health Check (Public)
- **GET `/health`**
- **200**: `{ "success": true, "message": "Secret Santa API is running" }`

### 2. Create Event
- **POST `/events`** (Auth required)
- **Body**:
  ```json
  { "name": "Office Secret Santa", "budget": 500, "eventDate": "2026-12-25", "organizerName": "Ankur" }
  ```
- **201**: `{ "success": true, "data": { "eventId": "...", "name": "...", "budget": 500, "eventDate": "2026-12-25", "organizerId": "<sub_uuid>", "status": "OPEN", "inviteCode": "ABC12345" } }`
- **Errors**: `400` validation error, `401` unauthorized.

### 3. Get Event Details
- **GET `/events/{eventId}`** (Auth + active member)
- **200**: `{ "success": true, "data": { "eventId": "...", "name": "...", "budget": 500, "eventDate": "2026-12-25", "organizerId": "...", "status": "OPEN", "inviteCode": "ABC12345", "exclusions": [], "drawVersion": 0 } }`
- **Errors**: `401`, `403` not a member, `404` event not found.

### 4. Join Event
- **POST `/events/{eventId}/join`** (Auth required)
- **Body**: `{ "inviteCode": "ABC12345", "name": "Riya" }`
- **201**: `{ "success": true, "data": { "eventId": "...", "userId": "<sub_uuid>", "name": "Riya", "active": true } }`
- **Errors**: `400` invalid input, `403` wrong invite code, `404` event not found, `409` already joined or event not `OPEN`.

### 5. Get Event Members
- **GET `/events/{eventId}/members`** (Auth + active member)
- **200**: `{ "success": true, "data": { "members": [ { "userId": "...", "name": "Ankur", "active": true } ] } }`
- **Errors**: `401`, `403` not a member, `404`.

### 6. Update Exclusions
- **PUT `/events/{eventId}/exclusions`** (Auth + organizer only, event must be `OPEN`)
- **Body**: `{ "exclusions": [ { "giverId": "u1", "receiverId": "u2" } ] }`
- **200**: `{ "success": true, "data": { "exclusions": [...], "drawPossible": true } }`
- **Errors**: `400` self-exclusion / invalid member / duplicate, `403` not organizer, `409` event already drawn.

### 7. Generate Draw
- **POST `/events/{eventId}/draw`** (Auth + organizer only)
- **200 / 201**: `{ "success": true, "data": { "eventId": "...", "status": "DRAWN", "drawVersion": 1 } }`
  *(Never returns the assignment mapping! Idempotent if already `DRAWN`.)*
- **Errors**: `400` fewer than 3 active members, `403` not organizer, `422` impossible exclusions (returns clear message on which constraints block the draw).

### 8. Reveal Own Assignment
- **GET `/events/{eventId}/my-draw`** (Auth + active member)
- **200**: `{ "success": true, "data": { "recipient": { "userId": "...", "name": "Rahul" }, "version": 1 } }`
- **Errors**: `401`, `403` not an active member, `409` draw not generated yet.

### 9. Update Own Wishlist
- **PUT `/events/{eventId}/wishlist`** (Auth + active member)
- **Body**: `{ "items": [ { "title": "Mechanical Keyboard", "notes": "Tactile switches", "url": "https://..." } ] }`
- **200**: `{ "success": true, "data": { "items": [...], "updatedAt": "..." } }`

### 10. View Own Wishlist
- **GET `/events/{eventId}/my-wishlist`** (Auth + active member)
- **200**: `{ "success": true, "data": { "items": [...], "updatedAt": "..." } }`

### 11. View Assigned Recipient's Wishlist
- **GET `/events/{eventId}/assigned-wishlist`** (Auth + active member, event must be `DRAWN`)
- **200**: `{ "success": true, "data": { "recipient": { "userId": "...", "name": "Rahul" }, "items": [...] } }`
- **Errors**: `403` not an active member, `409` draw not generated yet.

### 12. Handle Participant Dropout
- **POST `/events/{eventId}/dropout`** (Auth + organizer or self-dropout, event must be `DRAWN`)
- **Body**: `{ "targetUserId": "u3" }` *(defaults to caller's `sub` if omitted; only organizer can drop another user)*
- **200**:
  ```json
  {
    "success": true,
    "data": {
      "strategy": "PATCH",
      "drawVersion": 2,
      "affectedCount": 1,
      "redrawRequired": false
    }
  }
  ```
  *(Never exposes who gives to whom. `strategy` is `"PATCH"` | `"SWAP"` | `"REDRAW_REQUIRED"`.)*