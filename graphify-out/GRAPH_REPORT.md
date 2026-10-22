# Graph Report - server  (2026-10-22)

## Corpus Check
- 387 files · ~210,751 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 33 file(s) not represented in the graph (top: .prisma 28, (none) 3, .example 1)

## Summary
- 2043 nodes · 6425 edges · 105 communities (104 shown, 1 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 155 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `87cc8c8b`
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
- outlets/index.ts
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
- helpers/admin.ts
- validate.ts
- vitest
- openapi-contract.test.ts
- requireRole
- health/index.ts
- seed-database.ts
- express
- prisma.config.ts
- outlets.admin.schema.ts
- CI/CD: GitHub Actions, secret, dan deploy
- media.controller.ts
- catalog/index.ts
- media/index.ts
- outlets.repository.ts
- testimonials.admin.repository.ts
- NotFoundError
- RateLimiter
- global-setup.ts
- catalog.admin.openapi.ts
- ok
- common.ts
- gallery/index.ts
- env.ts
- cron-cleanup.test.ts
- actor.ts
- promotions/index.ts
- pick.ts
- zod
- AppError
- catalog.admin.controller.ts
- ValidationError
- Jesi Laundry — Backend API Specification
- admin-inquiries.test.ts
- faqs.admin.service.test.ts
- transaction.ts
- faqs.admin.schema.ts
- inquiries.notification.ts
- create-app.ts
- schema.ts
- inquiries/index.ts
- promotions.admin.service.test.ts
- createTranslationPicker
- cloudinary-storage.ts
- SKILL.md
- testimonials.admin.controller.ts
- document.test.ts
- turnstile.ts
- admin-users.service.ts
- structured-data.ts
- testimonials.admin.schema.ts
- catalog.admin.repository.ts
- admin-catalog.test.ts
- admin-users.openapi.ts
- 5. Admin endpoints
- requireRole
- faqs.admin.controller.ts
- inquiries.service.ts
- catalog.admin.service.test.ts
- check-vercel-types.mjs
- gallery.admin.controller.ts
- openapi-drift.test.ts
- inquiries/index.ts
- openapi-admin-contract.test.ts
- document.ts
- reset-levels.test.ts
- schema.test.ts
- catalog.repository.ts
- media/index.ts
- outlets.mapper.ts
- faqs.repository.ts
- ref_node_fs
- admin-users.controller.ts
- promotions.admin.schema.ts
- docs.test.ts
- resend-mailer.ts
- directionsUrl
- origin-check.test.ts
- 9. Database
- postgres-rate-limiter.test.ts
- media.controller.ts
- 4. Public endpoints
- health.openapi.ts
- memory-rate-limiter.ts
- address.ts
- 10. Modules and endpoints

## God Nodes (most connected - your core abstractions)
1. `vitest` - 113 edges
2. `express` - 87 edges
3. `zod` - 61 edges
4. `NotFoundError` - 47 edges
5. `ValidationError` - 46 edges
6. `ok()` - 43 edges
7. `supertest` - 37 edges
8. `TransactionRunner` - 37 edges
9. `DbTransaction` - 32 edges
10. `createAdmin()` - 32 edges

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

## Communities (105 total, 1 thin omitted)

### Community 0 - "catalog.admin.service.ts"
Cohesion: 0.12
Nodes (24): toTranslationMap(), CategoryTextDto, PriceAdminDto, PriceTextDto, ServiceAdminDetailDto, ServiceAdminDto, ServiceTextDto, toCategoryAdminDto() (+16 more)

### Community 1 - "testimonials/index.ts"
Cohesion: 0.20
Nodes (13): SiteBundleDto, testimonialsAdminRouter, testimonialsPublicRouter, testimonialsService, row, TestimonialDto, toTestimonialDto(), createTestimonialsRepository() (+5 more)

### Community 2 - "transaction.ts"
Cohesion: 0.13
Nodes (16): DbTransaction, TRANSACTION_OPTIONS, AuthDb, AuthRepository, NewSession, userSelect, AuthServiceDeps, createAuthService() (+8 more)

### Community 3 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.12
Nodes (13): 0. Phase 0 outcome, 10. Phase 3 — public read API (implemented 2026-10-21), 11. Phase 4 — inquiries (implemented 2026-10-21), 1. Owner decisions (approved 2026-10-21), 2. Dependencies (verified versions), 3. Spec deviations required by current docs, 4. Deployment topology (D4), 6. TODO(owner) tracker (+5 more)

### Community 4 - "package.json"
Cohesion: 0.10
Nodes (24): description, name, private, type, version, cors, eslint, eslint-config-prettier (+16 more)

### Community 5 - "compilerOptions"
Cohesion: 0.09
Nodes (21): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+13 more)

