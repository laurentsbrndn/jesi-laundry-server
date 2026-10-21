# Jesi Laundry — Backend API Specification

> Source of truth for building `jesi-laundry/server`. Read only the section(s) relevant to the current phase.
> If anything here conflicts with the current official docs of a library, follow the docs, then tell me what you changed and why.

---

## 0. How to work (instructions for Claude Code)

- Work **strictly phase by phase** (§12). Start every phase in plan mode: list the files you will create or change, then wait for my approval.
- After each phase: run `npm run lint && npm run typecheck && npm test`, report the results, summarize the changes, and propose a Conventional Commits message. Do not start the next phase until I approve.
- Reply to me in **Bahasa Indonesia**. Code, identifiers, comments, and commit messages in **English**.
- Before installing any dependency, check its current stable major version and docs. Pin the major in `package.json`. Do not add unmaintained packages or packages not justified by this spec.
- Never, without asking first: commit secrets, push to a remote, run `prisma migrate reset` / `prisma db push` / destructive queries against any Neon branch other than `test`, or touch files outside this repo.
- If something is ambiguous, ask. Items marked `TODO(owner)` are decided by me.

---

## 1. Context and goals

Company-profile website for **Jesi Laundry**, a laundry UMKM. This repo is the REST API consumed by a separate frontend (public website + admin panel).

Goals:
- Fast public pages (CDN-cacheable responses).
- Owner can manage all content (services, prices, promos, gallery, testimonials, FAQ, articles, outlet info) from an admin panel.
- Reliable contact / pickup-request form with spam protection and email notification.
- Business location pinned on Google Maps, with directions and WhatsApp links.
- SEO structured data (schema.org `DryCleaningOrLaundry`).

Non-goals for now: online ordering, payments, order tracking, customer accounts. The design must allow adding them later as new modules without rewrites.

Traffic assumption: low (hundreds to a few thousand visits/day). Optimize for latency, cost, and maintainability. Do not introduce microservices, queues, or a cache layer.

---

## 2. Tech stack

| Concern | Choice | Notes |
|---|---|---|
| Runtime | Node.js 24 LTS | Set `engines.node` (`24.x`), `.nvmrc`, and the Vercel project Node version |
| Language | TypeScript `strict`, ESM | `"type": "module"`, `module`/`moduleResolution`: `NodeNext` |
| Framework | Express 5 | Async errors reach the error middleware natively |
| Hosting | Vercel, zero-config Express, Fluid compute | Entry `src/index.ts` with `export default app` |
| Database | Neon Postgres | Pooled URL for the app, direct URL for Prisma CLI |
| ORM | Prisma ORM 7 + `@prisma/adapter-neon` | Multi-file schema, one model per file |
| Validation | Zod (current major) | Also the source for OpenAPI |
| Admin auth | Opaque session token in httpOnly cookie, SHA-256 hash stored in DB | Revocable, no JWT |
| Password hashing | `@node-rs/argon2` (argon2id) | Prebuilt binaries, works on Vercel |
| Media | Cloudinary, signed direct upload from the browser | Avoids Vercel's request body limit (4.5 MB) |
| Email | Resend | Inquiry notifications |
| Bot protection | Cloudflare Turnstile + honeypot field | Contact form |
| Rate limiting | `@upstash/ratelimit` + Upstash Redis (Vercel Marketplace) | In-memory implementation only for local dev/tests |
| Post-response work | `waitUntil` from `@vercel/functions` | Send email without delaying the response |
| Logging | Pino + pino-http, JSON to stdout | Request id on every log line |
| Security headers | helmet, cors | |
| Testing | Vitest + Supertest | Neon `test` branch for integration tests |
| Lint / format | ESLint flat config + typescript-eslint, Prettier | Enforce no import cycles |
| CI | GitHub Actions | lint, typecheck, test; `prisma migrate deploy` on `main` |

Deliberately **not** used: Docker, PM2, graceful-shutdown handlers, `express.static` (ignored on Vercel), `compression` middleware (Vercel CDN compresses), in-process caches as a source of truth, Redis as a data cache.

---

## 3. Project structure

```
server/
├── CLAUDE.md
├── docs/
│   ├── PROMPT_JESI_LAUNDRY_BACKEND.md   # this file
│   ├── PLAN.md                          # phase 0 output
│   ├── DATABASE.md                      # phase 2 output (mermaid ERD)
│   └── openapi.json                     # phase 8 output
├── prisma/
│   ├── schema/
│   │   ├── schema.prisma                # generator + datasource only
│   │   ├── enums.prisma
│   │   └── <model>.prisma               # one model per file, kebab-case (admin-user.prisma)
│   ├── migrations/
│   └── seed.ts
├── prisma.config.ts
├── src/
│   ├── index.ts                         # Vercel entry: default-exports the app
│   ├── local.ts                         # local listener for `npm run dev:node`
│   ├── generated/prisma/                # Prisma client output (gitignored)
│   ├── config/env.ts                    # the ONLY reader of process.env
│   ├── core/
│   │   ├── http/create-app.ts           # builds the Express app, mounts middleware and routers
│   │   ├── http/response.ts             # ok(), created(), paginated()
│   │   ├── http/cache.ts                # cache-header helpers
│   │   ├── errors/                      # AppError + subclasses, error codes, Prisma error mapping
│   │   ├── middleware/                  # request-id, http-logger, validate, auth, require-role,
│   │   │                                # origin-check, rate-limit, not-found, error-handler
│   │   ├── db/prisma.ts                 # PrismaClient singleton with Neon adapter
│   │   ├── security/                    # sha256 hashing, password (argon2), turnstile
│   │   ├── rate-limit/                  # RateLimiter interface + upstash + memory implementations
│   │   ├── mail/                        # Mailer interface + resend implementation
│   │   ├── media/                       # Cloudinary client
│   │   └── utils/                       # slug, phone (E.164 Indonesia), pagination, maps-url, whatsapp-url
│   └── modules/
│       └── <module>/
│           ├── <module>.public.routes.ts
│           ├── <module>.admin.routes.ts
│           ├── <module>.controller.ts
│           ├── <module>.service.ts
│           ├── <module>.repository.ts
│           ├── <module>.schema.ts       # Zod request schemas + response DTO types
│           ├── <module>.mapper.ts       # DB entity -> API DTO
│           ├── <module>.test.ts
│           └── index.ts                 # the module's public surface
├── tests/                               # integration setup, factories, helpers
├── vercel.json
├── .env.example
└── .github/workflows/ci.yml
```

