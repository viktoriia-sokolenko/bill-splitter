# RFC: UI Streaming for Receipt Import

**Author:** Mauricio Martinez
**Date:** 2026-03-14

## Problem

Per proj-instructions.txt, when the group leader imports a receipt:
- The server must respond immediately
- Use **UI streaming** during processing to show items as they are parsed
- Items appear after processing completes, without refreshing

The backend (OcrWorker) publishes `ITEM_PARSED`, `COMPLETED`, and `FAILED` events to `/topic/bills/{billId}`. The frontend bill page consumes these and renders items in real time.

## Design

### Flow

1. Leader clicks "Import Receipt" on group page → selects image → uploads via REST
2. Backend returns `{ billId }` immediately; frontend navigates to `/bill/{billId}`
3. Bill page loads bill (PENDING, possibly empty items)
4. Bill page subscribes to WebSocket `/topic/bills/{billId}`
5. As OcrWorker parses each item, it sends `ITEM_PARSED` → frontend appends item to list
6. When done, OcrWorker sends `COMPLETED` → frontend updates total, status to OPEN
7. On error, OcrWorker sends `FAILED` → frontend shows error message

### WebSocket Payloads (from OcrWorker)

- `ITEM_PARSED`: `{ status, billId, data: { id, name, price, quantity, status } }`
- `COMPLETED`: `{ status, billId, data: { total, itemCount } }`
- `FAILED`: `{ status, billId, data: { error } }`

### UI Behavior

- When bill status is PENDING or PROCESSING: show "Processing receipt… items will appear as they are parsed"
- Show item count "(N so far)" while streaming
- Show "Waiting for items…" when no items yet
- On COMPLETED: show "Receipt processed." banner
- On FAILED: show error in red
- Disable Claim button until bill status is OPEN

## Implementation

- `frontend/src/app/bill/[billId]/page.tsx`: Extended WebSocket handler for `payload.status` (ITEM_PARSED, COMPLETED, FAILED)
- `frontend/components/ItemCard.tsx`: Added `claimDisabled` prop for PENDING/PROCESSING bills
- `frontend/src/lib/graphql.ts`: Bill type `total` made optional for processing state