### Community 6 - "devDependencies"
Cohesion: 0.10
Nodes (21): devDependencies, dotenv, eslint, eslint-config-prettier, eslint-import-resolver-typescript, @eslint/js, eslint-plugin-import-x, globals (+13 more)

### Community 7 - "cli/admin-reset-password.ts"
Cohesion: 0.17
Nodes (12): 13.1 — `admin:reset-password` (implemented 2026-10-21), io, CliDeps, CliIo, CliOptions, describeDatabase(), emailSchema, parseArgs() (+4 more)

### Community 8 - "outlets/index.ts"
Cohesion: 0.12
Nodes (26): PUBLIC_RATE_LIMIT, businessProfileService, CatalogService, catalogAdminRouter, catalogPublicRouter, catalogService, FaqsService, faqsPublicRouter (+18 more)

### Community 9 - "scripts"
Cohesion: 0.11
Nodes (19): scripts, admin:reset-password, db:deploy, db:generate, db:migrate, db:seed, db:seed:sample, db:studio (+11 more)

### Community 10 - "dependencies"
Cohesion: 0.15
Nodes (13): dependencies, cloudinary, cors, express, helmet, @node-rs/argon2, pino, pino-http (+5 more)

### Community 11 - "auth.controller.ts"
Cohesion: 0.07
Nodes (39): CLIENT_IP_HEADERS, ClientIpSetting, createClientIpResolver(), describeClientIpSources(), fromHeader(), fromSocket(), Header, RequestLike (+31 more)

### Community 12 - "Jesi Laundry API"
Cohesion: 0.33
Nodes (5): Code rules (details in spec §4–§7), Commands, graphify, Jesi Laundry API, Working rules

### Community 13 - ".prettierrc.json"
Cohesion: 0.40
Nodes (4): printWidth, semi, singleQuote, trailingComma

### Community 14 - "outlets.admin.service.ts"
Cohesion: 0.09
Nodes (37): 14.4b — Faster test reset and a lighter CI (implemented 2026-10-22), INDONESIA, isInsideIndonesia(), OperatingHourAdminDto, OutletAdminDetailDto, OutletAdminDto, ServiceAreaAdminDto, toOutletAdminDetailDto() (+29 more)

### Community 15 - "vercel.json"
Cohesion: 0.50
Nodes (3): crons, regions, $schema

### Community 16 - "requestId"
Cohesion: 0.22
Nodes (12): pino-http, createHttpLogger(), httpLogger, SerializedRequest, serializeRequest(), capture(), PERSONAL, REQUEST_ID_HEADER (+4 more)

### Community 17 - "inquiries.admin.service.ts"
Cohesion: 0.07
Nodes (37): 13.6 — Inquiries management (implemented 2026-10-22), normalizeIndonesianPhone(), phoneSchema, phoneSearchFragment(), withoutTrunkZero(), AuditLogDto, toAuditLogDto(), AuditAction (+29 more)

### Community 18 - "Database"
Cohesion: 0.29
Nodes (6): Conventions, Database, Entity relationship diagram, Relationships and delete behavior, Retention (spec §7), Working with the database

### Community 19 - "helpers/admin.ts"
Cohesion: 0.14
Nodes (25): 9. Phase 2 — database (implemented 2026-10-21), @node-rs/argon2, hashIp(), sha256Hex(), ARGON2_OPTIONS, getDummyPasswordHash(), hashPassword(), freshModule() (+17 more)

### Community 20 - "validate.ts"
Cohesion: 0.15
Nodes (15): PARTS, readPart(), RequestPart, RequestSchemas, validate(), ValidatedInput, ValidationIssue, CatalogController (+7 more)

