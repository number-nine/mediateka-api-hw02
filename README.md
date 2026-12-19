# mediateka-api

A REST API to keep a personal list of books, movies, series and games. Each user has their own list. Each item has a title, a type, a status, a rating and a completion date. There is no frontend: use `curl` or any HTTP client.

Stack: Node.js 24, Express 5, Prisma 7 with SQLite, Zod 4.

## Requirements

- Node.js 24 or later (npm comes with it). The repository has an `.nvmrc` file, so `nvm use` selects the correct version.
- Git.

## Getting started

1. Install and configure:

   ```sh
   npm run setup
   ```

   This command creates `.env` from `.env.example` (an existing `.env` is not changed), installs the packages and generates the Prisma client.

2. Create the database and load the demo data:

   ```sh
   npm run db:reset
   ```

   This command deletes all data in `dev.db`, applies the migrations and loads the seed.

3. Start the server:

   ```sh
   npm run dev
   ```

   The server listens on `http://localhost:3000` and restarts when a file changes. To use a different port, change `PORT` in `.env`.

## Demo user

| Email              | Password      |
| ------------------ | ------------- |
| `demo@example.com` | `password123` |

The demo user has 44 media items.

## API documentation

With the server running, open `http://localhost:3000/docs` for Swagger UI. The raw OpenAPI description is at `http://localhost:3000/docs/openapi.yaml`. Both are public: no login is needed.

To try a request, log in with `POST /auth/login` on the page (the demo user works after `npm run db:reset`). The browser then sends the session cookie with the `/media` requests. In production the cookie is `Secure`, so "Try it out" works only over HTTPS there.

The description lives in `docs/openapi.yaml`. When you change an endpoint, update it in the same change.

## Try it with curl

The API uses a session cookie. Log in and save the cookie to `cookies.txt`:

```sh
curl -c cookies.txt -H "Content-Type: application/json" \
  -d '{"email":"demo@example.com","password":"password123"}' \
  http://localhost:3000/auth/login
```

Send the cookie with the next requests:

```sh
curl -b cookies.txt http://localhost:3000/auth/me
curl -b cookies.txt http://localhost:3000/media
```

Sort the list with `sort` (`createdAt` or `rating`) and `order` (`asc` or `desc`). Without them, the newest items come first:

```sh
curl -b cookies.txt "http://localhost:3000/media?sort=rating"
curl -b cookies.txt "http://localhost:3000/media?sort=rating&order=asc"
curl -b cookies.txt "http://localhost:3000/media?order=asc"
```

`sort=rating` shows the best-rated items first. `order=asc` shows the lowest rating first, or the oldest item first when there is no `sort`. Items without a rating come last. Quote the URL, because `&` has a special meaning in a shell. `sort` and `order` work together with `status`, `page` and `perPage`.

Show only one type with `type` (`book`, `movie`, `series` or `game`). The value can be in any letter case. An unknown or empty value gives 400. `type` works together with `status`, `sort`, `order`, `page` and `perPage`:

```sh
curl -b cookies.txt "http://localhost:3000/media?type=book"
curl -b cookies.txt "http://localhost:3000/media?type=book&status=completed"
```

When you are done, delete `cookies.txt`.

### Windows

In PowerShell, type `curl.exe`, not `curl`: Windows PowerShell can run `Invoke-WebRequest` for `curl`. The login command depends on the PowerShell version. To see the version, run `$PSVersionTable.PSVersion`.

PowerShell 7.3 or later (one line):

```powershell
curl.exe -c cookies.txt -H "Content-Type: application/json" -d '{"email":"demo@example.com","password":"password123"}' http://localhost:3000/auth/login
```

Windows PowerShell 5.1 (one line):

```powershell
curl.exe --% -c cookies.txt -H "Content-Type: application/json" -d "{\"email\":\"demo@example.com\",\"password\":\"password123\"}" http://localhost:3000/auth/login
```

The other requests do not change:

```powershell
curl.exe -b cookies.txt http://localhost:3000/auth/me
curl.exe -b cookies.txt http://localhost:3000/media
curl.exe -b cookies.txt "http://localhost:3000/media?sort=rating"
curl.exe -b cookies.txt "http://localhost:3000/media?sort=rating&order=asc"
curl.exe -b cookies.txt "http://localhost:3000/media?type=book"
```

## Scripts

| Script                 | What it does                                                   |
| ---------------------- | -------------------------------------------------------------- |
| `npm run setup`        | Creates `.env`, installs packages, generates the Prisma client |
| `npm run db:reset`     | Deletes all data, applies migrations, loads the seed           |
| `npm run dev`          | Starts the server and restarts it on file changes              |
| `npm test`             | Runs the tests in `src/` on a separate database, `test.db`     |
| `npm run lint`         | Runs ESLint                                                    |
| `npm run typecheck`    | Runs the TypeScript compiler without output                    |
| `npm run format`       | Formats the files with Prettier                                |
| `npm run format:check` | Checks the formatting with Prettier                            |

## Note

This is a learning project. All data is fictional.
