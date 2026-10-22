# Graph Report - server  (2026-10-22)

## Corpus Check
- 365 files · ~168,303 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 24 file(s) not represented in the graph (top: .prisma 19, (none) 3, .example 1)

## Summary
- 1788 nodes · 5664 edges · 91 communities (90 shown, 1 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 117 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `618fc48f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- catalog.admin.repository.ts
- catalog/index.ts
- audit/index.ts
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
- media.service.ts
- vercel.json
- errorHandler
- inquiries.admin.service.ts
- Database
- create-public-router.ts
- media/index.ts
- vitest
- outlets.admin.controller.ts
- transaction.ts
- health/index.ts
- seed-database.ts
- testimonials.admin.controller.ts
- prisma.config.ts
- outlets.admin.schema.ts
- CI/CD: GitHub Actions, secret, dan deploy
- media.controller.ts
- faqs/index.ts
- ValidationError
- outlets.mapper.ts
- Mailer
- testimonials.admin.service.ts
- media.references.ts
- global-setup.ts
- catalog.admin.service.ts
- ok
- zod
- gallery/index.ts
- media/index.ts
- outlets.admin.service.test.ts
- express
- promotions/index.ts
- catalog.admin.service.ts
- cli/admin-reset-password.ts
- AppError
- cache.ts
- catalog.controller.ts
- Jesi Laundry — Backend API Specification
- outlets/index.ts
- outlets.admin.service.ts
- gallery.admin.service.test.ts
- requireRole
- media/index.ts
- RateLimiter
- create-app.ts
- faqs/index.ts
- promotions.admin.service.test.ts
- business-profile/index.ts
- media.service.ts
- SKILL.md
- transaction.ts
- document.test.ts
- TransactionRunner
- admin-users.controller.ts
- inquiries.admin.schema.ts
- inquiries.schema.ts
- pagination.ts
- business-profile.admin.schema.ts
- structured-data.ts
- create-rate-limiter.ts
- promotions.admin.controller.ts
- faqs.admin.controller.ts
- inquiries.service.ts
- slug.ts
- testimonials.admin.service.ts
- gallery.admin.controller.ts
- openapi-drift.test.ts
- inquiries/index.ts
- workflow.test.ts
- promotions.admin.schema.ts
- reset-levels.test.ts
- schema.test.ts
- media.controller.ts
- phone.ts
- faqs.admin.schema.ts
- 13. Phase 6 — admin content and media
- env.test.ts

## God Nodes (most connected - your core abstractions)
1. `vitest` - 104 edges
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
- `5. Risks` --references--> `Mailer`  [INFERRED]
  docs/PLAN.md → src/core/mail/mailer.ts
- `12. Phases` --references--> `requireRole()`  [INFERRED]
  docs/PROMPT_JESI_LAUNDRY_BACKEND.md → src/core/middleware/require-role.ts

## Import Cycles
- None detected.

## Communities (91 total, 1 thin omitted)

### Community 0 - "catalog.admin.repository.ts"
Cohesion: 0.10
Nodes (27): 13.4 — Catalog: categories, services, prices (implemented 2026-10-21), CatalogAdminRepository, CatalogDb, CategoryAdminRow, CategoryChanges, CategoryData, categorySelect, createCatalogAdminRepository() (+19 more)

### Community 1 - "catalog/index.ts"
Cohesion: 0.12
Nodes (26): CardRow, CategoryDto, PriceDto, PriceRow, ServiceCardDto, ServiceDetailDto, ServiceDto, toCategoryDto() (+18 more)

### Community 2 - "audit/index.ts"
Cohesion: 0.20
Nodes (14): AuditLogDto, toAuditLogDto(), AuditAction, AuditDb, AuditFilter, AuditLogRow, AuditMetadata, AuditRepository (+6 more)

### Community 3 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.12
Nodes (14): 0. Phase 0 outcome, 10. Phase 3 — public read API (implemented 2026-10-21), 11. Phase 4 — inquiries (implemented 2026-10-21), 1. Owner decisions (approved 2026-10-21), 2. Dependencies (verified versions), 3. Spec deviations required by current docs, 4. Deployment topology (D4), 5. Risks (+6 more)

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
Cohesion: 0.18
Nodes (14): createDisabledTurnstileVerifier(), createTurnstileVerifier(), SiteverifyResponse, build(), logger, TURNSTILE_VERIFY_URL, TurnstileOptions, createVercelBackgroundRunner() (+6 more)

### Community 8 - "site.service.ts"
Cohesion: 0.17
Nodes (15): catalogService, faqsService, outletsService, promotionsService, siteService, createSiteController(), SiteController, createSitePublicRouter() (+7 more)

### Community 9 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, admin:reset-password, db:deploy, db:generate, db:migrate, db:seed, db:studio, dev:node (+10 more)

### Community 10 - "dependencies"
Cohesion: 0.13
Nodes (15): dependencies, cloudinary, cors, express, helmet, @node-rs/argon2, pino, pino-http (+7 more)

### Community 11 - "auth/index.ts"
Cohesion: 0.15
Nodes (20): decode(), parseCookies(), entries(), AuthControllerDeps, createAuthController(), requestContext(), validateChangePassword, validateLogin (+12 more)

### Community 12 - "Jesi Laundry API"
Cohesion: 0.33
Nodes (5): Code rules (details in spec §4–§7), Commands, graphify, Jesi Laundry API, Working rules

### Community 13 - ".prettierrc.json"
Cohesion: 0.40
Nodes (4): printWidth, semi, singleQuote, trailingComma

### Community 14 - "media.service.ts"
Cohesion: 0.13
Nodes (20): MediaAdminDto, toMediaAdminDto(), MediaNotConfiguredError, adminSelect, MAX_USAGES_LISTED, MediaAdminRow, MediaDb, MediaUsage (+12 more)

### Community 15 - "vercel.json"
Cohesion: 0.50
Nodes (3): crons, regions, $schema

### Community 16 - "errorHandler"
Cohesion: 0.16
Nodes (14): 5. API conventions, pino-http, ForbiddenError, errorHandler(), buildApp(), httpLogger, createOriginCheck(), STATE_CHANGING (+6 more)

### Community 17 - "inquiries.admin.service.ts"
Cohesion: 0.14
Nodes (17): NotFoundError, requireUser(), InquiryAdminDto, toInquiryAdminDto(), InquiriesAdminRepository, InquiriesDb, InquiryAdminRow, InquiryChanges (+9 more)

### Community 18 - "Database"
Cohesion: 0.29
Nodes (6): Conventions, Database, Entity relationship diagram, Relationships and delete behavior, Retention (spec §7), Working with the database

### Community 19 - "create-public-router.ts"
Cohesion: 0.14
Nodes (14): getClientIp(), createPublicRouter(), PUBLIC_RATE_LIMIT, catalogPublicRouter, faqsPublicRouter, galleryPublicRouter, createInquiriesController(), InquiryCreatedDto (+6 more)

### Community 20 - "media/index.ts"
Cohesion: 0.18
Nodes (15): createTestimonialsController(), TestimonialsController, validateTestimonialsQuery, row, TestimonialDto, toTestimonialDto(), createTestimonialsPublicRouter(), createTestimonialsRepository() (+7 more)

### Community 21 - "vitest"
Cohesion: 0.06
Nodes (113): 9. Phase 2 — database (implemented 2026-10-21), supertest, vitest, runInTransaction(), createMemoryRateLimiter(), MemoryRateLimiterOptions, build(), hashIp() (+105 more)

### Community 22 - "outlets.admin.controller.ts"
Cohesion: 0.24
Nodes (13): OutletsAdminController, validateAreaId, validateCreate, validateCreateArea, validateHours, validateId, validateList, validateReorder (+5 more)

### Community 23 - "transaction.ts"
Cohesion: 0.12
Nodes (23): AdminUserDto, toAdminUserDto(), AdminUserChanges, AdminUserFilter, AdminUserRow, AdminUsersDb, adminUserSelect, AdminUsersRepository (+15 more)

### Community 24 - "health/index.ts"
Cohesion: 0.16
Nodes (17): createHealthController(), HealthController, createHealthPublicRouter(), createHealthRepository(), DB_PING_TIMEOUT_MS, HealthRepository, PingClient, DbStatus (+9 more)

### Community 25 - "seed-database.ts"
Cohesion: 0.18
Nodes (12): BUSINESS_PROFILE, CATEGORIES, FAQS, OPERATING_HOURS, PRIMARY_OUTLET, SeedPrice, SeedService, SERVICE_AREAS (+4 more)

### Community 26 - "testimonials.admin.controller.ts"
Cohesion: 0.16
Nodes (16): PARTS, readPart(), RequestPart, RequestSchemas, validate(), ValidatedInput, ValidationIssue, TestimonialsAdminController (+8 more)

### Community 27 - "prisma.config.ts"
Cohesion: 0.30
Nodes (4): engines, node, dotenv, prisma

### Community 28 - "outlets.admin.schema.ts"
Cohesion: 0.14
Nodes (17): MAX_RUPIAH, rupiahSchema, CreateOutletBody, CreateServiceAreaBody, hoursEntry, idParams, latitude, listOutletsQuery (+9 more)

### Community 29 - "CI/CD: GitHub Actions, secret, dan deploy"
Cohesion: 0.13
Nodes (18): CI/CD: GitHub Actions, secret, dan deploy, Daftar secret dan variabel GitHub, Jalur upgrade: menjalankan tes integrasi di CI, Kenapa manual, dan cara beralih ke persetujuan GitHub, Konfigurasi Vercel, Langkah pembuatan (pertama kali), Menjalankan migrasi produksi (manual), Repository secrets (+10 more)

### Community 30 - "media.controller.ts"
Cohesion: 0.25
Nodes (9): altText, createRegisterMediaBody(), listMediaQuery, MAX_ALT_TEXT_LENGTH, MAX_PUBLIC_ID_LENGTH, mediaParams, RegisterMediaBody, register (+1 more)

### Community 31 - "faqs/index.ts"
Cohesion: 0.16
Nodes (17): FaqAdminDto, toFaqAdminDto(), createFaqsAdminRepository(), FaqAdminRow, FaqChanges, FaqData, FaqsAdminRepository, FaqsDb (+9 more)

### Community 32 - "ValidationError"
Cohesion: 0.12
Nodes (21): ValidationError, BusinessProfileAdminDto, toBusinessProfileAdminDto(), adminSelect, BusinessProfileAdminRepository, BusinessProfileAdminRow, BusinessProfileChanges, createBusinessProfileAdminRepository() (+13 more)

### Community 33 - "outlets.mapper.ts"
Cohesion: 0.17
Nodes (13): AddressParts, formatFullAddress(), base, directionsUrl(), Point, searchUrl(), withPlaceId(), whatsappUrl() (+5 more)

### Community 34 - "Mailer"
Cohesion: 0.32
Nodes (6): resend, createResendMailer(), ResendMailerOptions, build(), message, SendMock

### Community 35 - "testimonials.admin.service.ts"
Cohesion: 0.16
Nodes (14): createTestimonialsAdminRepository(), Status, TestimonialChanges, TestimonialData, TestimonialsAdminRepository, TestimonialsDb, testimonialSelect, ACTOR (+6 more)

### Community 36 - "media.references.ts"
Cohesion: 0.60
Nodes (3): createAssertMediaExists(), setup(), MediaRepository

### Community 38 - "catalog.admin.service.ts"
Cohesion: 0.11
Nodes (30): CatalogAdminController, validateCreateCategory, validateCreatePrice, validateCreateService, validateId, validateListCategories, validateListServices, validateReorder (+22 more)

### Community 39 - "ok"
Cohesion: 0.38
Nodes (16): getActor(), created(), noContent(), ok(), PageInput, paginated(), buildApp(), createAdminUsersController() (+8 more)

### Community 40 - "zod"
Cohesion: 0.05
Nodes (103): 14.3 — OpenAPI: admin endpoints (implemented 2026-10-22), zod, zod-openapi, MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, newPasswordSchema, ReorderBody, adminUserSchema (+95 more)

### Community 41 - "gallery/index.ts"
Cohesion: 0.21
Nodes (12): createGalleryController(), GalleryController, validateGalleryQuery, GalleryItemDto, toGalleryItemDto(), createGalleryPublicRouter(), createGalleryRepository(), GalleryClient (+4 more)

### Community 42 - "media/index.ts"
Cohesion: 0.12
Nodes (18): SeedAdmin, seedDatabase(), resolveAdmin(), @prisma/adapter-neon, databaseUrl, emailList, env, envSchema (+10 more)

### Community 43 - "outlets.admin.service.test.ts"
Cohesion: 0.11
Nodes (26): OperatingHourAdminDto, OutletAdminDetailDto, OutletAdminDto, ServiceAreaAdminDto, areaSelect, createOutletsAdminRepository(), HoursRow, OutletAdminDetailRow (+18 more)

### Community 44 - "express"
Cohesion: 0.14
Nodes (19): express, AdminRoleName, AuthContext, AuthUser, getAuth(), UnauthenticatedError, Authenticate, createRequireAuth() (+11 more)

### Community 45 - "promotions/index.ts"
Cohesion: 0.22
Nodes (13): createPromotionsController(), PromotionsController, PromotionDto, toPromotionDto(), createPromotionsPublicRouter(), createPromotionsRepository(), PromotionRow, PromotionsClient (+5 more)

### Community 46 - "catalog.admin.service.ts"
Cohesion: 0.23
Nodes (14): CategoryAdminDto, PriceAdminDto, ServiceAdminDetailDto, ServiceAdminDto, toCategoryAdminDto(), toPriceAdminDto(), toServiceAdminDetailDto(), toServiceAdminDto() (+6 more)

### Community 47 - "cli/admin-reset-password.ts"
Cohesion: 0.18
Nodes (10): io, CliDeps, CliIo, CliOptions, describeDatabase(), emailSchema, parseArgs(), ParseResult (+2 more)

### Community 48 - "AppError"
Cohesion: 0.19
Nodes (12): 8. Phase 1 — scaffold and core (implemented 2026-10-21), AppError, ConflictError, PayloadTooLargeError, ERROR_STATUS, ErrorCode, isPrismaKnownError(), mapPrismaError() (+4 more)

### Community 49 - "cache.ts"
Cohesion: 0.57
Nodes (5): NO_STORE, noStore(), PUBLIC_CACHE_CONTROL, publicCache(), buildApp()

### Community 50 - "catalog.controller.ts"
Cohesion: 0.42
Nodes (6): CatalogController, createCatalogController(), validateServiceSlug, validateServicesQuery, createCatalogPublicRouter(), CatalogService

### Community 51 - "Jesi Laundry — Backend API Specification"
Cohesion: 0.07
Nodes (26): 12. Phase 5 — auth and admin core (implemented 2026-10-21), 0. How to work (instructions for Claude Code), 10.1 Public (`/api/v1`), CDN-cached unless noted, 10.2 Admin (`/api/v1/admin`), session required, no-store, 10.3 Internal, 10. Modules and endpoints, 11. Google Maps location, 12. Phases (+18 more)

### Community 52 - "outlets/index.ts"
Cohesion: 0.17
Nodes (17): businessProfileService, createOutletsController(), OutletsController, validateOutletSlug, OutletDetailDto, OutletDto, createOutletsPublicRouter(), createOutletsRepository() (+9 more)

### Community 53 - "outlets.admin.service.ts"
Cohesion: 0.12
Nodes (26): Actor, INDONESIA, isInsideIndonesia(), definedFields(), applyReorder(), findUnknownIds(), MAX_REORDER_IDS, toGalleryItemAdminDto() (+18 more)

### Community 54 - "gallery.admin.service.test.ts"
Cohesion: 0.18
Nodes (13): createGalleryAdminRepository(), GalleryAdminRepository, GalleryDb, GalleryItemAdminRow, GalleryItemChanges, GalleryItemData, itemSelect, ACTOR (+5 more)

### Community 55 - "requireRole"
Cohesion: 0.18
Nodes (12): requireRole(), createAdminUsersAdminRouter(), createAuditAdminRouter(), AuditController, createAuditController(), validateAuditLogsQuery, createCatalogAdminRouter(), createFaqsAdminRouter() (+4 more)

### Community 56 - "media/index.ts"
Cohesion: 0.25
Nodes (11): BusinessProfileRow, ProfileClient, GalleryItemAdminDto, MediaDto, MediaRow, mediaSelect, toMediaDto(), toNullableMediaDto() (+3 more)

### Community 57 - "RateLimiter"
Cohesion: 0.24
Nodes (13): pino, rateLimit(), RateLimitOptions, buildApp(), logger, RateLimiter, RateLimitResult, AuthRoutesDeps (+5 more)

### Community 58 - "create-app.ts"
Cohesion: 0.14
Nodes (18): createAdminRouter(), createApp(), CreateAppOptions, isAdminPath(), appWith(), notFound(), app, adminUsersAdminRouter (+10 more)

### Community 59 - "faqs/index.ts"
Cohesion: 0.25
Nodes (10): createFaqsController(), FaqsController, FaqDto, toFaqDto(), createFaqsPublicRouter(), createFaqsRepository(), FaqsClient, FaqsRepository (+2 more)

### Community 60 - "promotions.admin.service.test.ts"
Cohesion: 0.13
Nodes (17): 13.5 — Testimonials, gallery, FAQs, promotions (implemented 2026-10-22), PromotionAdminDto, createPromotionsAdminRepository(), PromotionAdminRow, PromotionChanges, PromotionData, PromotionsAdminRepository, PromotionsDb (+9 more)

### Community 61 - "business-profile/index.ts"
Cohesion: 0.21
Nodes (11): BusinessProfileAdminController, createBusinessProfileAdminController(), createBusinessProfileAdminRouter(), toBusinessProfileDto(), BusinessProfileRepository, createBusinessProfileRepository(), BusinessProfileService, ContactDefaults (+3 more)

### Community 62 - "media.service.ts"
Cohesion: 0.08
Nodes (24): 13.2 — Media (implemented 2026-10-21), cloudinary, RateLimitedError, CloudinaryCredentials, CloudinarySdk, CloudinaryStorageOptions, createCloudinaryStorage(), describe() (+16 more)

### Community 63 - "SKILL.md"
Cohesion: 0.25
Nodes (7): Before saying "done", Defaults (a project's spec or CLAUDE.md overrides these), Never, Rules, Security, Serverless (Vercel) specifics, Structure: modular monolith

### Community 64 - "transaction.ts"
Cohesion: 0.23
Nodes (9): DbTransaction, TRANSACTION_OPTIONS, MaintenanceDb, MaintenanceRepository, createMaintenanceService(), MaintenanceServiceDeps, NOW, setup() (+1 more)

### Community 65 - "document.test.ts"
Cohesion: 0.19
Nodes (11): @seriousme/openapi-schema-validator, check, expected, OUTPUT, buildDocument(), mergePaths(), renderDocument(), METHODS (+3 more)

### Community 66 - "TransactionRunner"
Cohesion: 0.31
Nodes (14): TransactionRunner, AdminUsersServiceDeps, AuditService, AuthServiceDeps, BusinessProfileAdminServiceDeps, CatalogAdminServiceDeps, FaqsAdminServiceDeps, GalleryAdminServiceDeps (+6 more)

### Community 67 - "admin-users.controller.ts"
Cohesion: 0.46
Nodes (6): AdminUsersController, validateCreate, validateIdParam, validateList, validateResetPassword, validateUpdate

### Community 68 - "inquiries.admin.schema.ts"
Cohesion: 0.22
Nodes (9): hhmmSchema, hhmmToMinutes(), isoDateTimeSchema, minutesToHHmm(), idParams, INQUIRY_STATUSES, INQUIRY_TYPES, ListInquiriesQuery (+1 more)

### Community 69 - "inquiries.schema.ts"
Cohesion: 0.29
Nodes (9): 14.2 — OpenAPI: foundation, public API, auth, health, cron (implemented 2026-10-22), multiLine(), removeControlChars(), singleLine(), createCreateInquiryBody(), INQUIRY_TYPES, NOW, schema (+1 more)

### Community 70 - "pagination.ts"
Cohesion: 0.12
Nodes (19): DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, Pagination, paginationQuery, toSkipTake(), booleanFlag, adminUserParams, CreateAdminUserBody (+11 more)

### Community 71 - "business-profile.admin.schema.ts"
Cohesion: 0.27
Nodes (10): emptyToNull(), isValidTimeZone(), nullableField(), AllowedHost, hostMatches(), httpsUrl(), isAllowedHttpsUrl(), URL_ALLOWLISTS (+2 more)

### Community 72 - "structured-data.ts"
Cohesion: 0.22
Nodes (11): BusinessProfileDto, SiteBundleDto, buildStructuredData(), formatRupiah(), PriceRange, priceRangeText(), SCHEMA_DAYS, StructuredDataInput (+3 more)

### Community 73 - "create-rate-limiter.ts"
Cohesion: 0.21
Nodes (11): @upstash/ratelimit, @upstash/redis, createRateLimiter(), RateLimiterConfig, createRedis(), createUpstashRateLimiter(), constructed, constructor() (+3 more)

### Community 74 - "promotions.admin.controller.ts"
Cohesion: 0.29
Nodes (9): PromotionsAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate, warningsMeta(), idParams (+1 more)

### Community 75 - "faqs.admin.controller.ts"
Cohesion: 0.46
Nodes (6): FaqsAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate

### Community 76 - "inquiries.service.ts"
Cohesion: 0.11
Nodes (25): TurnstileVerifier, BackgroundRunner, waitUntil, Mailer, MailMessage, InquiriesOverrides, buildInquiryNotification(), jakartaTime (+17 more)

### Community 77 - "slug.ts"
Cohesion: 0.29
Nodes (8): MAX_SLUG_LENGTH, slugify(), slugParams, slugSchema, uniqueSlug(), resolveSlug(), serviceSlugParams, servicesQuery

### Community 78 - "testimonials.admin.service.ts"
Cohesion: 0.27
Nodes (9): CreateTestimonialBody, fields, ListTestimonialsQuery, status, valid, TESTIMONIAL_STATUSES, UpdateTestimonialBody, updateTestimonialStatusBody (+1 more)

### Community 79 - "gallery.admin.controller.ts"
Cohesion: 0.39
Nodes (7): GalleryAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate, GalleryAdminService

### Community 80 - "openapi-drift.test.ts"
Cohesion: 0.35
Nodes (8): collectRouterLayers(), LayerLike, listRoutes(), MOUNT_PROBES, normalizePath(), rootStack(), walk(), appRoutes()

### Community 81 - "inquiries/index.ts"
Cohesion: 0.39
Nodes (6): InquiriesAdminController, validateId, validateList, validateUpdate, createInquiriesAdminRouter(), InquiriesAdminService

### Community 82 - "workflow.test.ts"
Cohesion: 0.22
Nodes (3): ROOT, docs, workflow

### Community 83 - "promotions.admin.schema.ts"
Cohesion: 0.31
Nodes (7): CreatePromotionBody, fields, ListPromotionsQuery, PROMOTION_STATES, slug, valid, UpdatePromotionBody

### Community 84 - "reset-levels.test.ts"
Cohesion: 0.25
Nodes (4): RESET_LEVELS, ResetModel, Model, SCHEMA_DIRECTORY

### Community 85 - "schema.test.ts"
Cohesion: 0.25
Nodes (3): modelFiles, NON_MODEL_FILES, SCHEMA_DIR

### Community 86 - "media.controller.ts"
Cohesion: 0.48
Nodes (5): createMediaAdminRouter(), MediaController, validateId, validateList, validateUpdate

### Community 87 - "phone.ts"
Cohesion: 0.73
Nodes (4): normalizeIndonesianPhone(), phoneSchema, phoneSearchFragment(), withoutTrunkZero()

### Community 88 - "faqs.admin.schema.ts"
Cohesion: 0.53
Nodes (4): CreateFaqBody, idParams, ListFaqsQuery, UpdateFaqBody

### Community 89 - "13. Phase 6 — admin content and media"
Cohesion: 0.40
Nodes (5): 13.1 — `admin:reset-password` (implemented 2026-10-21), 13.3 — Business profile and outlets (implemented 2026-10-21), 13.6 — Inquiries management (implemented 2026-10-22), 13. Phase 6 — admin content and media, recoverAdminAccount()

### Community 90 - "env.test.ts"
Cohesion: 0.50
Nodes (3): parseEnv(), BASE, CRON

## Knowledge Gaps
- **8 isolated node(s):** `@prisma/client`, `@types/cors`, `@types/express`, `@types/node`, `@types/supertest` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 520 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `catalog.admin.repository.ts`, `catalog/index.ts`, `audit/index.ts`, `package.json`, `turnstile.ts`, `site.service.ts`, `auth/index.ts`, `media.service.ts`, `errorHandler`, `inquiries.admin.service.ts`, `create-public-router.ts`, `media/index.ts`, `transaction.ts`, `health/index.ts`, `outlets.admin.schema.ts`, `media.controller.ts`, `faqs/index.ts`, `ValidationError`, `outlets.mapper.ts`, `Mailer`, `testimonials.admin.service.ts`, `media.references.ts`, `global-setup.ts`, `catalog.admin.service.ts`, `ok`, `zod`, `outlets.admin.service.test.ts`, `express`, `promotions/index.ts`, `cli/admin-reset-password.ts`, `AppError`, `cache.ts`, `outlets/index.ts`, `outlets.admin.service.ts`, `gallery.admin.service.test.ts`, `RateLimiter`, `create-app.ts`, `promotions.admin.service.test.ts`, `media.service.ts`, `transaction.ts`, `document.test.ts`, `inquiries.admin.schema.ts`, `inquiries.schema.ts`, `pagination.ts`, `business-profile.admin.schema.ts`, `structured-data.ts`, `create-rate-limiter.ts`, `inquiries.service.ts`, `slug.ts`, `testimonials.admin.service.ts`, `openapi-drift.test.ts`, `workflow.test.ts`, `promotions.admin.schema.ts`, `reset-levels.test.ts`, `schema.test.ts`, `phone.ts`, `faqs.admin.schema.ts`, `env.test.ts`?**
  _High betweenness centrality (0.205) - this node is a cross-community bridge._
- **What connects `@prisma/client`, `@types/cors`, `@types/express` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `catalog.admin.repository.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10114942528735632 - nodes in this community are weakly interconnected._
- **Why does `express` connect `express` to `package.json`, `turnstile.ts`, `site.service.ts`, `auth/index.ts`, `errorHandler`, `create-public-router.ts`, `media/index.ts`, `vitest`, `outlets.admin.controller.ts`, `health/index.ts`, `testimonials.admin.controller.ts`, `catalog.admin.service.ts`, `ok`, `gallery/index.ts`, `promotions/index.ts`, `AppError`, `cache.ts`, `catalog.controller.ts`, `outlets/index.ts`, `requireRole`, `media/index.ts`, `RateLimiter`, `create-app.ts`, `faqs/index.ts`, `business-profile/index.ts`, `admin-users.controller.ts`, `promotions.admin.controller.ts`, `faqs.admin.controller.ts`, `gallery.admin.controller.ts`, `openapi-drift.test.ts`, `inquiries/index.ts`, `media.controller.ts`?**
  _High betweenness centrality (0.099) - this node is a cross-community bridge._
- **Should `catalog/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11827956989247312 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `zod` to `package.json`, `errorHandler`, `testimonials.admin.controller.ts`, `outlets.admin.schema.ts`, `media.controller.ts`, `catalog.admin.service.ts`, `media/index.ts`, `cli/admin-reset-password.ts`, `outlets.admin.service.ts`, `media.service.ts`, `inquiries.admin.schema.ts`, `inquiries.schema.ts`, `pagination.ts`, `business-profile.admin.schema.ts`, `slug.ts`, `testimonials.admin.service.ts`, `promotions.admin.schema.ts`, `phone.ts`, `faqs.admin.schema.ts`?**
  _High betweenness centrality (0.050) - this node is a cross-community bridge._
- **Should `Jesi Laundry API — Phase 0 Plan` be split into smaller, more focused modules?**
  _Cohesion score 0.11764705882352941 - nodes in this community are weakly interconnected._