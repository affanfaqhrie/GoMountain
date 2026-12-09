# Public Login Admin Routing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Route valid admin credentials submitted at `/masuk` straight to `/admin`, while preserving ordinary user login and provide an Excel flowchart.

**Architecture:** Add a small login orchestration helper that checks Gmail credentials against the existing admin API first and falls back to browser-backed user auth. The login page uses the helper's result to choose its existing success redirect; a separate `.xlsx` shows this decision flow.

**Tech Stack:** React, React Router, Vitest, Python standard library (OOXML workbook generation; no app dependency).

**Spec:** `docs/superpowers/specs/2026-12-09-public-admin-login-design.md`

## Global Constraints
- Reuse the existing `/api/admin/login` endpoint and admin session cookie.
- Do not change registration, password reset, or user-account storage.
- Failed admin credential checks must not prevent a valid public-user login.
- The admin redirect is `/admin`; successful public-user login keeps its existing redirect behavior.
- If the admin API is unavailable, preserve the normal user-login attempt rather than blocking it.
- Update the existing system flowchart to show the new `/masuk` admin-detection branch.
- Include a credential-free Excel flowchart at `docs/superpowers/flows/public-admin-login-flow.xlsx`.
- Restrict admin login attempts to Gmail addresses, matching the server's existing admin-email validation.

## Review Focus
- Admin API rejection/unavailability must fall through to ordinary user authentication; test admin rejection and verify the user login is called.
- Non-Gmail users must not make an admin API request; test that the admin attempt is skipped.
- User-auth failures must still surface through the existing form error flow; test that the helper rejects with the user-auth error.
- Admin success must not trigger ordinary user auth; test the helper result and verify user auth is not called.
- The workbook must accurately show both branches without exposing credentials; verify expected node labels and absence of password values.

---

### Task 1: Route admin login from the public login page

**Files:**
- Create: `src/services/login.js`
- Modify: `src/components/auth/Login.jsx`
- Test: `src/components/auth/Login.test.jsx`

**Interfaces:**
- `loginWithFallback(values)` in `src/services/login.js` accepts `{ email: string, password: string, remember: boolean }` and returns `Promise<'admin' | 'user'>`.
- Admin login uses `adminAuth.login(email, password)`; regular login uses `auth.login(values)`.

- [ ] **Step 1: Write failing tests** in `src/components/auth/Login.test.jsx`:
  - Gmail credentials accepted by admin auth return `'admin'` and do not call `auth.login`.
  - Admin auth rejection or outage falls back to `auth.login` and returns `'user'` when user auth succeeds.
  - Non-Gmail addresses skip admin auth and use `auth.login`.
  - A user-auth rejection is propagated unchanged.
  - Render `Login` in a memory router, submit valid Gmail credentials, and verify successful admin auth navigates to `/admin`.

- [ ] **Step 2: Run the focused tests and verify they fail** because `loginWithFallback` does not exist yet.

Run: `npx vitest run src/components/auth/Login.test.jsx`
Expected: FAIL because the helper is not implemented.

- [ ] **Step 3: Implement `loginWithFallback(values)`** in `src/services/login.js`; only attempt admin auth for trimmed, case-insensitive `@gmail.com` addresses, treat admin-auth failure as a fallback signal, and let user-auth failures propagate.

- [ ] **Step 4: Connect the login page** in `src/components/auth/Login.jsx`; record the helper result and redirect admin success directly to `/admin`, while preserving the existing delayed return-URL redirect for ordinary users.

- [ ] **Step 5: Run focused tests and build**.

Run: `npx vitest run src/components/auth/Login.test.jsx && npm run build`
Expected: all focused tests pass and the production build completes.

### Task 2: Create the Excel login flowchart

**Files:**
- Modify: `FLOWCHART.md`
- Create: `docs/superpowers/flows/public-admin-login-flow.xlsx`

**Interfaces:**
- Input: the approved flow in `docs/superpowers/specs/2026-12-09-public-admin-login-design.md`.
- Output: one workbook sheet named `Alur Login` containing the admin attempt, success-to-dashboard branch, admin-failure fallback to user auth, and user success/error outcomes.

- [ ] **Step 1: Generate the `.xlsx` workbook** using Python's standard-library ZIP/XML modules so no package needs to be installed; include readable formatted flow nodes and connectors, and no real usernames, passwords, tokens, or other credentials.

- [ ] **Step 2: Update the Admin Login section** in `FLOWCHART.md` to show the public `/masuk` Gmail admin attempt and the existing `/admin` guard/login path.

- [ ] **Step 3: Verify the workbook** by opening the ZIP package and parsing the workbook/worksheet XML; check the sheet name and required branch labels.

Run: `python -c "from zipfile import ZipFile; from xml.etree import ElementTree as ET; z=ZipFile('docs/superpowers/flows/public-admin-login-flow.xlsx'); w=ET.fromstring(z.read('xl/workbook.xml')); s=ET.fromstring(z.read('xl/worksheets/sheet1.xml')); ns={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}; names=[x.attrib['name'] for x in w.findall('.//m:sheet',ns)]; labels=' '.join(x.text or '' for x in s.findall('.//m:t',ns)); assert names==['Alur Login']; assert all(x in labels for x in ['/masuk','/api/admin/login','Dashboard admin','Login pengguna berhasil?','login gagal']); assert 'admin123' not in labels; print(names, labels)"`
Expected: prints `['Alur Login']` and all expected branches; no real credential appears.
