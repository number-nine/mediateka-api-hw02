# Filter the media list by type

## Goal

A user can list only their items of one type (book, movie, series or game). Without the new parameter, the list stays as it is today.

## Behavior

Done when:

1. `GET /media` accepts one optional query parameter: `type`.
2. `type` is one of `book`, `movie`, `series`, `game` (PRD rule 7). It takes one type only.
3. The value is case-insensitive: `Book` and `MOVIE` are valid.
4. If the parameter is repeated, the first value is used and the others are discarded. `?type=book&type=movie` returns books only. `?type=book&type=music` also returns books. `?type=music&type=book` returns 400.
5. A `type` value outside the list returns 400, in the same error format as an invalid `status`. This includes an empty value (`type=`) and a value with spaces around it (`type=%20book`): spaces are not trimmed.
6. A request with a valid `type` returns only items of that type.
7. `type` works together with `status`, `sort`, `order`, `page` and `perPage`. The filters combine with AND: `?type=book&status=completed` returns completed books.
8. `totalItems` and `totalPages` count items after both filters, before pagination.
9. Another user's items never appear in the list, with any `type`.
10. A request without `type` returns the list as today.
11. `docs/openapi.yaml` describes `type`, its values, case-insensitivity and the 400 response (project rule: an endpoint change updates the description in the same change).

## Edge cases

- **No item of that type:** returns an empty `items` array and `totalItems` 0.
- **`type` and `status` together:** an item must match both. Items of that type with another status are not returned.
- **Repeated `type`:** the first value decides. Later values are discarded, even if they are invalid. If the first value is invalid, the request is a 400, even when a later value is valid.
- **Empty `type`:** an error, not "no filter".
- **Spaces around the value:** an error. The value is not trimmed.

## Out of scope

- Filtering by several types at once.
- Filtering by rating, title or other fields.
- Text search.
- Changing the `status` filter, including its case-sensitivity.
- Counts of items per type in the response.
- The open questions in PRD.md (clearing a rating, re-completion date).

## Open questions

- None.
