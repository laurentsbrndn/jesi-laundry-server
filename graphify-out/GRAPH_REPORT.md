# Graph Report - server  (2026-10-22)

## Corpus Check
- 376 files · ~189,019 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 25 file(s) not represented in the graph (top: .prisma 20, (none) 3, .example 1)

## Summary
- 1931 nodes · 5922 edges · 91 communities (90 shown, 1 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 149 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c4b79dd8`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- catalog.admin.service.ts
- testimonials/index.ts
- transaction.ts
- Jesi Laundry API — Phase 0 Plan
- package.json
- compilerOptions
- devDependencies
- cli/admin-reset-password.ts
- site.service.ts
- scripts
- dependencies
- auth.controller.ts
- Jesi Laundry API
- .prettierrc.json
- outlets.admin.service.ts
- vercel.json
- requestId
- inquiries.admin.service.ts
- Database
- password.ts
- validate.ts
- vitest
- prisma/seed.ts
- audit/index.ts
- health/index.ts
- seed-database.ts
- express
- prisma.config.ts
- outlets.admin.schema.ts
- CI/CD: GitHub Actions, secret, dan deploy
- media.controller.ts
- catalog/index.ts
- media/index.ts
- outlets.mapper.ts
- ValidationError
- media/index.ts
- auth/index.ts
- global-setup.ts
- catalog.admin.openapi.ts
- ok
- zod
- gallery/index.ts
- env.ts
- outlets.admin.service.test.ts
- actor.ts
- promotions/index.ts
- outlets.admin.controller.ts
- inquiries.schema.ts
- AppError
- catalog.admin.controller.ts
- ValidationError
- Jesi Laundry — Backend API Specification
- client-ip.ts
- faqs.admin.service.ts
- transaction.ts
- pagination.ts
- inquiries.notification.ts
- create-app.ts
- create-public-router.ts
- inquiries/index.ts
- promotions.admin.service.test.ts
- business-profile.mapper.ts
- cloudinary-storage.ts
- SKILL.md
- testimonials.admin.controller.ts
- document.test.ts
- turnstile.ts
- admin-users.service.ts
- inquiries.admin.schema.ts
- testimonials.admin.schema.ts
- catalog.admin.repository.ts
- business-profile.admin.schema.ts
- outlets.admin.repository.ts
- 5. Admin endpoints
- requireRole
- faqs.admin.controller.ts
- inquiries.service.ts
- catalog.admin.service.test.ts
- check-vercel-types.mjs
- gallery.admin.controller.ts
- openapi-drift.test.ts
- inquiries/index.ts
- 14. Phase 8 — hardening and deploy
- catalog/index.ts
- reset-levels.test.ts
- schema.test.ts
- phone.ts
- time.ts
- promotions.admin.schema.ts
- docs.test.ts
- resend-mailer.ts

## God Nodes (most connected - your core abstractions)
1. `vitest` - 110 edges
2. `express` - 84 edges
3. `zod` - 58 edges
4. `NotFoundError` - 47 edges
5. `ValidationError` - 42 edges
6. `ok()` - 41 edges
7. `TransactionRunner` - 37 edges
8. `supertest` - 34 edges
9. `DbTransaction` - 32 edges
10. `hashIp()` - 31 edges

## Surprising Connections (you probably didn't know these)
- `Rules` --references--> `AppError`  [INFERRED]
  .claude/skills/express-modular-backend/SKILL.md → src/core/errors/app-error.ts
- `14.1 — Cleanup cron and retention (implemented 2026-10-22)` --references--> `createApp()`  [INFERRED]
  docs/PLAN.md → src/core/http/create-app.ts
- `10. Checklist go-live` --references--> `ok()`  [INFERRED]
  README.md → src/core/http/response.ts
- `Error` --references--> `requestId()`  [INFERRED]
  docs/FRONTEND_API_GUIDE.md → src/core/middleware/request-id.ts
- `Errors` --references--> `requestId()`  [INFERRED]
  docs/FRONTEND_API_GUIDE.md → src/core/middleware/request-id.ts

## Import Cycles
- None detected.

## Communities (91 total, 1 thin omitted)

### Community 0 - "catalog.admin.service.ts"
Cohesion: 0.16
Nodes (21): slugify(), uniqueSlug(), CategoryAdminDto, PriceAdminDto, ServiceAdminDetailDto, ServiceAdminDto, toCategoryAdminDto(), toPriceAdminDto() (+13 more)

### Community 1 - "testimonials/index.ts"
Cohesion: 0.17
Nodes (16): createTestimonialsController(), TestimonialsController, validateTestimonialsQuery, row, TestimonialDto, toTestimonialDto(), createTestimonialsPublicRouter(), createTestimonialsRepository() (+8 more)

### Community 2 - "transaction.ts"
Cohesion: 0.13
Nodes (15): TRANSACTION_OPTIONS, AuthDb, AuthRepository, NewSession, userSelect, AuthServiceDeps, createAuthService(), INVALID_CREDENTIALS_MESSAGE (+7 more)

### Community 3 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.12
Nodes (13): 0. Phase 0 outcome, 10. Phase 3 — public read API (implemented 2026-10-21), 11. Phase 4 — inquiries (implemented 2026-10-21), 1. Owner decisions (approved 2026-10-21), 2. Dependencies (verified versions), 3. Spec deviations required by current docs, 4. Deployment topology (D4), 6. TODO(owner) tracker (+5 more)

### Community 4 - "package.json"
Cohesion: 0.08
Nodes (27): description, name, private, type, version, cors, eslint, eslint-config-prettier (+19 more)

### Community 5 - "compilerOptions"
Cohesion: 0.09
Nodes (21): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+13 more)

### Community 6 - "devDependencies"
Cohesion: 0.10
Nodes (21): devDependencies, dotenv, eslint, eslint-config-prettier, eslint-import-resolver-typescript, @eslint/js, eslint-plugin-import-x, globals (+13 more)

### Community 7 - "cli/admin-reset-password.ts"
Cohesion: 0.16
Nodes (12): 13.1 — `admin:reset-password` (implemented 2026-10-21), io, CliDeps, CliIo, CliOptions, describeDatabase(), emailSchema, parseArgs() (+4 more)

### Community 8 - "site.service.ts"
Cohesion: 0.11
Nodes (26): BusinessProfileService, businessProfileService, CatalogService, catalogService, FaqsService, outletsService, createOutletsAdminRouter(), createOutletsController() (+18 more)

### Community 9 - "scripts"
Cohesion: 0.11
Nodes (19): scripts, admin:reset-password, db:deploy, db:generate, db:migrate, db:seed, db:seed:sample, db:studio (+11 more)

### Community 10 - "dependencies"
Cohesion: 0.15
Nodes (13): dependencies, cloudinary, cors, express, helmet, @node-rs/argon2, pino, pino-http (+5 more)

### Community 11 - "auth.controller.ts"
Cohesion: 0.16
Nodes (19): decode(), parseCookies(), entries(), AuthControllerDeps, createAuthController(), requestContext(), validateChangePassword, validateLogin (+11 more)

### Community 12 - "Jesi Laundry API"
Cohesion: 0.33
Nodes (5): Code rules (details in spec §4–§7), Commands, graphify, Jesi Laundry API, Working rules

### Community 13 - ".prettierrc.json"
Cohesion: 0.40
Nodes (4): printWidth, semi, singleQuote, trailingComma

### Community 14 - "outlets.admin.service.ts"
Cohesion: 0.16
Nodes (18): INDONESIA, isInsideIndonesia(), OperatingHourAdminDto, OutletAdminDetailDto, OutletAdminDto, ServiceAreaAdminDto, toOutletAdminDetailDto(), toOutletAdminDto() (+10 more)

### Community 15 - "vercel.json"
Cohesion: 0.50
Nodes (3): crons, regions, $schema

### Community 16 - "requestId"
Cohesion: 0.15
Nodes (19): ForbiddenError, errorHandler(), createHttpLogger(), httpLogger, SerializedRequest, serializeRequest(), capture(), PERSONAL (+11 more)

### Community 17 - "inquiries.admin.service.ts"
Cohesion: 0.13
Nodes (19): TransactionRunner, InquiryAdminDto, toInquiryAdminDto(), createInquiriesAdminRepository(), InquiriesAdminRepository, InquiriesDb, InquiryAdminRow, InquiryChanges (+11 more)

### Community 18 - "Database"
Cohesion: 0.29
Nodes (6): Conventions, Database, Entity relationship diagram, Relationships and delete behavior, Retention (spec §7), Working with the database

### Community 19 - "password.ts"
Cohesion: 0.31
Nodes (8): 9. Phase 2 — database (implemented 2026-10-21), ARGON2_OPTIONS, getDummyPasswordHash(), hashPassword(), freshModule(), verifyPassword(), warmDummyPasswordHash(), warm

### Community 20 - "validate.ts"
Cohesion: 0.16
Nodes (14): getClientIp, PARTS, readPart(), RequestPart, RequestSchemas, validate(), ValidatedInput, ValidationIssue (+6 more)

### Community 21 - "vitest"
Cohesion: 0.06
Nodes (100): supertest, vitest, runInTransaction(), logger, createMemoryRateLimiter(), MemoryRateLimiterOptions, build(), hashIp() (+92 more)

### Community 22 - "prisma/seed.ts"
Cohesion: 0.21
Nodes (11): SeedAdmin, io, resolveAdmin(), describeResult(), parseSeedArgs(), runSeed(), SeedCliDeps, SeedCliIo (+3 more)

### Community 23 - "audit/index.ts"
Cohesion: 0.13
Nodes (23): 13.6 — Inquiries management (implemented 2026-10-22), DbTransaction, createAuditAdminRouter(), AuditController, createAuditController(), validateAuditLogsQuery, AuditLogDto, toAuditLogDto() (+15 more)

### Community 24 - "health/index.ts"
Cohesion: 0.16
Nodes (17): createHealthController(), HealthController, createHealthPublicRouter(), createHealthRepository(), DB_PING_TIMEOUT_MS, HealthRepository, PingClient, DbStatus (+9 more)

### Community 25 - "seed-database.ts"
Cohesion: 0.16
Nodes (16): BUSINESS_PROFILE, CATEGORIES, FAQS, OPERATING_HOURS, PRIMARY_OUTLET, SeedPrice, SeedService, SERVICE_AREAS (+8 more)

### Community 26 - "express"
Cohesion: 0.22
Nodes (7): express, listenLocal(), LOCAL_HOST, digest(), requireCronSecret(), run(), SECRET

### Community 27 - "prisma.config.ts"
Cohesion: 0.30
Nodes (4): engines, node, dotenv, prisma

### Community 28 - "outlets.admin.schema.ts"
Cohesion: 0.14
Nodes (19): MAX_RUPIAH, rupiahSchema, outletsAdminPaths, OWNER, STAFF, CreateOutletBody, CreateServiceAreaBody, hoursEntry (+11 more)

### Community 29 - "CI/CD: GitHub Actions, secret, dan deploy"
Cohesion: 0.05
Nodes (37): Cek tipe ala Vercel, CI/CD: GitHub Actions, secret, dan deploy, Daftar secret dan variabel GitHub, Hardening berikutnya, Jalur upgrade: menjalankan tes integrasi di CI, Kenapa manual, dan cara beralih ke persetujuan GitHub, Konfigurasi Vercel, Langkah pembuatan (pertama kali) (+29 more)

### Community 30 - "media.controller.ts"
Cohesion: 0.21
Nodes (13): MediaController, validateId, validateList, validateUpdate, altText, createRegisterMediaBody(), listMediaQuery, MAX_ALT_TEXT_LENGTH (+5 more)

### Community 31 - "catalog/index.ts"
Cohesion: 0.12
Nodes (26): CardRow, CategoryDto, PriceDto, PriceRow, ServiceCardDto, ServiceDetailDto, ServiceDto, toCategoryDto() (+18 more)

### Community 32 - "media/index.ts"
Cohesion: 0.17
Nodes (14): auditService, adminSelect, BusinessProfileAdminRepository, BusinessProfileAdminRow, BusinessProfileChanges, createBusinessProfileAdminRepository(), ProfileDb, BusinessProfileAdminServiceDeps (+6 more)

### Community 33 - "outlets.mapper.ts"
Cohesion: 0.12
Nodes (23): 8. Locations and Google Maps, Embedding the map (frontend's job), AddressParts, formatFullAddress(), base, directionsUrl(), Point, searchUrl() (+15 more)

### Community 34 - "ValidationError"
Cohesion: 0.22
Nodes (10): ValidationError, createAssertMediaExists(), setup(), ACTOR, input, NOW, setup(), testimonial() (+2 more)

### Community 35 - "media/index.ts"
Cohesion: 0.10
Nodes (33): Actor, applyReorder(), findUnknownIds(), MAX_REORDER_IDS, BusinessProfileAdminDto, toBusinessProfileAdminDto(), GalleryItemAdminDto, toGalleryItemAdminDto() (+25 more)

### Community 36 - "auth/index.ts"
Cohesion: 0.12
Nodes (26): pino, RateLimitedError, rateLimit(), RateLimitOptions, logger, createRateLimiter(), RateLimiterConfig, createPostgresRateLimiter() (+18 more)

### Community 38 - "catalog.admin.openapi.ts"
Cohesion: 0.17
Nodes (18): catalogAdminPaths, STAFF, atLeastOneFieldRule, CreateCategoryBody, CreatePriceBody, CreateServiceBody, idParams, ListCategoriesQuery (+10 more)

### Community 39 - "ok"
Cohesion: 0.33
Nodes (17): getActor(), created(), noContent(), ok(), PageInput, paginated(), buildApp(), createAdminUsersController() (+9 more)

### Community 40 - "zod"
Cohesion: 0.06
Nodes (90): 14.3 — OpenAPI: admin endpoints (implemented 2026-10-22), zod, zod-openapi, ReorderBody, adminUserSchema, adminUsersPaths, OWNER, auditLogSchema (+82 more)

### Community 41 - "gallery/index.ts"
Cohesion: 0.17
Nodes (14): adapter, prisma, createGalleryController(), GalleryController, validateGalleryQuery, GalleryItemDto, toGalleryItemDto(), createGalleryPublicRouter() (+6 more)

### Community 42 - "env.ts"
Cohesion: 0.15
Nodes (12): CLIENT_IP_HEADERS, databaseUrl, emailList, envSchema, isLocalHost(), LOG_LEVELS, mailFrom, optional() (+4 more)

### Community 43 - "outlets.admin.service.test.ts"
Cohesion: 0.22
Nodes (13): 13.3 — Business profile and outlets (implemented 2026-10-21), 14.4b — Faster test reset and a lighter CI (implemented 2026-10-22), OutletAdminRow, ServiceAreaRow, ACTOR, area(), input, NOW (+5 more)

### Community 44 - "actor.ts"
Cohesion: 0.18
Nodes (10): AdminRoleName, AuthContext, AuthUser, getAuth(), UnauthenticatedError, Authenticate, AuthUserDto, Authenticated (+2 more)

### Community 45 - "promotions/index.ts"
Cohesion: 0.22
Nodes (13): createPromotionsController(), PromotionsController, PromotionDto, toPromotionDto(), createPromotionsPublicRouter(), createPromotionsRepository(), PromotionRow, PromotionsClient (+5 more)

### Community 46 - "outlets.admin.controller.ts"
Cohesion: 0.26
Nodes (12): OutletsAdminController, validateAreaId, validateCreate, validateCreateArea, validateHours, validateId, validateList, validateReorder (+4 more)

### Community 47 - "inquiries.schema.ts"
Cohesion: 0.29
Nodes (9): 14.2 — OpenAPI: foundation, public API, auth, health, cron (implemented 2026-10-22), multiLine(), removeControlChars(), singleLine(), createCreateInquiryBody(), INQUIRY_TYPES, NOW, schema (+1 more)

### Community 48 - "AppError"
Cohesion: 0.16
Nodes (15): 8. Phase 1 — scaffold and core (implemented 2026-10-21), AppError, ConflictError, NotFoundError, PayloadTooLargeError, ERROR_STATUS, ErrorCode, isPrismaKnownError() (+7 more)

### Community 49 - "catalog.admin.controller.ts"
Cohesion: 0.21
Nodes (15): CatalogAdminController, validateCreateCategory, validateCreatePrice, validateCreateService, validateId, validateListCategories, validateListServices, validateReorder (+7 more)

### Community 50 - "ValidationError"
Cohesion: 0.10
Nodes (27): createMediaAdminRouter(), MediaAdminDto, toMediaAdminDto(), createMediaAdminRouter(), MediaNotConfiguredError, adminSelect, createMediaRepository(), MAX_USAGES_LISTED (+19 more)

### Community 51 - "Jesi Laundry — Backend API Specification"
Cohesion: 0.07
Nodes (27): 12. Phase 5 — auth and admin core (implemented 2026-10-21), 0. How to work (instructions for Claude Code), 10.1 Public (`/api/v1`), CDN-cached unless noted, 10.2 Admin (`/api/v1/admin`), session required, no-store, 10.3 Internal, 10. Modules and endpoints, 11. Google Maps location, 12. Phases (+19 more)

### Community 52 - "client-ip.ts"
Cohesion: 0.24
Nodes (11): ClientIpSetting, createClientIpResolver(), describeClientIpSources(), fromHeader(), fromSocket(), Header, RequestLike, SourceName (+3 more)

### Community 53 - "faqs.admin.service.ts"
Cohesion: 0.08
Nodes (32): FaqAdminDto, toFaqAdminDto(), createFaqsAdminRepository(), FaqAdminRow, FaqChanges, FaqData, FaqsAdminRepository, FaqsDb (+24 more)

### Community 54 - "transaction.ts"
Cohesion: 0.19
Nodes (12): createGalleryAdminRepository(), GalleryDb, GalleryItemAdminRow, GalleryItemChanges, GalleryItemData, itemSelect, ACTOR, item() (+4 more)

### Community 55 - "pagination.ts"
Cohesion: 0.21
Nodes (9): DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, Pagination, paginationQuery, toSkipTake(), CreateGalleryItemBody, idParams, ListGalleryQuery (+1 more)

### Community 56 - "inquiries.notification.ts"
Cohesion: 0.23
Nodes (10): buildInquiryNotification(), jakartaTime, NotificationInput, body, input, TYPE_LABELS, CreateInquiryBody, createInquiriesService() (+2 more)

### Community 57 - "create-app.ts"
Cohesion: 0.12
Nodes (20): createAdminRouter(), createApp(), CreateAppOptions, isAdminPath(), appWith(), createPublicRouter(), notFound(), createInstanceRateLimiter() (+12 more)

### Community 58 - "create-public-router.ts"
Cohesion: 0.22
Nodes (11): NO_STORE, noStore(), PUBLIC_CACHE_CONTROL, publicCache(), buildApp(), PUBLIC_RATE_LIMIT, catalogPublicRouter, galleryPublicRouter (+3 more)

### Community 59 - "inquiries/index.ts"
Cohesion: 0.27
Nodes (8): env, createVercelBackgroundRunner(), waitUntil, createMailer(), createInquiriesRouter(), INQUIRY_RATE_LIMIT, createInquiriesPublicRouter(), createInquiriesRepository()

### Community 60 - "promotions.admin.service.test.ts"
Cohesion: 0.11
Nodes (25): definedFields(), PromotionAdminDto, promotionState(), toPromotionAdminDto(), createPromotionsAdminRepository(), PromotionAdminRow, PromotionChanges, PromotionData (+17 more)

### Community 61 - "business-profile.mapper.ts"
Cohesion: 0.12
Nodes (22): whatsappUrl(), BusinessProfileDto, toBusinessProfileDto(), BusinessProfileRepository, BusinessProfileRow, createBusinessProfileRepository(), ProfileClient, ContactDefaults (+14 more)

### Community 62 - "cloudinary-storage.ts"
Cohesion: 0.08
Nodes (23): 13.2 — Media (implemented 2026-10-21), cloudinary, CloudinaryCredentials, CloudinarySdk, CloudinaryStorageOptions, createCloudinaryStorage(), describe(), destroyResponse (+15 more)

### Community 63 - "SKILL.md"
Cohesion: 0.25
Nodes (7): Before saying "done", Defaults (a project's spec or CLAUDE.md overrides these), Never, Rules, Security, Serverless (Vercel) specifics, Structure: modular monolith

### Community 64 - "testimonials.admin.controller.ts"
Cohesion: 0.42
Nodes (7): TestimonialsAdminController, validateCreate, validateId, validateList, validateReorder, validateStatus, validateUpdate

### Community 65 - "document.test.ts"
Cohesion: 0.19
Nodes (11): @seriousme/openapi-schema-validator, check, expected, OUTPUT, buildDocument(), mergePaths(), renderDocument(), METHODS (+3 more)

### Community 66 - "turnstile.ts"
Cohesion: 0.27
Nodes (8): createDisabledTurnstileVerifier(), createTurnstileVerifier(), SiteverifyResponse, build(), logger, TURNSTILE_VERIFY_URL, TurnstileOptions, defaultTurnstile()

### Community 67 - "admin-users.service.ts"
Cohesion: 0.07
Nodes (44): MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, newPasswordSchema, createAdminUsersAdminRouter(), AdminUsersController, validateCreate, validateIdParam, validateList (+36 more)

### Community 68 - "inquiries.admin.schema.ts"
Cohesion: 0.32
Nodes (5): idParams, INQUIRY_STATUSES, INQUIRY_TYPES, ListInquiriesQuery, UpdateInquiryBody

### Community 69 - "testimonials.admin.schema.ts"
Cohesion: 0.25
Nodes (9): CreateTestimonialBody, fields, idParams, ListTestimonialsQuery, status, valid, TESTIMONIAL_STATUSES, UpdateTestimonialBody (+1 more)

### Community 70 - "catalog.admin.repository.ts"
Cohesion: 0.13
Nodes (13): CatalogDb, CategoryChanges, CategoryData, categorySelect, createCatalogAdminRepository(), MAX_BLOCKING_SERVICES, PriceChanges, PriceData (+5 more)

### Community 71 - "business-profile.admin.schema.ts"
Cohesion: 0.24
Nodes (11): emptyToNull(), isValidTimeZone(), nullableField(), AllowedHost, hostMatches(), httpsUrl(), isAllowedHttpsUrl(), URL_ALLOWLISTS (+3 more)

### Community 72 - "outlets.admin.repository.ts"
Cohesion: 0.20
Nodes (9): areaSelect, createOutletsAdminRepository(), HoursRow, OutletChanges, OutletData, OutletsDb, outletSelect, ServiceAreaChanges (+1 more)

### Community 73 - "5. Admin endpoints"
Cohesion: 0.04
Nodes (48): 10. Language support (limitation), 11. Missing or undecided, 1. Base URL, versioning, route groups, 2. Response and error format, 3. Admin authentication, 429 behavior, 4. Public endpoints, 5. Admin endpoints (+40 more)

### Community 74 - "requireRole"
Cohesion: 0.16
Nodes (15): requireRole(), BusinessProfileAdminController, createBusinessProfileAdminRouter(), createGalleryAdminRouter(), createInquiriesAdminRouter(), PromotionsAdminController, validateCreate, validateId (+7 more)

### Community 75 - "faqs.admin.controller.ts"
Cohesion: 0.33
Nodes (8): FaqsAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate, idParams, FaqsAdminService

### Community 76 - "inquiries.service.ts"
Cohesion: 0.21
Nodes (12): TurnstileVerifier, BackgroundRunner, InquiriesOverrides, InquiriesClient, InquiriesRepository, NewInquiry, InquiriesServiceDeps, InquiryContext (+4 more)

### Community 77 - "catalog.admin.service.test.ts"
Cohesion: 0.17
Nodes (18): 9. Data conventions, Catalog (OWNER and EDITOR), 13.4 — Catalog: categories, services, prices (implemented 2026-10-21), 13.5 — Testimonials, gallery, FAQs, promotions (implemented 2026-10-22), 13. Phase 6 — admin content and media, 6. Mengisi data lewat API admin, CategoryAdminRow, PriceAdminRow (+10 more)

### Community 78 - "check-vercel-types.mjs"
Cohesion: 0.20
Nodes (7): diagnostics, files, host, parsed, root, service, ts

### Community 79 - "gallery.admin.controller.ts"
Cohesion: 0.39
Nodes (7): GalleryAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate, GalleryAdminService

### Community 80 - "openapi-drift.test.ts"
Cohesion: 0.35
Nodes (8): collectRouterLayers(), LayerLike, listRoutes(), MOUNT_PROBES, normalizePath(), rootStack(), walk(), appRoutes()

### Community 81 - "inquiries/index.ts"
Cohesion: 0.60
Nodes (4): InquiriesAdminController, validateId, validateList, validateUpdate

### Community 82 - "14. Phase 8 — hardening and deploy"
Cohesion: 0.33
Nodes (6): 14.1 — Cleanup cron and retention (implemented 2026-10-22), 14.4 — CI/CD and deploy configuration (implemented 2026-10-22; points 2, 3, 4, and 7 are superseded by 14.4b), 14.5 — README, runbook, and the production seed (implemented 2026-10-22), 14.6 — Security review and hardening (implemented 2026-10-22), 14.7 — Postgres rate limiter instead of Upstash (implemented 2026-10-22), 14. Phase 8 — hardening and deploy

### Community 83 - "catalog/index.ts"
Cohesion: 0.18
Nodes (12): booleanFlag, MAX_SLUG_LENGTH, slugParams, slugSchema, createCatalogAdminRouter(), CatalogController, createCatalogController(), validateServiceSlug (+4 more)

### Community 84 - "reset-levels.test.ts"
Cohesion: 0.25
Nodes (4): RESET_LEVELS, ResetModel, Model, SCHEMA_DIRECTORY

### Community 85 - "schema.test.ts"
Cohesion: 0.25
Nodes (3): modelFiles, NON_MODEL_FILES, SCHEMA_DIR

### Community 87 - "phone.ts"
Cohesion: 0.73
Nodes (4): normalizeIndonesianPhone(), phoneSchema, phoneSearchFragment(), withoutTrunkZero()

### Community 88 - "time.ts"
Cohesion: 0.48
Nodes (5): hhmmSchema, hhmmToMinutes(), isoDateTimeSchema, minutesToHHmm(), OperatingHoursBody

### Community 92 - "promotions.admin.schema.ts"
Cohesion: 0.27
Nodes (8): CreatePromotionBody, fields, idParams, ListPromotionsQuery, PROMOTION_STATES, slug, valid, UpdatePromotionBody

### Community 93 - "docs.test.ts"
Cohesion: 0.18
Nodes (6): ciDocs, envExample, envKeys, envSource, readme, ROOT

### Community 94 - "resend-mailer.ts"
Cohesion: 0.21
Nodes (8): 5. Risks, Mailer, MailMessage, createResendMailer(), ResendMailerOptions, build(), message, SendMock

## Knowledge Gaps
- **9 isolated node(s):** `@prisma/client`, `helmet`, `@types/cors`, `@types/express`, `@types/node` (+4 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 603 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `testimonials/index.ts`, `transaction.ts`, `package.json`, `cli/admin-reset-password.ts`, `site.service.ts`, `auth.controller.ts`, `outlets.admin.service.ts`, `requestId`, `inquiries.admin.service.ts`, `password.ts`, `prisma/seed.ts`, `audit/index.ts`, `health/index.ts`, `express`, `outlets.admin.schema.ts`, `CI/CD: GitHub Actions, secret, dan deploy`, `media.controller.ts`, `catalog/index.ts`, `media/index.ts`, `outlets.mapper.ts`, `ValidationError`, `media/index.ts`, `auth/index.ts`, `global-setup.ts`, `catalog.admin.openapi.ts`, `ok`, `zod`, `env.ts`, `outlets.admin.service.test.ts`, `promotions/index.ts`, `inquiries.schema.ts`, `AppError`, `ValidationError`, `client-ip.ts`, `faqs.admin.service.ts`, `transaction.ts`, `pagination.ts`, `inquiries.notification.ts`, `create-app.ts`, `create-public-router.ts`, `inquiries/index.ts`, `promotions.admin.service.test.ts`, `business-profile.mapper.ts`, `cloudinary-storage.ts`, `document.test.ts`, `turnstile.ts`, `admin-users.service.ts`, `inquiries.admin.schema.ts`, `testimonials.admin.schema.ts`, `business-profile.admin.schema.ts`, `inquiries.service.ts`, `catalog.admin.service.test.ts`, `openapi-drift.test.ts`, `catalog/index.ts`, `reset-levels.test.ts`, `schema.test.ts`, `phone.ts`, `time.ts`, `promotions.admin.schema.ts`, `docs.test.ts`, `resend-mailer.ts`?**
  _High betweenness centrality (0.229) - this node is a cross-community bridge._
- **What connects `@prisma/client`, `helmet`, `@types/cors` to the rest of the system?**
  _9 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `transaction.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.12857142857142856 - nodes in this community are weakly interconnected._
- **Why does `express` connect `express` to `testimonials/index.ts`, `package.json`, `site.service.ts`, `auth.controller.ts`, `requestId`, `validate.ts`, `vitest`, `audit/index.ts`, `health/index.ts`, `media.controller.ts`, `media/index.ts`, `auth/index.ts`, `ok`, `gallery/index.ts`, `actor.ts`, `promotions/index.ts`, `outlets.admin.controller.ts`, `AppError`, `catalog.admin.controller.ts`, `client-ip.ts`, `faqs.admin.service.ts`, `create-app.ts`, `create-public-router.ts`, `inquiries/index.ts`, `testimonials.admin.controller.ts`, `admin-users.service.ts`, `requireRole`, `faqs.admin.controller.ts`, `gallery.admin.controller.ts`, `openapi-drift.test.ts`, `inquiries/index.ts`, `catalog/index.ts`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._
- **Should `Jesi Laundry API — Phase 0 Plan` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `zod` to `package.json`, `cli/admin-reset-password.ts`, `requestId`, `validate.ts`, `vitest`, `audit/index.ts`, `outlets.admin.schema.ts`, `media.controller.ts`, `catalog.admin.openapi.ts`, `env.ts`, `inquiries.schema.ts`, `faqs.admin.service.ts`, `pagination.ts`, `promotions.admin.service.test.ts`, `cloudinary-storage.ts`, `admin-users.service.ts`, `inquiries.admin.schema.ts`, `testimonials.admin.schema.ts`, `business-profile.admin.schema.ts`, `catalog/index.ts`, `phone.ts`, `time.ts`, `promotions.admin.schema.ts`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.08374384236453201 - nodes in this community are weakly interconnected._