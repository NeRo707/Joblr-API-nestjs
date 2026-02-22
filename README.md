# Jobblr-API (NestJS)

Simple NestJS backend for a jobs & applications fullstack project.

## Quick Start

Prerequisites: Node.js (16+), pnpm, and a PostgreSQL database

1. Install dependencies

```
pnpm install
```

2. Copy env example and set values

```
cp .env.example .env
# then edit .env
```

3. Run database migrations (if using Prisma)

```
pnpm --filter nestapp prisma migrate deploy
```

4. Start in development

```
pnpm --filter nestapp dev
```

## Useful Scripts

- `dev` — run the app in development (watch mode)
- `start` — start the app
- `build` — compile TypeScript to JS
- `prisma` — use Prisma CLI for migrations/seed (workspace-filter may be required)

Run scripts from the workspace root using `pnpm --filter nestapp <script>` or `cd nestapp && pnpm <script>`.

## Project Structure

- `src/` — application source code (modules: auth, users, jobs, companies, applications)
- `prisma/` — Prisma schema, seeds, migrations
- `test/` — unit and e2e tests

## Notes

- Authentication uses JWT guards and role-based access control.
- API controllers are in `src/` (see `jobs`, `users`, `applications`, `companies`).

## API Routes

Note: protected routes require a valid JWT and, in some cases, specific roles (ADMIN, EMPLOYER, CANDIDATE).

- Auth (`/auth`)
	- `POST /auth/register` — register user
	- `POST /auth/login` — login (sets cookie)
	- `POST /auth/refresh` — refresh access token
	- `POST /auth/logout` — logout (protected)
	- `GET /auth/profile` — get current user (protected)

- Users (`/users`)
	- `GET /users` — list users (ADMIN)
	- `GET /users/me` — get current user
	- `POST /users` — create user (ADMIN)
	- `PATCH /users/me` — update own user
	- `PATCH /users/me/profile` — update profile (CANDIDATE)
	- `DELETE /users/me` — delete own account
	- `PATCH /users/:id` — update any user (ADMIN)
	- `DELETE /users/:id` — delete user (ADMIN)

- Companies (`/companies`)
	- `POST /companies` — create company (EMPLOYER)
	- `GET /companies/:id` — get company
	- `PATCH /companies/:id` — update company (EMPLOYER)
	- `DELETE /companies/:id` — delete company (EMPLOYER)

- Jobs (`/jobs`)
	- `GET /jobs` — list jobs (supports `type`, `tags`, `location`, `search`, `page`, `limit`)
	- `GET /jobs/tags` — list available tags
	- `GET /jobs/mine` — list jobs for current employer (EMPLOYER)
	- `GET /jobs/:id` — get job by id
	- `POST /jobs` — create job (EMPLOYER)
	- `PATCH /jobs/:id` — update job (EMPLOYER)
	- `PATCH /jobs/:id/close` — close job (EMPLOYER)
	- `DELETE /jobs/:id` — delete job (EMPLOYER)

- Applications (no controller prefix)
	- `POST /jobs/:id/apply` — apply to a job (CANDIDATE)
	- `GET /applications/me` — list own applications (CANDIDATE)
	- `GET /jobs/:id/applications` — list applications for a job (EMPLOYER)
	- `PATCH /applications/:id/status` — update application status (EMPLOYER)

