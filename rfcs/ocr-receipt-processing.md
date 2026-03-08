# RFC: OCR Receipt Processing via Redis Queue + Gemini Vision

**Author:** Ishan Mukherjee
**Date:** 2026-03-07

## Problem

The group leader needs to upload a receipt and have it parsed into individual
bill items. Per the spec, the server must respond immediately and process the
receipt in the background via a Redis queue, streaming parsed items to the
frontend via WebSocket.

## Design

### Flow

```
Leader uploads image -> POST /api/receipts/upload (REST, multipart)
  -> Saves image to disk
  -> Creates Bill (PENDING) + Job (PENDING)
  -> Pushes billId to Redis queue
  -> Returns immediately with { billId, jobId, status }

OcrWorker (@Scheduled, polls every 1s) -> pops billId from Redis
  -> Sets Bill=PROCESSING, Job=WORKING
  -> Sends image to Gemini Vision API (base64-encoded)
  -> For each parsed item:
      -> Saves Item to DB (status=available)
      -> Publishes ITEM_PARSED event via WebSocket to /topic/bills/{billId}
  -> Sets Bill=OPEN, Job=DONE
  -> Publishes COMPLETED event
  -> On error: Sets Bill=FAILED, Job=FAILED, publishes FAILED event
```

### Why REST for Upload (not GraphQL)?

GraphQL does not natively support multipart file uploads. A simple REST POST
endpoint is the standard approach for file uploads alongside a GraphQL API.

### Why Gemini Vision (not Tesseract)?

Receipts have inconsistent fonts, thermal print artifacts, and varied layouts.
Tesseract outputs raw text that requires a brittle custom parser. Gemini Vision
returns structured JSON (item names, prices, quantities) in a single API call,
which is more reliable and simpler to integrate.

**Cost:** Tesseract is free (open-source, runs locally). Gemini 2.5 Flash costs
~$0.001 per receipt (~1290 input tokens at $0.30/M + ~500 output tokens at
$2.50/M). At this project's scale the cost is negligible, and Gemini's free tier
(15 RPM) covers our usage entirely.

### State Transitions

**Bill:** `PENDING -> PROCESSING -> OPEN` (or `FAILED`) **Job:** `PENDING ->
WORKING -> DONE` (or `FAILED`)

### Configuration

The Gemini API key is stored in `backend/.env` (gitignored). A `.env.example` is
committed with placeholder values. The key is read via `${GEMINI_API_KEY}` in
`application.properties`.

## Failure Handling

- **Gemini API errors** -> Job marked FAILED, bill marked FAILED, WebSocket
  FAILED event sent to frontend. Leader can re-upload.
- **Worker crash mid-processing** -> Job stays in WORKING state. A future
  timeout mechanism can detect stale WORKING jobs and mark them FAILED.
- **Malformed Gemini response** -> Caught by JSON parsing, same FAILED flow as
  above.

## Testing

Verified end-to-end with a generated receipt image:

- Upload returns immediately with PENDING status
- Worker picks up job within 1s, calls Gemini, parses 5 items
- Bill transitions PENDING -> PROCESSING -> OPEN
- Items queryable via GraphQL with correct names, prices, quantities
