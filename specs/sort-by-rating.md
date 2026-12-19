# Sort the media list by rating

## Goal

A user can list their media items ordered by rating, so the best-rated items come first. Without the new parameters, the list stays as it is today: newest first.

## Behavior

Done when:

1. `GET /media` accepts two optional query parameters: `sort` and `order`.
2. `sort` is `createdAt` or `rating`. `order` is `asc` or `desc`. Values are case-insensitive: `Rating` and `DESC` are valid. If a parameter is repeated, the first value is used.
3. A request without `sort` and `order` returns the list newest first (same as today).
4. `sort=rating` without `order` behaves as `sort=rating&order=desc`: the highest ratings come first.
5. `sort=rating&order=asc`: the lowest ratings come first.
6. Items without a rating are always last, for both `asc` and `desc`. They are ordered newest first.
7. Items with the same rating are ordered newest first (creation time, then `id`). `order` does not change this.
8. `order` without `sort` applies to creation time: `order=asc` returns the oldest items first, and `order=desc` returns the newest first.
9. A `sort` or `order` value outside the lists above, including an empty value (`sort=`), returns 400, in the same error format as an invalid `status`, `page` or `perPage`.
10. `sort` and `order` work together with `status`, `page` and `perPage`. The `status` filter and `totalItems` are applied before ordering. Pages are cut from the ordered list.
11. Another user's items never appear in the list, with any `sort` or `order`.
12. `docs/openapi.yaml` describes `sort` and `order`, their values, defaults and the 400 response.

## Edge cases

- **No rated items:** with `sort=rating`, every item has no rating, so the list is newest first.
- **`status` other than `completed`:** only completed items have a rating (PRD rule 11). With `status=planned&sort=rating` or `status=in_progress&sort=rating`, the list is newest first. This is not an error.
- **Ties across pages:** the order is fully determined (rating, creation time, `id`), so an item appears on exactly one page.
- **Empty list:** returns an empty `items` array, as today.
- **Page beyond the last page:** behaves as today.

## Out of scope

- Sorting by other fields (`title`, `updatedAt`, `completedAt`).
- Filtering by rating.
- Filtering by type (a separate ROADMAP task).
- Cursor pagination.
- The open questions in PRD.md (clearing a rating, re-completion date).

## Open questions

- None.
