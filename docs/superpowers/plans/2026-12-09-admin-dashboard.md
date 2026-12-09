# Admin Dashboard Refresh Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the admin dashboard to match the supplied GoMountain screenshots while retaining authentication and existing CRUD behavior.

**Architecture:** Keep `AdminApp` as the route and session boundary, add a shared desktop-sidebar/mobile-bottom-nav shell, and reuse the existing mountain, trail, and post CRUD panels. Compute overview metrics from the current admin API; reuse the public trail-detail component inside admin with a link back to its existing CRUD route.

**Tech Stack:** React 18, React Router 6, plain CSS, Vitest, React DOM.

**Spec:** `docs/superpowers/specs/2026-12-09-admin-dashboard-design.md`

## Global Constraints

- Login and CRUD functions stay unchanged.
- Do not add dependencies or change the API/server.
- Statistics come from existing admin API data; verified trails use status `resmi`, and `terdaftar` and `belum` are unconfirmed.
- Keep the login page and public site unchanged.
- Preserve existing admin CRUD routes while making Ringkasan the initial page.
- Admin trail detail reuses the data passed from `AppData` and existing public trail-detail components.

## Review Focus

- Empty mountain data must display zero metrics and an appropriate empty state; test summary data with an empty list.
- Mountains without trails must not inflate trail or verification counts; test a zero-trail mountain.
- Mixed `resmi`, `terdaftar`, and `belum` statuses must yield correct totals; test the summary helper with each status.
- A failed overview data request must not appear as successful zero counts; test that the failure is surfaced to the user.
- An admin trail detail must not change the public detail back-link or content; test both default and admin modes.
- At narrow viewport widths, the bottom navigation and content must remain usable; verify the responsive layout in the browser.

---

### Task 1: Dashboard summary data

**Files:**
- Create: `src/admin/dashboardStats.js`
- Create: `src/admin/dashboardStats.test.js`

**Interfaces:**
- Produces: `summarizeDashboard(mountains, trailsByMountain)` returns `{ mountainCount, trailCount, verifiedTrailCount, unconfirmedTrailCount }`; `trailsByMountain` is keyed by mountain ID and contains each mountain's trail array.

- [ ] **Step 1: Write focused failing tests** for empty input, a mountain without trails, and mixed `resmi`, `terdaftar`, and `belum` statuses. Assert that only `resmi` trails count as verified and all other statuses count as unconfirmed.
- [ ] **Step 2: Run the tests and confirm they fail** because `summarizeDashboard` does not yet exist.
- [ ] **Step 3: Implement `summarizeDashboard(mountains, trailsByMountain)`** in `src/admin/dashboardStats.js`, keeping the output limited to the four metrics in its interface.
- [ ] **Step 4: Run `npx vitest run src/admin/dashboardStats.test.js`** and confirm all summary cases pass.

### Task 2: Admin routes and trail detail

**Files:**
- Create: `src/admin/AdminOverview.jsx`
- Create: `src/admin/TrailsIndexPanel.jsx`
- Create: `src/admin/AdminTrailDetail.jsx`
- Modify: `src/admin/AdminApp.jsx`
- Modify: `src/admin/MountainsPanel.jsx`
- Modify: `src/components/Detail.jsx`
- Test: `src/admin/AdminApp.test.jsx`
- Test: `src/components/Detail.test.jsx`

**Interfaces:**
- Consumes: `summarizeDashboard(mountains, trailsByMountain)` from Task 1.
- Produces: Ringkasan at `/admin`, Data Gunung at `/admin/gunung`, Jalur Pendakian chooser at `/admin/jalur`, and detail at `/admin/jalur/:slug`. Detail uses the current public data and provides a link to the matching existing CRUD route. Existing nested mountain/trail/post CRUD routes remain available.

- [ ] **Step 1: Write route tests** in `src/admin/AdminApp.test.jsx` for Ringkasan, Data Gunung, Jalur Pendakian chooser, a selected mountain detail, and the existing nested CRUD routes. Mock the admin session, API, and unrelated panels.
- [ ] **Step 2: Run `npx vitest run src/admin/AdminApp.test.jsx`** and confirm the new routes fail before implementation.
- [ ] **Step 3: Write Detail mode tests** in `src/components/Detail.test.jsx`: default mode retains the public back link and mountain information; admin mode hides public-only mountain/ticket sections, shows the Jalur Pendakian heading, and links back to `/admin/jalur` plus the given CRUD path.
- [ ] **Step 4: Run `npx vitest run src/components/Detail.test.jsx`** and confirm admin mode fails before implementation.
- [ ] **Step 5: Implement the shared route shell** in `src/admin/AdminApp.jsx`; keep login guarding and existing nested post routes intact. Keep the full mountain CRUD table at `/admin/gunung`.
- [ ] **Step 6: Implement `TrailsIndexPanel.jsx` and `AdminTrailDetail.jsx`**. The chooser lists mountains from the passed public data; detail renders the matching mountain with admin-mode props and links to its current `/admin/gunung/:mountainId` CRUD route.
- [ ] **Step 7: Implement `AdminOverview.jsx`** to load mountains and their trails via existing admin API calls, calculate metrics with Task 1's helper, and show a visible error instead of success-shaped counts if loading fails. Render a hero using an existing local mountain image, metric cards, and a short mountain list that links to Data Gunung.
- [ ] **Step 8: Implement the optional admin presentation in `Detail.jsx`** while leaving its default public rendering and behavior unchanged. Set the admin heading, back link, and CRUD link only when admin mode is enabled.
- [ ] **Step 9: Run `npx vitest run src/admin/dashboardStats.test.js src/admin/AdminApp.test.jsx src/components/Detail.test.jsx`** and confirm all tests pass.

### Task 3: Responsive screenshot styling

**Files:**
- Modify: `src/index.css`
- Modify: `src/admin/AdminApp.jsx` (shell class hooks as needed)

- [ ] **Step 1: Restyle the desktop shell** in `src/index.css` with the cream/green palette, mountain-art sidebar, rounded cards, and content spacing from the supplied desktop references.
- [ ] **Step 2: Add the mobile layout** with a compact brand header, two-column statistic cards, and fixed bottom navigation for Ringkasan, Data Gunung, Jalur Pendakian, and Keluar. Ensure page content remains scrollable above the navigation.
- [ ] **Step 3: Run `npm run build` and `npx vitest run src/admin/dashboardStats.test.js src/admin/AdminApp.test.jsx src/components/Detail.test.jsx`**; confirm both pass.
- [ ] **Step 4: Check the dashboard and trail detail at desktop and narrow mobile widths in a browser**; fix any overflow, obscured content, or inaccessible navigation and repeat the checks.
