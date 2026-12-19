# API documentation

## Purpose

A developer learns the whole Mediateka API from one OpenAPI description and a Swagger UI page, before registering and without reading the code. The page also lets them try requests.

## Behavior: done when

- The description is in `docs/openapi.yaml`.
- `GET /docs` answers directly with Swagger UI, with no redirect. `GET /docs/openapi.yaml` returns the raw description. Both answer without login.
- Every existing endpoint is described: the `/auth` endpoints and the `/media` endpoints.
- Each endpoint lists every status code that its own logic can return. Generic statuses (500, 404 for an unknown route) are not listed.
- Errors use two shared shapes: `Error` and `ValidationError`.
- Examples exist for these errors: a rating on an item whose resulting status is not `completed`, another user's item, a duplicate email.
- "Try it out" is enabled. The description declares the `session` cookie as the security scheme. A developer logs in with `POST /auth/login` on the page, then calls `/media`. "Try it out" is supported over HTTPS only, because the production `session` cookie is `Secure`.
- The description has no `servers` entry. "Try it out" calls the API on the same host that serves the page.
- All text is English: summaries, descriptions, examples.
- The `rating` field description says a completed item's rating can be replaced but not cleared.
- The `completedAt` field description says that after `completed` → another status → `completed`, the date is the latest completion.
- `CLAUDE.md` tells agents to update `docs/openapi.yaml` in the same change as any endpoint change.

## Edge cases

- `POST /auth/logout` returns 204 with a valid session, with an invalid session, and with no session.
- Login with a wrong password and login with an unknown email are documented as the same error.
- Another user's media item is documented as 404, never 403.
- A rating sent for an item whose resulting status is not `completed` is documented as an error.
- Registration with an email that is already taken is documented as 409 with the message `Email is already taken`.

## Out of scope

- Planned features: sort by rating, filter by type. Each is documented in its own task.
- An automatic check that the description matches the code.
- API versions.
- `/docs` described as an endpoint in the description.

## Decisions made during the work

- Swagger UI is served from the `swagger-ui-dist` package. Only `swagger-ui.css` and `swagger-ui-bundle.js` are public under `/docs`; other files of the package answer 404.
- Register and login have separate request schemas: `RegisterRequest` (password at least 8 characters) and `LoginRequest` (any non-empty password).
- Malformed JSON gives 400 even without a session, because the body is parsed before the session is checked. The description says so.

## Open questions

None.
