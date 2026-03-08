# RFC: Fuzzy Item Search (Level 4 - Option B)

**Author:** Andre
**Date:** 2026-03-08

## Problem

Receipt OCR often produces item names that don't match what users expect (e.g. "Coca-Cola" vs "Coke"). Users need a way to find items even when the name doesn't match exactly.

## Design

A search bar on the bill page sends the query to the backend, which ranks all bill items by Levenshtein distance and returns them sorted best-match-first.

### Why backend?

The fuzzy matching logic (Levenshtein distance) runs server-side so it can be reused by other services (e.g. auto-merge duplicates in the future) and keeps the frontend thin.

### Matching algorithm

I notived that plain Levenshtein on full item names penalizes longer names unfairly ("late" vs "Latte Macchiato" = distance 12). Instead, we use a **sliding-window substring approach**:

1. Split item name into words
2. For each word, slide a window of `query.length` over it
3. Compute Levenshtein distance for each window
4. Return the minimum distance across all windows and words

This way "late" matches the substring "latt" in "Latte" with distance 1.

### Flow

1. User types in search box -> frontend debounces (300ms)
2. Frontend calls `searchItems(billId, query)` GraphQL query
3. Backend fetches bill items, scores each via `FuzzyMatch.score()`, returns sorted list
4. Frontend renders sorted results; clears on empty query

## Implementation

- `backend/.../service/FuzzyMatch.java` — Levenshtein + sliding-window scoring 
- `backend/.../graphql/BillController.java` — `searchItems` query resolver
- `backend/.../resources/graphql/schema.graphqls` — added `searchItems` to Query type
- `frontend/src/lib/graphql.ts` — `searchItems()` client function
- `frontend/src/app/bill/[billId]/page.tsx` — search input + debounced handler
