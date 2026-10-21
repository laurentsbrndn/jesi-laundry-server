# Graph Report - server  (2026-10-21)

## Corpus Check
- 271 files · ~96,439 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 24 file(s) not represented in the graph (top: .prisma 19, (none) 3, .example 1)

## Summary
- 1315 nodes · 3735 edges · 61 communities (57 shown, 4 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 80 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `8d9df042`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- catalog.admin.repository.ts
- Jesi Laundry — Backend API Specification
- Jesi Laundry API — Phase 0 Plan
- seed-database.ts
- package.json
- compilerOptions
- devDependencies
- inquiries.service.ts
- site.service.ts
- scripts
- dependencies
- express
- Jesi Laundry API
- .prettierrc.json
- audit/index.ts
- vercel.json
- vitest
- inquiries.schema.ts
- Database
- cloudinary-storage.ts
- media/index.ts
- vitest
- pagination.ts
- admin-users.service.ts
- health/index.ts
- app-error.ts
- upstash-rate-limiter.test.ts
- prisma.config.ts
- outlets.admin.schema.ts
- business-profile/index.ts
- structured-data.ts
- faqs/index.ts
- business-profile.admin.service.ts
- outlets.mapper.ts
- media.service.ts
- outlets.admin.service.ts
- auth.service.ts
- global-setup.ts
- catalog.admin.service.ts
- catalog.admin.controller.ts
- media/index.ts
- ValidationError
- outlets.admin.controller.ts
- outlets.admin.service.test.ts
- engines
- Jesi Laundry API — Phase 0 Plan
- createCatalogAdminService
- auth/index.ts
- inquiries/index.ts
- create-app.ts
- inquiries.notification.ts
- media.schema.ts
- outlets/index.ts
- env.ts
- create-mailer.ts
- auth/index.ts
- transaction.ts
- TransactionRunner
- nullable.ts
- reorder.ts
- address.ts

## God Nodes (most connected - your core abstractions)
1. `vitest` - 77 edges
2. `express` - 65 edges
3. `ValidationError` - 32 edges
4. `NotFoundError` - 32 edges
5. `ok()` - 28 edges
6. `zod` - 25 edges
7. `supertest` - 24 edges
8. `RateLimiter` - 24 edges
9. `hashIp()` - 23 edges
10. `DbTransaction` - 20 edges

## Surprising Connections (you probably didn't know these)
- `4. Deployment topology (D4)` --references--> `getClientIp()`  [INFERRED]
  docs/PLAN.md → src/core/http/client-ip.ts
- `5. Risks` --references--> `Mailer`  [INFERRED]
  docs/PLAN.md → src/core/mail/mailer.ts
- `5. API conventions` --references--> `requestId()`  [INFERRED]
  docs/PROMPT_JESI_LAUNDRY_BACKEND.md → src/core/middleware/request-id.ts
- `12. Phases` --references--> `requireRole()`  [INFERRED]
  docs/PROMPT_JESI_LAUNDRY_BACKEND.md → src/core/middleware/require-role.ts
- `10. Phase 3 — public read API (implemented 2026-10-21)` --references--> `hashIp()`  [INFERRED]
  docs/PLAN.md → src/core/security/hash.ts

## Import Cycles
- None detected.

## Communities (61 total, 4 thin omitted)

### Community 0 - "catalog.admin.repository.ts"
Cohesion: 0.11
Nodes (26): 13.4 — Catalog: categories, services, prices (implemented 2026-10-21), CatalogAdminRepository, CatalogDb, CategoryAdminRow, CategoryChanges, CategoryData, categorySelect, createCatalogAdminRepository() (+18 more)

### Community 1 - "Jesi Laundry — Backend API Specification"
Cohesion: 0.08
Nodes (24): 0. How to work (instructions for Claude Code), 10.1 Public (`/api/v1`), CDN-cached unless noted, 10.2 Admin (`/api/v1/admin`), session required, no-store, 10.3 Internal, 10. Modules and endpoints, 11. Google Maps location, 12. Phases, 13. Definition of done (every phase) (+16 more)

### Community 2 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.18
Nodes (10): io, CliDeps, CliIo, CliOptions, describeDatabase(), emailSchema, parseArgs(), ParseResult (+2 more)

### Community 3 - "seed-database.ts"
Cohesion: 0.18
Nodes (12): BUSINESS_PROFILE, CATEGORIES, FAQS, OPERATING_HOURS, PRIMARY_OUTLET, SeedPrice, SeedService, SERVICE_AREAS (+4 more)

### Community 4 - "package.json"
Cohesion: 0.09
Nodes (26): description, name, private, type, version, cors, eslint, eslint-config-prettier (+18 more)

### Community 5 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 6 - "devDependencies"
Cohesion: 0.11
Nodes (19): devDependencies, dotenv, eslint, eslint-config-prettier, eslint-import-resolver-typescript, @eslint/js, eslint-plugin-import-x, globals (+11 more)

### Community 7 - "inquiries.service.ts"
Cohesion: 0.15
Nodes (14): TurnstileVerifier, BackgroundRunner, waitUntil, InquiriesOverrides, InquiriesClient, InquiriesRepository, NewInquiry, InquiriesService (+6 more)

### Community 8 - "site.service.ts"
Cohesion: 0.16
Nodes (17): businessProfileService, catalogService, faqsService, outletsService, promotionsService, sitePublicRouter, siteService, createSiteController() (+9 more)

### Community 9 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, admin:reset-password, db:deploy, db:generate, db:migrate, db:seed, db:studio, dev:node (+7 more)

### Community 10 - "dependencies"
Cohesion: 0.13
Nodes (15): dependencies, cloudinary, cors, express, helmet, @node-rs/argon2, pino, pino-http (+7 more)

### Community 11 - "express"
Cohesion: 0.05
Nodes (73): express, pino, getActor(), RateLimitedError, getClientIp(), decode(), parseCookies(), entries() (+65 more)

### Community 12 - "Jesi Laundry API"
Cohesion: 0.33
Nodes (5): Code rules (details in spec §4–§7), Commands, graphify, Jesi Laundry API, Working rules

### Community 13 - ".prettierrc.json"
Cohesion: 0.40
Nodes (4): printWidth, semi, singleQuote, trailingComma

### Community 14 - "audit/index.ts"
Cohesion: 0.13
Nodes (21): createAuditAdminRouter(), AuditController, createAuditController(), validateAuditLogsQuery, AuditLogDto, toAuditLogDto(), AuditAction, AuditDb (+13 more)

### Community 16 - "vitest"
Cohesion: 0.22
Nodes (3): modelFiles, NON_MODEL_FILES, SCHEMA_DIR

### Community 17 - "inquiries.schema.ts"
Cohesion: 0.15
Nodes (20): zod, normalizeIndonesianPhone(), phoneSchema, withoutTrunkZero(), multiLine(), removeControlChars(), singleLine(), AllowedHost (+12 more)

### Community 18 - "Database"
Cohesion: 0.29
Nodes (6): Conventions, Database, Entity relationship diagram, Relationships and delete behavior, Retention (spec §7), Working with the database

### Community 19 - "cloudinary-storage.ts"
Cohesion: 0.08
Nodes (25): 13.1 — `admin:reset-password` (implemented 2026-10-21), 13.2 — Media (implemented 2026-10-21), 13.3 — Business profile and outlets (implemented 2026-10-21), 13. Phase 6 — admin content and media, cloudinary, CloudinaryCredentials, CloudinarySdk, CloudinaryStorageOptions (+17 more)

### Community 20 - "media/index.ts"
Cohesion: 0.17
Nodes (16): testimonialsPublicRouter, createTestimonialsController(), TestimonialsController, validateTestimonialsQuery, row, TestimonialDto, toTestimonialDto(), createTestimonialsPublicRouter() (+8 more)

### Community 21 - "vitest"
Cohesion: 0.09
Nodes (69): 9. Phase 2 — database (implemented 2026-10-21), supertest, vitest, runInTransaction(), createMemoryRateLimiter(), MemoryRateLimiterOptions, build(), ARGON2_OPTIONS (+61 more)

### Community 22 - "pagination.ts"
Cohesion: 0.15
Nodes (15): DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, Pagination, paginationQuery, toSkipTake(), booleanFlag, MAX_SLUG_LENGTH, slugify() (+7 more)

### Community 23 - "admin-users.service.ts"
Cohesion: 0.08
Nodes (40): Actor, createAdminUsersAdminRouter(), AdminUsersController, validateCreate, validateIdParam, validateList, validateResetPassword, validateUpdate (+32 more)

### Community 24 - "health/index.ts"
Cohesion: 0.16
Nodes (17): createHealthController(), HealthController, createHealthPublicRouter(), createHealthRepository(), DB_PING_TIMEOUT_MS, HealthRepository, PingClient, DbStatus (+9 more)

### Community 25 - "app-error.ts"
Cohesion: 0.05
Nodes (56): Before saying "done", Defaults (a project's spec or CLAUDE.md overrides these), Never, Rules, Security, Serverless (Vercel) specifics, Structure: modular monolith, 12. Phase 5 — auth and admin core (implemented 2026-10-21) (+48 more)

### Community 26 - "upstash-rate-limiter.test.ts"
Cohesion: 0.21
Nodes (11): @upstash/ratelimit, @upstash/redis, createRateLimiter(), RateLimiterConfig, createRedis(), createUpstashRateLimiter(), constructed, constructor() (+3 more)

### Community 28 - "outlets.admin.schema.ts"
Cohesion: 0.14
Nodes (18): MAX_RUPIAH, rupiahSchema, hhmmSchema, hhmmToMinutes(), minutesToHHmm(), CreateOutletBody, CreateServiceAreaBody, hoursEntry (+10 more)

### Community 29 - "business-profile/index.ts"
Cohesion: 0.23
Nodes (11): whatsappUrl(), BusinessProfileDto, toBusinessProfileDto(), BusinessProfileRepository, BusinessProfileRow, createBusinessProfileRepository(), ProfileClient, ContactDefaults (+3 more)

### Community 30 - "structured-data.ts"
Cohesion: 0.20
Nodes (12): OutletDetailDto, OutletDto, SiteBundleDto, buildStructuredData(), formatRupiah(), PriceRange, priceRangeText(), SCHEMA_DAYS (+4 more)

### Community 31 - "faqs/index.ts"
Cohesion: 0.23
Nodes (11): createFaqsController(), FaqsController, FaqDto, toFaqDto(), createFaqsPublicRouter(), createFaqsRepository(), FaqsClient, FaqsRepository (+3 more)

### Community 32 - "business-profile.admin.service.ts"
Cohesion: 0.17
Nodes (15): BusinessProfileAdminDto, toBusinessProfileAdminDto(), adminSelect, BusinessProfileAdminRepository, BusinessProfileAdminRow, BusinessProfileChanges, createBusinessProfileAdminRepository(), ProfileDb (+7 more)

### Community 33 - "outlets.mapper.ts"
Cohesion: 0.16
Nodes (19): directionsUrl(), Point, searchUrl(), withPlaceId(), BusinessProfileService, defaults, toOutletDetailDto(), toOutletDto() (+11 more)

### Community 34 - "media.service.ts"
Cohesion: 0.12
Nodes (22): auditService, MediaAdminDto, toMediaAdminDto(), MediaNotConfiguredError, adminSelect, createMediaRepository(), MAX_USAGES_LISTED, MediaAdminRow (+14 more)

### Community 35 - "outlets.admin.service.ts"
Cohesion: 0.21
Nodes (14): INDONESIA, isInsideIndonesia(), OperatingHourAdminDto, OutletAdminDetailDto, OutletAdminDto, ServiceAreaAdminDto, toOutletAdminDetailDto(), toOutletAdminDto() (+6 more)

### Community 36 - "auth.service.ts"
Cohesion: 0.19
Nodes (14): sha256Hex(), generateSessionToken(), hashSessionToken(), AuthRepository, AuthServiceDeps, createAuthService(), INVALID_CREDENTIALS_MESSAGE, PasswordHasher (+6 more)

### Community 38 - "catalog.admin.service.ts"
Cohesion: 0.14
Nodes (20): atLeastOneFieldRule, CreateCategoryBody, CreatePriceBody, CreateServiceBody, idParams, ListCategoriesQuery, ListServicesQuery, PRICE_UNITS (+12 more)

### Community 39 - "catalog.admin.controller.ts"
Cohesion: 0.21
Nodes (15): CatalogAdminController, validateCreateCategory, validateCreatePrice, validateCreateService, validateId, validateListCategories, validateListServices, validateReorder (+7 more)

### Community 40 - "media/index.ts"
Cohesion: 0.05
Nodes (61): CardRow, CategoryDto, PriceDto, PriceRow, ServiceCardDto, ServiceDetailDto, ServiceDto, toCategoryDto() (+53 more)

### Community 41 - "ValidationError"
Cohesion: 0.60
Nodes (3): ValidationError, createAssertMediaExists(), setup()

### Community 42 - "outlets.admin.controller.ts"
Cohesion: 0.20
Nodes (15): OutletsAdminController, validateAreaId, validateCreate, validateCreateArea, validateHours, validateId, validateList, validateReorder (+7 more)

### Community 43 - "outlets.admin.service.test.ts"
Cohesion: 0.12
Nodes (22): areaSelect, createOutletsAdminRepository(), HoursRow, OutletAdminDetailRow, OutletAdminRow, OutletChanges, OutletData, OutletsAdminRepository (+14 more)

### Community 45 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.12
Nodes (14): 0. Phase 0 outcome, 10. Phase 3 — public read API (implemented 2026-10-21), 11. Phase 4 — inquiries (implemented 2026-10-21), 1. Owner decisions (approved 2026-10-21), 2. Dependencies (verified versions), 3. Spec deviations required by current docs, 4. Deployment topology (D4), 5. Risks (+6 more)

### Community 46 - "createCatalogAdminService"
Cohesion: 0.19
Nodes (13): CategoryAdminDto, PriceAdminDto, ServiceAdminDetailDto, ServiceAdminDto, toCategoryAdminDto(), toPriceAdminDto(), toServiceAdminDetailDto(), toServiceAdminDto() (+5 more)

### Community 47 - "auth/index.ts"
Cohesion: 0.22
Nodes (9): SeedAdmin, seedDatabase(), resolveAdmin(), @prisma/adapter-neon, env, adapter, prisma, logger (+1 more)

### Community 48 - "inquiries/index.ts"
Cohesion: 0.22
Nodes (12): createDisabledTurnstileVerifier(), createTurnstileVerifier(), SiteverifyResponse, build(), logger, TURNSTILE_VERIFY_URL, TurnstileOptions, createVercelBackgroundRunner() (+4 more)

### Community 49 - "create-app.ts"
Cohesion: 0.27
Nodes (10): createAdminRouter(), createApp(), CreateAppOptions, isAdminPath(), appWith(), PUBLIC_RATE_LIMIT, notFound(), app (+2 more)

### Community 50 - "inquiries.notification.ts"
Cohesion: 0.21
Nodes (11): MailMessage, buildInquiryNotification(), jakartaTime, NotificationInput, body, input, TYPE_LABELS, CreateInquiryBody (+3 more)

### Community 51 - "media.schema.ts"
Cohesion: 0.25
Nodes (9): altText, createRegisterMediaBody(), listMediaQuery, MAX_ALT_TEXT_LENGTH, MAX_PUBLIC_ID_LENGTH, mediaParams, RegisterMediaBody, register (+1 more)

### Community 52 - "outlets/index.ts"
Cohesion: 0.26
Nodes (9): assertMediaExists, outletsAdminRouter, outletsPublicRouter, createOutletsController(), OutletsController, validateOutletSlug, createOutletsPublicRouter(), OutletsService (+1 more)

### Community 53 - "env.ts"
Cohesion: 0.18
Nodes (9): databaseUrl, emailList, envSchema, LOG_LEVELS, mailFrom, optional(), origin, parseEnv() (+1 more)

### Community 54 - "create-mailer.ts"
Cohesion: 0.27
Nodes (7): createMailer(), Mailer, createResendMailer(), ResendMailerOptions, build(), message, SendMock

### Community 55 - "auth/index.ts"
Cohesion: 0.31
Nodes (7): ChangePasswordBody, LoginBody, MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, newPasswordSchema, LOGIN_RATE_LIMIT, PASSWORD_RATE_LIMIT

### Community 56 - "transaction.ts"
Cohesion: 0.25
Nodes (6): DbTransaction, TRANSACTION_OPTIONS, AuthDb, createAuthRepository(), NewSession, userSelect

### Community 57 - "TransactionRunner"
Cohesion: 0.46
Nodes (8): TransactionRunner, AdminUsersServiceDeps, AuditService, BusinessProfileAdminServiceDeps, CatalogAdminServiceDeps, AssertMediaExists, MediaServiceDeps, OutletsAdminServiceDeps

### Community 58 - "nullable.ts"
Cohesion: 0.48
Nodes (4): emptyToNull(), isValidTimeZone(), nullableField(), definedFields()

### Community 59 - "reorder.ts"
Cohesion: 0.48
Nodes (4): applyReorder(), findUnknownIds(), MAX_REORDER_IDS, ReorderBody

### Community 60 - "address.ts"
Cohesion: 0.50
Nodes (3): AddressParts, formatFullAddress(), base

## Knowledge Gaps
- **8 isolated node(s):** `@prisma/client`, `@types/cors`, `@types/express`, `@types/node`, `@types/supertest` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 402 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `catalog.admin.repository.ts`, `Jesi Laundry API — Phase 0 Plan`, `package.json`, `inquiries.service.ts`, `site.service.ts`, `express`, `audit/index.ts`, `vitest`, `inquiries.schema.ts`, `cloudinary-storage.ts`, `media/index.ts`, `pagination.ts`, `admin-users.service.ts`, `health/index.ts`, `app-error.ts`, `upstash-rate-limiter.test.ts`, `outlets.admin.schema.ts`, `business-profile/index.ts`, `structured-data.ts`, `business-profile.admin.service.ts`, `outlets.mapper.ts`, `media.service.ts`, `outlets.admin.service.ts`, `auth.service.ts`, `global-setup.ts`, `catalog.admin.service.ts`, `media/index.ts`, `ValidationError`, `outlets.admin.service.test.ts`, `inquiries/index.ts`, `create-app.ts`, `inquiries.notification.ts`, `media.schema.ts`, `env.ts`, `create-mailer.ts`, `auth/index.ts`, `nullable.ts`, `reorder.ts`, `address.ts`?**
  _High betweenness centrality (0.228) - this node is a cross-community bridge._
- **What connects `@prisma/client`, `@types/cors`, `@types/express` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `catalog.admin.repository.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10591133004926108 - nodes in this community are weakly interconnected._
- **Why does `express` connect `express` to `package.json`, `catalog.admin.controller.ts`, `media/index.ts`, `site.service.ts`, `outlets.admin.controller.ts`, `audit/index.ts`, `inquiries/index.ts`, `create-app.ts`, `outlets/index.ts`, `auth/index.ts`, `media/index.ts`, `admin-users.service.ts`, `health/index.ts`, `app-error.ts`, `vitest`, `faqs/index.ts`?**
  _High betweenness centrality (0.131) - this node is a cross-community bridge._
- **Should `Jesi Laundry — Backend API Specification` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Why does `devDependencies` connect `devDependencies` to `package.json`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.0873015873015873 - nodes in this community are weakly interconnected._