### Community 21 - "vitest"
Cohesion: 0.20
Nodes (18): supertest, vitest, collectKeys(), Envelope, INTERNAL_FIELDS, json(), createTestPrisma(), deleteAll() (+10 more)

### Community 22 - "openapi-contract.test.ts"
Cohesion: 0.22
Nodes (23): createBusinessProfile(), createCategory(), createFaq(), createGalleryItem(), createMedia(), createOperatingHours(), createOutlet(), createPromotion() (+15 more)

### Community 23 - "requireRole"
Cohesion: 0.15
Nodes (14): requireRole(), createAdminUsersAdminRouter(), createAuditAdminRouter(), AuditController, createAuditController(), validateAuditLogsQuery, BusinessProfileAdminController, createBusinessProfileAdminRouter() (+6 more)

### Community 24 - "health/index.ts"
Cohesion: 0.21
Nodes (12): createHealthController(), HealthController, createHealthPublicRouter(), createHealthRepository(), DB_PING_TIMEOUT_MS, HealthRepository, PingClient, createHealthService() (+4 more)

### Community 25 - "seed-database.ts"
Cohesion: 0.08
Nodes (30): 14.5 — README, runbook, and the production seed (implemented 2026-10-22), BUSINESS_PROFILE, BUSINESS_PROFILE_TEXTS, CATEGORIES, FAQS, OPERATING_HOURS, PRIMARY_OUTLET, SeedCategory (+22 more)

### Community 26 - "express"
Cohesion: 0.12
Nodes (26): express, anyFallback(), getLocale(), localeMeta(), createCatalogController(), createFaqsController(), FaqsController, createFaqsPublicRouter() (+18 more)

### Community 27 - "prisma.config.ts"
Cohesion: 0.30
Nodes (4): engines, node, dotenv, prisma

### Community 28 - "outlets.admin.schema.ts"
Cohesion: 0.07
Nodes (45): MAX_RUPIAH, rupiahSchema, hhmmSchema, hhmmToMinutes(), isoDateTimeSchema, minutesToHHmm(), AllowedHost, hostMatches() (+37 more)

### Community 29 - "CI/CD: GitHub Actions, secret, dan deploy"
Cohesion: 0.05
Nodes (43): Cek tipe ala Vercel, CI/CD: GitHub Actions, secret, dan deploy, Daftar secret dan variabel GitHub, Hardening berikutnya, Jalur upgrade: menjalankan tes integrasi di CI, Kenapa manual, dan cara beralih ke persetujuan GitHub, Konfigurasi Vercel, Langkah pembuatan (pertama kali) (+35 more)

### Community 30 - "media.controller.ts"
Cohesion: 0.25
Nodes (9): altText, createRegisterMediaBody(), listMediaQuery, MAX_ALT_TEXT_LENGTH, MAX_PUBLIC_ID_LENGTH, mediaParams, RegisterMediaBody, register (+1 more)

### Community 31 - "catalog/index.ts"
Cohesion: 0.20
Nodes (18): CardRow, CategoryDto, PriceRow, ServiceCardDto, ServiceDetailDto, ServiceDto, toCategoryDto(), toPriceDto() (+10 more)

### Community 32 - "media/index.ts"
Cohesion: 0.12
Nodes (27): TransactionRunner, AdminUsersServiceDeps, AuditService, toBusinessProfileAdminDto(), adminSelect, BusinessProfileAdminRepository, BusinessProfileAdminRow, BusinessProfileChanges (+19 more)

### Community 33 - "outlets.repository.ts"
Cohesion: 0.21
Nodes (9): defaults, createOutletsRepository(), OutletClient, OutletDetailRow, OutletRow, outletSelect, build(), businessProfile (+1 more)

### Community 34 - "testimonials.admin.repository.ts"
Cohesion: 0.13
Nodes (17): createTestimonialsAdminRepository(), Status, TestimonialAdminRow, TestimonialChanges, TestimonialData, TestimonialsAdminRepository, TestimonialsDb, testimonialSelect (+9 more)

### Community 35 - "NotFoundError"
Cohesion: 0.17
Nodes (25): Actor, NotFoundError, assertNotDefaultLocale(), defaultText(), translationLocales(), definedFields(), applyReorder(), findUnknownIds() (+17 more)

