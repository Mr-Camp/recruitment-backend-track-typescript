# Invoice Management API — Documentazione

Questa è una REST API per la gestione di utenti, profili fiscali e fatture, con autenticazione JWT e documentazione OpenAPI.

## Architettura MVC 
- Model: definiti in Prisma (`prisma/schema.prisma`). Prisma genera un client tipizzato per il DB.
- Service: incapsula la logica applicativa e i permessi (RBAC), orchestrando le chiamate a Prisma (`src/services/*`).
- Controller: funzioni Express sottili che delegano ai services (`src/controllers/*`).
- View: l'output è JSON (non ci sono template HTML), via `res.json(...)`.

## Stack Tecnologico
- Runtime/Server: Node.js, Express.
- ORM/DB: Prisma con PostgreSQL.
- Auth: JSON Web Token (JWT) con `jsonwebtoken` e hashing password con `bcrypt`.
- Log: `pino` e `pino-http` per log rapidi e strutturati.
- Test: Jest + Supertest (con client Prisma in-memory durante i test).
- Doc: `swagger-jsdoc` + `swagger-ui-express`.

## Struttura del Progetto
- `src/server.ts`: app Express, mount rotte, Swagger UI e error handler.
- `src/index.ts`: bootstrap server (ascolta su `PORT`).
- `src/prisma.ts`: esporta `prisma`; in test usa un'implementazione in-memory (no DB richiesto).
- `src/middleware/auth.ts`: middleware JWT (richiede `Authorization: Bearer <token>`).
- `src/controllers/*.ts`: implementazione endpoint (CRUD, filtri, paginazione).
- `src/services/*.ts`: logica applicativa (RBAC, orchestrazione Prisma).
- `src/routes/*.ts`: definizione rotte + annotazioni OpenAPI.
- `src/logger.ts`: logger pino configurabile via `LOG_LEVEL`.
- `prisma/schema.prisma`: modelli `User`, `TaxProfile`, `Invoice` e datasource Postgres.
- `docs/openapi.json`: definizione OpenAPI generata.
- `scripts/generate-openapi.ts`: script per rigenerare `docs/openapi.json`.

## Modello Dati (Prisma)
- `User`: id, email (univoca), name?, password (hash), relazione con `TaxProfile[]`.
- `TaxProfile`: id, userId → `User`, relazione con `Invoice[]`.
- `Invoice`: id, taxProfileId → `TaxProfile`, amount (numero), issuedAt (data, default `now()`).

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
- Documentazione interattiva: `GET /docs`.

## Autenticazione
- Login: `POST /auth/login` verifica credenziali (bcrypt) e firma JWT (`JWT_SECRET`).
- Accesso: passare `Authorization: Bearer <token>` nelle rotte protette.

## Ruoli e Permessi
- Ruoli: `ADMIN`, `USER`.
- Primo utente creato: `ADMIN`. I successivi: `USER`.
- Visibilità:
  - `ADMIN`: accesso completo a tutte le rotte.
  - `USER`: può agire solo sulle proprie risorse (profilo utente, tax profiles associati, relative invoices).

## Log (Pino)
- Log strutturati e veloci su ogni richiesta (`pino-http`). Configurabili con `LOG_LEVEL`.

## Test
- Jest + Supertest per unit/integration.
- Durante i test, `src/prisma.ts` usa un client in-memory per evitare dipendenze da Postgres (esecuzione più rapida e isolata). Per forzare l'uso del DB reale in test: `USE_REAL_DB=true`.

## OpenAPI
- Genera JSON: `npm run generate:openapi` -> `docs/openapi.json`
- UI: avvia il server e visita `/docs`.

## Docker (opzionale)
- `docker-compose up --build` (servizi: app, db Postgres, nginx reverse proxy su `:80`).

### Migrazioni e avvio con Docker
- Avvia solo il DB: `docker compose up -d db`
- Applica migrazioni: `docker compose run --rm app npx prisma migrate deploy`
- Avvia l'app: `docker compose up -d app`

## Opzionale (test contro DB reale)
- Copia `.env.test.example` in `.env.test`

## Seeding (opzionale)
- Prerequisiti: DB avviato e migrazioni applicate (`npx prisma migrate deploy`)
- PowerShell (Windows host con DB di Compose su 5435):
  - `docker compose up -d db`
  - `$env:DATABASE_URL='postgresql://postgres:postgres@localhost:5435/invoice-management-api'; npm run seed`
- Bash (macOS/Linux):
  - `docker compose up -d db`
  - `export DATABASE_URL=postgresql://postgres:postgres@localhost:5435/invoice-management-api && npm run seed`
- Dentro il container app:
  - `docker compose run --rm app npm run seed`
Variabili opzionali per il seed:
- `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_USER_EMAIL`, `SEED_USER_PASSWORD`

## Variabili d'Ambiente
- `PORT` (default `3000`)
- `DATABASE_URL` (es. `postgresql://postgres:postgres@localhost:5432/invoice-management-api`)
- `JWT_SECRET` (chiave firma JWT)
- `LOG_LEVEL` (es. `info`, `debug`, `error`)
- `USE_REAL_DB` (solo test; se `true` usa Postgres anche nei test)

