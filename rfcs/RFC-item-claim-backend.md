# RFC for Item Claim (Backend)

Prashant

## Design Objective

When a group member claims a bill item, the backend must atomically assign the item to that user. It should persist the claim, and then broadcast the update to all clients viewing the bill in real time. The system showuld also handle the race conditions that if two users claim the same item  only one  succeeds and  other receives a clear error  and can refresh to see the updated state.

## Current Implementation

- GraphQL: claimItem(itemId, userId) returns updated Item or throws (user/item not found, already claimed)
- Atomic DB update: Single UPDATE with WHERE status = available prevents concurrent claims
- WebSocket: ITEM_CLAIMED to /topic/bills/{billId} with itemId, status, claimedBy
- Config: STOMP broker /topic, endpoint /ws

Gap: Agent-driven unclaim (dietary rules, etc.) is out of scope.

## Contract

- Mutation: claimItem(itemId: ID!, userId: ID!) returns Item
- Stream: /topic/bills/{billId}, payload eventType ITEM_CLAIMED, data itemId status claimedBy

## Failure Handling

- Race (two claim same item): One wins, one gets error; WebSocket broadcasts
- User/item not found: GraphQL error
- Already claimed: Error + message to refresh

## Out of Scope

- Agent unclaim, locked state is left for future work.