Rules for entry files: `src/index.ts` is the **only** file named `index`, `app`, or `server` at the repo root or directly under `src/` (Vercel auto-detects those names). The app is built in `src/core/http/create-app.ts`.

Modules: `health`, `site`, `outlets`, `catalog`, `testimonials`, `gallery`, `faqs`, `promotions`, `inquiries`, `articles`, `media`, `auth`, `admin-users`, `audit`, `maintenance` (cron).

---

## 4. Architecture rules

- Flow: route → controller → service → repository. Never skip a layer.
  - Controller: HTTP only (read validated input, call service, send response).
  - Service: business logic. No `req`/`res`, no Prisma.
  - Repository: the only layer that imports the Prisma client.
- Cross-module imports only through the other module's `index.ts`. No circular dependencies.
- Services are created by factory functions that receive their dependencies (repositories, mailer, clock), so they are unit-testable without a database.
- Validate every input (params, query, body) with Zod; strip unknown keys.
- Every response goes through a mapper. Never return raw Prisma objects. Never expose `passwordHash`, `tokenHash`, `ipHash`.
- Multi-step writes run inside `prisma.$transaction`.
- Money is integer Rupiah (`Int`). Never floats for money.
- Timestamps are `timestamptz`, stored in UTC. Business timezone is `Asia/Jakarta`.
- Phone numbers are normalized to E.164 (`+62…`) on write.
- Slugs are generated from the name, unique, and editable. Admin endpoints address records by `id`, public endpoints by `slug`.
- No `any`, no `console.log`, no `process.env` outside `config/env.ts`.

---

## 5. API conventions

- Base path `/api/v1`. Public routes under `/api/v1/...`, admin routes under `/api/v1/admin/...`, cron under `/api/v1/internal/...`.
- Success: `{ "data": ..., "meta"?: {...} }`. List meta: `{ page, pageSize, total, totalPages }`. `pageSize` default 20, max 100.
- Error: `{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details"?: [...], "requestId": "..." } }`.
- Error codes:

| Code | HTTP |
|---|---|
| `VALIDATION_ERROR` | 400 |
| `BOT_CHECK_FAILED` | 400 |
| `UNAUTHENTICATED` | 401 |
| `FORBIDDEN` | 403 |
| `NOT_FOUND` | 404 |
| `CONFLICT` | 409 |
| `PAYLOAD_TOO_LARGE` | 413 |
| `RATE_LIMITED` | 429 |
| `INTERNAL_ERROR` | 500 |

- Map Prisma errors: P2002 → `CONFLICT`, P2025 → `NOT_FOUND`, P2003 → `CONFLICT`.
- No stack traces in production responses. Log the full error with `requestId`.
- Accept a valid incoming `X-Request-Id` or generate one; echo it in the response.
- Dates as ISO 8601 UTC strings. Times of day as `"HH:mm"`.
- One central error-handling middleware, registered last.

---

## 6. Caching and performance

- Public GET responses: `Cache-Control: public, max-age=0, s-maxage=60, stale-while-revalidate=600`. Vercel's CDN caches function responses that set `s-maxage`, so edits from the admin panel become visible within about a minute.
- Admin, auth, health, and all non-GET responses: `Cache-Control: no-store`.
- Add `Vary: Origin` where CORS applies. Keep Express ETags on.
- Do not compute time-dependent values like "open now" on the server (they would be cached). Return hours + timezone; the frontend computes it.
- `GET /api/v1/site` returns everything the homepage needs in one request.
- Queries: `select` only the fields needed, no N+1, rely on the indexes defined in §9.
- The Prisma client is a module-level singleton (reused across invocations on Fluid compute).
- Neon computes scale to zero: add `connect_timeout=15` to both connection strings.
- Keep the bundle small. Justify every new dependency.

---

## 7. Security

- helmet with API defaults. CORS allowlist from `CORS_ORIGINS`; `credentials: true` only on admin routes.
- `express.json({ limit: '100kb' })`.
- **Admin sessions**
  - Login creates an `AdminSession` with a random 32-byte token. Store only its SHA-256 hash.
  - Cookie `SESSION_COOKIE_NAME`: httpOnly, `Secure` in production, `Path=/api/v1/admin`, `SameSite` from `COOKIE_SAMESITE`.
    - `lax` when frontend and API share a registrable domain (e.g. `www.<domain>` + `api.<domain>`). Preferred.
    - `none` (with `Secure`) when they are on different `*.vercel.app` hosts, which browsers treat as different sites.
  - TTL `SESSION_TTL_DAYS` (7). Sliding renewal when less than 1 day remains.
  - Logout deletes the session. Deactivating a user or changing a password deletes all their sessions.
- **CSRF**: for every state-changing admin request, require the `Origin` header to be in `CORS_ORIGINS`; reject otherwise.
- **Roles**: `OWNER` (everything, including admin users, business profile, audit log), `EDITOR` (content and inquiries).
- **Login**: lowercase emails, argon2id, generic error message for wrong email or password, same response time path for both.
- **Rate limits** (keyed by hashed IP): login 5 per 15 min, inquiries 5 per hour, public GET 300 per min.
- **Inquiry form**: verify Turnstile server-side (bypassed only when `TURNSTILE_ENABLED=false`, never in production), honeypot field `website` must be empty, store `ipHash = sha256(ip + IP_HASH_SALT)`, never the raw IP.
- **Article content** is stored as Markdown. The API never returns HTML built from user input; the frontend renders with a sanitizer.
- **Audit log**: every admin create/update/delete, login, and logout.
- **Personal data retention** (UU PDP No. 27/2022, minimal retention): cron deletes inquiries with status `SPAM` older than 30 days and `CLOSED` older than 365 days, and expired sessions. `TODO(owner)`: confirm the periods.
- Secrets only via environment variables. `.env.example` documents every key with a comment.

