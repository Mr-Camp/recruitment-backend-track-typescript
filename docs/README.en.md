# Invoice Management API - Documentation

This is a REST API to manage users, tax profiles and invoices, with JWT authentication and OpenAPI documentation.

## Architecture (lean MVC)
- Model: Prisma models in `prisma/schema.prisma` (typed client generated).
- Service: business logic + RBAC and Prisma orchestration (`src/services/*`).
- Controller: thin Express handlers delegating to services (`src/controllers/*`).
- View: JSON output via `res.json(...)`.

## Tech Stack
- Runtime/Server: Node.js, Express
- ORM/DB: Prisma with PostgreSQL
- Auth: JWT (`jsonwebtoken`), password hashing with `bcrypt`
- Logging: `pino` and `pino-http`
- Testing: Jest + Supertest (in‑memory client or real DB)
- Docs: `swagger-jsdoc` + `swagger-ui-express`

## Project Structure
- `src/server.ts`: Express app, routes mount, Swagger UI, error handler
- `src/index.ts`: server bootstrap (listens on `PORT`)
- `src/prisma.ts`: exports `prisma`; tests can use an in‑memory implementation
- `src/middleware/auth.ts`: JWT middleware (`Authorization: Bearer <token>`)
- `src/controllers/*.ts`: endpoints (CRUD, filters, pagination)
- `src/services/*.ts`: business logic (RBAC, Prisma orchestration)
- `src/routes/*.ts`: route definitions + OpenAPI annotations
- `docs/openapi.json`: generated OpenAPI spec
- `scripts/generate-openapi.ts`: script to regenerate `docs/openapi.json`

## Data Model (Prisma)
- User: id, email (unique), name?, password (hash), role (ADMIN|USER), relation to `TaxProfile[]`
- TaxProfile: id, userId -> User, relation to `Invoice[]`
- Invoice: id, taxProfileId -> TaxProfile, amount (number), issuedAt (Date, default now())

## Route Index
- POST /auth/login
- POST /users
- GET /users
- GET /users/:id
- PUT /users/:id
- DELETE /users/:id
- POST /tax-profiles
- GET /tax-profiles
- GET /tax-profiles/:id
- PUT /tax-profiles/:id
- DELETE /tax-profiles/:id
- POST /invoices
- GET /invoices
- GET /invoices/:id
- PUT /invoices/:id
- DELETE /invoices/:id
- GET /docs

## API Endpoints (details)

Authentication
- POST `/auth/login`: login with `email` and `password`
  - Body: `{ email: string, password: string }`
  - Responses: 200 `{ token }`, 401 invalid credentials

Users
- POST `/users` (public): create user
  - Body: `{ email: string, password: string, name?: string }`
  - Responses: 201 `{ id, email, name, role }`, 400 error
- GET `/users` (auth): list users with filters and pagination
  - Query: `page?` (int, default 1), `limit?` (int, default 10), `email?` (exact), `name?` (contains)
  - Permissions: ADMIN sees all; USER only self
  - Responses: 200 `[{ id, email, name }]`, 401
- GET `/users/:id` (auth): get user by `:id`
  - Responses: 200 `{ id, email, name }`, 401/403, 404
- PUT `/users/:id` (auth): update user (email/name/password)
  - Body: `{ email?, name?, password? }` (password is hashed)
  - Permissions: ADMIN or owner
  - Responses: 200 `{ id, email, name }`, 401/403, 404
- DELETE `/users/:id` (auth): delete user
  - Permissions: ADMIN or owner
  - Responses: 204, 401/403, 404

Tax Profiles
- POST `/tax-profiles` (auth): create tax profile
  - Body: `{ userId?: number }` (for USER, forced to own `userId`)
  - Responses: 201 `{ id, userId }`, 400
- GET `/tax-profiles` (auth): list with filters and pagination
  - Query: `page?`, `limit?`, `userId?`
  - Permissions: ADMIN sees all; USER only own
  - Responses: 200 `[{ id, userId }]`, 401
