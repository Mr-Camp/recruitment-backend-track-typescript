# Invoice Management API

Quick reference for the project. For the full documentation see `docs/README.en.md`.

## Quick Start
- Install: `npm install`
- Develop: `npm run dev`
- Test: `npm test`
- OpenAPI JSON: `npm run generate:openapi` → `docs/openapi.json`
- Docs UI: start the server and open `/docs`

## Stack
- Express, TypeScript, Prisma (PostgreSQL)
- JWT (auth), bcrypt (passwords)
- Jest + Supertest (tests)
- Pino (logging), Swagger (docs)

## Architecture
- Controllers in `src/controllers/*`, routes in `src/routes/*`, JWT middleware in `src/middleware/auth.ts`.
- Services in `src/services/*`: business logic + RBAC, Prisma orchestration.
- `src/prisma.ts` exports Prisma client; tests can run in‑memory (no DB required).

More details: `docs/README.en.md`.

## Docker
- Start DB: `docker compose up -d db`
- Migrations: `docker compose run --rm app npx prisma migrate deploy`
- Start app: `docker compose up -d app`

## Seeding (optional)
- Host/Compose (PowerShell): `set DATABASE_URL=postgresql://postgres:postgres@localhost:5435/invoice-management-api && npm run seed`
- In Docker: `docker compose run --rm app npm run seed`

## Roles
- If `name` is "admin" (case‑insensitive) the user is created as `ADMIN`, otherwise `USER`. JWT includes `userId` and `role`.

## API Endpoints (full)

Authentication
- POST `/auth/login`: login with `email` and `password`.

Users
- POST `/users` (public): create user. Body: `{ email, password, name? }`
- GET `/users` (auth): list users with filters `page?`, `limit?`, `email?`, `name?` (contains)
- GET `/users/:id` (auth): get user
- PUT `/users/:id` (auth): update user `{ email?, name?, password? }`
- DELETE `/users/:id` (auth): delete user

Tax Profiles
- POST `/tax-profiles` (auth): create profile `{ userId? }` (forced to self for `USER`)
- GET `/tax-profiles` (auth): list with `page?`, `limit?`, `userId?`
- GET `/tax-profiles/:id` (auth): get profile
- PUT `/tax-profiles/:id` (auth): update profile `{ userId? }` (ignored for `USER`)
- DELETE `/tax-profiles/:id` (auth): delete profile

Invoices
- POST `/invoices` (auth): create invoice `{ taxProfileId, amount, issuedAt? }`
- GET `/invoices` (auth): list with `page?`, `limit?`, `taxProfileId?`, `minAmount?`, `maxAmount?`
- GET `/invoices/:id` (auth): get invoice
- PUT `/invoices/:id` (auth): update invoice `{ taxProfileId?, amount?, issuedAt? }`
- DELETE `/invoices/:id` (auth): delete invoice