---

## 8. Environment variables

```dotenv
NODE_ENV=development
LOG_LEVEL=info
CORS_ORIGINS=http://localhost:5173                 # comma-separated; TODO(owner) add production domains

DATABASE_URL=                                      # Neon pooled (host contains -pooler) + &connect_timeout=15
DATABASE_URL_UNPOOLED=                             # Neon direct, used only by Prisma CLI

SESSION_COOKIE_NAME=jl_session
SESSION_TTL_DAYS=7
COOKIE_SAMESITE=lax                                # lax | none
COOKIE_DOMAIN=                                     # optional, e.g. .example.id
IP_HASH_SALT=                                      # random, 32+ chars

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_FOLDER=jesi-laundry

RESEND_API_KEY=
MAIL_FROM="Jesi Laundry <noreply@example.id>"      # TODO(owner) verified Resend domain
INQUIRY_NOTIFY_TO=                                 # TODO(owner) owner's email

TURNSTILE_ENABLED=true
TURNSTILE_SECRET_KEY=

UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

CRON_SECRET=                                       # Vercel sends it as Bearer token to cron routes

SEED_ADMIN_EMAIL=
SEED_ADMIN_PASSWORD=
```

`src/config/env.ts` parses `process.env` with Zod at import time and fails fast with a message listing every missing or invalid key. Production requires `TURNSTILE_ENABLED=true`, `COOKIE_SAMESITE` valid, and Upstash credentials.

---

## 9. Database

### 9.1 Conventions

- Neon branches: `main` (production), `dev` (local development + Vercel Preview), `test` (integration tests and CI).
- Prisma multi-file schema in `prisma/schema/`. **One model per file**, enums in `enums.prisma`, generator and datasource in `schema.prisma`.
- Model names PascalCase singular. Tables snake_case plural via `@@map`. Columns snake_case via `@map`.
- IDs: UUIDv7 (`@default(uuid(7)) @db.Uuid`), time-ordered and index-friendly. Exception: `BusinessProfile` is a singleton with `Int @id @default(1)`.
- Every foreign key has an index (Postgres does not create them automatically). `onDelete` is explicit on every relation.
- The initial schema is **one migration** named `init`. After that, one migration per change. Never edit an applied migration.
- No raw SQL, except the `SELECT 1` health check. Constraints Prisma cannot express (e.g. only one primary outlet, a valid hours range) are enforced in the service inside a transaction and covered by tests.
- Integration tests reset data with Prisma `deleteMany` in FK-safe order, never with raw `TRUNCATE`.

### 9.2 Prisma configuration

> Prisma 7 configures connections in `prisma.config.ts`, not in `schema.prisma`. Verify the exact API (schema folder path, `migrations.path`, `migrations.seed`, generator name and import path for ESM) against the current Prisma 7 docs in phase 0 and adjust.

`prisma.config.ts`
```ts
import 'dotenv/config'
import { defineConfig, env } from 'prisma/config'

export default defineConfig({
  schema: 'prisma/schema',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: env('DATABASE_URL_UNPOOLED'),
  },
})
```

`prisma/schema/schema.prisma`
```prisma
generator client {
  provider = "prisma-client-js"
  output   = "../../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}
```

`src/core/db/prisma.ts` (shape)
```ts
import { PrismaNeon } from '@prisma/adapter-neon'
import { PrismaClient } from '../../generated/prisma/index.js'
import { env } from '../../config/env.js'

const adapter = new PrismaNeon({ connectionString: env.DATABASE_URL })

export const prisma = new PrismaClient({
  adapter,
  log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
})
```

Do not install `@neondatabase/serverless` or `ws` separately; the adapter bundles what it needs. Add `"postinstall": "prisma generate"` so Vercel builds the client.

### 9.3 Enums — `prisma/schema/enums.prisma`

```prisma
enum AdminRole {
  OWNER
  EDITOR
}

enum PriceUnit {
  KG
  ITEM
  PAIR
  SQUARE_METER
  SET
}

enum TestimonialStatus {
  PENDING
  APPROVED
  REJECTED
}

enum InquiryType {
  GENERAL
  PICKUP_REQUEST
  PRICE_QUESTION
  COMPLAINT
}

enum InquiryStatus {
  NEW
  CONTACTED
  CONVERTED
  CLOSED
  SPAM
}

enum ArticleStatus {
  DRAFT
  PUBLISHED
  ARCHIVED
}

enum MediaProvider {
  CLOUDINARY
}

enum AuditAction {
  CREATE
  UPDATE
  DELETE
  LOGIN
  LOGOUT
}
```

### 9.4 Models (one file each)

`prisma/schema/admin-user.prisma`
```prisma
model AdminUser {
  id           String    @id @default(uuid(7)) @db.Uuid
  email        String    @unique @db.VarChar(254)
  name         String    @db.VarChar(100)
  passwordHash String    @map("password_hash") @db.VarChar(255)
  role         AdminRole @default(EDITOR)
  isActive     Boolean   @default(true) @map("is_active")
  lastLoginAt  DateTime? @map("last_login_at") @db.Timestamptz(6)
  createdAt    DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt    DateTime  @updatedAt @map("updated_at") @db.Timestamptz(6)

  sessions         AdminSession[]
  auditLogs        AuditLog[]
  uploadedMedia    MediaAsset[]
  articles         Article[]
  handledInquiries Inquiry[]

  @@map("admin_users")
}
```

`prisma/schema/admin-session.prisma`
```prisma
model AdminSession {
  id          String   @id @default(uuid(7)) @db.Uuid
  adminUserId String   @map("admin_user_id") @db.Uuid
  tokenHash   String   @unique @map("token_hash") @db.Char(64)
  expiresAt   DateTime @map("expires_at") @db.Timestamptz(6)
  lastUsedAt  DateTime @default(now()) @map("last_used_at") @db.Timestamptz(6)
  ipHash      String?  @map("ip_hash") @db.Char(64)
  userAgent   String?  @map("user_agent") @db.VarChar(512)
  createdAt   DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  adminUser AdminUser @relation(fields: [adminUserId], references: [id], onDelete: Cascade)

  @@index([adminUserId])
  @@index([expiresAt])
  @@map("admin_sessions")
}
```

