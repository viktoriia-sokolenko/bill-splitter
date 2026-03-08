# RFC: Real-Time Colaborative Bill Session

**Author:** Viktoriia Sokolenko
**Date:** 2026-03-06 - 2026-03-07

## User stories

1. I can join a bill lobby/session via Link.

2. As a group member, I want to see the bill load instantly.

3. When another user claims an item in my bill, I want to see the change immediately.

4. As a member, I should be able to claim any item on a bill that has not been claimed already.

5. If I click on a link to a bill, I automatically get added to a group that owns the bill.

## Bills real-time session management

Bills are associated with groups, not directly with users.

When a user clicks on a bill link/opens bill page:

1. If no user data is found in localStorage or UserContext, user is redirected to login form.

2. The bill is fetched using the bill ID (along with its items and group members).

3. The app checks if the current user is a member of the group associated with the bill.

4. If the user is not a member, the user is automatically added to the group that owns the bill.

5. The client subscribes to the WebSocket topic: /topic/bills/{billId}

### Design benefits

- Users who receive a bill link can participate without manual group management.
- Any group member can access bills belonging to the group.

### Preventing duplicate requests for adding user to a group when user accesses a bill

Since the membership check runs inside a useEffect, react component re-renders (e.g., when bill reloads twice) could trigger multiple attempts to add the same user to the group. To prevent that, the client uses a useRef flag (hasAttemptedAddUser), which is set to false initially. When the effect for adding user to group runs, addUserToGroup only executes if hasAttemptedAddUser.current is false. Once it executes once, hasAttemptedAddUser.current is set to true to prevent addUserToGroup from executing again. If a bill is null (not fetched yet), the effect returns without setting hasAttemptedAddUser.current to true to prevent trying to check user membership in a null group. 

### Efficient bill fetching
Local bill state includes items and groupMembers. GraphQL Query to fetch full bill and all necessary related records (group members and items) efficiently in a single request:

```graphql
query GetBill($billId: ID!) {
    bill(id: $billId) {
        id
        status
        total
        receiptUrl
        createdAt
        group {
        id
        name
        }
        items {
        id
        name
        price
        quantity
        status
        claimedBy {
            id
            username
        }
        }
        groupMembers {
        id
        username
        }
    }
}
```

### Real-time updates and concurrency

- The server publishes item updates to /topic/bills/{billId} whenever an item from this bill is claimed (item status changes)
- When client receives a message from web socket that item has been claimed (`eventType===ITEM_CLAIMED`), local Bill state is updated to reflect the new item status (claimed_full) and claimedBy value. 
- When client receives a message from web socket that item has been locked (`eventType===ITEM_LOCKED`), local Bill state is updated to reflect the new item status (locked). 
- The ItemCard component handles all item states.
    - Status `available` results in a claim item
    - Status `locked` shows `Locking...` text instead
    - Status `claimed_full` shows `Claimed by {username}` text
- The ItemCard component also ensures that only items with status available can be claimed (have a claim button).
- When a user claims an item, the client executes the ClaimItem mutation. The server updates the item status, assigns the claiming user, and broadcasts the update to all subscribed clients.
```graphql
      mutation ClaimItem($itemId: ID!, $userId: ID!) {
        claimItem(itemId: $itemId, userId: $userId) {
          id
          name
          price
          quantity
          status
          claimedBy {
            id
            username
          }
        }
      }
```

### Efficient bill fetching
GraphQL Query fetches a full bill and all necessary related records (group members and items) efficiently.

```graphql
query GetBill($billId: ID!) {
    bill(id: $billId) {
        id
        status
        total
        receiptUrl
        createdAt
        group {
        id
        name
        }
        items {
        id
        name
        price
        quantity
        status
        claimedBy {
            id
            username
        }
        }
        groupMembers {
        id
        username
        }
    }
}
```