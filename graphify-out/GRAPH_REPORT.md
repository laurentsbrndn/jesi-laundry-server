# Graph Report - server  (2026-10-22)

## Corpus Check
- 369 files · ~174,669 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 24 file(s) not represented in the graph (top: .prisma 19, (none) 3, .example 1)

## Summary
- 1833 nodes · 5733 edges · 95 communities (92 shown, 3 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 122 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e9bc41bd`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- catalog.admin.service.test.ts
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
- requestId
- inquiries.admin.service.ts
- Database
- inquiries.controller.ts
- validate.ts
- vitest
- maintenance/index.ts
- transaction.ts
- health/index.ts
- seed-database.ts
- testimonials.admin.controller.ts
- prisma.config.ts
- outlets.admin.schema.ts
- Jesi Laundry API
- media.controller.ts
- faqs/index.ts
- media/index.ts
- outlets.mapper.ts
- Mailer
- testimonials.admin.service.ts
- catalog.admin.controller.ts
- global-setup.ts
- catalog.admin.service.ts
- ok
- zod
- gallery.controller.ts
- env.ts
- outlets.admin.service.test.ts
- express
- promotions/index.ts
- catalog.admin.service.ts
- cli/admin-reset-password.ts
- AppError
- cache.ts
- prisma/seed.ts
- Jesi Laundry — Backend API Specification
- outlets/index.ts
- NotFoundError
- gallery.admin.service.test.ts
- response.ts
- inquiries.notification.ts
- create-public-router.ts
- create-app.ts
- faqs/index.ts
- promotions.admin.service.test.ts
- business-profile.mapper.ts
- cloudinary-storage.test.ts
- SKILL.md
- catalog.admin.repository.ts
- document.test.ts
- TransactionRunner
- admin-users.controller.ts
- inquiries.admin.schema.ts
- inquiries.schema.ts
- pagination.ts
- business-profile.admin.schema.ts
- structured-data.ts
- upstash-rate-limiter.test.ts
- promotions.admin.controller.ts
- faqs.admin.controller.ts
- inquiries.service.ts
- slug.ts
- cloudinary-storage.ts
- gallery.admin.controller.ts
- openapi-drift.test.ts
- inquiries/index.ts
- workflow.test.ts
- promotions.admin.schema.ts
- reset-levels.test.ts
- schema.test.ts
- media.repository.ts
- phone.ts
- MediaStorage
- 13. Phase 6 — admin content and media
- origin-check.test.ts
- inquiries/index.ts
- maps-url.ts
- docs.test.ts
- engines

## God Nodes (most connected - your core abstractions)
1. `vitest` - 106 edges
2. `express` - 80 edges
3. `zod` - 58 edges
4. `NotFoundError` - 47 edges
5. `ValidationError` - 42 edges
6. `ok()` - 41 edges
7. `TransactionRunner` - 37 edges
8. `supertest` - 32 edges
9. `DbTransaction` - 32 edges
10. `paginated()` - 30 edges

## Surprising Connections (you probably didn't know these)
- `Rules` --references--> `AppError`  [INFERRED]
  .claude/skills/express-modular-backend/SKILL.md → src/core/errors/app-error.ts
- `14.1 — Cleanup cron and retention (implemented 2026-10-22)` --references--> `createApp()`  [INFERRED]
  docs/PLAN.md → src/core/http/create-app.ts
- `10. Checklist go-live` --references--> `ok()`  [INFERRED]
  README.md → src/core/http/response.ts
- `5. API conventions` --references--> `requestId()`  [INFERRED]
  docs/PROMPT_JESI_LAUNDRY_BACKEND.md → src/core/middleware/request-id.ts
- `12. Phases` --references--> `requireRole()`  [INFERRED]
  docs/PROMPT_JESI_LAUNDRY_BACKEND.md → src/core/middleware/require-role.ts

## Import Cycles
- None detected.

## Communities (95 total, 3 thin omitted)

### Community 0 - "catalog.admin.service.test.ts"
Cohesion: 0.22
Nodes (15): 13.4 — Catalog: categories, services, prices (implemented 2026-10-21), 6. Mengisi data lewat API admin, CatalogAdminRepository, CategoryAdminRow, PriceAdminRow, ServiceAdminRow, ACTOR, category() (+7 more)

### Community 1 - "catalog/index.ts"
Cohesion: 0.07
Nodes (45): createCatalogAdminRouter(), CatalogController, createCatalogController(), validateServiceSlug, validateServicesQuery, CardRow, CategoryDto, PriceDto (+37 more)

### Community 2 - "audit/index.ts"
Cohesion: 0.19
Nodes (13): AuditLogDto, toAuditLogDto(), AuditAction, AuditDb, AuditFilter, AuditLogRow, AuditRepository, createAuditRepository() (+5 more)

### Community 3 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.13
Nodes (12): 0. Phase 0 outcome, 10. Phase 3 — public read API (implemented 2026-10-21), 11. Phase 4 — inquiries (implemented 2026-10-21), 1. Owner decisions (approved 2026-10-21), 2. Dependencies (verified versions), 3. Spec deviations required by current docs, 6. TODO(owner) tracker, 7. Resolved questions (2026-10-21) (+4 more)

### Community 4 - "package.json"
Cohesion: 0.09
Nodes (26): description, name, private, type, version, cors, eslint, eslint-config-prettier (+18 more)

### Community 5 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 6 - "devDependencies"
Cohesion: 0.10
Nodes (21): devDependencies, dotenv, eslint, eslint-config-prettier, eslint-import-resolver-typescript, @eslint/js, eslint-plugin-import-x, globals (+13 more)

### Community 7 - "turnstile.ts"
Cohesion: 0.26
Nodes (9): pino, createDisabledTurnstileVerifier(), createTurnstileVerifier(), SiteverifyResponse, build(), logger, TURNSTILE_VERIFY_URL, TurnstileOptions (+1 more)

### Community 8 - "site.service.ts"
Cohesion: 0.15
Nodes (18): businessProfileService, catalogService, FaqDto, faqsService, outletsService, promotionsService, siteService, createSiteController() (+10 more)

### Community 9 - "scripts"
Cohesion: 0.11
Nodes (19): scripts, admin:reset-password, db:deploy, db:generate, db:migrate, db:seed, db:seed:sample, db:studio (+11 more)

### Community 10 - "dependencies"
Cohesion: 0.13
Nodes (15): dependencies, cloudinary, cors, express, helmet, @node-rs/argon2, pino, pino-http (+7 more)

### Community 11 - "auth/index.ts"
Cohesion: 0.11
Nodes (24): AuthUser, decode(), parseCookies(), entries(), MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, newPasswordSchema, AuthControllerDeps (+16 more)

### Community 12 - "Jesi Laundry API"
Cohesion: 0.33
Nodes (5): Code rules (details in spec §4–§7), Commands, graphify, Jesi Laundry API, Working rules

### Community 13 - ".prettierrc.json"
Cohesion: 0.40
Nodes (4): printWidth, semi, singleQuote, trailingComma

### Community 14 - "media.service.ts"
Cohesion: 0.17
Nodes (16): toMediaAdminDto(), MediaNotConfiguredError, MediaRepository, ALLOWED_FORMATS, createMediaService(), MAX_BYTES, MediaService, MediaServiceDeps (+8 more)

### Community 15 - "vercel.json"
Cohesion: 0.50
Nodes (3): crons, regions, $schema

### Community 16 - "requestId"
Cohesion: 0.39
Nodes (5): httpLogger, REQUEST_ID_HEADER, requestId(), buildApp(), updateItem

### Community 17 - "inquiries.admin.service.ts"
Cohesion: 0.14
Nodes (17): InquiryAdminDto, toInquiryAdminDto(), createInquiriesAdminRepository(), InquiriesAdminRepository, InquiriesDb, InquiryAdminRow, InquiryChanges, InquiryFilter (+9 more)

### Community 18 - "Database"
Cohesion: 0.29
Nodes (6): Conventions, Database, Entity relationship diagram, Relationships and delete behavior, Retention (spec §7), Working with the database

### Community 19 - "inquiries.controller.ts"
Cohesion: 0.22
Nodes (9): 4. Deployment topology (D4), getClientIp(), requestContext(), createInquiriesController(), InquiriesController, InquiryCreatedDto, toInquiryCreatedDto(), InquiriesRoutesDeps (+1 more)

### Community 20 - "validate.ts"
Cohesion: 0.14
Nodes (15): PARTS, readPart(), RequestPart, RequestSchemas, validate(), ValidatedInput, ValidationIssue, BusinessProfileAdminController (+7 more)

### Community 21 - "vitest"
Cohesion: 0.05
Nodes (121): 12. Phase 5 — auth and admin core (implemented 2026-10-21), 9. Phase 2 — database (implemented 2026-10-21), supertest, @upstash/ratelimit, vitest, env, runInTransaction(), CreateAppOptions (+113 more)

### Community 22 - "maintenance/index.ts"
Cohesion: 0.21
Nodes (11): digest(), requireCronSecret(), run(), SECRET, maintenanceInternalRouter, maintenanceService, createMaintenanceController(), MaintenanceController (+3 more)

### Community 23 - "transaction.ts"
Cohesion: 0.13
Nodes (23): DbTransaction, ConflictError, AdminUserDto, toAdminUserDto(), AdminUserChanges, AdminUserFilter, AdminUserRow, AdminUsersDb (+15 more)

### Community 24 - "health/index.ts"
Cohesion: 0.16
Nodes (17): createHealthController(), HealthController, createHealthPublicRouter(), createHealthRepository(), DB_PING_TIMEOUT_MS, HealthRepository, PingClient, DbStatus (+9 more)

### Community 25 - "seed-database.ts"
Cohesion: 0.16
Nodes (16): BUSINESS_PROFILE, CATEGORIES, FAQS, OPERATING_HOURS, PRIMARY_OUTLET, SeedPrice, SeedService, SERVICE_AREAS (+8 more)

### Community 26 - "testimonials.admin.controller.ts"
Cohesion: 0.16
Nodes (18): TestimonialsAdminController, validateCreate, validateId, validateList, validateReorder, validateStatus, validateUpdate, createTestimonialsAdminRouter() (+10 more)

### Community 28 - "outlets.admin.schema.ts"
Cohesion: 0.10
Nodes (30): MAX_RUPIAH, rupiahSchema, OutletsAdminController, validateAreaId, validateCreate, validateCreateArea, validateHours, validateId (+22 more)

### Community 29 - "Jesi Laundry API"
Cohesion: 0.06
Nodes (38): CI/CD: GitHub Actions, secret, dan deploy, Daftar secret dan variabel GitHub, Jalur upgrade: menjalankan tes integrasi di CI, Kenapa manual, dan cara beralih ke persetujuan GitHub, Konfigurasi Vercel, Langkah pembuatan (pertama kali), Menjalankan migrasi produksi (manual), Repository secrets (+30 more)

### Community 30 - "media.controller.ts"
Cohesion: 0.21
Nodes (13): MediaController, validateId, validateList, validateUpdate, altText, createRegisterMediaBody(), listMediaQuery, MAX_ALT_TEXT_LENGTH (+5 more)

### Community 31 - "faqs/index.ts"
Cohesion: 0.17
Nodes (14): 13.5 — Testimonials, gallery, FAQs, promotions (implemented 2026-10-22), createFaqsAdminRepository(), FaqAdminRow, FaqChanges, FaqData, FaqsAdminRepository, FaqsDb, faqSelect (+6 more)

### Community 32 - "media/index.ts"
Cohesion: 0.10
Nodes (31): adapter, prisma, TRANSACTION_OPTIONS, service, auditService, BusinessProfileAdminDto, toBusinessProfileAdminDto(), adminSelect (+23 more)

### Community 33 - "outlets.mapper.ts"
Cohesion: 0.15
Nodes (19): AddressParts, formatFullAddress(), base, BusinessProfileService, defaults, toOutletDetailDto(), toOutletDto(), OutletClient (+11 more)

### Community 34 - "Mailer"
Cohesion: 0.32
Nodes (6): resend, createResendMailer(), ResendMailerOptions, build(), message, SendMock

### Community 35 - "testimonials.admin.service.ts"
Cohesion: 0.11
Nodes (20): ValidationError, createAssertMediaExists(), setup(), TestimonialAdminDto, createTestimonialsAdminRepository(), Status, TestimonialAdminRow, TestimonialChanges (+12 more)

### Community 36 - "catalog.admin.controller.ts"
Cohesion: 0.23
Nodes (14): CatalogAdminController, validateCreateCategory, validateCreatePrice, validateCreateService, validateId, validateListCategories, validateListServices, validateReorder (+6 more)

### Community 38 - "catalog.admin.service.ts"
Cohesion: 0.15
Nodes (16): atLeastOneFieldRule, CreateCategoryBody, CreatePriceBody, CreateServiceBody, idParams, ListCategoriesQuery, ListServicesQuery, PRICE_UNITS (+8 more)

### Community 39 - "ok"
Cohesion: 0.40
Nodes (16): getActor(), created(), noContent(), ok(), paginated(), buildApp(), createAdminUsersController(), createAuthController() (+8 more)

### Community 40 - "zod"
Cohesion: 0.06
Nodes (99): 14.3 — OpenAPI: admin endpoints (implemented 2026-10-22), zod, zod-openapi, MAX_REORDER_IDS, ReorderBody, adminUserSchema, adminUsersPaths, OWNER (+91 more)

### Community 41 - "gallery.controller.ts"
Cohesion: 0.47
Nodes (4): createGalleryController(), GalleryController, validateGalleryQuery, createGalleryPublicRouter()

### Community 42 - "env.ts"
Cohesion: 0.17
Nodes (10): databaseUrl, emailList, envSchema, LOG_LEVELS, mailFrom, optional(), origin, parseEnv() (+2 more)

### Community 43 - "outlets.admin.service.test.ts"
Cohesion: 0.09
Nodes (37): 13.3 — Business profile and outlets (implemented 2026-10-21), INDONESIA, isInsideIndonesia(), OperatingHourAdminDto, OutletAdminDetailDto, OutletAdminDto, ServiceAreaAdminDto, toOutletAdminDetailDto() (+29 more)

### Community 44 - "express"
Cohesion: 0.24
Nodes (13): express, AdminRoleName, AuthContext, getAuth(), UnauthenticatedError, Authenticate, createRequireAuth(), buildApp() (+5 more)

### Community 45 - "promotions/index.ts"
Cohesion: 0.22
Nodes (13): createPromotionsController(), PromotionsController, PromotionDto, toPromotionDto(), createPromotionsPublicRouter(), createPromotionsRepository(), PromotionRow, PromotionsClient (+5 more)

### Community 46 - "catalog.admin.service.ts"
Cohesion: 0.23
Nodes (13): CategoryAdminDto, PriceAdminDto, ServiceAdminDetailDto, ServiceAdminDto, toPriceAdminDto(), toServiceAdminDetailDto(), toServiceAdminDto(), ServiceAdminDetailRow (+5 more)

### Community 47 - "cli/admin-reset-password.ts"
Cohesion: 0.18
Nodes (10): io, CliDeps, CliIo, CliOptions, describeDatabase(), emailSchema, parseArgs(), ParseResult (+2 more)

### Community 48 - "AppError"
Cohesion: 0.19
Nodes (13): 8. Phase 1 — scaffold and core (implemented 2026-10-21), AppError, PayloadTooLargeError, ERROR_STATUS, ErrorCode, isPrismaKnownError(), mapPrismaError(), PrismaKnownError (+5 more)

### Community 49 - "cache.ts"
Cohesion: 0.57
Nodes (5): NO_STORE, noStore(), PUBLIC_CACHE_CONTROL, publicCache(), buildApp()

### Community 50 - "prisma/seed.ts"
Cohesion: 0.21
Nodes (11): SeedAdmin, io, resolveAdmin(), describeResult(), parseSeedArgs(), runSeed(), SeedCliDeps, SeedCliIo (+3 more)

### Community 51 - "Jesi Laundry — Backend API Specification"
Cohesion: 0.08
Nodes (25): 0. How to work (instructions for Claude Code), 10.1 Public (`/api/v1`), CDN-cached unless noted, 10.2 Admin (`/api/v1/admin`), session required, no-store, 10.3 Internal, 10. Modules and endpoints, 12. Phases, 13. Definition of done (every phase), 14. Open decisions — TODO(owner) (+17 more)

### Community 52 - "outlets/index.ts"
Cohesion: 0.36
Nodes (6): createOutletsAdminRouter(), createOutletsController(), OutletsController, validateOutletSlug, createOutletsPublicRouter(), createOutletsRepository()

### Community 53 - "NotFoundError"
Cohesion: 0.15
Nodes (25): Actor, NotFoundError, definedFields(), applyReorder(), findUnknownIds(), FaqAdminDto, toFaqAdminDto(), createFaqsAdminService() (+17 more)

### Community 54 - "gallery.admin.service.test.ts"
Cohesion: 0.18
Nodes (13): createGalleryAdminRepository(), GalleryAdminRepository, GalleryDb, GalleryItemAdminRow, GalleryItemChanges, GalleryItemData, itemSelect, ACTOR (+5 more)

### Community 55 - "response.ts"
Cohesion: 0.32
Nodes (5): PageInput, createAuditAdminRouter(), AuditController, createAuditController(), validateAuditLogsQuery

### Community 56 - "inquiries.notification.ts"
Cohesion: 0.20
Nodes (11): MailMessage, buildInquiryNotification(), jakartaTime, NotificationInput, body, input, TYPE_LABELS, CreateInquiryBody (+3 more)

### Community 57 - "create-public-router.ts"
Cohesion: 0.16
Nodes (12): RateLimitedError, PUBLIC_RATE_LIMIT, rateLimit(), buildApp(), logger, catalogPublicRouter, faqsPublicRouter, galleryPublicRouter (+4 more)

### Community 58 - "create-app.ts"
Cohesion: 0.14
Nodes (17): createAdminRouter(), createApp(), isAdminPath(), appWith(), createPublicRouter(), notFound(), app, adminUsersAdminRouter (+9 more)

### Community 59 - "faqs/index.ts"
Cohesion: 0.26
Nodes (9): createFaqsController(), FaqsController, toFaqDto(), createFaqsPublicRouter(), createFaqsRepository(), FaqsClient, FaqsRepository, createFaqsService() (+1 more)

### Community 60 - "promotions.admin.service.test.ts"
Cohesion: 0.16
Nodes (13): createPromotionsAdminRepository(), PromotionChanges, PromotionData, PromotionsAdminRepository, PromotionsDb, promotionSelect, ACTOR, input (+5 more)

### Community 61 - "business-profile.mapper.ts"
Cohesion: 0.22
Nodes (10): whatsappUrl(), BusinessProfileDto, toBusinessProfileDto(), BusinessProfileRepository, BusinessProfileRow, createBusinessProfileRepository(), ProfileClient, ContactDefaults (+2 more)

### Community 62 - "cloudinary-storage.test.ts"
Cohesion: 0.16
Nodes (10): 13.2 — Media (implemented 2026-10-21), cloudinary, CloudinarySdk, createCloudinaryStorage(), build(), CREDENTIALS, NOW, resourceBody (+2 more)

### Community 63 - "SKILL.md"
Cohesion: 0.25
Nodes (7): Before saying "done", Defaults (a project's spec or CLAUDE.md overrides these), Never, Rules, Security, Serverless (Vercel) specifics, Structure: modular monolith

### Community 64 - "catalog.admin.repository.ts"
Cohesion: 0.14
Nodes (12): CatalogDb, CategoryChanges, CategoryData, categorySelect, createCatalogAdminRepository(), MAX_BLOCKING_SERVICES, PriceChanges, PriceData (+4 more)

### Community 65 - "document.test.ts"
Cohesion: 0.19
Nodes (11): @seriousme/openapi-schema-validator, check, expected, OUTPUT, buildDocument(), mergePaths(), renderDocument(), METHODS (+3 more)

### Community 66 - "TransactionRunner"
Cohesion: 0.13
Nodes (23): TransactionRunner, AuditService, AuthDb, AuthRepository, NewSession, userSelect, AuthServiceDeps, PasswordHasher (+15 more)

### Community 67 - "admin-users.controller.ts"
Cohesion: 0.18
Nodes (16): createAdminUsersAdminRouter(), AdminUsersController, validateCreate, validateIdParam, validateList, validateResetPassword, validateUpdate, adminUserParams (+8 more)

### Community 68 - "inquiries.admin.schema.ts"
Cohesion: 0.22
Nodes (9): hhmmSchema, hhmmToMinutes(), isoDateTimeSchema, minutesToHHmm(), idParams, INQUIRY_STATUSES, INQUIRY_TYPES, ListInquiriesQuery (+1 more)

### Community 69 - "inquiries.schema.ts"
Cohesion: 0.29
Nodes (9): 14.2 — OpenAPI: foundation, public API, auth, health, cron (implemented 2026-10-22), multiLine(), removeControlChars(), singleLine(), createCreateInquiryBody(), INQUIRY_TYPES, NOW, schema (+1 more)

### Community 70 - "pagination.ts"
Cohesion: 0.13
Nodes (17): DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, Pagination, paginationQuery, toSkipTake(), booleanFlag, slugSchema, serviceSlugParams (+9 more)

### Community 71 - "business-profile.admin.schema.ts"
Cohesion: 0.24
Nodes (11): emptyToNull(), isValidTimeZone(), nullableField(), AllowedHost, hostMatches(), httpsUrl(), isAllowedHttpsUrl(), URL_ALLOWLISTS (+3 more)

### Community 72 - "structured-data.ts"
Cohesion: 0.22
Nodes (11): OutletDetailDto, OutletDto, buildStructuredData(), formatRupiah(), PriceRange, priceRangeText(), SCHEMA_DAYS, StructuredDataInput (+3 more)

### Community 73 - "upstash-rate-limiter.test.ts"
Cohesion: 0.40
Nodes (5): @upstash/redis, constructed, constructor(), limit, slidingWindow

### Community 74 - "promotions.admin.controller.ts"
Cohesion: 0.29
Nodes (9): PromotionsAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate, warningsMeta(), createPromotionsAdminRouter() (+1 more)

### Community 75 - "faqs.admin.controller.ts"
Cohesion: 0.33
Nodes (8): FaqsAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate, createFaqsAdminRouter(), FaqsAdminService

### Community 76 - "inquiries.service.ts"
Cohesion: 0.16
Nodes (15): 5. Risks, TurnstileVerifier, BackgroundRunner, waitUntil, Mailer, InquiriesOverrides, InquiriesClient, InquiriesRepository (+7 more)

### Community 77 - "slug.ts"
Cohesion: 0.24
Nodes (10): MAX_SLUG_LENGTH, slugify(), slugParams, uniqueSlug(), toCategoryAdminDto(), createCatalogAdminService(), assertSlugable(), requireCategoryForBody() (+2 more)

### Community 78 - "cloudinary-storage.ts"
Cohesion: 0.22
Nodes (7): CloudinaryCredentials, CloudinaryStorageOptions, describe(), destroyResponse, failure(), resourceResponse, statusOf()

### Community 79 - "gallery.admin.controller.ts"
Cohesion: 0.33
Nodes (8): GalleryAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate, createGalleryAdminRouter(), GalleryAdminService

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
Cohesion: 0.27
Nodes (8): CreatePromotionBody, fields, idParams, ListPromotionsQuery, PROMOTION_STATES, slug, valid, UpdatePromotionBody

### Community 84 - "reset-levels.test.ts"
Cohesion: 0.25
Nodes (4): RESET_LEVELS, ResetModel, Model, SCHEMA_DIRECTORY

### Community 85 - "schema.test.ts"
Cohesion: 0.25
Nodes (3): modelFiles, NON_MODEL_FILES, SCHEMA_DIR

### Community 86 - "media.repository.ts"
Cohesion: 0.17
Nodes (11): createMediaAdminRouter(), MediaAdminDto, createMediaAdminRouter(), adminSelect, createMediaRepository(), MAX_USAGES_LISTED, MediaAdminRow, MediaDb (+3 more)

### Community 87 - "phone.ts"
Cohesion: 0.73
Nodes (4): normalizeIndonesianPhone(), phoneSchema, phoneSearchFragment(), withoutTrunkZero()

### Community 88 - "MediaStorage"
Cohesion: 0.22
Nodes (6): MediaStorage, StoredResource, UploadSignature, MediaOverrides, FAKE_FOLDER, FAKE_SECRET

### Community 89 - "13. Phase 6 — admin content and media"
Cohesion: 0.40
Nodes (5): 13.1 — `admin:reset-password` (implemented 2026-10-21), 13.6 — Inquiries management (implemented 2026-10-22), 13. Phase 6 — admin content and media, recoverAdminAccount(), AuditMetadata

### Community 90 - "origin-check.test.ts"
Cohesion: 0.36
Nodes (5): ForbiddenError, createOriginCheck(), STATE_CHANGING, ALLOWED, buildApp()

### Community 91 - "inquiries/index.ts"
Cohesion: 0.43
Nodes (6): createVercelBackgroundRunner(), createMailer(), createInquiriesRouter(), INQUIRY_RATE_LIMIT, createInquiriesPublicRouter(), createInquiriesRepository()

### Community 92 - "maps-url.ts"
Cohesion: 0.48
Nodes (5): 11. Google Maps location, directionsUrl(), Point, searchUrl(), withPlaceId()

### Community 93 - "docs.test.ts"
Cohesion: 0.29
Nodes (5): ciDocs, envExample, envKeys, envSource, readme

## Knowledge Gaps
- **8 isolated node(s):** `@prisma/client`, `@types/cors`, `@types/express`, `@types/node`, `@types/supertest` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 544 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `catalog.admin.service.test.ts`, `catalog/index.ts`, `audit/index.ts`, `package.json`, `turnstile.ts`, `site.service.ts`, `auth/index.ts`, `media.service.ts`, `requestId`, `inquiries.admin.service.ts`, `inquiries.controller.ts`, `maintenance/index.ts`, `transaction.ts`, `health/index.ts`, `testimonials.admin.controller.ts`, `outlets.admin.schema.ts`, `media.controller.ts`, `faqs/index.ts`, `media/index.ts`, `outlets.mapper.ts`, `Mailer`, `testimonials.admin.service.ts`, `global-setup.ts`, `catalog.admin.service.ts`, `ok`, `zod`, `env.ts`, `outlets.admin.service.test.ts`, `express`, `promotions/index.ts`, `cli/admin-reset-password.ts`, `AppError`, `cache.ts`, `prisma/seed.ts`, `gallery.admin.service.test.ts`, `inquiries.notification.ts`, `create-public-router.ts`, `create-app.ts`, `promotions.admin.service.test.ts`, `business-profile.mapper.ts`, `cloudinary-storage.test.ts`, `document.test.ts`, `TransactionRunner`, `admin-users.controller.ts`, `inquiries.admin.schema.ts`, `inquiries.schema.ts`, `pagination.ts`, `business-profile.admin.schema.ts`, `structured-data.ts`, `upstash-rate-limiter.test.ts`, `inquiries.service.ts`, `slug.ts`, `openapi-drift.test.ts`, `workflow.test.ts`, `promotions.admin.schema.ts`, `reset-levels.test.ts`, `schema.test.ts`, `phone.ts`, `MediaStorage`, `origin-check.test.ts`, `maps-url.ts`, `docs.test.ts`?**
  _High betweenness centrality (0.213) - this node is a cross-community bridge._
- **What connects `@prisma/client`, `@types/cors`, `@types/express` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `catalog/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06578947368421052 - nodes in this community are weakly interconnected._
- **Why does `express` connect `express` to `catalog/index.ts`, `package.json`, `site.service.ts`, `auth/index.ts`, `requestId`, `inquiries.controller.ts`, `validate.ts`, `vitest`, `maintenance/index.ts`, `health/index.ts`, `testimonials.admin.controller.ts`, `outlets.admin.schema.ts`, `media.controller.ts`, `media/index.ts`, `catalog.admin.controller.ts`, `ok`, `gallery.controller.ts`, `promotions/index.ts`, `AppError`, `cache.ts`, `outlets/index.ts`, `NotFoundError`, `response.ts`, `create-public-router.ts`, `create-app.ts`, `faqs/index.ts`, `admin-users.controller.ts`, `promotions.admin.controller.ts`, `faqs.admin.controller.ts`, `gallery.admin.controller.ts`, `openapi-drift.test.ts`, `inquiries/index.ts`, `origin-check.test.ts`, `inquiries/index.ts`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Should `Jesi Laundry API — Phase 0 Plan` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `zod` to `package.json`, `auth/index.ts`, `requestId`, `validate.ts`, `testimonials.admin.controller.ts`, `outlets.admin.schema.ts`, `media.controller.ts`, `catalog.admin.service.ts`, `env.ts`, `cli/admin-reset-password.ts`, `admin-users.controller.ts`, `inquiries.admin.schema.ts`, `inquiries.schema.ts`, `pagination.ts`, `business-profile.admin.schema.ts`, `slug.ts`, `cloudinary-storage.ts`, `promotions.admin.schema.ts`, `phone.ts`?**
  _High betweenness centrality (0.066) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.0873015873015873 - nodes in this community are weakly interconnected._