`prisma/schema/audit-log.prisma`
```prisma
model AuditLog {
  id          String      @id @default(uuid(7)) @db.Uuid
  adminUserId String?     @map("admin_user_id") @db.Uuid
  action      AuditAction
  entityType  String      @map("entity_type") @db.VarChar(50)
  entityId    String?     @map("entity_id") @db.VarChar(64)
  metadata    Json?
  ipHash      String?     @map("ip_hash") @db.Char(64)
  createdAt   DateTime    @default(now()) @map("created_at") @db.Timestamptz(6)

  adminUser AdminUser? @relation(fields: [adminUserId], references: [id], onDelete: SetNull)

  @@index([adminUserId, createdAt])
  @@index([entityType, entityId])
  @@index([createdAt])
  @@map("audit_logs")
}
```

`prisma/schema/business-profile.prisma`
```prisma
/// Singleton row (id = 1). Always read/write with id 1 via upsert.
model BusinessProfile {
  id                Int      @id @default(1)
  name              String   @db.VarChar(100)
  legalName         String?  @map("legal_name") @db.VarChar(150)
  tagline           String?  @db.VarChar(160)
  about             String?  @db.Text
  whatsappNumber    String   @map("whatsapp_number") @db.VarChar(20)
  whatsappGreeting  String?  @map("whatsapp_greeting") @db.VarChar(300)
  phone             String?  @db.VarChar(20)
  email             String?  @db.VarChar(254)
  instagramUrl      String?  @map("instagram_url") @db.VarChar(255)
  tiktokUrl         String?  @map("tiktok_url") @db.VarChar(255)
  facebookUrl       String?  @map("facebook_url") @db.VarChar(255)
  googleBusinessUrl String?  @map("google_business_url") @db.VarChar(500)
  foundedYear       Int?     @map("founded_year") @db.SmallInt
  timezone          String   @default("Asia/Jakarta") @db.VarChar(50)
  metaTitle         String?  @map("meta_title") @db.VarChar(70)
  metaDescription   String?  @map("meta_description") @db.VarChar(160)
  logoId            String?  @map("logo_id") @db.Uuid
  ogImageId         String?  @map("og_image_id") @db.Uuid
  updatedAt         DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  logo    MediaAsset? @relation("BusinessLogo", fields: [logoId], references: [id], onDelete: SetNull)
  ogImage MediaAsset? @relation("BusinessOgImage", fields: [ogImageId], references: [id], onDelete: SetNull)

  @@index([logoId])
  @@index([ogImageId])
  @@map("business_profile")
}
```

`prisma/schema/outlet.prisma`
```prisma
/// A physical location. Exactly one active outlet should have isPrimary = true (enforced in service).
model Outlet {
  id             String   @id @default(uuid(7)) @db.Uuid
  name           String   @db.VarChar(100)
  slug           String   @unique @db.VarChar(120)
  addressLine    String   @map("address_line") @db.VarChar(255)
  village        String?  @db.VarChar(100)
  district       String   @db.VarChar(100)
  city           String   @db.VarChar(100)
  province       String   @db.VarChar(100)
  postalCode     String?  @map("postal_code") @db.VarChar(10)
  latitude       Float
  longitude      Float
  googlePlaceId  String?  @map("google_place_id") @db.VarChar(255)
  googleMapsUrl  String?  @map("google_maps_url") @db.VarChar(500)
  phone          String?  @db.VarChar(20)
  whatsappNumber String?  @map("whatsapp_number") @db.VarChar(20)
  photoId        String?  @map("photo_id") @db.Uuid
  isPrimary      Boolean  @default(false) @map("is_primary")
  isActive       Boolean  @default(true) @map("is_active")
  sortOrder      Int      @default(0) @map("sort_order")
  createdAt      DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt      DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  photo          MediaAsset?     @relation(fields: [photoId], references: [id], onDelete: SetNull)
  operatingHours OperatingHour[]
  serviceAreas   ServiceArea[]
  inquiries      Inquiry[]

  @@index([isActive, sortOrder])
  @@index([photoId])
  @@map("outlets")
}
```

`prisma/schema/operating-hour.prisma`
```prisma
/// dayOfWeek: ISO 8601, 1 = Monday ... 7 = Sunday.
/// opensAtMinute / closesAtMinute: minutes since 00:00 in the business timezone (08:00 = 480).
/// If isClosed = false, both minutes are required and closesAtMinute > opensAtMinute (validated in service).
model OperatingHour {
  id             String   @id @default(uuid(7)) @db.Uuid
  outletId       String   @map("outlet_id") @db.Uuid
  dayOfWeek      Int      @map("day_of_week") @db.SmallInt
  isClosed       Boolean  @default(false) @map("is_closed")
  opensAtMinute  Int?     @map("opens_at_minute") @db.SmallInt
  closesAtMinute Int?     @map("closes_at_minute") @db.SmallInt
  createdAt      DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt      DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  outlet Outlet @relation(fields: [outletId], references: [id], onDelete: Cascade)

  @@unique([outletId, dayOfWeek])
  @@map("operating_hours")
}
```

`prisma/schema/service-area.prisma`
```prisma
/// Pickup & delivery coverage (kelurahan/kecamatan) per outlet. Fees in Rupiah.
model ServiceArea {
  id                   String   @id @default(uuid(7)) @db.Uuid
  outletId             String   @map("outlet_id") @db.Uuid
  name                 String   @db.VarChar(100)
  deliveryFee          Int      @default(0) @map("delivery_fee")
  freeDeliveryMinOrder Int?     @map("free_delivery_min_order")
  isActive             Boolean  @default(true) @map("is_active")
  sortOrder            Int      @default(0) @map("sort_order")
  createdAt            DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt            DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  outlet Outlet @relation(fields: [outletId], references: [id], onDelete: Cascade)

  @@unique([outletId, name])
  @@index([outletId, isActive, sortOrder])
  @@map("service_areas")
}
```

