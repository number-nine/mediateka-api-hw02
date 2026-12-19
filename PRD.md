# Mediateka API: Product Requirements

## Product

Mediateka is a REST API (no frontend) for keeping a personal list of books, movies, series and games.

**Users:** each user is one person who keeps their own list. Users never see each other's records.

## Features

- **Accounts:** register with email and password, log in, log out, get the current user. Login is kept in an httpOnly `session` cookie.
- **Media list:** create, read, update and delete media items. Each item has a title, a type, a status, an optional rating and a completion date.
- **Browsing:** list own items newest first by default, filter by status and type, sort by creation time or rating, paginate.
- **API documentation:** an OpenAPI description and a Swagger UI page.

## Business rules

### Accounts

1. Email is unique and case-insensitive (stored lowercased).
2. Password is at least 8 characters at registration.
3. Login with a wrong password and login with an unknown email give the same error.
4. A session lasts 7 days. Logout ends the current session. Logout is idempotent: it always returns 204, with or without a valid session.

### Privacy

5. A user sees, changes and deletes only their own items. Another user's item behaves as if it does not exist (404).
6. Deleting a user deletes their sessions and items.

### Media items

7. Type is one of: `book`, `movie`, `series`, `game`.
8. Status is one of: `planned`, `in_progress`, `completed`. Default is `planned`.
9. Title is required, trimmed, 1–100 characters.
10. Duplicate titles are allowed, with the same or a different type.
11. Rating is optional. It is an integer from 1 to 5. It exists only on completed items.
12. Sending a rating for an item whose resulting status is not `completed` is an error.
13. When an item becomes `completed`, the completion date is set to the current time. The client cannot set it.
14. While an item stays `completed`, its completion date and rating are kept unless a new rating is sent.
15. When an item leaves `completed`, its rating and completion date are cleared.

### Listing

16. By default, items are sorted newest first (by creation time).
17. Page size is 1–100, default 20. Pages start at 1.
18. The optional `sort` parameter is `createdAt` (default) or `rating`. The optional `order` parameter is `asc` or `desc` (default `desc`). Values are case-insensitive. An unknown or empty value is a 400. If a parameter is repeated, the first value is used.
19. `sort=rating` puts items without a rating last, for both orders. They are sorted newest first. Items with the same rating are sorted newest first, whatever the `order`.
20. `order` without `sort` applies to creation time: `order=asc` gives the oldest items first.
21. Sorting works together with the `status` filter and pagination. The filter and `totalItems` apply before sorting. With a `status` other than `completed`, `sort=rating` gives the same result as the default order, because only completed items have a rating.

22. The optional `type` parameter is one of `book`, `movie`, `series`, `game`. It takes one type only. Values are case-insensitive. An unknown value, an empty value, or a value with spaces around it is a 400. If a parameter is repeated, the first value is used and the others are discarded.
23. `type` works together with `status`, `sort`, `order` and pagination, and the filters combine (AND). `totalItems` and `totalPages` count items after both filters, before pagination.

### API documentation

24. The description lives in `docs/openapi.yaml`. Swagger UI is served at `GET /docs` and the raw file at `GET /docs/openapi.yaml`. Both are public: no login is needed.
25. Swagger UI allows "Try it out". The description declares the `session` cookie as the security scheme.
26. The description is written in English only: summaries, descriptions and examples.
27. Every endpoint lists all status codes it can return. Errors use shared `Error` and `ValidationError` schemas, with examples for common cases (rating on a non-completed item, another user's item, duplicate email).
28. The description states the current behavior of the open questions below (rating cannot be cleared, completion date is the latest one) in the `description` of the `rating` and `completedAt` fields.
29. Out of scope: describing planned features, automatic checks that the description matches the code, API versions, and describing `/docs` itself as an endpoint.

## Open questions

- **Clearing a rating:** should a completed item's rating be removable (for example, `rating: null`)? Today it cannot be removed, only replaced.
- **Re-completion date:** when an item goes `completed` → another status → `completed` again, should the completion date be the first or the latest completion? Today it is the latest.