### Community 36 - "RateLimiter"
Cohesion: 0.19
Nodes (17): pino, getClientIp, appWith(), rateLimit(), RateLimitOptions, buildApp(), logger, RateLimiter (+9 more)

### Community 38 - "catalog.admin.openapi.ts"
Cohesion: 0.11
Nodes (27): ReorderBody, CategoryAdminDto, categoryAdminSchema, priceAdminSchema, serviceAdminDetailSchema, serviceAdminSchema, STAFF, atLeastOneFieldRule (+19 more)

### Community 39 - "ok"
Cohesion: 0.26
Nodes (20): getActor(), created(), noContent(), ok(), PageInput, paginated(), buildApp(), LOCALES (+12 more)

### Community 40 - "common.ts"
Cohesion: 0.10
Nodes (45): 14.3 — OpenAPI: admin endpoints (implemented 2026-10-22), zod-openapi, UploadSignature, auditLogSchema, authPaths, authUserSchema, loginResponseSchema, meResponseSchema (+37 more)

### Community 41 - "gallery/index.ts"
Cohesion: 0.27
Nodes (9): GalleryItemDto, toGalleryItemDto(), createGalleryRepository(), GalleryClient, GalleryRepository, GalleryRow, createGalleryService(), GalleryService (+1 more)

### Community 42 - "env.ts"
Cohesion: 0.11
Nodes (19): io, resolveAdmin(), databaseUrl, emailList, env, envSchema, isLocalHost(), LOG_LEVELS (+11 more)

### Community 43 - "cron-cleanup.test.ts"
Cohesion: 0.12
Nodes (21): createMaintenanceController(), MaintenanceController, createMaintenanceInternalRouter(), createMaintenanceRepository(), MaintenanceDb, MaintenanceRepository, RATE_LIMIT_CLEANUP_BATCH, CleanupResult (+13 more)

### Community 44 - "actor.ts"
Cohesion: 0.15
Nodes (16): AdminRoleName, AuthContext, AuthUser, getAuth(), UnauthenticatedError, Authenticate, createRequireAuth(), buildApp() (+8 more)

### Community 45 - "promotions/index.ts"
Cohesion: 0.33
Nodes (8): PromotionDto, toPromotionDto(), PromotionRow, PromotionsClient, PromotionsRepository, createPromotionsService(), PromotionsServiceDeps, row

### Community 46 - "pick.ts"
Cohesion: 0.15
Nodes (18): defaultTranslation(), TranslationPicker, BusinessProfileAdminDto, ProfileTextDto, GalleryItemAdminDto, GalleryTextDto, toGalleryItemAdminDto(), MediaDto (+10 more)

### Community 47 - "zod"
Cohesion: 0.11
Nodes (25): 14.2 — OpenAPI: foundation, public API, auth, health, cron (implemented 2026-10-22), zod, emptyToNull(), isValidTimeZone(), nullableField(), multiLine(), removeControlChars(), singleLine() (+17 more)

### Community 48 - "AppError"
Cohesion: 0.20
Nodes (12): 8. Phase 1 — scaffold and core (implemented 2026-10-21), AppError, PayloadTooLargeError, ErrorCode, isPrismaKnownError(), mapPrismaError(), PrismaKnownError, BodyParserError (+4 more)

### Community 49 - "catalog.admin.controller.ts"
Cohesion: 0.22
Nodes (15): CatalogAdminController, validateCreateCategory, validateCreatePrice, validateCreateService, validateId, validateListCategories, validateListServices, validateReorder (+7 more)

### Community 50 - "ValidationError"
Cohesion: 0.10
Nodes (25): ValidationError, ERROR_STATUS, MediaAdminDto, toMediaAdminDto(), MediaNotConfiguredError, createAssertMediaExists(), setup(), adminSelect (+17 more)

### Community 51 - "Jesi Laundry — Backend API Specification"
Cohesion: 0.12
Nodes (16): 12. Phase 5 — auth and admin core (implemented 2026-10-21), 0. How to work (instructions for Claude Code), 11. Google Maps location, 12. Phases, 13. Definition of done (every phase), 14. Open decisions — TODO(owner), 1. Context and goals, 2. Tech stack (+8 more)