`prisma/schema/service-category.prisma`
```prisma
model ServiceCategory {
  id          String   @id @default(uuid(7)) @db.Uuid
  name        String   @db.VarChar(100)
  slug        String   @unique @db.VarChar(120)
  description String?  @db.VarChar(500)
  isActive    Boolean  @default(true) @map("is_active")
  sortOrder   Int      @default(0) @map("sort_order")
  createdAt   DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt   DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  services Service[]

  @@index([isActive, sortOrder])
  @@map("service_categories")
}
```

`prisma/schema/service.prisma`
```prisma
model Service {
  id          String   @id @default(uuid(7)) @db.Uuid
  categoryId  String   @map("category_id") @db.Uuid
  name        String   @db.VarChar(100)
  slug        String   @unique @db.VarChar(120)
  summary     String   @db.VarChar(200)
  description String?  @db.Text
  imageId     String?  @map("image_id") @db.Uuid
  isFeatured  Boolean  @default(false) @map("is_featured")
  isActive    Boolean  @default(true) @map("is_active")
  sortOrder   Int      @default(0) @map("sort_order")
  createdAt   DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt   DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  category     ServiceCategory @relation(fields: [categoryId], references: [id], onDelete: Restrict)
  image        MediaAsset?     @relation(fields: [imageId], references: [id], onDelete: SetNull)
  prices       ServicePrice[]
  testimonials Testimonial[]
  inquiries    Inquiry[]

  @@index([categoryId, isActive, sortOrder])
  @@index([isFeatured, isActive])
  @@index([imageId])
  @@map("services")
}
```

`prisma/schema/service-price.prisma`
```prisma
/// A price variant of a service, e.g. "Reguler 2 hari" vs "Express 6 jam". price is integer Rupiah.
model ServicePrice {
  id              String    @id @default(uuid(7)) @db.Uuid
  serviceId       String    @map("service_id") @db.Uuid
  label           String    @db.VarChar(100)
  unit            PriceUnit
  price           Int
  isStartingPrice Boolean   @default(false) @map("is_starting_price")
  minQuantity     Float?    @map("min_quantity")
  turnaroundHours Int?      @map("turnaround_hours") @db.SmallInt
  note            String?   @db.VarChar(200)
  isActive        Boolean   @default(true) @map("is_active")
  sortOrder       Int       @default(0) @map("sort_order")
  createdAt       DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt       DateTime  @updatedAt @map("updated_at") @db.Timestamptz(6)

  service Service @relation(fields: [serviceId], references: [id], onDelete: Cascade)

  @@index([serviceId, isActive, sortOrder])
  @@map("service_prices")
}
```

`prisma/schema/testimonial.prisma`
```prisma
/// rating 1..5 (validated in Zod). Only APPROVED testimonials are public.
model Testimonial {
  id            String            @id @default(uuid(7)) @db.Uuid
  customerName  String            @map("customer_name") @db.VarChar(100)
  customerLabel String?           @map("customer_label") @db.VarChar(100)
  rating        Int               @db.SmallInt
  content       String            @db.VarChar(1000)
  avatarId      String?           @map("avatar_id") @db.Uuid
  serviceId     String?           @map("service_id") @db.Uuid
  status        TestimonialStatus @default(PENDING)
  isFeatured    Boolean           @default(false) @map("is_featured")
  sortOrder     Int               @default(0) @map("sort_order")
  createdAt     DateTime          @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt     DateTime          @updatedAt @map("updated_at") @db.Timestamptz(6)

  avatar  MediaAsset? @relation(fields: [avatarId], references: [id], onDelete: SetNull)
  service Service?    @relation(fields: [serviceId], references: [id], onDelete: SetNull)

  @@index([status, isFeatured, sortOrder])
  @@index([avatarId])
  @@index([serviceId])
  @@map("testimonials")
}
```

`prisma/schema/gallery-item.prisma`
```prisma
model GalleryItem {
  id          String   @id @default(uuid(7)) @db.Uuid
  mediaId     String   @map("media_id") @db.Uuid
  caption     String?  @db.VarChar(200)
  isPublished Boolean  @default(true) @map("is_published")
  sortOrder   Int      @default(0) @map("sort_order")
  createdAt   DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt   DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  media MediaAsset @relation(fields: [mediaId], references: [id], onDelete: Restrict)

  @@index([isPublished, sortOrder])
  @@index([mediaId])
  @@map("gallery_items")
}
```

`prisma/schema/faq.prisma`
```prisma
model Faq {
  id          String   @id @default(uuid(7)) @db.Uuid
  question    String   @db.VarChar(300)
  answer      String   @db.Text
  isPublished Boolean  @default(true) @map("is_published")
  sortOrder   Int      @default(0) @map("sort_order")
  createdAt   DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt   DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  @@index([isPublished, sortOrder])
  @@map("faqs")
}
```

`prisma/schema/promotion.prisma`
```prisma
/// Public when isActive and startsAt <= now <= endsAt.
model Promotion {
  id          String   @id @default(uuid(7)) @db.Uuid
  title       String   @db.VarChar(120)
  slug        String   @unique @db.VarChar(140)
  description String?  @db.Text
  badgeText   String?  @map("badge_text") @db.VarChar(40)
  terms       String?  @db.Text
  imageId     String?  @map("image_id") @db.Uuid
  startsAt    DateTime @map("starts_at") @db.Timestamptz(6)
  endsAt      DateTime @map("ends_at") @db.Timestamptz(6)
  isActive    Boolean  @default(true) @map("is_active")
  sortOrder   Int      @default(0) @map("sort_order")
  createdAt   DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt   DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  image MediaAsset? @relation(fields: [imageId], references: [id], onDelete: SetNull)

  @@index([isActive, startsAt, endsAt])
  @@index([imageId])
  @@map("promotions")
}
```

