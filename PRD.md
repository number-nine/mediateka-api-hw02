# Mediateka API: Product Requirements

## Product

Mediateka is a REST API (no frontend) for keeping a personal list of books, movies, series and games.

**Users:** each user is one person who keeps their own list. Users never see each other's records.

## Features

- **Accounts:** register with email and password, log in, log out, get the current user. Login is kept in an httpOnly `session` cookie.
- **Media list:** create, read, update and delete media items. Each item has a title, a type, a status, an optional rating and a completion date.
- **Browsing:** list own items newest first, filter by status, paginate.

## Business rules

### Accounts

1. Email is unique and case-insensitive (stored lowercased).
2. Password is at least 8 characters at registration.
3. Login with a wrong password and login with an unknown email give the same error.
4. A session lasts 7 days. Logout ends the current session.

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

16. Items are sorted newest first (by creation time).
17. Page size is 1–100, default 20. Pages start at 1.

## Open questions

- **Clearing a rating:** should a completed item's rating be removable (for example, `rating: null`)? Today it cannot be removed, only replaced.
- **Re-completion date:** when an item goes `completed` → another status → `completed` again, should the completion date be the first or the latest completion? Today it is the latest.
