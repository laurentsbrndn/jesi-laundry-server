# Graph Report - server  (2026-10-22)

## Corpus Check
- 362 files · ~166,699 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 24 file(s) not represented in the graph (top: .prisma 19, (none) 3, .example 1)

## Summary
- 1773 nodes · 5638 edges · 75 communities (73 shown, 2 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 113 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c63a6730`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- catalog.admin.repository.ts
- catalog/index.ts
- cli/admin-reset-password.ts
- Jesi Laundry API — Phase 0 Plan
- package.json
- compilerOptions
- devDependencies
- turnstile.ts
- site.service.ts
- scripts
- dependencies
- auth/index.ts
- Jesi Laundry API
- .prettierrc.json
- auth-context.ts
- vercel.json
- express
- inquiries.admin.service.ts
- Database
- outlets.admin.service.ts
- media/index.ts
- vitest
- outlets.admin.controller.ts
- transaction.ts
- health/index.ts
- seed-database.ts
- validate.ts
- prisma.config.ts
- outlets.admin.schema.ts
- CI/CD: GitHub Actions, secret, dan deploy
- media.controller.ts
- faqs/index.ts
- business-profile.admin.service.ts
- outlets.mapper.ts
- Mailer
- testimonials.admin.service.ts
- auth.service.ts
- global-setup.ts
- catalog.admin.service.ts
- ok
- zod
- response.ts
- media/index.ts
- outlets.admin.service.test.ts
- maintenance/index.ts
- promotions.controller.ts
- catalog.admin.service.ts
- inquiries.notification.ts
- AppError
- cache.ts
- catalog.controller.ts
- Jesi Laundry — Backend API Specification
- outlets/index.ts
- NotFoundError
- gallery.admin.service.test.ts
- catalog.admin.controller.ts
- parseCookies
- create-public-router.ts
- media/index.ts
- outlets.admin.mapper.ts
- promotions.admin.service.test.ts
- coordinates.ts
- media.service.ts
- SKILL.md
- createInquiriesRouter
- document.test.ts
- admin-users.controller.ts
- promotions.admin.service.ts
- testimonials.admin.controller.ts
- create-rate-limiter.ts
- promotions.admin.controller.ts
- faqs.admin.controller.ts
- inquiries.service.ts
- gallery.admin.controller.ts
- inquiries/index.ts

## God Nodes (most connected - your core abstractions)
1. `vitest` - 102 edges
2. `express` - 80 edges
3. `zod` - 58 edges
4. `NotFoundError` - 47 edges
5. `ValidationError` - 42 edges
6. `ok()` - 40 edges
7. `TransactionRunner` - 37 edges
8. `supertest` - 32 edges
9. `DbTransaction` - 32 edges
10. `paginated()` - 30 edges

## Surprising Connections (you probably didn't know these)
- `Rules` --references--> `AppError`  [INFERRED]
  .claude/skills/express-modular-backend/SKILL.md → src/core/errors/app-error.ts
- `4. Deployment topology (D4)` --references--> `getClientIp()`  [INFERRED]
  docs/PLAN.md → src/core/http/client-ip.ts
- `14.1 — Cleanup cron and retention (implemented 2026-10-22)` --references--> `createApp()`  [INFERRED]
  docs/PLAN.md → src/core/http/create-app.ts
- `5. API conventions` --references--> `requestId()`  [INFERRED]
  docs/PROMPT_JESI_LAUNDRY_BACKEND.md → src/core/middleware/request-id.ts
- `12. Phases` --references--> `requireRole()`  [INFERRED]
  docs/PROMPT_JESI_LAUNDRY_BACKEND.md → src/core/middleware/require-role.ts

## Import Cycles
- None detected.

## Communities (75 total, 2 thin omitted)

### Community 0 - "catalog.admin.repository.ts"
Cohesion: 0.11
Nodes (26): 13.4 — Catalog: categories, services, prices (implemented 2026-10-21), CatalogAdminRepository, CatalogDb, CategoryAdminRow, CategoryChanges, CategoryData, categorySelect, createCatalogAdminRepository() (+18 more)

### Community 1 - "catalog/index.ts"
Cohesion: 0.11
Nodes (27): CardRow, CategoryDto, PriceDto, PriceRow, ServiceCardDto, ServiceDetailDto, ServiceDto, toCategoryDto() (+19 more)

### Community 2 - "cli/admin-reset-password.ts"
Cohesion: 0.06
Nodes (36): 13.1 — `admin:reset-password` (implemented 2026-10-21), 13.3 — Business profile and outlets (implemented 2026-10-21), 13.5 — Testimonials, gallery, FAQs, promotions (implemented 2026-10-22), 13.6 — Inquiries management (implemented 2026-10-22), 13. Phase 6 — admin content and media, io, CliDeps, CliIo (+28 more)

### Community 3 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.09
Nodes (19): 0. Phase 0 outcome, 10. Phase 3 — public read API (implemented 2026-10-21), 11. Phase 4 — inquiries (implemented 2026-10-21), 12. Phase 5 — auth and admin core (implemented 2026-10-21), 14.1 — Cleanup cron and retention (implemented 2026-10-22), 14.4 — CI/CD and deploy configuration (implemented 2026-10-22), 14. Phase 8 — hardening and deploy, 1. Owner decisions (approved 2026-10-21) (+11 more)

### Community 4 - "package.json"
Cohesion: 0.10
Nodes (24): description, name, private, type, version, cors, eslint, eslint-config-prettier (+16 more)

### Community 5 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 6 - "devDependencies"
Cohesion: 0.10
Nodes (21): devDependencies, dotenv, eslint, eslint-config-prettier, eslint-import-resolver-typescript, @eslint/js, eslint-plugin-import-x, globals (+13 more)

### Community 7 - "turnstile.ts"
Cohesion: 0.27
Nodes (8): createDisabledTurnstileVerifier(), createTurnstileVerifier(), SiteverifyResponse, build(), logger, TURNSTILE_VERIFY_URL, TurnstileOptions, defaultTurnstile()

### Community 8 - "site.service.ts"
Cohesion: 0.10
Nodes (33): BusinessProfileDto, BusinessProfileService, businessProfileService, CatalogService, catalogService, faqsService, outletsService, OutletsService (+25 more)

### Community 9 - "scripts"
Cohesion: 0.12
Nodes (17): scripts, admin:reset-password, db:deploy, db:generate, db:migrate, db:seed, db:studio, dev:node (+9 more)

### Community 10 - "dependencies"
Cohesion: 0.13
Nodes (15): dependencies, cloudinary, cors, express, helmet, @node-rs/argon2, pino, pino-http (+7 more)

### Community 11 - "auth/index.ts"
Cohesion: 0.11
Nodes (29): getAuth(), MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, newPasswordSchema, AuthControllerDeps, createAuthController(), requestContext(), validateChangePassword (+21 more)

### Community 12 - "Jesi Laundry API"
Cohesion: 0.33
Nodes (5): Code rules (details in spec §4–§7), Commands, graphify, Jesi Laundry API, Working rules

### Community 13 - ".prettierrc.json"
Cohesion: 0.40
Nodes (4): printWidth, semi, singleQuote, trailingComma

### Community 14 - "auth-context.ts"
Cohesion: 0.31
Nodes (6): AuthContext, AuthUser, AuthUserDto, Authenticated, Express, Locals

### Community 15 - "vercel.json"
Cohesion: 0.50
Nodes (3): crons, regions, $schema

### Community 16 - "express"
Cohesion: 0.13
Nodes (25): express, AdminRoleName, ForbiddenError, createApp(), CreateAppOptions, isAdminPath(), appWith(), BodyParserError (+17 more)

### Community 17 - "inquiries.admin.service.ts"
Cohesion: 0.15
Nodes (16): InquiryAdminDto, toInquiryAdminDto(), createInquiriesAdminRepository(), InquiriesAdminRepository, InquiriesDb, InquiryAdminRow, InquiryChanges, InquiryFilter (+8 more)

### Community 18 - "Database"
Cohesion: 0.29
Nodes (6): Conventions, Database, Entity relationship diagram, Relationships and delete behavior, Retention (spec §7), Working with the database

### Community 19 - "outlets.admin.service.ts"
Cohesion: 0.14
Nodes (19): OutletAdminDetailDto, OutletAdminDto, outletAdminDetailSchema, outletAdminSchema, outletsAdminPaths, OWNER, serviceAreaAdminSchema, STAFF (+11 more)

### Community 20 - "media/index.ts"
Cohesion: 0.22
Nodes (10): row, toTestimonialDto(), createTestimonialsRepository(), TestimonialFilter, TestimonialRow, TestimonialsClient, testimonialSelect, TestimonialsRepository (+2 more)

### Community 21 - "vitest"
Cohesion: 0.07
Nodes (90): 9. Phase 2 — database (implemented 2026-10-21), resolveAdmin(), @node-rs/argon2, supertest, vitest, createMemoryRateLimiter(), MemoryRateLimiterOptions, build() (+82 more)

### Community 22 - "outlets.admin.controller.ts"
Cohesion: 0.22
Nodes (14): OutletsAdminController, validateAreaId, validateCreate, validateCreateArea, validateHours, validateId, validateList, validateReorder (+6 more)

### Community 23 - "transaction.ts"
Cohesion: 0.13
Nodes (23): DbTransaction, ConflictError, AdminUserDto, toAdminUserDto(), AdminUserChanges, AdminUserFilter, AdminUserRow, AdminUsersDb (+15 more)

### Community 24 - "health/index.ts"
Cohesion: 0.16
Nodes (17): createHealthController(), HealthController, createHealthPublicRouter(), createHealthRepository(), DB_PING_TIMEOUT_MS, HealthRepository, PingClient, DbStatus (+9 more)

### Community 25 - "seed-database.ts"
Cohesion: 0.16
Nodes (14): BUSINESS_PROFILE, CATEGORIES, FAQS, OPERATING_HOURS, PRIMARY_OUTLET, SeedPrice, SeedService, SERVICE_AREAS (+6 more)

### Community 26 - "validate.ts"
Cohesion: 0.11
Nodes (20): PARTS, readPart(), RequestPart, RequestSchemas, validate(), ValidatedInput, ValidationIssue, BusinessProfileAdminController (+12 more)

### Community 27 - "prisma.config.ts"
Cohesion: 0.30
Nodes (4): engines, node, dotenv, prisma

### Community 28 - "outlets.admin.schema.ts"
Cohesion: 0.17
Nodes (13): MAX_RUPIAH, rupiahSchema, hhmmSchema, hhmmToMinutes(), isoDateTimeSchema, minutesToHHmm(), hoursEntry, latitude (+5 more)

### Community 29 - "CI/CD: GitHub Actions, secret, dan deploy"
Cohesion: 0.18
Nodes (13): Antrean test (satu branch Neon untuk semua), CI/CD: GitHub Actions, secret, dan deploy, Daftar secret dan variabel GitHub, Kenapa manual, dan cara beralih ke persetujuan GitHub, Konfigurasi Vercel, Langkah pembuatan (pertama kali), Menjalankan migrasi produksi (manual), Repository secrets (tab "Secrets") (+5 more)

### Community 30 - "media.controller.ts"
Cohesion: 0.19
Nodes (14): createMediaAdminRouter(), MediaController, validateId, validateList, validateUpdate, altText, createRegisterMediaBody(), listMediaQuery (+6 more)

### Community 31 - "faqs/index.ts"
Cohesion: 0.12
Nodes (21): createFaqsAdminRepository(), FaqAdminRow, FaqChanges, FaqData, FaqsAdminRepository, FaqsDb, faqSelect, ACTOR (+13 more)

### Community 32 - "business-profile.admin.service.ts"
Cohesion: 0.09
Nodes (29): BusinessProfileAdminDto, toBusinessProfileAdminDto(), adminSelect, BusinessProfileAdminRepository, BusinessProfileAdminRow, BusinessProfileChanges, createBusinessProfileAdminRepository(), ProfileDb (+21 more)

### Community 33 - "outlets.mapper.ts"
Cohesion: 0.06
Nodes (42): 11. Google Maps location, AddressParts, formatFullAddress(), base, directionsUrl(), Point, searchUrl(), withPlaceId() (+34 more)

### Community 34 - "Mailer"
Cohesion: 0.20
Nodes (10): 5. Risks, resend, createMailer(), Mailer, MailMessage, createResendMailer(), ResendMailerOptions, build() (+2 more)

### Community 35 - "testimonials.admin.service.ts"
Cohesion: 0.15
Nodes (15): createTestimonialsAdminRepository(), Status, TestimonialAdminRow, TestimonialChanges, TestimonialData, TestimonialsAdminRepository, TestimonialsDb, testimonialSelect (+7 more)

### Community 36 - "auth.service.ts"
Cohesion: 0.13
Nodes (17): ValidationError, AuthDb, AuthRepository, NewSession, userSelect, AuthServiceDeps, createAuthService(), INVALID_CREDENTIALS_MESSAGE (+9 more)

### Community 38 - "catalog.admin.service.ts"
Cohesion: 0.13
Nodes (22): catalogAdminPaths, categoryAdminSchema, priceAdminSchema, serviceAdminDetailSchema, serviceAdminSchema, STAFF, atLeastOneFieldRule, CreateCategoryBody (+14 more)

### Community 39 - "ok"
Cohesion: 0.40
Nodes (16): getActor(), created(), noContent(), ok(), paginated(), buildApp(), createAdminUsersController(), createCatalogAdminController() (+8 more)

### Community 40 - "zod"
Cohesion: 0.06
Nodes (91): 14.3 — OpenAPI: admin endpoints (implemented 2026-10-22), zod, zod-openapi, ERROR_STATUS, ErrorCode, MAX_REORDER_IDS, ReorderBody, adminUserSchema (+83 more)

### Community 41 - "response.ts"
Cohesion: 0.19
Nodes (8): PageInput, createFaqsController(), FaqsController, createFaqsPublicRouter(), createGalleryController(), GalleryController, validateGalleryQuery, createGalleryPublicRouter()

### Community 42 - "media/index.ts"
Cohesion: 0.16
Nodes (12): databaseUrl, emailList, env, envSchema, LOG_LEVELS, mailFrom, optional(), origin (+4 more)

### Community 43 - "outlets.admin.service.test.ts"
Cohesion: 0.13
Nodes (21): areaSelect, createOutletsAdminRepository(), HoursRow, OutletAdminRow, OutletChanges, OutletData, OutletsAdminRepository, OutletsDb (+13 more)

### Community 44 - "maintenance/index.ts"
Cohesion: 0.12
Nodes (22): UnauthenticatedError, digest(), requireCronSecret(), run(), SECRET, maintenanceInternalRouter, maintenanceService, createMaintenanceController() (+14 more)

### Community 45 - "promotions.controller.ts"
Cohesion: 0.50
Nodes (3): createPromotionsController(), PromotionsController, createPromotionsPublicRouter()

### Community 46 - "catalog.admin.service.ts"
Cohesion: 0.16
Nodes (21): slugify(), uniqueSlug(), CategoryAdminDto, PriceAdminDto, ServiceAdminDetailDto, ServiceAdminDto, toCategoryAdminDto(), toPriceAdminDto() (+13 more)

### Community 47 - "inquiries.notification.ts"
Cohesion: 0.23
Nodes (10): buildInquiryNotification(), jakartaTime, NotificationInput, body, input, TYPE_LABELS, CreateInquiryBody, createInquiriesService() (+2 more)

### Community 48 - "AppError"
Cohesion: 0.24
Nodes (8): 8. Phase 1 — scaffold and core (implemented 2026-10-21), AppError, PayloadTooLargeError, isPrismaKnownError(), mapPrismaError(), PrismaKnownError, isBodyParserError(), toAppError()

### Community 49 - "cache.ts"
Cohesion: 0.57
Nodes (5): NO_STORE, noStore(), PUBLIC_CACHE_CONTROL, publicCache(), buildApp()

### Community 50 - "catalog.controller.ts"
Cohesion: 0.43
Nodes (5): CatalogController, validateServiceSlug, validateServicesQuery, createCatalogPublicRouter(), serviceSlugParams

### Community 51 - "Jesi Laundry — Backend API Specification"
Cohesion: 0.08
Nodes (23): 0. How to work (instructions for Claude Code), 10.1 Public (`/api/v1`), CDN-cached unless noted, 10.2 Admin (`/api/v1/admin`), session required, no-store, 10.3 Internal, 10. Modules and endpoints, 12. Phases, 13. Definition of done (every phase), 14. Open decisions — TODO(owner) (+15 more)

### Community 52 - "outlets/index.ts"
Cohesion: 0.47
Nodes (4): createOutletsController(), OutletsController, validateOutletSlug, createOutletsPublicRouter()

### Community 53 - "NotFoundError"
Cohesion: 0.17
Nodes (27): Actor, TransactionRunner, NotFoundError, definedFields(), applyReorder(), findUnknownIds(), AuditService, BusinessProfileAdminServiceDeps (+19 more)

### Community 54 - "gallery.admin.service.test.ts"
Cohesion: 0.16
Nodes (14): GalleryItemAdminDto, createGalleryAdminRepository(), GalleryAdminRepository, GalleryDb, GalleryItemAdminRow, GalleryItemChanges, GalleryItemData, itemSelect (+6 more)

### Community 55 - "catalog.admin.controller.ts"
Cohesion: 0.21
Nodes (15): CatalogAdminController, validateCreateCategory, validateCreatePrice, validateCreateService, validateId, validateListCategories, validateListServices, validateReorder (+7 more)

### Community 56 - "parseCookies"
Cohesion: 0.70
Nodes (3): decode(), parseCookies(), entries()

### Community 57 - "create-public-router.ts"
Cohesion: 0.11
Nodes (26): pino, RateLimitedError, getClientIp(), createPublicRouter(), PUBLIC_RATE_LIMIT, rateLimit(), RateLimitOptions, buildApp() (+18 more)

### Community 58 - "media/index.ts"
Cohesion: 0.20
Nodes (19): adapter, prisma, runInTransaction(), TRANSACTION_OPTIONS, createAdminRouter(), notFound(), adminUsersAdminRouter, service (+11 more)

### Community 59 - "outlets.admin.mapper.ts"
Cohesion: 0.33
Nodes (8): OperatingHourAdminDto, ServiceAreaAdminDto, toOutletAdminDetailDto(), toOutletAdminDto(), toServiceAreaAdminDto(), OutletAdminDetailRow, createOutletsAdminService(), requireOutletId()

### Community 60 - "promotions.admin.service.test.ts"
Cohesion: 0.12
Nodes (19): PromotionAdminDto, promotionState(), toPromotionAdminDto(), createPromotionsAdminRepository(), PromotionAdminRow, PromotionChanges, PromotionData, PromotionsAdminRepository (+11 more)

### Community 62 - "media.service.ts"
Cohesion: 0.05
Nodes (45): 13.2 — Media (implemented 2026-10-21), cloudinary, CloudinaryCredentials, CloudinarySdk, CloudinaryStorageOptions, createCloudinaryStorage(), describe(), destroyResponse (+37 more)

### Community 63 - "SKILL.md"
Cohesion: 0.25
Nodes (7): Before saying "done", Defaults (a project's spec or CLAUDE.md overrides these), Never, Rules, Security, Serverless (Vercel) specifics, Structure: modular monolith

### Community 64 - "createInquiriesRouter"
Cohesion: 0.67
Nodes (3): createVercelBackgroundRunner(), createInquiriesRouter(), createInquiriesRepository()

### Community 65 - "document.test.ts"
Cohesion: 0.07
Nodes (24): modelFiles, NON_MODEL_FILES, SCHEMA_DIR, @seriousme/openapi-schema-validator, check, expected, OUTPUT, buildDocument() (+16 more)

### Community 67 - "admin-users.controller.ts"
Cohesion: 0.18
Nodes (16): createAdminUsersAdminRouter(), AdminUsersController, validateCreate, validateIdParam, validateList, validateResetPassword, validateUpdate, adminUserParams (+8 more)

### Community 70 - "promotions.admin.service.ts"
Cohesion: 0.13
Nodes (17): DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, Pagination, paginationQuery, toSkipTake(), booleanFlag, MAX_SLUG_LENGTH, slugParams (+9 more)

### Community 71 - "testimonials.admin.controller.ts"
Cohesion: 0.06
Nodes (51): 14.2 — OpenAPI: foundation, public API, auth, health, cron (implemented 2026-10-22), emptyToNull(), isValidTimeZone(), nullableField(), normalizeIndonesianPhone(), phoneSchema, phoneSearchFragment(), withoutTrunkZero() (+43 more)

### Community 73 - "create-rate-limiter.ts"
Cohesion: 0.21
Nodes (11): @upstash/ratelimit, @upstash/redis, createRateLimiter(), RateLimiterConfig, createRedis(), createUpstashRateLimiter(), constructed, constructor() (+3 more)

### Community 74 - "promotions.admin.controller.ts"
Cohesion: 0.29
Nodes (9): PromotionsAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate, warningsMeta(), createPromotionsAdminRouter() (+1 more)

### Community 75 - "faqs.admin.controller.ts"
Cohesion: 0.33
Nodes (8): FaqsAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate, createFaqsAdminRouter(), FaqsAdminService

### Community 76 - "inquiries.service.ts"
Cohesion: 0.16
Nodes (14): @vercel/functions, TurnstileVerifier, BackgroundRunner, waitUntil, InquiriesOverrides, InquiriesClient, InquiriesRepository, NewInquiry (+6 more)

### Community 79 - "gallery.admin.controller.ts"
Cohesion: 0.33
Nodes (8): GalleryAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate, createGalleryAdminRouter(), GalleryAdminService

### Community 81 - "inquiries/index.ts"
Cohesion: 0.39
Nodes (6): InquiriesAdminController, validateId, validateList, validateUpdate, createInquiriesAdminRouter(), InquiriesAdminService

## Knowledge Gaps
- **8 isolated node(s):** `@prisma/client`, `@types/cors`, `@types/express`, `@types/node`, `@types/supertest` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 512 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `catalog.admin.repository.ts`, `catalog/index.ts`, `cli/admin-reset-password.ts`, `package.json`, `turnstile.ts`, `site.service.ts`, `auth/index.ts`, `express`, `inquiries.admin.service.ts`, `outlets.admin.service.ts`, `media/index.ts`, `transaction.ts`, `health/index.ts`, `outlets.admin.schema.ts`, `media.controller.ts`, `faqs/index.ts`, `business-profile.admin.service.ts`, `outlets.mapper.ts`, `Mailer`, `testimonials.admin.service.ts`, `auth.service.ts`, `global-setup.ts`, `catalog.admin.service.ts`, `ok`, `zod`, `media/index.ts`, `outlets.admin.service.test.ts`, `maintenance/index.ts`, `inquiries.notification.ts`, `AppError`, `cache.ts`, `gallery.admin.service.test.ts`, `parseCookies`, `create-public-router.ts`, `promotions.admin.service.test.ts`, `coordinates.ts`, `media.service.ts`, `document.test.ts`, `admin-users.controller.ts`, `promotions.admin.service.ts`, `testimonials.admin.controller.ts`, `create-rate-limiter.ts`, `inquiries.service.ts`?**
  _High betweenness centrality (0.182) - this node is a cross-community bridge._
- **What connects `@prisma/client`, `@types/cors`, `@types/express` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `catalog.admin.repository.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10591133004926108 - nodes in this community are weakly interconnected._
- **Why does `express` connect `express` to `cli/admin-reset-password.ts`, `package.json`, `site.service.ts`, `auth/index.ts`, `auth-context.ts`, `vitest`, `outlets.admin.controller.ts`, `health/index.ts`, `validate.ts`, `media.controller.ts`, `ok`, `response.ts`, `maintenance/index.ts`, `promotions.controller.ts`, `cache.ts`, `catalog.controller.ts`, `outlets/index.ts`, `NotFoundError`, `catalog.admin.controller.ts`, `create-public-router.ts`, `media/index.ts`, `document.test.ts`, `admin-users.controller.ts`, `testimonials.admin.controller.ts`, `promotions.admin.controller.ts`, `faqs.admin.controller.ts`, `gallery.admin.controller.ts`, `inquiries/index.ts`?**
  _High betweenness centrality (0.113) - this node is a cross-community bridge._
- **Should `catalog/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11290322580645161 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `zod` to `cli/admin-reset-password.ts`, `admin-users.controller.ts`, `package.json`, `promotions.admin.service.ts`, `testimonials.admin.controller.ts`, `catalog.admin.service.ts`, `media/index.ts`, `auth/index.ts`, `express`, `outlets.admin.service.ts`, `media.controller.ts`, `validate.ts`, `outlets.admin.schema.ts`, `media.service.ts`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `cli/admin-reset-password.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05959183673469388 - nodes in this community are weakly interconnected._