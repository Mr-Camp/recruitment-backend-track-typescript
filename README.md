# Invoice Management API

Documentazione rapida del progetto. Per il dettaglio completo vedi `docs/README.md`.

## Quick Start
- Installazione: `npm install`
- Sviluppo: `npm run dev`
- Test: `npm test`
- OpenAPI JSON: `npm run generate:openapi` -> `docs/openapi.json`
- UI Documentazione: avvia il server e visita `/docs`

## Stack
- Express, TypeScript, Prisma (PostgreSQL)
- JWT (auth), bcrypt (password)
- Jest + Supertest (test)
- Pino (log), Swagger (doc)

## Architettura
- Controller in `src/controllers/*`, rotte in `src/routes/*`, middleware JWT in `src/middleware/auth.ts`.
- Service in `src/services/*`: logica applicativa (RBAC) e orchestrazione Prisma.
- `src/prisma.ts` esporta il client Prisma; in test usa un client in-memory (niente DB richiesto).

Maggiori dettagli: `docs/README.md`.

## Docker
- Avvia DB: `docker compose up -d db`
- Migrazioni: `docker compose run --rm app npx prisma migrate deploy`
- Avvia app: `docker compose up -d app`

## Seeding (opzionale)
- Host/Compose: `set DATABASE_URL=postgresql://postgres:postgres@localhost:5435/invoice-management-api && npm run seed`
- In Docker: `docker compose run --rm app npm run seed`

## Ruoli
- Se `name` è "admin" (case-insensitive) il nuovo utente è `ADMIN`, altrimenti `USER`. Il JWT include `userId` e `role`.

## API Endpoints (completo)

Autenticazione
- POST `/auth/login`: login con `email` e `password`.

Users
- POST `/users` (pubblica): crea utente. Body: `{ email, password, name? }`
- GET `/users` (auth): lista utenti con filtri `page?`, `limit?`, `email?`, `name?` (contains)
- GET `/users/:id` (auth): dettaglio utente
- PUT `/users/:id` (auth): aggiorna utente `{ email?, name?, password? }`
- DELETE `/users/:id` (auth): elimina utente

Tax Profiles
- POST `/tax-profiles` (auth): crea profilo `{ userId? }` (forzato al proprio per `USER`)
- GET `/tax-profiles` (auth): lista con `page?`, `limit?`, `userId?`
- GET `/tax-profiles/:id` (auth): dettaglio profilo
- PUT `/tax-profiles/:id` (auth): aggiorna profilo `{ userId? }` (ignorato per `USER`)
- DELETE `/tax-profiles/:id` (auth): elimina profilo

Invoices
- POST `/invoices` (auth): crea fattura `{ taxProfileId, amount, issuedAt? }`
- GET `/invoices` (auth): lista con `page?`, `limit?`, `taxProfileId?`, `minAmount?`, `maxAmount?`
- GET `/invoices/:id` (auth): dettaglio fattura
- PUT `/invoices/:id` (auth): aggiorna fattura `{ taxProfileId?, amount?, issuedAt? }`
- DELETE `/invoices/:id` (auth): elimina fattura