# Public Data Live Sync Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep active public pages synchronized with successful admin changes to mountains, trails, and posts, without requiring a manual reload.

**Architecture:** Add a public Server-Sent Events endpoint that broadcasts an invalidation after successful admin mutations. Public clients fetch the existing `/api/gunung` payload at startup and refetch it when notified; production builds use the API by default while explicitly static development remains supported.

**Tech Stack:** React, Vite, Express, native EventSource, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-09-public-data-live-sync-design.md`

## Global Constraints

- Preserve the current public data response shape and visual layout.
- Only published mountains remain visible publicly.
- Use SSE to notify clients after successful create, update, and delete operations.
- Keep static data as a fallback for deployments without an API.

## Review Focus

- Failed admin writes must not notify clients — server notifier test verifies response status handling.
- Anonymous public clients must be able to subscribe without receiving admin data — SSE test verifies event-only payload.
- Disconnected clients must be removed — SSE test verifies cleanup.
- Production builds without `VITE_API_MODE` must use the live API — client test verifies the API fetch.
- Static mode must not open an SSE connection — client test verifies no-op subscription behavior.

---

### Task 1: Server-side update notifications

**Files:**
- Create: `server/lib/live-updates.mjs`
- Modify: `server/api.mjs`
- Test: `server/lib/live-updates.test.mjs`

**Interfaces:**
- `createLiveUpdates()` returns `{ subscribe(req, res), publish() }`.
- `subscribe(req, res)` serves a public SSE stream with event name `public-data-updated`; it sends no mountain/admin data.
- `publish()` sends that event to all connected clients.
- `createMutationNotifier(publish)` returns Express middleware that publishes only after successful mutation responses (`POST`, `PUT`, `DELETE`, status below 400).

- [ ] **Step 1: Write failing tests** for event delivery, disconnect cleanup, successful mutation notification, and no notification for `GET` or failed responses.
- [ ] **Step 2: Run** `npm test -- server/lib/live-updates.test.mjs`; confirm the tests fail because the live-update helper is absent.
- [ ] **Step 3: Implement** `createLiveUpdates()` and `createMutationNotifier(publish)` in `server/lib/live-updates.mjs`; mount `GET /api/events` and the notifier before admin CRUD routes in `server/api.mjs`. Add a 25-second SSE heartbeat and clear it when the response closes.
- [ ] **Step 4: Run** `npm test -- server/lib/live-updates.test.mjs`; confirm event delivery and mutation filtering pass.

### Task 2: Public client subscription and refresh

**Files:**
- Create: `src/services/api.test.js`
- Modify: `src/services/api.js`
- Modify: `src/App.jsx`

**Interfaces:**
- `subscribeToPublicUpdates(onUpdate, onError)` returns an unsubscribe function; in API mode it listens for `public-data-updated`, fetches `loadMountains()`, and passes the refreshed payload to `onUpdate`.
- In non-API mode, `loadMountains()` continues to return static JSON and the subscription is a no-op.
- `AppData` owns and cleans up the subscription; its existing data shape and consumers remain unchanged.

- [ ] **Step 1: Write failing tests** proving production mode without `VITE_API_MODE` fetches `/api/gunung`, a public update event refetches and forwards fresh data, unsubscribe closes the EventSource, and static mode does not connect.
- [ ] **Step 2: Run** `npm test -- src/services/api.test.js`; confirm these tests fail against the current API-mode and one-time-load behavior.
- [ ] **Step 3: Implement** production API-mode detection and `subscribeToPublicUpdates` in `src/services/api.js`; connect it to `AppData` in `src/App.jsx`, retaining initial static data as fallback if the API is unavailable.
- [ ] **Step 4: Run** `npm test -- src/services/api.test.js`; confirm all client synchronization tests pass.

### Task 3: End-to-end regression verification

**Files:**
- No additional files.

- [ ] **Step 1: Run** `npm test`; confirm the complete test suite passes.
- [ ] **Step 2: Run** `npm run build`; confirm the production bundle compiles with API mode enabled by default.
