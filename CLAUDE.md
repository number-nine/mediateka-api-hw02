# mediateka-api

REST API for a personal media list (books, movies, series, games). Express 5 + Prisma 7 (SQLite) + Zod 4, TypeScript run directly by Node 24 (no build step).

## Docs

- `PRD.md`: read before changing media or auth behavior, validation rules, or API responses, and before deciding an open product question.
- `ROADMAP.md`: read before choosing the next task or starting work on a planned feature.
- `docs/openapi.yaml`: the API description. When an endpoint changes (path, input, response, status code), update it in the same change as the code.
- `specs/<feature>.md`: the behavior spec of one feature. Read it before building or changing that feature.

## Reuse these, do not write new ones

Request handling:

- `validate({ body, query, params })` (`src/middleware/validate.ts`): parse input with a Zod schema. Parsed `body` replaces `req.body`; parsed `query` and `params` go to `res.locals.query` / `res.locals.params`. Read them from `res.locals` in controllers (see `src/media/media.controller.ts`).
- `authenticate` and `getAuthUser(res)` (`src/middleware/authenticate.ts`): protect a router with `router.use(authenticate)`, then get the typed user with `getAuthUser(res)`.
- `setSessionCookie`, `clearSessionCookie`, `readSessionToken` (`src/middleware/authenticate.ts`): the only way to touch the `session` cookie.
- `hashToken` (`src/helpers/hash-token.ts`): SHA-256 of a session token; the DB stores only the hash.
- Errors: `throw createError(status, message)` from `http-errors`, or throw a `ZodError`. `errorHandler` (`src/middleware/error-handler.ts`) formats both; do not build error JSON in controllers.

Domain and data:

- `applyCompletionRule(current, changes, now)` (`src/media/completion-rule.ts`): the single source of truth for `status`, `rating`, `completedAt`. Every create or update of a media item goes through it.
- `mediaSelect` (`src/media/media.service.ts`): the public shape of a media item (no `userId`). Use it for every media query that returns data.
- `prisma` (`src/db/prisma.ts`), `logger` (`src/logger.ts`), `env` (`src/config/env.ts`): shared singletons. New env vars go into the schema in `src/config/env.ts` and into `.env.example`.

Schemas (extend these instead of writing parallel ones):

- `src/auth/auth.schema.ts`: `registerSchema`, `loginSchema` (email lowercased).
- `src/media/media.schema.ts`: `mediaTypeSchema`, `mediaStatusSchema` (built from Prisma enums), `ratingSchema`, `createMediaSchema`, `updateMediaSchema`, `listMediaQuerySchema`, `mediaIdParamsSchema`, plus inferred input types.

## Conventions

- Feature folders: `src/<feature>/<feature>.{router,controller,service,schema}.ts`. Services call `prisma` directly (no repository layer).
- Every media query filters by `userId`. Another user's item is a 404, never a 403.
- Body schemas use `z.strictObject` (unknown keys are a 400). Query schemas use `z.object`.
- Imports use explicit `.ts` extensions.
- Tests sit next to the code as `*.test.ts` (Vitest + supertest against `src/app.ts`).
- Work on `main`: commit and push there. Create a branch only when asked.

## Checks

Run all three before reporting a change as done (verified passing on 2026-12-19):

- `npm run lint`
- `npm run typecheck`
- `npm run format:check`

## Pitfalls

- `generated/prisma` is gitignored. Enum and client imports (`../../generated/prisma/...`) fail until `prisma generate` has run (part of `npm run setup`). After editing `prisma/schema.prisma`, the client must be regenerated.
- Express 5: `req.query` is read-only, so `validate` writes parsed query and params to `res.locals`. Reading `req.query` in a controller gives raw, unparsed strings.
- Express 5 forwards errors thrown in async handlers to `errorHandler`: just `throw`, no `try/catch` + `next(err)`.
- `rating` is only valid when the resulting status is `completed`; `applyCompletionRule` throws a `ZodError` at path `rating` otherwise. Leaving `completed` clears both `rating` and `completedAt`.
- `completedAt` is server-owned: it is not in any schema and is set by `applyCompletionRule`.
- Email uniqueness in SQLite is case-sensitive. It works only because `emailSchema` lowercases input; keep every email lookup going through that schema.
- `npm test` deletes and re-creates `test.db` (`vitest.global-setup.ts`) and runs `prisma migrate deploy` on it.
- `npm run db:reset` wipes `dev.db` and re-seeds it (demo user `demo@example.com` / `password123`).
- Logger is silent when `NODE_ENV=test` (`src/logger.ts`).
