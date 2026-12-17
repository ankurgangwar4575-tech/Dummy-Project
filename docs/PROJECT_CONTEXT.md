# Secret Santa, Sorted — Technical Context

## 1. Architecture
- **Frontend**: React on AWS Amplify Hosting
- **Auth**: Amazon Cognito (Email OTP / passwordless, JWT `sub` as `userId`)
- **API**: API Gateway HTTP API + Cognito JWT Authorizer
- **Compute**: AWS Lambda (Node.js 22, CommonJS/ESM consistent)
- **Database**: Amazon DynamoDB (Single-Table Design)
- **IaC**: AWS SAM (`server/template.yaml`)

## 2. Privacy & Security Rules (Non-Negotiable)
1. Never trust `userId` from request body, query, or path—always extract `sub` from verified Cognito JWT claims.
2. A giver can read **only** their own `DRAW` record.
3. No API endpoint may ever return the full draw mapping.
4. Organizers have **no** admin view of draws or other participants' wishlists.
5. Only the currently assigned giver can read a recipient's wishlist; only the owner can edit their own wishlist.

## 3. DynamoDB Single-Table Schema (`SecretSantaTable`)
- **Primary Key**: `PK` (String), `SK` (String)
- **GSI1** (`GSI1PK`, `GSI1SK`): Look up events by `inviteCode`, and list events a user joined.

| Entity | PK | SK | Key Attributes |
|---|---|---|---|
| **EVENT** | `EVENT#<eventId>` | `METADATA` | `eventId`, `name`, `budget`, `eventDate`, `organizerId`, `status` (`OPEN` \| `DRAWN` \| `CLOSED`), `inviteCode`, `exclusions` (list of `{giverId, receiverId}`), `drawVersion` (Number), `createdAt` |
| **MEMBER** | `EVENT#<eventId>` | `MEMBER#<userId>` | `eventId`, `userId`, `name`, `email`, `active` (Boolean), `joinedAt` |
| **WISH** | `EVENT#<eventId>` | `WISH#<userId>` | `eventId`, `userId`, `items` (Array of `{id, title, notes, url}`), `updatedAt` |
| **DRAW** | `EVENT#<eventId>` | `DRAW#<giverId>` | `eventId`, `giverId`, `receiverId`, `version` (Number), `updatedAt` |

### GSI1 Mappings
- On `EVENT`: `GSI1PK = INVITE#<inviteCode>`, `GSI1SK = EVENT#<eventId>` (resolve invite link/code without scanning).
- On `MEMBER`: `GSI1PK = USER#<userId>`, `GSI1SK = EVENT#<eventId>` (list all events a user belongs to without scanning).