`prisma/schema/inquiry.prisma`
```prisma
/// Contact form / pickup request submitted from the public website. Contains personal data (see §7 retention).
model Inquiry {
  id                String        @id @default(uuid(7)) @db.Uuid
  type              InquiryType   @default(GENERAL)
  name              String        @db.VarChar(100)
  phone             String        @db.VarChar(20)
  email             String?       @db.VarChar(254)
  message           String        @db.VarChar(2000)
  serviceId         String?       @map("service_id") @db.Uuid
  outletId          String?       @map("outlet_id") @db.Uuid
  pickupAddress     String?       @map("pickup_address") @db.VarChar(500)
  preferredPickupAt DateTime?     @map("preferred_pickup_at") @db.Timestamptz(6)
  status            InquiryStatus @default(NEW)
  adminNote         String?       @map("admin_note") @db.VarChar(1000)
  handledById       String?       @map("handled_by_id") @db.Uuid
  ipHash            String?       @map("ip_hash") @db.Char(64)
  userAgent         String?       @map("user_agent") @db.VarChar(512)
  notifiedAt        DateTime?     @map("notified_at") @db.Timestamptz(6)
  createdAt         DateTime      @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt         DateTime      @updatedAt @map("updated_at") @db.Timestamptz(6)

  service   Service?   @relation(fields: [serviceId], references: [id], onDelete: SetNull)
  outlet    Outlet?    @relation(fields: [outletId], references: [id], onDelete: SetNull)
  handledBy AdminUser? @relation(fields: [handledById], references: [id], onDelete: SetNull)

  @@index([status, createdAt])
  @@index([createdAt])
  @@index([serviceId])
  @@index([outletId])
  @@index([handledById])
  @@map("inquiries")
}
```

`prisma/schema/article.prisma`
```prisma
/// content is Markdown. publishedAt is set when status first becomes PUBLISHED.
model Article {
  id             String        @id @default(uuid(7)) @db.Uuid
  title          String        @db.VarChar(150)
  slug           String        @unique @db.VarChar(170)
  excerpt        String?       @db.VarChar(300)
  content        String        @db.Text
  coverId        String?       @map("cover_id") @db.Uuid
  status         ArticleStatus @default(DRAFT)
  publishedAt    DateTime?     @map("published_at") @db.Timestamptz(6)
  authorId       String?       @map("author_id") @db.Uuid
  seoTitle       String?       @map("seo_title") @db.VarChar(70)
  seoDescription String?       @map("seo_description") @db.VarChar(160)
  createdAt      DateTime      @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt      DateTime      @updatedAt @map("updated_at") @db.Timestamptz(6)

  cover  MediaAsset? @relation(fields: [coverId], references: [id], onDelete: SetNull)
  author AdminUser?  @relation(fields: [authorId], references: [id], onDelete: SetNull)

  @@index([status, publishedAt])
  @@index([coverId])
  @@index([authorId])
  @@map("articles")
}
```

`prisma/schema/media-asset.prisma`
```prisma
/// Metadata of an image stored on Cloudinary. width/height/bytes/format come from the Cloudinary API, never from the client.
model MediaAsset {
  id           String        @id @default(uuid(7)) @db.Uuid
  provider     MediaProvider @default(CLOUDINARY)
  publicId     String        @unique @map("public_id") @db.VarChar(255)
  url          String        @db.VarChar(500)
  width        Int
  height       Int
  format       String        @db.VarChar(10)
  bytes        Int
  altText      String?       @map("alt_text") @db.VarChar(200)
  uploadedById String?       @map("uploaded_by_id") @db.Uuid
  createdAt    DateTime      @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt    DateTime      @updatedAt @map("updated_at") @db.Timestamptz(6)

  uploadedBy AdminUser? @relation(fields: [uploadedById], references: [id], onDelete: SetNull)

  businessLogos    BusinessProfile[] @relation("BusinessLogo")
  businessOgImages BusinessProfile[] @relation("BusinessOgImage")
  outlets          Outlet[]
  services         Service[]
  testimonials     Testimonial[]
  galleryItems     GalleryItem[]
  promotions       Promotion[]
  articles         Article[]

  @@index([uploadedById])
  @@index([createdAt])
  @@map("media_assets")
}
```

### 9.5 Relationship summary

| From | To | Cardinality | onDelete |
|---|---|---|---|
| AdminSession | AdminUser | many → 1 | Cascade |
| AuditLog | AdminUser | many → 0..1 | SetNull |
| BusinessProfile.logo / ogImage | MediaAsset | 0..1 | SetNull |
| Outlet.photo | MediaAsset | 0..1 | SetNull |
| OperatingHour | Outlet | 7 → 1 (unique per day) | Cascade |
| ServiceArea | Outlet | many → 1 | Cascade |
| Service | ServiceCategory | many → 1 | Restrict (cannot delete a category with services) |
| Service.image | MediaAsset | 0..1 | SetNull |
| ServicePrice | Service | many → 1 | Cascade |
| Testimonial | Service / MediaAsset (avatar) | 0..1 | SetNull |
| GalleryItem | MediaAsset | many → 1 | Restrict (cannot delete media used in gallery) |
| Promotion.image, Article.cover | MediaAsset | 0..1 | SetNull |
| Article.author | AdminUser | 0..1 | SetNull |
| Inquiry | Service / Outlet / AdminUser (handledBy) | 0..1 | SetNull |
| MediaAsset.uploadedBy | AdminUser | 0..1 | SetNull |

Deleting a `MediaAsset` via the API returns `409 CONFLICT` with the list of usages if anything references it; deleting it also deletes the file on Cloudinary.

### 9.6 Seed — `prisma/seed.ts`

Idempotent (upsert by `id`/`slug`/`email`), safe to run repeatedly, never deletes data. Sample content is in Indonesian; prices are placeholders for the owner to edit.

