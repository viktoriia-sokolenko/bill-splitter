![System Diagram](diagram.png)

# Schema Design

## Non-Goals

Payments

- The system does not create or track payments.
- It only tracks claims to payments.

---

# Table Schemas

## Users

Users

- id (PK)
- name
- phone_number

---

## User_Preferences

User_Preferences

- user_id (FK → Users.id)
- is_vegetarian
- is_halal
- is_kosher
- no_beef
- no_pork
- ...

---

## Groups

Groups

- id (PK)
- name (optional)
- leader_id (FK → Users.id)

---

## Bills

Bills

- id (PK)
- group_id (FK → Groups.id)
- status
- receipt_url
- total_amt

---

## Jobs (OCR)

Jobs

- id (PK)
- bill_id (FK → Bills.id)
- status (done | working | failed)
- job_log

---

## Group_Members

Group_Members

- group_id (FK → Groups.id)
- user_id (FK → Users.id)
- is_online

Note:
is_online will be used to determine agentic activation state.

---

## Bill_Items

Bill_Items

- id (PK)
- bill_id (FK → Bills.id)
- name
- price
- status (claimed_full | locked | available)

---

## Item_Tags

Item_Tags

- item_id (FK → Bill_Items.id)
- tag (veg | meat | alcohol | crystal | ...)

---

## Agent_Actions

Agent_Actions

- bill_item_id (FK → Bill_Items.id)
- user_id (FK → Users.id)
- item_id (FK → Bill_Items.id)
- action (unclaim | claim | flag)
- action_rule
- timestamp

---

# State Model

## Bill Lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING : Leader creates bill
    PENDING --> PROCESSING : Leader imports receipt (OCR job queued to Redis)
    PROCESSING --> OPEN : OCR job completes, items parsed
    PROCESSING --> FAILED : OCR errors out
    FAILED --> PROCESSING : Leader re-uploads receipt
    OPEN --> SETTLED : All items claimed/resolved, shares calculated
```

| Transition | Who triggers it | Notes |
|---|---|---|
| `-> PENDING` | Group leader | Bill record created, no items yet |
| `PENDING -> PROCESSING` | Group leader | Server responds immediately, OCR runs in background (Job table tracks worker status) |
| `PROCESSING -> OPEN` | Backend worker | Items appear via WebSocket `ITEM_PARSED` events, bill becomes claimable on `COMPLETED` |
| `PROCESSING -> FAILED` | Backend worker | Job table logs failure reason |
| `OPEN -> SETTLED` | System | All items resolved, each member's share = claimed items + proportional tax/tip |

## Item Lifecycle

```mermaid
stateDiagram-v2
    [*] --> available : Item parsed from receipt
    available --> locked : User claims (lock acquired)
    locked --> claimed_full : Lock succeeds
    locked --> available : Lock fails (race condition)
    claimed_full --> available : Agent unclaims (dietary pref rule)
```

| Transition | Who triggers it | Notes |
|---|---|---|
| `-> available` | Backend worker | Item created during OCR processing |
| `available -> locked` | Member | Optimistic lock attempt, prevents concurrent claims |
| `locked -> claimed_full` | System | Lock acquired, `claimedBy` set to claiming user |
| `locked -> available` | System | Lock failed (another user won the race), item released |
| `claimed_full -> available` | Agent | Agent unclaims item (e.g., meat item for vegetarian member offline >2min). Logged in Agent_Actions table |

---

# Open Design Questions

- How should transaction locking work?
- Do we need additional table(s) to:
  - Track granular claim state?
  - Manage concurrent claim attempts?
  - Maintain claim history separately from agent actions?

# API Design

## Level 0 App [M0] GraphQL

```graphql
mutation AddUser($name: String!, $preferences: String) {
  createUser(name: $name, preferences: $preferences) {
    id
    name
    preferences
  }
}
```

```graphql
query GetUsers() {
  users {
    id
    name
  }
}
```

```graphql
input CreateGroupInput {
  name: String!
  leaderId: ID!
  memberIds: [ID!]!
}
```

```graphql
mutation AddGroup($input: CreateGroupInput!) {
  createGroup(input: $input) {
    id
    name
    leader {
      id
      name
    }
    members {
      id
      name
    }
  }
}
```

```graphql
mutation DeleteGroup($groupId: ID!) {
  deleteGroup(groupId: $groupId)
}
```

```graphql
query GetGroups() {
  groups {
    id
    name
    leader {
      name
    }
    members {
      name
    }
  }
}
```

## Group Leader Flow

GraphQL Mutation to start receipt processing (uploads the receipt, creates a receipt record, adds to a Redis queue, returns):

```graphql
mutation UploadReceipt($file: Upload!) {
  uploadReceipt(file: $file) {
    receiptId
    status
  }
}
```

Background Worker process the request asynchronously and sends the processed receipt items to frontend:

```java
socket.convertAndSend(destination, payload);
```

**Destination**: /topic/receipts/{receiptId}

**Payload** (to enable UI streaming to show the items as they are parsed):

```json
{
  "receiptId": "...",
  "status": "...",
  "data": {}
}
```

If an item is parsed, status would be "ITEM_PARSED" and data would be something like:

```json
"data": {
    "name": "...",
    "price": X.X
    "quantity": X,
    "status": "..."
  }
```

If processing is completed, status would be "COMPLETED" and data would be something like:

```json
"data": {
    "total": X.X,
    "itemCount": X
  }
```

## Group Member Flow

GraphQL Query to fetch full bill efficiently (REST APIs don’t do this):

```graphql
query GetBill($billId: ID!) {
  bill(id: $billId) {
    id
    groupId
    status
    total
    receiptUrl
    items {
      id
      name
      price
      quantity
      status
      claimedBy {
        id
        name
      }
    }
    groupMembers {
      id
      name
    }
  }
}
```

GraphQL Mutation to claim item from the bll (updates the database and publishes WebSocketEvent):

```graphql
mutation ClaimItem($itemId: ID!) {
  claimItem(itemId: $itemId) {
    id
    status
    claimedBy {
      id
      name
    }
  }
}
```

**Realtime updates**: When one user claims an item, all other users must see the change immediately:

WebSocket event:

```java
socket.convertAndSend(destination, payload);
```

**Destination**: /topic/bills/{billId}

**Payload** example:

```json
{
  "eventType": "ITEM_CLAIMED",
  "billId": "...",
  "data": {
    "itemId": "...",
    "status": "CLAIMED",
    "claimedBy": {
      "id": "...",
      "name": "..."
    }
  }
}
```

---

# Failure Scenarios

- Two users claim the same item simultaneously (race condition)
  - If two members tap "Claim" on the same item at the same time, both users get
    `claimed_full` on the same item without proper handling.
  - Recovery: DB-level locking ensures one wins, loser gets conflict error,
  WebSocket broadcasts the real state to all clients
- OCR worker crashes mid-processing
  - Job is picked off Redis, work starts parsing, then dies, leaving bill stuck
    in PROCESSING forever.
  - Recovery: job table marks failed, prompting leader to re-upload receipt,
    after a timeout --- if job working for >N seconds, assume failed.
- Member disconnects mid-session
  - WebSocket drops, member misses real-time item claim updates. The implication
    is stale UI where member sees items as available that are actually
    `claimed_full`, leading to failed claim attempts.
  - Recovery: on reconnect, client re-fetches full bill via GraphQL to sync
    state --- if disconnected >N minutes, agent kicks in and acts on their
    behalf.
