# Public Login Admin Routing Design

## Intent
When an administrator signs in from `/masuk`, send them directly to `/admin`; preserve the existing public-user login flow for everyone else.

## Approaches
- **Detect admins from the public login form (selected):** try the existing server-backed admin login, route to `/admin` when it succeeds, and otherwise continue with the existing browser-backed user login.
- **Unify public and admin accounts:** replace the separate authentication stores. This is broader and risks changing existing user-account behavior.
- **Only adjust `/admin/masuk`:** keep admin login isolated. This does not meet the requested `/masuk` behavior.

## Scope and constraints
- Reuse the existing `/api/admin/login` endpoint and admin session cookie.
- Do not change registration, password reset, or user-account storage.
- Failed admin credential checks must not prevent a valid public-user login.
- The admin redirect is `/admin`; successful public-user login keeps its existing redirect behavior.
- If the admin API is unavailable, preserve the normal user-login attempt rather than blocking it.
- Update the existing system flowchart to show the new `/masuk` admin-detection branch.
- Include a credential-free Excel flowchart at `docs/superpowers/flows/public-admin-login-flow.xlsx`.

## Open implementation decisions
- Keep admin login errors private to the admin flow; only successful server authentication changes the destination.
- Preserve the current return URL for ordinary users.
- Restrict admin login attempts to Gmail addresses, matching the server's existing admin-email validation.
