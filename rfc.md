![System Diagram](diagram.png)
# API Design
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

