# Graph Report - server  (2026-10-22)

## Corpus Check
- 373 files · ~179,014 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 24 file(s) not represented in the graph (top: .prisma 19, (none) 3, .example 1)

## Summary
- 1865 nodes · 5822 edges · 93 communities (90 shown, 3 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 127 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e64f8c08`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- catalog.admin.service.ts
- testimonials/index.ts
- auth/index.ts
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
- media.service.test.ts
- vercel.json
- pino
- inquiries.admin.service.ts
- Database
- client-ip.ts
- validate.ts
- vitest
- maintenance/index.ts
- audit/index.ts
- health/index.ts
- prisma.ts
- testimonials.admin.schema.ts
- prisma.config.ts
- outlets.admin.schema.ts
- Jesi Laundry API
- media.controller.ts
- catalog.mapper.ts
- media/index.ts
- outlets.mapper.ts
- Mailer
- testimonials.admin.service.ts
- catalog.admin.controller.ts
- global-setup.ts
- catalog.admin.service.ts
- ok
- zod
- gallery/index.ts
- env.ts
- outlets.admin.service.test.ts
- express
- promotions/index.ts
- catalog.repository.ts
- inquiries.service.test.ts
- AppError
- catalog/index.ts
- media.service.ts
- Jesi Laundry — Backend API Specification
- outlets/index.ts
- NotFoundError
- transaction.ts
- requireRole
- inquiries.notification.ts
- RateLimiter
- create-app.ts
- faqs/index.ts
- promotions.admin.service.test.ts
- business-profile.mapper.ts
- cloudinary-storage.test.ts
- SKILL.md
- testimonials.admin.controller.ts
- document.test.ts
- TransactionRunner
- admin-users.schema.ts
- inquiries.admin.schema.ts
- admin-users.controller.ts
- pagination.ts
- business-profile.admin.schema.ts
- structured-data.ts
- local.ts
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
- url.ts
- inquiries/index.ts
- maps-url.ts
- docs.test.ts

## God Nodes (most connected - your core abstractions)
1. `vitest` - 109 edges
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
- `5. API conventions` --references--> `requestId()`  [INFERRED]
  docs/PROMPT_JESI_LAUNDRY_BACKEND.md → src/core/middleware/request-id.ts
- `12. Phases` --references--> `requireRole()`  [INFERRED]
  docs/PROMPT_JESI_LAUNDRY_BACKEND.md → src/core/middleware/require-role.ts

## Import Cycles
- None detected.

## Communities (93 total, 3 thin omitted)

### Community 0 - "catalog.admin.service.ts"
Cohesion: 0.07
Nodes (46): 13.4 — Catalog: categories, services, prices (implemented 2026-10-21), slugify(), uniqueSlug(), CategoryAdminDto, PriceAdminDto, ServiceAdminDetailDto, ServiceAdminDto, toCategoryAdminDto() (+38 more)

### Community 1 - "testimonials/index.ts"
Cohesion: 0.18
Nodes (15): createTestimonialsController(), TestimonialsController, validateTestimonialsQuery, row, TestimonialDto, toTestimonialDto(), createTestimonialsPublicRouter(), createTestimonialsRepository() (+7 more)

### Community 2 - "auth/index.ts"
Cohesion: 0.15
Nodes (20): 9. Phase 2 — database (implemented 2026-10-21), ARGON2_OPTIONS, getDummyPasswordHash(), hashPassword(), MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, newPasswordSchema, freshModule() (+12 more)

### Community 3 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.12
Nodes (13): 0. Phase 0 outcome, 10. Phase 3 — public read API (implemented 2026-10-21), 11. Phase 4 — inquiries (implemented 2026-10-21), 1. Owner decisions (approved 2026-10-21), 2. Dependencies (verified versions), 3. Spec deviations required by current docs, 4. Deployment topology (D4), 6. TODO(owner) tracker (+5 more)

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
Cohesion: 0.17
Nodes (16): businessProfileService, catalogService, faqsService, outletsService, promotionsService, siteService, createSiteController(), SiteController (+8 more)

### Community 9 - "scripts"
Cohesion: 0.11
Nodes (19): scripts, admin:reset-password, db:deploy, db:generate, db:migrate, db:seed, db:seed:sample, db:studio (+11 more)

### Community 10 - "dependencies"
Cohesion: 0.13
Nodes (15): dependencies, cloudinary, cors, express, helmet, @node-rs/argon2, pino, pino-http (+7 more)

### Community 11 - "auth/index.ts"
Cohesion: 0.13
Nodes (22): AuthUser, decode(), parseCookies(), entries(), AuthRoutesDeps, AuthController, AuthControllerDeps, createAuthController() (+14 more)

### Community 12 - "Jesi Laundry API"
Cohesion: 0.33
Nodes (5): Code rules (details in spec §4–§7), Commands, graphify, Jesi Laundry API, Working rules

### Community 13 - ".prettierrc.json"
Cohesion: 0.40
Nodes (4): printWidth, semi, singleQuote, trailingComma

### Community 14 - "media.service.test.ts"
Cohesion: 0.22
Nodes (11): ALLOWED_FORMATS, MAX_BYTES, ACTOR, NOW, row(), setup(), TX, createFakeStorage() (+3 more)

### Community 15 - "vercel.json"
Cohesion: 0.50
Nodes (3): crons, regions, $schema

### Community 16 - "pino"
Cohesion: 0.11
Nodes (26): pino, pino-http, ForbiddenError, logger, errorHandler(), createHttpLogger(), httpLogger, SerializedRequest (+18 more)

### Community 17 - "inquiries.admin.service.ts"
Cohesion: 0.14
Nodes (17): InquiryAdminDto, toInquiryAdminDto(), createInquiriesAdminRepository(), InquiriesAdminRepository, InquiriesDb, InquiryAdminRow, InquiryChanges, InquiryFilter (+9 more)

### Community 18 - "Database"
Cohesion: 0.29
Nodes (6): Conventions, Database, Entity relationship diagram, Relationships and delete behavior, Retention (spec §7), Working with the database

### Community 19 - "client-ip.ts"
Cohesion: 0.16
Nodes (17): 14.6 — Security review and hardening (implemented 2026-10-22), ClientIpSetting, createClientIpResolver(), describeClientIpSources(), fromHeader(), fromSocket(), getClientIp, Header (+9 more)

### Community 20 - "validate.ts"
Cohesion: 0.21
Nodes (10): PARTS, readPart(), RequestPart, RequestSchemas, validate(), ValidatedInput, ValidationIssue, BusinessProfileAdminController (+2 more)

### Community 21 - "vitest"
Cohesion: 0.07
Nodes (94): supertest, vitest, createMemoryRateLimiter(), MemoryRateLimiterOptions, build(), hashIp(), sha256Hex(), generateSessionToken() (+86 more)

### Community 22 - "maintenance/index.ts"
Cohesion: 0.14
Nodes (21): runInTransaction(), digest(), requireCronSecret(), run(), SECRET, maintenanceService, createMaintenanceController(), MaintenanceController (+13 more)

### Community 23 - "audit/index.ts"
Cohesion: 0.06
Nodes (45): 13.1 — `admin:reset-password` (implemented 2026-10-21), 13.3 — Business profile and outlets (implemented 2026-10-21), 13.6 — Inquiries management (implemented 2026-10-22), 13. Phase 6 — admin content and media, AdminUserDto, toAdminUserDto(), AdminUserChanges, AdminUserFilter (+37 more)

### Community 24 - "health/index.ts"
Cohesion: 0.16
Nodes (17): createHealthController(), HealthController, createHealthPublicRouter(), createHealthRepository(), DB_PING_TIMEOUT_MS, HealthRepository, PingClient, DbStatus (+9 more)

### Community 25 - "prisma.ts"
Cohesion: 0.06
Nodes (40): BUSINESS_PROFILE, CATEGORIES, FAQS, OPERATING_HOURS, PRIMARY_OUTLET, SeedPrice, SeedService, SERVICE_AREAS (+32 more)

### Community 26 - "testimonials.admin.schema.ts"
Cohesion: 0.25
Nodes (9): CreateTestimonialBody, fields, idParams, ListTestimonialsQuery, status, valid, TESTIMONIAL_STATUSES, UpdateTestimonialBody (+1 more)

### Community 27 - "prisma.config.ts"
Cohesion: 0.30
Nodes (4): engines, node, dotenv, prisma

### Community 28 - "outlets.admin.schema.ts"
Cohesion: 0.11
Nodes (28): OutletsAdminController, validateAreaId, validateCreate, validateCreateArea, validateHours, validateId, validateList, validateReorder (+20 more)

### Community 29 - "Jesi Laundry API"
Cohesion: 0.05
Nodes (40): CI/CD: GitHub Actions, secret, dan deploy, Daftar secret dan variabel GitHub, Hardening berikutnya, Jalur upgrade: menjalankan tes integrasi di CI, Kenapa manual, dan cara beralih ke persetujuan GitHub, Konfigurasi Vercel, Langkah pembuatan (pertama kali), Menjalankan migrasi produksi (manual) (+32 more)

### Community 30 - "media.controller.ts"
Cohesion: 0.21
Nodes (13): MediaController, validateId, validateList, validateUpdate, altText, createRegisterMediaBody(), listMediaQuery, MAX_ALT_TEXT_LENGTH (+5 more)

### Community 31 - "catalog.mapper.ts"
Cohesion: 0.26
Nodes (13): CardRow, CategoryDto, PriceDto, PriceRow, ServiceCardDto, ServiceDetailDto, ServiceDto, toCategoryDto() (+5 more)

### Community 32 - "media/index.ts"
Cohesion: 0.12
Nodes (25): BusinessProfileAdminDto, toBusinessProfileAdminDto(), adminSelect, BusinessProfileAdminRepository, BusinessProfileAdminRow, BusinessProfileChanges, ProfileDb, BusinessProfileAdminService (+17 more)

### Community 33 - "outlets.mapper.ts"
Cohesion: 0.16
Nodes (17): AddressParts, formatFullAddress(), base, OutletDetailDto, defaults, toOutletDetailDto(), toOutletDto(), OutletClient (+9 more)

### Community 34 - "Mailer"
Cohesion: 0.32
Nodes (6): resend, createResendMailer(), ResendMailerOptions, build(), message, SendMock

### Community 35 - "testimonials.admin.service.ts"
Cohesion: 0.15
Nodes (15): createTestimonialsAdminRepository(), Status, TestimonialAdminRow, TestimonialChanges, TestimonialData, TestimonialsAdminRepository, TestimonialsDb, testimonialSelect (+7 more)

### Community 36 - "catalog.admin.controller.ts"
Cohesion: 0.21
Nodes (15): CatalogAdminController, validateCreateCategory, validateCreatePrice, validateCreateService, validateId, validateListCategories, validateListServices, validateReorder (+7 more)

### Community 38 - "catalog.admin.service.ts"
Cohesion: 0.13
Nodes (18): MAX_RUPIAH, rupiahSchema, atLeastOneFieldRule, CreateCategoryBody, CreatePriceBody, CreateServiceBody, idParams, ListCategoriesQuery (+10 more)

### Community 39 - "ok"
Cohesion: 0.38
Nodes (16): getActor(), created(), noContent(), ok(), PageInput, paginated(), buildApp(), createAdminUsersController() (+8 more)

### Community 40 - "zod"
Cohesion: 0.05
Nodes (99): 14.3 — OpenAPI: admin endpoints (implemented 2026-10-22), zod, zod-openapi, MAX_REORDER_IDS, ReorderBody, adminUserSchema, adminUsersPaths, OWNER (+91 more)

### Community 41 - "gallery/index.ts"
Cohesion: 0.24
Nodes (10): createGalleryController(), GalleryController, validateGalleryQuery, createGalleryPublicRouter(), createGalleryRepository(), GalleryClient, GalleryRepository, GalleryRow (+2 more)

### Community 42 - "env.ts"
Cohesion: 0.15
Nodes (12): CLIENT_IP_HEADERS, databaseUrl, emailList, envSchema, isLocalHost(), LOG_LEVELS, mailFrom, optional() (+4 more)

### Community 43 - "outlets.admin.service.test.ts"
Cohesion: 0.09
Nodes (36): INDONESIA, isInsideIndonesia(), OperatingHourAdminDto, OutletAdminDetailDto, OutletAdminDto, ServiceAreaAdminDto, toOutletAdminDetailDto(), toOutletAdminDto() (+28 more)

### Community 44 - "express"
Cohesion: 0.29
Nodes (10): express, AdminRoleName, AuthContext, getAuth(), UnauthenticatedError, Authenticate, createRequireAuth(), buildApp() (+2 more)

### Community 45 - "promotions/index.ts"
Cohesion: 0.22
Nodes (13): createPromotionsController(), PromotionsController, PromotionDto, toPromotionDto(), createPromotionsPublicRouter(), createPromotionsRepository(), PromotionRow, PromotionsClient (+5 more)

### Community 46 - "catalog.repository.ts"
Cohesion: 0.17
Nodes (12): CatalogClient, CatalogRepository, CategoryRow, priceSelect, serviceCardSelect, ServiceDetailRow, ServiceFilter, ServiceRow (+4 more)

### Community 47 - "inquiries.service.test.ts"
Cohesion: 0.19
Nodes (11): buildInquiryNotification(), InquiriesClient, NewInquiry, createInquiriesService(), notify(), InquiryContext, BODY, CONTEXT (+3 more)

### Community 48 - "AppError"
Cohesion: 0.13
Nodes (18): 8. Phase 1 — scaffold and core (implemented 2026-10-21), AppError, ConflictError, PayloadTooLargeError, RateLimitedError, ValidationError, ERROR_STATUS, ErrorCode (+10 more)

### Community 49 - "catalog/index.ts"
Cohesion: 0.36
Nodes (7): CatalogController, createCatalogController(), validateServiceSlug, validateServicesQuery, createCatalogPublicRouter(), createCatalogRepository(), CatalogService

### Community 50 - "media.service.ts"
Cohesion: 0.31
Nodes (5): MediaAdminDto, toMediaAdminDto(), MediaNotConfiguredError, createMediaService(), MediaService

### Community 51 - "Jesi Laundry — Backend API Specification"
Cohesion: 0.07
Nodes (26): 12. Phase 5 — auth and admin core (implemented 2026-10-21), 0. How to work (instructions for Claude Code), 10.1 Public (`/api/v1`), CDN-cached unless noted, 10.2 Admin (`/api/v1/admin`), session required, no-store, 10.3 Internal, 10. Modules and endpoints, 12. Phases, 13. Definition of done (every phase) (+18 more)

### Community 52 - "outlets/index.ts"
Cohesion: 0.39
Nodes (6): createOutletsController(), OutletsController, validateOutletSlug, createOutletsPublicRouter(), createOutletsRepository(), OutletsService

### Community 53 - "NotFoundError"
Cohesion: 0.24
Nodes (17): Actor, NotFoundError, definedFields(), applyReorder(), findUnknownIds(), auditService, toFaqAdminDto(), createFaqsAdminService() (+9 more)

### Community 54 - "transaction.ts"
Cohesion: 0.09
Nodes (28): DbTransaction, TRANSACTION_OPTIONS, FaqAdminDto, FaqAdminRow, FaqChanges, FaqData, FaqsAdminRepository, FaqsDb (+20 more)

### Community 55 - "requireRole"
Cohesion: 0.16
Nodes (13): requireRole(), createAdminUsersAdminRouter(), createAuditAdminRouter(), AuditController, createAuditController(), validateAuditLogsQuery, createCatalogAdminRouter(), createFaqsAdminRouter() (+5 more)

### Community 56 - "inquiries.notification.ts"
Cohesion: 0.17
Nodes (11): MailMessage, jakartaTime, NotificationInput, body, input, TYPE_LABELS, CreateInquiryBody, INQUIRY_TYPES (+3 more)

### Community 57 - "RateLimiter"
Cohesion: 0.18
Nodes (13): @upstash/ratelimit, @upstash/redis, env, RateLimitOptions, logger, createRateLimiter(), RateLimiterConfig, RateLimiter (+5 more)

### Community 58 - "create-app.ts"
Cohesion: 0.08
Nodes (32): NO_STORE, noStore(), PUBLIC_CACHE_CONTROL, publicCache(), buildApp(), createAdminRouter(), createApp(), CreateAppOptions (+24 more)

### Community 59 - "faqs/index.ts"
Cohesion: 0.23
Nodes (11): createFaqsAdminRepository(), createFaqsController(), FaqsController, FaqDto, toFaqDto(), createFaqsPublicRouter(), createFaqsRepository(), FaqsClient (+3 more)

### Community 60 - "promotions.admin.service.test.ts"
Cohesion: 0.12
Nodes (20): 13.5 — Testimonials, gallery, FAQs, promotions (implemented 2026-10-22), PromotionAdminDto, promotionState(), toPromotionAdminDto(), createPromotionsAdminRepository(), PromotionAdminRow, PromotionChanges, PromotionData (+12 more)

### Community 61 - "business-profile.mapper.ts"
Cohesion: 0.20
Nodes (12): whatsappUrl(), createBusinessProfileAdminRepository(), toBusinessProfileDto(), BusinessProfileRepository, BusinessProfileRow, createBusinessProfileRepository(), ProfileClient, BusinessProfileService (+4 more)

### Community 62 - "cloudinary-storage.test.ts"
Cohesion: 0.16
Nodes (10): 13.2 — Media (implemented 2026-10-21), cloudinary, CloudinarySdk, createCloudinaryStorage(), build(), CREDENTIALS, NOW, resourceBody (+2 more)

### Community 63 - "SKILL.md"
Cohesion: 0.25
Nodes (7): Before saying "done", Defaults (a project's spec or CLAUDE.md overrides these), Never, Rules, Security, Serverless (Vercel) specifics, Structure: modular monolith

### Community 64 - "testimonials.admin.controller.ts"
Cohesion: 0.36
Nodes (8): TestimonialsAdminController, validateCreate, validateId, validateList, validateReorder, validateStatus, validateUpdate, TestimonialsAdminService

### Community 65 - "document.test.ts"
Cohesion: 0.19
Nodes (11): @seriousme/openapi-schema-validator, check, expected, OUTPUT, buildDocument(), mergePaths(), renderDocument(), METHODS (+3 more)

### Community 66 - "TransactionRunner"
Cohesion: 0.31
Nodes (14): TransactionRunner, AdminUsersServiceDeps, AuditService, AuthServiceDeps, BusinessProfileAdminServiceDeps, CatalogAdminServiceDeps, FaqsAdminServiceDeps, GalleryAdminServiceDeps (+6 more)

### Community 67 - "admin-users.schema.ts"
Cohesion: 0.31
Nodes (8): adminUserParams, CreateAdminUserBody, email, listAdminUsersQuery, resetPasswordBody, role, validCreate, UpdateAdminUserBody

### Community 68 - "inquiries.admin.schema.ts"
Cohesion: 0.22
Nodes (9): hhmmSchema, hhmmToMinutes(), isoDateTimeSchema, minutesToHHmm(), idParams, INQUIRY_STATUSES, INQUIRY_TYPES, ListInquiriesQuery (+1 more)

### Community 69 - "admin-users.controller.ts"
Cohesion: 0.46
Nodes (6): AdminUsersController, validateCreate, validateIdParam, validateList, validateResetPassword, validateUpdate

### Community 70 - "pagination.ts"
Cohesion: 0.14
Nodes (15): DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, Pagination, paginationQuery, toSkipTake(), booleanFlag, CreateFaqBody, idParams (+7 more)

### Community 71 - "business-profile.admin.schema.ts"
Cohesion: 0.26
Nodes (11): 14.2 — OpenAPI: foundation, public API, auth, health, cron (implemented 2026-10-22), emptyToNull(), isValidTimeZone(), nullableField(), multiLine(), removeControlChars(), singleLine(), createUpdateBusinessProfileBody() (+3 more)

### Community 72 - "structured-data.ts"
Cohesion: 0.23
Nodes (12): BusinessProfileDto, OutletDto, SiteBundleDto, buildStructuredData(), formatRupiah(), PriceRange, priceRangeText(), SCHEMA_DAYS (+4 more)

### Community 74 - "promotions.admin.controller.ts"
Cohesion: 0.33
Nodes (8): PromotionsAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate, warningsMeta(), PromotionsAdminService

### Community 75 - "faqs.admin.controller.ts"
Cohesion: 0.46
Nodes (6): FaqsAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate

### Community 76 - "inquiries.service.ts"
Cohesion: 0.22
Nodes (9): 5. Risks, TurnstileVerifier, BackgroundRunner, waitUntil, Mailer, InquiriesOverrides, InquiriesRepository, InquiriesService (+1 more)

### Community 77 - "slug.ts"
Cohesion: 0.36
Nodes (5): MAX_SLUG_LENGTH, slugParams, slugSchema, serviceSlugParams, servicesQuery

### Community 78 - "cloudinary-storage.ts"
Cohesion: 0.19
Nodes (9): CloudinaryCredentials, CloudinaryStorageOptions, describe(), destroyResponse, failure(), resourceResponse, statusOf(), StoredResource (+1 more)

### Community 79 - "gallery.admin.controller.ts"
Cohesion: 0.39
Nodes (7): GalleryAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate, GalleryAdminService

### Community 80 - "openapi-drift.test.ts"
Cohesion: 0.35
Nodes (8): collectRouterLayers(), LayerLike, listRoutes(), MOUNT_PROBES, normalizePath(), rootStack(), walk(), appRoutes()

### Community 81 - "inquiries/index.ts"
Cohesion: 0.48
Nodes (4): InquiriesAdminController, validateId, validateList, validateUpdate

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
Nodes (11): createMediaAdminRouter(), createMediaAdminRouter(), adminSelect, createMediaRepository(), MAX_USAGES_LISTED, MediaAdminRow, MediaDb, MediaRepository (+3 more)

### Community 87 - "phone.ts"
Cohesion: 0.73
Nodes (4): normalizeIndonesianPhone(), phoneSchema, phoneSearchFragment(), withoutTrunkZero()

### Community 89 - "url.ts"
Cohesion: 0.52
Nodes (5): AllowedHost, hostMatches(), httpsUrl(), isAllowedHttpsUrl(), URL_ALLOWLISTS

### Community 91 - "inquiries/index.ts"
Cohesion: 0.43
Nodes (6): createVercelBackgroundRunner(), createMailer(), createInquiriesRouter(), INQUIRY_RATE_LIMIT, createInquiriesController(), createInquiriesRepository()

### Community 92 - "maps-url.ts"
Cohesion: 0.48
Nodes (5): 11. Google Maps location, directionsUrl(), Point, searchUrl(), withPlaceId()

### Community 93 - "docs.test.ts"
Cohesion: 0.29
Nodes (5): ciDocs, envExample, envKeys, envSource, readme

## Knowledge Gaps
- **8 isolated node(s):** `@prisma/client`, `@types/cors`, `@types/express`, `@types/node`, `@types/supertest` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 554 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `catalog.admin.service.ts`, `testimonials/index.ts`, `auth/index.ts`, `package.json`, `turnstile.ts`, `site.service.ts`, `auth/index.ts`, `media.service.test.ts`, `pino`, `inquiries.admin.service.ts`, `client-ip.ts`, `maintenance/index.ts`, `audit/index.ts`, `health/index.ts`, `prisma.ts`, `testimonials.admin.schema.ts`, `outlets.admin.schema.ts`, `media.controller.ts`, `media/index.ts`, `outlets.mapper.ts`, `Mailer`, `testimonials.admin.service.ts`, `global-setup.ts`, `catalog.admin.service.ts`, `ok`, `zod`, `env.ts`, `outlets.admin.service.test.ts`, `express`, `promotions/index.ts`, `catalog.repository.ts`, `inquiries.service.test.ts`, `AppError`, `transaction.ts`, `inquiries.notification.ts`, `RateLimiter`, `create-app.ts`, `promotions.admin.service.test.ts`, `business-profile.mapper.ts`, `cloudinary-storage.test.ts`, `document.test.ts`, `admin-users.schema.ts`, `inquiries.admin.schema.ts`, `pagination.ts`, `business-profile.admin.schema.ts`, `structured-data.ts`, `local.ts`, `inquiries.service.ts`, `slug.ts`, `openapi-drift.test.ts`, `workflow.test.ts`, `promotions.admin.schema.ts`, `reset-levels.test.ts`, `schema.test.ts`, `phone.ts`, `url.ts`, `maps-url.ts`, `docs.test.ts`?**
  _High betweenness centrality (0.215) - this node is a cross-community bridge._
- **What connects `@prisma/client`, `@types/cors`, `@types/express` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `catalog.admin.service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07390648567119155 - nodes in this community are weakly interconnected._
- **Why does `express` connect `express` to `testimonials/index.ts`, `auth/index.ts`, `package.json`, `site.service.ts`, `auth/index.ts`, `pino`, `client-ip.ts`, `validate.ts`, `vitest`, `maintenance/index.ts`, `health/index.ts`, `outlets.admin.schema.ts`, `media.controller.ts`, `media/index.ts`, `catalog.admin.controller.ts`, `ok`, `gallery/index.ts`, `promotions/index.ts`, `AppError`, `catalog/index.ts`, `outlets/index.ts`, `requireRole`, `RateLimiter`, `create-app.ts`, `faqs/index.ts`, `testimonials.admin.controller.ts`, `admin-users.controller.ts`, `local.ts`, `promotions.admin.controller.ts`, `faqs.admin.controller.ts`, `gallery.admin.controller.ts`, `openapi-drift.test.ts`, `inquiries/index.ts`, `inquiries/index.ts`?**
  _High betweenness centrality (0.077) - this node is a cross-community bridge._
- **Should `Jesi Laundry API — Phase 0 Plan` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `zod` to `auth/index.ts`, `package.json`, `pino`, `validate.ts`, `audit/index.ts`, `prisma.ts`, `testimonials.admin.schema.ts`, `outlets.admin.schema.ts`, `media.controller.ts`, `catalog.admin.service.ts`, `env.ts`, `inquiries.notification.ts`, `admin-users.schema.ts`, `inquiries.admin.schema.ts`, `pagination.ts`, `business-profile.admin.schema.ts`, `slug.ts`, `cloudinary-storage.ts`, `promotions.admin.schema.ts`, `phone.ts`, `url.ts`?**
  _High betweenness centrality (0.061) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.09538461538461539 - nodes in this community are weakly interconnected._