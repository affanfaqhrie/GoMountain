# GoMountain authentication pages design

## Intent

Restyle the login, registration, and password-reset pages to match the supplied GoMountain references while keeping the existing account flows and localized content intact.

## Goals and non-goals

- Give the auth pages a warm cream-and-forest-green visual identity.
- On desktop, use a green mountain-story panel beside a centered cream form card.
- On mobile, use a mountain-photo header with the form card overlapping the transition into the page background.
- Keep email/password authentication, validation, status feedback, redirects, language selection, and links working as they do now.
- Do not add a separate admin login, change authentication/storage, or redesign unrelated site pages.

## Approaches

- **Restyle the shared auth layout (chosen):** one responsive layout keeps login, registration, and reset visually consistent and reuses the existing auth components and assets.
- **Restyle login only:** narrower scope, but leaves the other auth pages visually disconnected after the user chose to include all auth pages.
- **Create a separate admin login:** does not fit the existing user-account flow and would require a new authentication contract.

## Constraints and implementation calls

- Use the existing React Router auth routes, form components, i18n dictionaries, CSS tokens, and mountain imagery; add no dependencies or authentication behavior.
- Preserve the current language switcher, fields, helper messages, footer links, form errors, and success states.
- Ensure the layout adapts to narrow screens, safe areas, keyboard-sized viewports, and reduced-motion preferences.
- Keep the work limited to the shared auth layout and directly related styles; adjust translations only if new visible text is necessary.

## Open to the builder

Choose exact spacing, typography scale, card dimensions, and existing image/illustration treatment to best match the screenshots while maintaining readable contrast and accessible controls.