### Community 52 - "admin-inquiries.test.ts"
Cohesion: 0.19
Nodes (18): createAdmin(), createAdminTestApp(), createSessionRow(), as(), as(), as(), createInquiry(), InquiryBody (+10 more)

### Community 53 - "faqs.admin.service.test.ts"
Cohesion: 0.11
Nodes (20): 13.3 — Business profile and outlets (implemented 2026-10-21), 13.4 — Catalog: categories, services, prices (implemented 2026-10-21), 13.5 — Testimonials, gallery, FAQs, promotions (implemented 2026-10-22), 13. Phase 6 — admin content and media, FaqAdminDto, FaqTextDto, createFaqsAdminRepository(), FaqAdminRow (+12 more)

### Community 54 - "transaction.ts"
Cohesion: 0.13
Nodes (16): createGalleryAdminRepository(), GalleryAdminRepository, GalleryDb, GalleryItemAdminRow, GalleryItemChanges, GalleryItemData, GalleryText, itemSelect (+8 more)

### Community 55 - "faqs.admin.schema.ts"
Cohesion: 0.12
Nodes (16): DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, Pagination, paginationQuery, toSkipTake(), auditLogsQuery, isoDate, CreateFaqBody (+8 more)

### Community 56 - "inquiries.notification.ts"
Cohesion: 0.20
Nodes (11): MailMessage, buildInquiryNotification(), jakartaTime, NotificationInput, body, input, TYPE_LABELS, CreateInquiryBody (+3 more)

### Community 57 - "create-app.ts"
Cohesion: 0.13
Nodes (21): NO_STORE, noStore(), PUBLIC_CACHE_CONTROL, publicCache(), buildApp(), createAdminRouter(), createApp(), CreateAppOptions (+13 more)

### Community 58 - "schema.ts"
Cohesion: 0.19
Nodes (15): DEFAULT_LOCALE, isSupportedLocale(), LocaleDefinition, SUPPORTED_LOCALES, langQuery, localeParams, localeSchema, translationsBody() (+7 more)

### Community 59 - "inquiries/index.ts"
Cohesion: 0.21
Nodes (15): adapter, prisma, runInTransaction(), createVercelBackgroundRunner(), createRateLimiter(), RateLimiterConfig, service, auditService (+7 more)

### Community 60 - "promotions.admin.service.test.ts"
Cohesion: 0.13
Nodes (16): createPromotionsAdminRepository(), PromotionAdminRow, PromotionChanges, PromotionData, PromotionsAdminRepository, PromotionsDb, promotionSelect, PromotionText (+8 more)

### Community 61 - "createTranslationPicker"
Cohesion: 0.24
Nodes (10): createTranslationPicker(), whatsappUrl(), toBusinessProfileDto(), BusinessProfileRepository, BusinessProfileRow, createBusinessProfileRepository(), ProfileClient, ContactDefaults (+2 more)

### Community 62 - "cloudinary-storage.ts"
Cohesion: 0.11
Nodes (18): 13.2 — Media (implemented 2026-10-21), cloudinary, RateLimitedError, CloudinaryCredentials, CloudinarySdk, CloudinaryStorageOptions, createCloudinaryStorage(), describe() (+10 more)

