# Invoice Management API - Documentazione

Questa è una REST API per la gestione di utenti, profili fiscali e fatture, con autenticazione JWT e documentazione OpenAPI.

## Architettura (MVC snello)
- Model: definiti in Prisma (`prisma/schema.prisma`). Prisma genera un client tipizzato per il DB.
- Service: incapsula la logica applicativa e i permessi (RBAC), orchestrando le chiamate a Prisma (`src/services/*`).
- Controller: funzioni Express sottili che delegano ai services (`src/controllers/*`).
- View: output JSON via `res.json(...)`.

## Stack Tecnologico
- Runtime/Server: Node.js, Express
- ORM/DB: Prisma con PostgreSQL
- Auth: JWT (`jsonwebtoken`) e bcrypt per password
- Log: `pino` e `pino-http`
- Test: Jest + Supertest (in-memory o DB reale)
- Doc: `swagger-jsdoc` + `swagger-ui-express`

## Struttura del Progetto
- `src/server.ts`: app Express, mount rotte, Swagger UI e error handler
- `src/index.ts`: bootstrap server (ascolta su `PORT`)
- `src/prisma.ts`: export `prisma`; in test può usare un'implementazione in-memory
- `src/middleware/auth.ts`: middleware JWT (`Authorization: Bearer <token>`)
- `src/controllers/*.ts`: endpoint (CRUD, filtri, paginazione)
- `src/services/*.ts`: logica applicativa (RBAC, orchestrazione Prisma)
- `src/routes/*.ts`: definizione rotte + annotazioni OpenAPI
- `docs/openapi.json`: definizione OpenAPI generata
- `scripts/generate-openapi.ts`: script per rigenerare `docs/openapi.json`

## Modello Dati (Prisma)
- User: id, email (unique), name?, password (hash), role (ADMIN|USER), relazione con `TaxProfile[]`
- TaxProfile: id, userId -> User, relazione con `Invoice[]`
- Invoice: id, taxProfileId -> TaxProfile, amount (number), issuedAt (Date, default now())

## Indice Rotte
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

## API Endpoints (dettaglio)

Autenticazione
- POST `/auth/login`: login con `email` e `password`
  - Body: `{ email: string, password: string }`
  - Risposte: 200 `{ token }`, 401 credenziali invalide

Users
- POST `/users` (pubblica): crea utente
  - Body: `{ email: string, password: string, name?: string }`
  - Risposte: 201 `{ id, email, name, role }`, 400 errore
- GET `/users` (auth): lista utenti con filtri e paginazione
  - Query: `page?` (int, default 1), `limit?` (int, default 10), `email?` (exact), `name?` (contains)
  - Permessi: ADMIN vede tutti; USER solo se stesso
  - Risposte: 200 `[{ id, email, name }]`, 401
- GET `/users/:id` (auth): dettaglio utente per `:id`
  - Risposte: 200 `{ id, email, name }`, 401/403, 404
- PUT `/users/:id` (auth): aggiorna utente (email/name/password)
  - Body: `{ email?, name?, password? }` (password viene hashata)
  - Permessi: ADMIN o il proprietario
  - Risposte: 200 `{ id, email, name }`, 401/403, 404
- DELETE `/users/:id` (auth): elimina utente
  - Permessi: ADMIN o il proprietario
  - Risposte: 204, 401/403, 404

Tax Profiles
- POST `/tax-profiles` (auth): crea profilo fiscale
  - Body: `{ userId?: number }` (se USER, forzato al proprio `userId`)
  - Risposte: 201 `{ id, userId }`, 400
- GET `/tax-profiles` (auth): lista con filtri e paginazione
  - Query: `page?`, `limit?`, `userId?`
  - Permessi: ADMIN vede tutti; USER solo i propri
  - Risposte: 200 `[{ id, userId }]`, 401
- GET `/tax-profiles/:id` (auth): dettaglio profilo
  - Risposte: 200 `{ id, userId }`, 401/403, 404
- PUT `/tax-profiles/:id` (auth): aggiorna profilo
  - Body: `{ userId?: number }` (ignorato per USER)
  - Risposte: 200 `{ id, userId }`, 401/403, 404
- DELETE `/tax-profiles/:id` (auth): elimina profilo
  - Risposte: 204, 401/403, 404

Invoices
- POST `/invoices` (auth): crea fattura
  - Body: `{ taxProfileId: number, amount: number, issuedAt?: Date }`
  - Permessi: ADMIN qualsiasi; USER solo per propri `taxProfile`
  - Risposte: 201 `{ id, taxProfileId, amount, issuedAt }`, 400/403
- GET `/invoices` (auth): lista con filtri e paginazione
  - Query: `page?`, `limit?`, `taxProfileId?`, `minAmount?`, `maxAmount?`
  - Permessi: ADMIN vede tutte; USER solo le proprie (via `taxProfile.userId`)
  - Risposte: 200 `[{ id, taxProfileId, amount, issuedAt }]`, 401
- GET `/invoices/:id` (auth): dettaglio fattura
  - Risposte: 200 `{ ... }`, 401/403, 404
- PUT `/invoices/:id` (auth): aggiorna fattura
  - Body: `{ taxProfileId?, amount?, issuedAt? }`
  - Risposte: 200 `{ ... }`, 401/403, 404
- DELETE `/invoices/:id` (auth): elimina fattura
  - Risposte: 204, 401/403, 404

Documentazione interattiva
- GET `/docs`: Swagger UI generata da annotazioni OpenAPI nelle rotte

## Autenticazione
- Login: `POST /auth/login` verifica credenziali (bcrypt) e firma JWT (`JWT_SECRET`)
- Accesso: passare `Authorization: Bearer <token>` nelle rotte protette

## Ruoli e Permessi
- Ruoli: `ADMIN`, `USER`
- Creazione: se il campo `name` è "admin" (case-insensitive) l'utente nasce `ADMIN`, altrimenti `USER`
- Visibilità:
  - ADMIN: accesso completo a tutte le rotte
  - USER: può agire solo sulle proprie risorse (profilo utente, tax profiles associati, relative invoices)

## Log (Pino)
- Log strutturati su ogni richiesta (`pino-http`), configurabili via `LOG_LEVEL`

## Test
- Jest + Supertest per unit/integration
- Nei test si può usare DB reale impostando `USE_REAL_DB=true` e `DATABASE_URL`

## OpenAPI
- Genera JSON: `npm run generate:openapi` -> `docs/openapi.json`
- UI: avvia il server e visita `/docs`

## Docker (opzionale)
- `docker compose up -d db` per avviare Postgres
- `npx prisma migrate deploy` per applicare le migrazioni
- `docker compose up -d app` per avviare l'app

### Connessioni al DB
- Da host: `postgresql://postgres:postgres@localhost:5435/invoice-management-api`
- Da container (`app`): `postgresql://postgres:postgres@db:5432/invoice-management-api`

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