- `AdminUser` OWNER from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` (skip if exists; refuse to run if the password is shorter than 12 chars).
- `BusinessProfile` id 1: name `Jesi Laundry`, WhatsApp/phone/email/socials `TODO(owner)`.
- One primary `Outlet` with address fields and coordinates `TODO(owner)` (placeholder `-6.200000, 106.816666`), `googlePlaceId` empty.
- `OperatingHour` for days 1–7 (sample: Mon–Sat 07:00–21:00, Sun 08:00–17:00).
- 3 sample `ServiceArea` rows.
- `ServiceCategory`: Kiloan, Satuan, Sepatu & Tas, Perlengkapan Rumah.
- `Service` + `ServicePrice` samples: Cuci Kering Lipat (per kg, min 3 kg, reguler 48 jam), Cuci Setrika (per kg, reguler + express 24 jam), Setrika Saja (per kg), Bed Cover (per item, mulai dari), Selimut (per item), Jas/Blazer (per item), Sepatu (per pasang), Karpet (per m²).
- 5 `Faq` rows: antar-jemput, lama pengerjaan, minimal order kiloan, metode pembayaran, penanganan noda dan barang luntur.

---

## 10. Modules and endpoints

### 10.1 Public (`/api/v1`), CDN-cached unless noted

| Method | Path | Description |
|---|---|---|
| GET | `/health` | `{ status, db }`, no-store. DB check via `SELECT 1` with 2 s timeout |
| GET | `/site` | Homepage bundle: business profile, primary outlet (address, map data, hours, WhatsApp URL), featured services with prices, featured approved testimonials, active promotions, published FAQs |
| GET | `/site/structured-data` | JSON-LD `DryCleaningOrLaundry` (name, url, logo, image, telephone, address `PostalAddress`, geo `GeoCoordinates`, `openingHoursSpecification`, `sameAs`, `priceRange`) |
| GET | `/outlets` | Active outlets with address, location, hours |
| GET | `/outlets/:slug` | Outlet detail incl. service areas |
| GET | `/service-categories` | Active categories with active services and active prices |
| GET | `/services` | `?category=<slug>&featured=true&page&pageSize` |
| GET | `/services/:slug` | Service detail with prices |
| GET | `/testimonials` | Approved only, `?featured=true&page&pageSize` |
| GET | `/gallery` | Published items with image URLs, width, height, alt |
| GET | `/faqs` | Published, ordered |
| GET | `/promotions` | Active now |
| GET | `/articles` | Published, paginated, newest first |
| GET | `/articles/:slug` | Published article |
| POST | `/inquiries` | Create inquiry → 201 `{ data: { id } }`. Turnstile + honeypot + rate limit. Notify owner by email via `waitUntil`; set `notifiedAt` on success; email failure never fails the request |

### 10.2 Admin (`/api/v1/admin`), session required, no-store

| Method | Path | Role |
|---|---|---|
| POST | `/auth/login` | public (rate limited) |
| POST | `/auth/logout` | any |
| GET | `/auth/me` | any |
| PATCH | `/auth/password` | any (requires current password; revokes other sessions) |
| GET, PATCH | `/site` | OWNER |
| GET, POST | `/outlets` · GET, PATCH, DELETE `/outlets/:id` | OWNER |
| POST | `/outlets/:id/set-primary` | OWNER (transaction: unset others) |
| PUT | `/outlets/:id/operating-hours` | OWNER (replace all 7 days in one transaction) |
| GET, POST | `/outlets/:id/service-areas` · PATCH, DELETE `/service-areas/:id` | OWNER, EDITOR |
| CRUD | `/service-categories`, `/services`, `/services/:id/prices`, `/service-prices/:id` | OWNER, EDITOR |
| CRUD | `/testimonials` · PATCH `/testimonials/:id/status` | OWNER, EDITOR |
| CRUD | `/gallery`, `/faqs`, `/promotions`, `/articles` | OWNER, EDITOR |
| POST | `/articles/:id/publish`, `/articles/:id/unpublish` | OWNER, EDITOR |
| PATCH | `/<sortable-resource>/reorder` body `{ ids: string[] }` | OWNER, EDITOR |
| GET | `/inquiries` (`?status&type&from&to&q&page&pageSize`) · GET `/inquiries/:id` | OWNER, EDITOR |
| PATCH | `/inquiries/:id` (status, adminNote; sets handledBy) | OWNER, EDITOR |
| GET | `/media` · PATCH `/media/:id` (altText) · DELETE `/media/:id` | OWNER, EDITOR |
| POST | `/media/sign` → `{ cloudName, apiKey, timestamp, signature, folder }` | OWNER, EDITOR |
| POST | `/media` body `{ publicId }` → backend fetches the resource from the Cloudinary Admin API, checks folder, type (jpg/png/webp/avif), max 5 MB, then stores metadata | OWNER, EDITOR |
| CRUD | `/admin-users` · POST `/admin-users/:id/reset-password` | OWNER |
| GET | `/audit-logs` (`?entityType&adminUserId&from&to&page`) | OWNER |

### 10.3 Internal

| Method | Path | Auth |
|---|---|---|
| GET | `/api/v1/internal/cron/cleanup` | `Authorization: Bearer ${CRON_SECRET}`. Deletes expired sessions and inquiries past retention (§7). Logs counts |

`vercel.json`
```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "crons": [{ "path": "/api/v1/internal/cron/cleanup", "schedule": "0 19 * * *" }]
}
```
(19:00 UTC = 02:00 WIB.)

---

## 11. Google Maps location

The backend stores and serves location data. The frontend renders the map.

**Stored per outlet**: `latitude`, `longitude`, `googlePlaceId` (optional but preferred), `googleMapsUrl` (share link from Google Maps), full address fields.

**Served** in `/site`, `/outlets`, `/outlets/:slug` (built by `core/utils/maps-url.ts` and `whatsapp-url.ts`, no API key involved):

```json
{
  "location": {
    "lat": -6.2,
    "lng": 106.816666,
    "googlePlaceId": "ChIJ...",
    "googleMapsUrl": "https://maps.app.goo.gl/...",
    "directionsUrl": "https://www.google.com/maps/dir/?api=1&destination=-6.2%2C106.816666&destination_place_id=ChIJ...",
    "searchUrl": "https://www.google.com/maps/search/?api=1&query=-6.2%2C106.816666&query_place_id=ChIJ..."
  },
  "address": {
    "line": "...", "village": "...", "district": "...", "city": "...", "province": "...", "postalCode": "...",
    "full": "line, village, district, city, province postalCode"
  },
  "contact": {
    "phone": "+62...",
    "whatsappUrl": "https://wa.me/62...?text=<url-encoded greeting>"
  },
  "timezone": "Asia/Jakarta",
  "operatingHours": [{ "dayOfWeek": 1, "isClosed": false, "opensAt": "07:00", "closesAt": "21:00" }]
}
```

Validation: latitude −90..90, longitude −180..180; for Indonesia additionally warn (not reject) when outside roughly lat −11..6, lng 95..141.

**Frontend contract (not implemented in this repo)**: use the Maps Embed API (no usage cost) with a browser key restricted to the frontend's HTTP referrers and to "Maps Embed API" only:

```html
<iframe
  title="Lokasi Jesi Laundry"
  width="100%" height="400" style="border:0" loading="lazy" allowfullscreen
  referrerpolicy="no-referrer-when-downgrade"
  src="https://www.google.com/maps/embed/v1/place?key=PUBLIC_EMBED_KEY&q=place_id:PLACE_ID&zoom=17">
