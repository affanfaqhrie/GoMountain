# Desktop Login Appearance Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the desktop login screen resemble the supplied mountain-and-centered-card reference without changing authentication behavior.

**Architecture:** Add a login-only variant to the existing shared `AuthLayout` and scope its desktop styles to that variant from 768px upward. Keep all existing form controls and mobile/shared-auth presentation intact.

**Tech Stack:** React, CSS, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-08-desktop-login-design.md`

## Global Constraints

- Only desktop login appearance changes.
- Preserve email/password authentication, validation, remember-me, forgot-password, and language controls.
- Keep mobile, registration, and password-reset appearance unchanged.
- Do not add dependencies or imitate the screenshot's blue guide lines.

## Review Focus

- Registration and password-reset must not receive the login-only modifier; assert the default layout stays unchanged.
- The login variant must retain its children and language control; assert the login layout markup includes both.
- Login must use the reference's split-panel composition at 886px; verify that exact viewport and verify mobile styling below 768px.
- Existing login form behavior must remain intact; run the auth-related tests.

---

### Task 1: Add a desktop-only login layout variant

**Files:**
- Modify: `src/components/auth/AuthLayout.jsx`
- Modify: `src/components/auth/Login.jsx`
- Modify: `src/index.css`
- Test: `src/components/auth/AuthLayout.test.jsx`

**Interfaces:**
- `AuthLayout` accepts an optional `variant` prop, defaulting to `"default"`; `"login"` adds the `auth--login` modifier class.
- `Login` passes `variant="login"`. Other auth pages continue to use the default.

- [x] **Step 1: Extend the existing AuthLayout test**

Add a test rendering `AuthLayout` with `variant="login"` and assert that the root has `auth--login`, supplied content remains rendered, and the language control remains rendered. Assert a default render has no `auth--login` class.

- [x] **Step 2: Run the focused test and confirm it fails**

Run: `npm test -- src/components/auth/AuthLayout.test.jsx`
Expected: the login-variant assertion fails because the modifier is not yet rendered.

- [x] **Step 3: Add the optional variant and pass it from Login**

In `AuthLayout.jsx`, default `variant` to `"default"` and append `auth--login` only when `variant === "login"`. Pass `variant="login"` from `Login.jsx`; leave registration and reset callers untouched.

- [x] **Step 4: Add scoped desktop styling**

In an `@media(min-width:768px)` block in `src/index.css`, scope all new rules under `.auth--login`. Set the split to 56% visual / 44% form, use the existing mountain scene on the left with readable story text, give the right panel a warm cream background, and keep the form card centered within it. Keep the existing mobile styles below 768px and default desktop auth styles unchanged.

- [x] **Step 5: Run tests and build**

Run: `npm test -- src/components/auth/AuthLayout.test.jsx && npm run build`
Expected: focused tests pass and Vite completes the production build.

- [x] **Step 6: Verify the visual result**

At 886px, confirm the left story panel/right cream panel/card composition resembles the reference. Below 768px, confirm the existing stacked layout remains unchanged. Confirm register/reset continue to use the default layout.