- GET `/tax-profiles/:id` (auth): get profile
  - Responses: 200 `{ id, userId }`, 401/403, 404
- PUT `/tax-profiles/:id` (auth): update profile
  - Body: `{ userId?: number }` (ignored for USER)
  - Responses: 200 `{ id, userId }`, 401/403, 404
- DELETE `/tax-profiles/:id` (auth): delete profile
  - Responses: 204, 401/403, 404

Invoices
- POST `/invoices` (auth): create invoice
  - Body: `{ taxProfileId: number, amount: number, issuedAt?: Date }`
  - Permissions: ADMIN any; USER only own `taxProfile`
  - Responses: 201 `{ id, taxProfileId, amount, issuedAt }`, 400/403
- GET `/invoices` (auth): list with filters and pagination
  - Query: `page?`, `limit?`, `taxProfileId?`, `minAmount?`, `maxAmount?`
  - Permissions: ADMIN sees all; USER only own (via `taxProfile.userId`)
  - Responses: 200 `[{ id, taxProfileId, amount, issuedAt }]`, 401
- GET `/invoices/:id` (auth): get invoice
  - Responses: 200 `{ ... }`, 401/403, 404
- PUT `/invoices/:id` (auth): update invoice
  - Body: `{ taxProfileId?, amount?, issuedAt? }`
  - Responses: 200 `{ ... }`, 401/403, 404
- DELETE `/invoices/:id` (auth): delete invoice
  - Responses: 204, 401/403, 404

Interactive docs
- GET `/docs`: Swagger UI generated from route annotations

## Authentication
- Login: `POST /auth/login` verifies credentials (bcrypt) and signs JWT (`JWT_SECRET`)
- Access: send `Authorization: Bearer <token>` to protected endpoints

## Roles & Permissions
- Roles: `ADMIN`, `USER`
- Creation: if `name` equals "admin" (case‑insensitive) new user is `ADMIN`, else `USER`
- Visibility:
  - ADMIN: full access
  - USER: only own resources (user profile, tax profiles, related invoices)

## Logging (Pino)
- Structured logs on each request (`pino-http`), configurable via `LOG_LEVEL`

## Testing
- Jest + Supertest for unit/integration
- Tests can run against real DB setting `USE_REAL_DB=true` and `DATABASE_URL`

## OpenAPI
- Generate JSON: `npm run generate:openapi` → `docs/openapi.json`
- UI: run the server and visit `/docs`

## Docker (optional)
- `docker compose up -d db` to start Postgres
- `npx prisma migrate deploy` to apply migrations
- `docker compose up -d app` to start the app

### DB Connections
- From host: `postgresql://postgres:postgres@localhost:5435/invoice-management-api`
- From container (`app`): `postgresql://postgres:postgres@db:5432/invoice-management-api`

## Seeding (optional)
- Prerequisites: DB running and migrations applied (`npx prisma migrate deploy`)
- PowerShell (Windows, Compose DB on 5435):
  - `docker compose up -d db`
  - `$env:DATABASE_URL='postgresql://postgres:postgres@localhost:5435/invoice-management-api'; npm run seed`
- Bash (macOS/Linux):
  - `docker compose up -d db`
  - `export DATABASE_URL=postgresql://postgres:postgres@localhost:5435/invoice-management-api && npm run seed`
- Inside app container:
  - `docker compose run --rm app npm run seed`

Optional seed variables:
- `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_USER_EMAIL`, `SEED_USER_PASSWORD`

## Environment Variables
- `PORT` (default `3000`)
- `DATABASE_URL` (e.g. `postgresql://postgres:postgres@localhost:5432/invoice-management-api`)
- `JWT_SECRET` (JWT signing secret)
- `LOG_LEVEL` (e.g. `info`, `debug`, `error`)
- `USE_REAL_DB` (tests only; if `true` uses Postgres in tests)

