# GoMountain Authentication Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle GoMountain's login, registration, and password-reset pages to match the supplied responsive visual references without changing account behavior.

**Architecture:** Keep `AuthLayout` as the shared shell and preserve all current form components and route logic. Rework the shared layout markup and auth CSS to create a responsive mountain-image hero, a green desktop editorial panel, and centered cream form cards.

**Tech Stack:** React 18, React Router 6, Vite, existing global CSS and Vitest.

**Spec:** `docs/superpowers/specs/2026-12-07-gomountain-auth-design.md`

## Global Constraints

- Give the auth pages a warm cream-and-forest-green visual identity.
- On desktop, use a green mountain-story panel beside a centered cream form card.
- On mobile, use a mountain-photo header with the form card overlapping the transition into the page background.
- Keep email/password authentication, validation, status feedback, redirects, language selection, and links working as they do now.
- Do not add a separate admin login, change authentication/storage, or redesign unrelated site pages.
- Use the existing React Router auth routes, form components, i18n dictionaries, CSS tokens, and mountain imagery; add no dependencies or authentication behavior.
- Preserve the current language switcher, fields, helper messages, footer links, form errors, and success states.
- Ensure the layout adapts to narrow screens, safe areas, keyboard-sized viewports, and reduced-motion preferences.
- Keep the work limited to the shared auth layout and directly related styles; adjust translations only if new visible text is necessary.

## Review Focus

- At mobile widths, the overlapping card must not cover the form title, hide the language control, or prevent scrolling when content exceeds the viewport. Verify the login, registration, and reset pages at 360×800.
- At desktop widths, the form must stay readable and centered without the photo/panel pushing content off-screen. Verify all three auth routes at 1440×900.
- English and Indonesian strings can have different lengths; verify both languages on the longest registration/reset form.
- Existing password visibility, validation errors, success states, and route links must remain usable after the markup changes.

---

### Task 1: Restyle the shared authentication shell

**Files:**
- Modify: `src/components/auth/AuthLayout.jsx`
- Modify: `src/index.css`
- Modify: `vitest.config.js`
- Test: `src/components/auth/AuthLayout.test.jsx`
- Verify: `src/components/auth/Login.jsx`, `src/components/auth/Register.jsx`, `src/components/auth/ResetPassword.jsx` remain behaviorally unchanged

**Interfaces:**
- Consumes: `AuthLayout({ title, description, footer, children })`, existing `useI18n`, `LanguageSwitcher`, `LogoMark`, and `/sindoro.jpg`.
- Produces: the same shared auth shell API and responsive layout for all three existing auth routes.

- [x] **Step 1: Capture the current auth pages**

  Open `/#/masuk`, `/#/daftar`, and `/#/lupa-kata-sandi` at 360×800 and 1440×900. Record any existing overflow or interaction issues separately so they are not mistaken for regressions.

- [x] **Step 2: Add a failing shared-shell test**

  First add a server-render test in `src/components/auth/AuthLayout.test.jsx` that asserts the localized homepage hero copy appears alongside the supplied auth content. Extend Vitest's existing include patterns to discover this test, then run it and confirm it fails because the shared shell has no hero copy yet.

- [x] **Step 3: Rework the shared shell markup**

  Keep the existing props and child form placement. Add a localized hero/editorial block using the existing homepage hero copy, keep the brand and language switcher visible, and structure the photo/overlay, main form card, and footer so CSS can reposition them responsively. Keep the existing image alt and caption translation keys.

- [x] **Step 4: Implement the responsive auth styles**

  Replace the current auth-specific rules in `src/index.css`: use the existing cream/green tokens, make the mobile mountain hero overlap the form-card transition, and at desktop place the dark green mountain panel beside the centered form card. Preserve focus styles, safe-area padding, reduced-motion behavior, and mobile scrolling.

- [x] **Step 5: Verify the production build and existing tests**

  Run: `npm run build`

  Expected: build succeeds without warnings caused by the layout change.

  Run: `npm test`

  Expected: auth layout tests and unaffected tests pass; the pre-existing terrain test failure is recorded separately.

- [x] **Step 6: Verify the rendered routes and interactions**

  At 360×800 and 1440×900, inspect all three routes in Indonesian and English. Confirm no horizontal overflow, the mobile overlap remains scrollable, the login button is visible, the desktop panel/card are balanced, and the language switcher, password visibility, validation, and footer navigation remain available.