</iframe>
```
If no Place ID, use `q=LAT,LNG`. The "Petunjuk arah" button links to `directionsUrl`. The backend never holds or returns a Maps API key.

---

## 12. Phases

Each phase ends with: lint + typecheck + tests green, summary in Indonesian, proposed commit message, stop and wait.

**Phase 0 — Plan and verify (no code)**
- Read this spec. Check current stable versions and breaking changes for: Express 5, Prisma 7 + `@prisma/adapter-neon`, Zod, Vitest, `@node-rs/argon2`, `@upstash/ratelimit`, `@vercel/functions`, Resend, Cloudinary SDK, helmet, pino.
- Write `docs/PLAN.md`: dependency list with versions, any spec deviations required by current docs, risks, and questions for me.

**Phase 1 — Scaffold and core**
- `package.json` (scripts below), `tsconfig.json`, ESLint, Prettier, `.gitignore`, `.env.example`, `vercel.json`.
- `config/env.ts`, `core/*` (errors, response helpers, request id, logger, validate, error handler, not-found, cache helpers), `src/index.ts`, `src/local.ts`, `health` module (DB check stubbed until phase 2).
- Tests: env validation, error envelope format, 404 format, request id echo.
- Done when `vercel dev` serves `GET /api/v1/health`.

Scripts:
```json
{
  "dev:vercel": "vercel dev",
  "dev:node": "tsx watch --env-file-if-exists=.env src/local.ts",
  "typecheck": "tsc --noEmit",
  "lint": "eslint .",
  "format": "prettier --write .",
  "test": "vitest run",
  "test:watch": "vitest",
  "postinstall": "prisma generate",
  "db:migrate": "prisma migrate dev",
  "db:deploy": "prisma migrate deploy",
  "db:seed": "prisma db seed",
  "db:studio": "prisma studio"
}
```
Do not add a `build` script unless Vercel requires it (check in phase 0).
No script may be named `dev` with `vercel dev` in it: Vercel CLI refuses to start when `scripts.dev` invokes `vercel dev` (recursive invocation check).

**Phase 2 — Database**
- Prisma 7 + Neon adapter exactly as §9 (one model per file). `prisma validate` passes.
- `prisma migrate dev --name init` against the Neon `dev` branch → a single `init` migration.
- `prisma/seed.ts` per §9.6; running it twice changes nothing the second time.
- `docs/DATABASE.md` with a mermaid ERD and the §9.5 table.
- Health check now queries the DB.

**Phase 3 — Public read API**
- Modules: `site`, `outlets`, `catalog`, `testimonials`, `gallery`, `faqs`, `promotions`, structured data.
- Cache headers per §6, public rate limit.
- Integration tests on the `test` branch for every endpoint (shape, filters, inactive/unpublished items hidden, 404s).

**Phase 4 — Inquiries**
- `POST /inquiries`: Zod validation, phone normalization, Turnstile, honeypot, rate limit, `ipHash`, Resend notification via `waitUntil`.
- External services behind interfaces, mocked in tests. Test: spam paths, rate limit, email failure does not fail the request.

**Phase 5 — Auth and admin core**
- Login/logout/me/password, session cookie, sliding renewal, `requireRole`, Origin check, audit log, `admin-users` (OWNER).
- Tests: wrong password, inactive user, expired session, role denial, CSRF origin denial, audit entries written.

**Phase 6 — Admin content and media**
- CRUD for all content modules, reorder endpoints, set-primary outlet, operating-hours replace, inquiries management.
- Media: sign → direct upload → register (server-side verification) → delete with usage check.
- Tests for each module's service rules (validation, uniqueness, Restrict/409 cases).

**Phase 7 — Articles** (can be skipped if I say so)

**Phase 8 — Hardening and deploy**
- OpenAPI 3.1 generated from Zod schemas → `docs/openapi.json` (choose a library compatible with the installed Zod major).
- Cron cleanup route.
- `.github/workflows/ci.yml`: install, lint, typecheck, test (Neon `test` branch); on push to `main` run `prisma migrate deploy` with `DATABASE_URL_UNPOOLED` secret of the `main` branch. Vercel only builds; it never runs migrations.
- `README.md`: local setup, Neon branches, env vars, Vercel project setup (env per environment: Production → Neon `main`, Preview/Development → Neon `dev`), deploy and rollback runbook.
- Run `/security-review` and fix findings.

---

## 13. Definition of done (every phase)

- `npm run lint`, `npm run typecheck`, `npm test` all pass.
- No `any`, no `console.log`, no unused exports, no TODOs left except `TODO(owner)`.
- New env vars added to `env.ts` and `.env.example`.
- New endpoints covered by tests and listed in the module's route file with Zod schemas.
- Summary of what changed + proposed commit message, then stop.

---

## 14. Open decisions — TODO(owner)

- Production domains for frontend and API (decides `COOKIE_SAMESITE`).
- Business data: WhatsApp number, phone, email, socials, address, exact coordinates, Google Place ID.
- Real service list and prices.
- Resend sending domain and notification email.
- Turnstile site key/secret, Upstash Redis instance, Cloudinary account.
- Data retention periods for inquiries.