### Community 63 - "SKILL.md"
Cohesion: 0.25
Nodes (7): Before saying "done", Defaults (a project's spec or CLAUDE.md overrides these), Never, Rules, Security, Serverless (Vercel) specifics, Structure: modular monolith

### Community 64 - "testimonials.admin.controller.ts"
Cohesion: 0.33
Nodes (9): TestimonialsAdminController, validateCreate, validateId, validateList, validateReorder, validateStatus, validateTranslation, validateUpdate (+1 more)

### Community 65 - "document.test.ts"
Cohesion: 0.19
Nodes (11): @seriousme/openapi-schema-validator, check, expected, OUTPUT, buildDocument(), mergePaths(), renderDocument(), METHODS (+3 more)

### Community 66 - "turnstile.ts"
Cohesion: 0.27
Nodes (8): createDisabledTurnstileVerifier(), createTurnstileVerifier(), SiteverifyResponse, build(), logger, TURNSTILE_VERIFY_URL, TurnstileOptions, defaultTurnstile()

### Community 67 - "admin-users.service.ts"
Cohesion: 0.12
Nodes (22): ConflictError, AdminUserDto, toAdminUserDto(), AdminUserChanges, AdminUserFilter, AdminUserRow, AdminUsersDb, adminUserSelect (+14 more)

### Community 68 - "structured-data.ts"
Cohesion: 0.18
Nodes (13): BusinessProfileDto, createSiteService(), build(), profile, buildStructuredData(), formatRupiah(), PriceRange, priceRangeText() (+5 more)

### Community 69 - "testimonials.admin.schema.ts"
Cohesion: 0.21
Nodes (11): CreateTestimonialBody, fields, idParams, ListTestimonialsQuery, status, valid, TESTIMONIAL_STATUSES, testimonialText (+3 more)

### Community 70 - "catalog.admin.repository.ts"
Cohesion: 0.11
Nodes (16): CatalogDb, CategoryData, categorySelect, CategoryText, categoryTextData(), createCatalogAdminRepository(), defaultNameSelect, MAX_BLOCKING_SERVICES (+8 more)

### Community 71 - "admin-catalog.test.ts"
Cohesion: 0.20
Nodes (10): inIndonesian(), as(), CategoryBody, PriceBody, PublicCategory, ServiceBody, textsInIndonesian(), as() (+2 more)

### Community 72 - "admin-users.openapi.ts"
Cohesion: 0.28
Nodes (10): adminUserSchema, OWNER, adminUserParams, CreateAdminUserBody, email, listAdminUsersQuery, resetPasswordBody, role (+2 more)

### Community 73 - "5. Admin endpoints"
Cohesion: 0.04
Nodes (45): 10. Languages, 11. Missing or undecided, 1. Base URL, versioning, route groups, 2. Response and error format, 3. Admin authentication, 429 behavior, 5. Admin endpoints, 6. Inquiry form flow (+37 more)

### Community 74 - "requireRole"
Cohesion: 0.31
Nodes (9): PromotionsAdminController, validateCreate, validateId, validateList, validateReorder, validateTranslation, validateUpdate, warningsMeta() (+1 more)

### Community 75 - "faqs.admin.controller.ts"
Cohesion: 0.36
Nodes (8): FaqsAdminController, validateCreate, validateId, validateList, validateReorder, validateTranslation, validateUpdate, FaqsAdminService

### Community 76 - "inquiries.service.ts"
Cohesion: 0.18
Nodes (13): TurnstileVerifier, BackgroundRunner, waitUntil, InquiriesOverrides, InquiriesClient, InquiriesRepository, NewInquiry, InquiriesServiceDeps (+5 more)

### Community 77 - "catalog.admin.service.test.ts"
Cohesion: 0.27
Nodes (11): 9. Data conventions, Catalog (OWNER and EDITOR), CatalogAdminRepository, ACTOR, category(), NOW, price(), service() (+3 more)

### Community 78 - "check-vercel-types.mjs"
Cohesion: 0.20
Nodes (7): diagnostics, files, host, parsed, root, service, ts

### Community 79 - "gallery.admin.controller.ts"
Cohesion: 0.36
Nodes (8): GalleryAdminController, validateCreate, validateId, validateList, validateReorder, validateTranslation, validateUpdate, GalleryAdminService

### Community 80 - "openapi-drift.test.ts"
Cohesion: 0.35
Nodes (8): collectRouterLayers(), LayerLike, listRoutes(), MOUNT_PROBES, normalizePath(), rootStack(), walk(), appRoutes()

### Community 81 - "inquiries/index.ts"
Cohesion: 0.48
Nodes (5): InquiriesAdminController, validateId, validateList, validateUpdate, createInquiriesAdminRouter()

### Community 82 - "openapi-admin-contract.test.ts"
Cohesion: 0.28
Nodes (9): errorResponseBody, createFakeStorage(), FAKE_FOLDER, FAKE_SECRET, storedResource(), MediaBody, setup(), ownerSession() (+1 more)

### Community 83 - "document.ts"
Cohesion: 0.07
Nodes (41): localesPaths, localesSchema, adminUsersPaths, auditPaths, businessProfileAdminPaths, businessProfileSchema, catalogAdminPaths, PriceDto (+33 more)

### Community 84 - "reset-levels.test.ts"
Cohesion: 0.25
Nodes (4): RESET_LEVELS, ResetModel, Model, SCHEMA_DIRECTORY

### Community 85 - "schema.test.ts"
Cohesion: 0.25
Nodes (3): modelFiles, NON_MODEL_FILES, SCHEMA_DIR

### Community 86 - "catalog.repository.ts"
Cohesion: 0.26
Nodes (10): translationFilter(), CatalogClient, CategoryRow, createCatalogRepository(), priceSelect(), serviceCardSelect(), ServiceFilter, serviceSelect() (+2 more)

### Community 87 - "media/index.ts"
Cohesion: 0.29
Nodes (6): createMediaStorage(), MediaStorage, createMediaAdminRouter(), MediaOverrides, createMediaAdminRouter(), createMediaRepository()

### Community 88 - "outlets.mapper.ts"
Cohesion: 0.42
Nodes (8): BusinessProfileService, OutletDetailDto, OutletDto, toOutletDetailDto(), toOutletDto(), OutletsRepository, createOutletsService(), OutletsServiceDeps

### Community 89 - "faqs.repository.ts"
Cohesion: 0.33
Nodes (7): FaqDto, toFaqDto(), createFaqsRepository(), FaqRow, FaqsClient, FaqsRepository, createFaqsService()

### Community 90 - "ref_node_fs"
Cohesion: 0.22
Nodes (3): ROOT, docs, workflow

### Community 91 - "admin-users.controller.ts"
Cohesion: 0.39
Nodes (7): AdminUsersController, validateCreate, validateIdParam, validateList, validateResetPassword, validateUpdate, AdminUsersService

### Community 92 - "promotions.admin.schema.ts"
Cohesion: 0.17
Nodes (14): booleanFlag, MAX_SLUG_LENGTH, slugParams, slugSchema, CreatePromotionBody, fields, idParams, ListPromotionsQuery (+6 more)

### Community 93 - "docs.test.ts"
Cohesion: 0.29
Nodes (5): ciDocs, envExample, envKeys, envSource, readme

### Community 94 - "resend-mailer.ts"
Cohesion: 0.22
Nodes (9): 5. Risks, resend, createMailer(), Mailer, createResendMailer(), ResendMailerOptions, build(), message (+1 more)

### Community 95 - "directionsUrl"
Cohesion: 0.43
Nodes (6): 8. Locations and Google Maps, Embedding the map (frontend's job), directionsUrl(), Point, searchUrl(), withPlaceId()

### Community 96 - "origin-check.test.ts"
Cohesion: 0.36
Nodes (5): ForbiddenError, createOriginCheck(), STATE_CHANGING, ALLOWED, buildApp()

### Community 97 - "9. Database"
Cohesion: 0.29
Nodes (7): 9.1 Conventions, 9.2 Prisma configuration, 9.3 Enums — `prisma/schema/enums.prisma`, 9.4 Models (one file each), 9.5 Relationship summary, 9.6 Seed — `prisma/seed.ts`, 9. Database

### Community 98 - "postgres-rate-limiter.test.ts"
Cohesion: 0.43
Nodes (5): createPostgresRateLimiter(), PostgresRateLimiterOptions, build(), fakeDb(), UpsertArgs

### Community 99 - "media.controller.ts"
Cohesion: 0.48
Nodes (5): MediaController, validateId, validateList, validateUpdate, MediaService

### Community 100 - "4. Public endpoints"
Cohesion: 0.33
Nodes (6): 4. Public endpoints, Caching, conditional requests, pagination, Choosing the language (`?lang=`), Endpoint table, Example, Response shapes

### Community 101 - "health.openapi.ts"
Cohesion: 0.40
Nodes (4): healthPaths, healthSchema, DbStatus, HealthDto

### Community 102 - "memory-rate-limiter.ts"
Cohesion: 0.60
Nodes (3): createMemoryRateLimiter(), MemoryRateLimiterOptions, build()

### Community 103 - "address.ts"
Cohesion: 0.50
Nodes (3): AddressParts, formatFullAddress(), base

### Community 104 - "10. Modules and endpoints"
Cohesion: 0.50
Nodes (4): 10.1 Public (`/api/v1`), CDN-cached unless noted, 10.2 Admin (`/api/v1/admin`), session required, no-store, 10.3 Internal, 10. Modules and endpoints

## Knowledge Gaps
- **9 isolated node(s):** `@prisma/client`, `helmet`, `@types/cors`, `@types/express`, `@types/node` (+4 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 642 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `testimonials/index.ts`, `transaction.ts`, `package.json`, `cli/admin-reset-password.ts`, `auth.controller.ts`, `outlets.admin.service.ts`, `requestId`, `inquiries.admin.service.ts`, `helpers/admin.ts`, `openapi-contract.test.ts`, `health/index.ts`, `seed-database.ts`, `outlets.admin.schema.ts`, `media.controller.ts`, `catalog/index.ts`, `media/index.ts`, `outlets.repository.ts`, `testimonials.admin.repository.ts`, `NotFoundError`, `RateLimiter`, `global-setup.ts`, `catalog.admin.openapi.ts`, `ok`, `env.ts`, `cron-cleanup.test.ts`, `actor.ts`, `promotions/index.ts`, `zod`, `AppError`, `ValidationError`, `admin-inquiries.test.ts`, `faqs.admin.service.test.ts`, `transaction.ts`, `faqs.admin.schema.ts`, `inquiries.notification.ts`, `create-app.ts`, `schema.ts`, `promotions.admin.service.test.ts`, `createTranslationPicker`, `cloudinary-storage.ts`, `document.test.ts`, `turnstile.ts`, `admin-users.service.ts`, `structured-data.ts`, `testimonials.admin.schema.ts`, `admin-catalog.test.ts`, `admin-users.openapi.ts`, `inquiries.service.ts`, `catalog.admin.service.test.ts`, `openapi-drift.test.ts`, `openapi-admin-contract.test.ts`, `reset-levels.test.ts`, `schema.test.ts`, `ref_node_fs`, `promotions.admin.schema.ts`, `docs.test.ts`, `resend-mailer.ts`, `directionsUrl`, `origin-check.test.ts`, `postgres-rate-limiter.test.ts`, `memory-rate-limiter.ts`, `address.ts`?**
  _High betweenness centrality (0.260) - this node is a cross-community bridge._
- **What connects `@prisma/client`, `helmet`, `@types/cors` to the rest of the system?**
  _9 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `catalog.admin.service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.12307692307692308 - nodes in this community are weakly interconnected._
- **Why does `express` connect `express` to `package.json`, `outlets/index.ts`, `auth.controller.ts`, `requestId`, `helpers/admin.ts`, `validate.ts`, `vitest`, `requireRole`, `health/index.ts`, `outlets.admin.schema.ts`, `NotFoundError`, `RateLimiter`, `ok`, `cron-cleanup.test.ts`, `actor.ts`, `AppError`, `catalog.admin.controller.ts`, `create-app.ts`, `schema.ts`, `inquiries/index.ts`, `testimonials.admin.controller.ts`, `requireRole`, `faqs.admin.controller.ts`, `gallery.admin.controller.ts`, `openapi-drift.test.ts`, `inquiries/index.ts`, `media/index.ts`, `admin-users.controller.ts`, `origin-check.test.ts`, `postgres-rate-limiter.test.ts`, `media.controller.ts`?**
  _High betweenness centrality (0.096) - this node is a cross-community bridge._
- **Should `transaction.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1341991341991342 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `zod` to `package.json`, `cli/admin-reset-password.ts`, `auth.controller.ts`, `requestId`, `inquiries.admin.service.ts`, `validate.ts`, `openapi-contract.test.ts`, `outlets.admin.schema.ts`, `media.controller.ts`, `NotFoundError`, `catalog.admin.openapi.ts`, `common.ts`, `env.ts`, `faqs.admin.schema.ts`, `schema.ts`, `cloudinary-storage.ts`, `testimonials.admin.schema.ts`, `admin-users.openapi.ts`, `openapi-admin-contract.test.ts`, `document.ts`, `promotions.admin.schema.ts`, `health.openapi.ts`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Should `Jesi Laundry API — Phase 0 Plan` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._