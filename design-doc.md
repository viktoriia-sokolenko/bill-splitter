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

