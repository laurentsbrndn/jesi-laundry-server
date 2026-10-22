# Graph Report - server  (2026-10-22)

## Corpus Check
- 346 files · ~132,301 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 24 file(s) not represented in the graph (top: .prisma 19, (none) 3, .example 1)

## Summary
- 1689 nodes · 5236 edges · 85 communities (81 shown, 4 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 100 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `51994c6c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- catalog.admin.repository.ts
- Jesi Laundry API — Phase 0 Plan
- Jesi Laundry API — Phase 0 Plan
- cron-cleanup.test.ts
- package.json
- compilerOptions
- devDependencies
- inquiries/index.ts
- site.service.ts
- scripts
- dependencies
- auth.controller.ts
- Jesi Laundry API
- .prettierrc.json
- admin.ts
- vercel.json
- vitest
- inquiries.admin.service.ts
- Database
- cloudinary-storage.ts
- media/index.ts
- vitest
- pagination.ts
- transaction.ts
- health/index.ts
- seed-database.ts
- actor.ts
- prisma.config.ts
- outlets.admin.schema.ts
- business-profile/index.ts
- media.controller.ts
- faqs/index.ts
- business-profile.admin.service.ts
- outlets.mapper.ts
- media.service.ts
- testimonials.admin.service.ts
- auth.service.ts
- global-setup.ts
- catalog.admin.service.ts
- ok
- openapi-contract.test.ts
- faqs.admin.service.ts
- media/index.ts
- outlets.admin.service.test.ts
- express
- promotions/index.ts
- catalog.admin.service.ts
- business-profile.admin.schema.ts
- express
- create-app.ts
- structured-data.ts
- Jesi Laundry — Backend API Specification
- outlets/index.ts
- TransactionRunner
- gallery.admin.service.test.ts
- catalog.admin.controller.ts
- media.repository.ts
- auth/index.ts
- media/index.ts
- NotFoundError
- promotions.admin.service.ts
- requireRole
- cloudinary-storage.test.ts
- Mailer
- catalog.admin.service.test.ts
- openapi-drift.test.ts
- testimonials.admin.controller.ts
- admin-users.schema.ts
- inquiries.notification.ts
- background.ts
- promotions.admin.schema.ts
- inquiries.schema.ts
- testimonials.admin.controller.ts
- upstash-rate-limiter.test.ts
- promotions.admin.controller.ts
- faqs.admin.controller.ts
- inquiries.service.ts
- slug.ts
- inquiries.admin.schema.ts
- gallery.admin.controller.ts
- MediaStorage
- inquiries/index.ts
- maps-url.ts
- media.controller.ts
- engines

## God Nodes (most connected - your core abstractions)
1. `vitest` - 99 edges
2. `express` - 80 edges
3. `NotFoundError` - 47 edges
4. `zod` - 45 edges
5. `ValidationError` - 42 edges
6. `ok()` - 40 edges
7. `TransactionRunner` - 37 edges
8. `DbTransaction` - 32 edges
9. `supertest` - 31 edges
10. `paginated()` - 30 edges

## Surprising Connections (you probably didn't know these)
- `4. Deployment topology (D4)` --references--> `getClientIp()`  [INFERRED]
  docs/PLAN.md → src/core/http/client-ip.ts
- `14.1 — Cleanup cron and retention (implemented 2026-10-22)` --references--> `createApp()`  [INFERRED]
  docs/PLAN.md → src/core/http/create-app.ts
- `5. API conventions` --references--> `requestId()`  [INFERRED]
  docs/PROMPT_JESI_LAUNDRY_BACKEND.md → src/core/middleware/request-id.ts
- `12. Phases` --references--> `requireRole()`  [INFERRED]
  docs/PROMPT_JESI_LAUNDRY_BACKEND.md → src/core/middleware/require-role.ts
- `10. Phase 3 — public read API (implemented 2026-10-21)` --references--> `hashIp()`  [INFERRED]
  docs/PLAN.md → src/core/security/hash.ts

## Import Cycles
- None detected.

## Communities (85 total, 4 thin omitted)

### Community 0 - "catalog.admin.repository.ts"
Cohesion: 0.13
Nodes (13): CatalogAdminRepository, CatalogDb, CategoryChanges, CategoryData, categorySelect, createCatalogAdminRepository(), MAX_BLOCKING_SERVICES, PriceChanges (+5 more)

### Community 1 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.11
Nodes (15): 0. Phase 0 outcome, 10. Phase 3 — public read API (implemented 2026-10-21), 11. Phase 4 — inquiries (implemented 2026-10-21), 14.1 — Cleanup cron and retention (implemented 2026-10-22), 14. Phase 8 — hardening and deploy, 1. Owner decisions (approved 2026-10-21), 2. Dependencies (verified versions), 3. Spec deviations required by current docs (+7 more)

### Community 2 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.07
Nodes (31): 13.1 — `admin:reset-password` (implemented 2026-10-21), 13.3 — Business profile and outlets (implemented 2026-10-21), 13.6 — Inquiries management (implemented 2026-10-22), 13. Phase 6 — admin content and media, io, CliDeps, CliIo, CliOptions (+23 more)

### Community 3 - "cron-cleanup.test.ts"
Cohesion: 0.20
Nodes (14): runInTransaction(), maintenanceService, createMaintenanceController(), MaintenanceController, createMaintenanceInternalRouter(), createMaintenanceRepository(), CleanupResult, MaintenanceService (+6 more)

### Community 4 - "package.json"
Cohesion: 0.09
Nodes (25): description, name, private, type, version, cors, eslint, eslint-config-prettier (+17 more)

### Community 5 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 6 - "devDependencies"
Cohesion: 0.10
Nodes (21): devDependencies, dotenv, eslint, eslint-config-prettier, eslint-import-resolver-typescript, @eslint/js, eslint-plugin-import-x, globals (+13 more)

### Community 7 - "inquiries/index.ts"
Cohesion: 0.27
Nodes (8): createDisabledTurnstileVerifier(), createTurnstileVerifier(), SiteverifyResponse, build(), logger, TURNSTILE_VERIFY_URL, TurnstileOptions, defaultTurnstile()

### Community 8 - "site.service.ts"
Cohesion: 0.16
Nodes (16): CatalogService, catalogService, OutletsService, promotionsService, siteService, createSiteController(), SiteController, createSitePublicRouter() (+8 more)

### Community 9 - "scripts"
Cohesion: 0.12
Nodes (17): scripts, admin:reset-password, db:deploy, db:generate, db:migrate, db:seed, db:studio, dev:node (+9 more)

### Community 10 - "dependencies"
Cohesion: 0.13
Nodes (15): dependencies, cloudinary, cors, express, helmet, @node-rs/argon2, pino, pino-http (+7 more)

### Community 11 - "auth.controller.ts"
Cohesion: 0.10
Nodes (25): getClientIp(), decode(), parseCookies(), entries(), AuthControllerDeps, createAuthController(), requestContext(), validateChangePassword (+17 more)

### Community 12 - "Jesi Laundry API"
Cohesion: 0.33
Nodes (5): Code rules (details in spec §4–§7), Commands, graphify, Jesi Laundry API, Working rules

### Community 13 - ".prettierrc.json"
Cohesion: 0.40
Nodes (4): printWidth, semi, singleQuote, trailingComma

### Community 14 - "admin.ts"
Cohesion: 0.14
Nodes (31): 12. Phase 5 — auth and admin core (implemented 2026-10-21), 9. Phase 2 — database (implemented 2026-10-21), ARGON2_OPTIONS, getDummyPasswordHash(), hashPassword(), verifyPassword(), sessionRevoker, COOKIE_NAME (+23 more)

### Community 16 - "vitest"
Cohesion: 0.25
Nodes (3): modelFiles, NON_MODEL_FILES, SCHEMA_DIR

### Community 17 - "inquiries.admin.service.ts"
Cohesion: 0.12
Nodes (22): normalizeIndonesianPhone(), phoneSchema, phoneSearchFragment(), withoutTrunkZero(), InquiryAdminDto, toInquiryAdminDto(), createInquiriesAdminRepository(), InquiriesAdminRepository (+14 more)

### Community 18 - "Database"
Cohesion: 0.29
Nodes (6): Conventions, Database, Entity relationship diagram, Relationships and delete behavior, Retention (spec §7), Working with the database

### Community 19 - "cloudinary-storage.ts"
Cohesion: 0.22
Nodes (7): CloudinaryCredentials, CloudinaryStorageOptions, describe(), destroyResponse, failure(), resourceResponse, statusOf()

### Community 20 - "media/index.ts"
Cohesion: 0.18
Nodes (15): createTestimonialsController(), TestimonialsController, validateTestimonialsQuery, row, TestimonialDto, toTestimonialDto(), createTestimonialsPublicRouter(), createTestimonialsRepository() (+7 more)

### Community 21 - "vitest"
Cohesion: 0.14
Nodes (44): supertest, vitest, createBusinessProfile(), createCategory(), createFaq(), createGalleryItem(), createMedia(), createOperatingHours() (+36 more)

### Community 22 - "pagination.ts"
Cohesion: 0.15
Nodes (14): DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, Pagination, paginationQuery, toSkipTake(), booleanFlag, slugSchema, serviceSlugParams (+6 more)

### Community 23 - "transaction.ts"
Cohesion: 0.13
Nodes (21): AdminUserDto, toAdminUserDto(), AdminUserChanges, AdminUserFilter, AdminUserRow, AdminUsersDb, adminUserSelect, AdminUsersRepository (+13 more)

### Community 24 - "health/index.ts"
Cohesion: 0.16
Nodes (17): createHealthController(), HealthController, createHealthPublicRouter(), createHealthRepository(), DB_PING_TIMEOUT_MS, HealthRepository, PingClient, DbStatus (+9 more)

### Community 25 - "seed-database.ts"
Cohesion: 0.18
Nodes (12): BUSINESS_PROFILE, CATEGORIES, FAQS, OPERATING_HOURS, PRIMARY_OUTLET, SeedPrice, SeedService, SERVICE_AREAS (+4 more)

### Community 26 - "actor.ts"
Cohesion: 0.17
Nodes (13): PARTS, readPart(), RequestPart, RequestSchemas, validate(), ValidatedInput, ValidationIssue, createBusinessProfileAdminController() (+5 more)

### Community 28 - "outlets.admin.schema.ts"
Cohesion: 0.10
Nodes (30): MAX_RUPIAH, rupiahSchema, OutletsAdminController, validateAreaId, validateCreate, validateCreateArea, validateHours, validateId (+22 more)

### Community 29 - "business-profile/index.ts"
Cohesion: 0.25
Nodes (10): whatsappUrl(), BusinessProfileDto, toBusinessProfileDto(), BusinessProfileRepository, BusinessProfileRow, createBusinessProfileRepository(), ProfileClient, ContactDefaults (+2 more)

### Community 30 - "media.controller.ts"
Cohesion: 0.25
Nodes (9): altText, createRegisterMediaBody(), listMediaQuery, MAX_ALT_TEXT_LENGTH, MAX_PUBLIC_ID_LENGTH, mediaParams, RegisterMediaBody, register (+1 more)

### Community 31 - "faqs/index.ts"
Cohesion: 0.21
Nodes (12): createFaqsAdminRouter(), createFaqsController(), FaqsController, FaqDto, toFaqDto(), createFaqsPublicRouter(), createFaqsRepository(), FaqsClient (+4 more)

### Community 32 - "business-profile.admin.service.ts"
Cohesion: 0.13
Nodes (19): ValidationError, BusinessProfileAdminDto, toBusinessProfileAdminDto(), adminSelect, BusinessProfileAdminRepository, BusinessProfileAdminRow, BusinessProfileChanges, createBusinessProfileAdminRepository() (+11 more)

### Community 33 - "outlets.mapper.ts"
Cohesion: 0.16
Nodes (17): AddressParts, formatFullAddress(), base, BusinessProfileService, defaults, toOutletDetailDto(), toOutletDto(), OutletClient (+9 more)

### Community 34 - "media.service.ts"
Cohesion: 0.18
Nodes (14): toMediaAdminDto(), MediaNotConfiguredError, MediaRepository, ALLOWED_FORMATS, createMediaService(), MAX_BYTES, MediaService, MediaServiceDeps (+6 more)

### Community 35 - "testimonials.admin.service.ts"
Cohesion: 0.14
Nodes (16): TestimonialAdminDto, createTestimonialsAdminRepository(), Status, TestimonialAdminRow, TestimonialChanges, TestimonialData, TestimonialsAdminRepository, TestimonialsDb (+8 more)

### Community 36 - "auth.service.ts"
Cohesion: 0.14
Nodes (17): hashIp(), sha256Hex(), generateSessionToken(), hashSessionToken(), AuthDb, AuthRepository, NewSession, userSelect (+9 more)

### Community 38 - "catalog.admin.service.ts"
Cohesion: 0.15
Nodes (16): atLeastOneFieldRule, CreateCategoryBody, CreatePriceBody, CreateServiceBody, idParams, ListCategoriesQuery, ListServicesQuery, PRICE_UNITS (+8 more)

### Community 39 - "ok"
Cohesion: 0.40
Nodes (16): getActor(), created(), noContent(), ok(), paginated(), buildApp(), createAdminUsersController(), createCatalogAdminController() (+8 more)

### Community 40 - "openapi-contract.test.ts"
Cohesion: 0.05
Nodes (84): @seriousme/openapi-schema-validator, zod, zod-openapi, check, expected, OUTPUT, authPaths, authUserSchema (+76 more)

### Community 41 - "faqs.admin.service.ts"
Cohesion: 0.17
Nodes (14): 13.5 — Testimonials, gallery, FAQs, promotions (implemented 2026-10-22), createFaqsAdminRepository(), FaqAdminRow, FaqChanges, FaqData, FaqsAdminRepository, FaqsDb, faqSelect (+6 more)

### Community 42 - "media/index.ts"
Cohesion: 0.13
Nodes (15): SeedAdmin, seedDatabase(), resolveAdmin(), databaseUrl, emailList, env, envSchema, LOG_LEVELS (+7 more)

### Community 43 - "outlets.admin.service.test.ts"
Cohesion: 0.09
Nodes (36): INDONESIA, isInsideIndonesia(), OperatingHourAdminDto, OutletAdminDetailDto, OutletAdminDto, ServiceAreaAdminDto, toOutletAdminDetailDto(), toOutletAdminDto() (+28 more)

### Community 44 - "express"
Cohesion: 0.15
Nodes (14): express, PageInput, CatalogController, validateServiceSlug, validateServicesQuery, createCatalogPublicRouter(), createGalleryController(), GalleryController (+6 more)

### Community 45 - "promotions/index.ts"
Cohesion: 0.24
Nodes (11): toNullableMediaDto(), PromotionDto, toPromotionDto(), createPromotionsRepository(), PromotionRow, PromotionsClient, PromotionsRepository, createPromotionsService() (+3 more)

### Community 46 - "catalog.admin.service.ts"
Cohesion: 0.22
Nodes (14): CategoryAdminDto, PriceAdminDto, ServiceAdminDetailDto, ServiceAdminDto, toCategoryAdminDto(), toPriceAdminDto(), toServiceAdminDetailDto(), toServiceAdminDto() (+6 more)

### Community 47 - "business-profile.admin.schema.ts"
Cohesion: 0.24
Nodes (11): emptyToNull(), isValidTimeZone(), nullableField(), AllowedHost, hostMatches(), httpsUrl(), isAllowedHttpsUrl(), URL_ALLOWLISTS (+3 more)

### Community 48 - "express"
Cohesion: 0.06
Nodes (48): Before saying "done", Defaults (a project's spec or CLAUDE.md overrides these), Never, Rules, Security, Serverless (Vercel) specifics, Structure: modular monolith, 8. Phase 1 — scaffold and core (implemented 2026-10-21) (+40 more)

### Community 49 - "create-app.ts"
Cohesion: 0.18
Nodes (13): NO_STORE, noStore(), PUBLIC_CACHE_CONTROL, publicCache(), buildApp(), PUBLIC_RATE_LIMIT, catalogPublicRouter, faqsPublicRouter (+5 more)

### Community 50 - "structured-data.ts"
Cohesion: 0.20
Nodes (12): OutletDetailDto, OutletDto, SiteBundleDto, buildStructuredData(), formatRupiah(), PriceRange, priceRangeText(), SCHEMA_DAYS (+4 more)

### Community 51 - "Jesi Laundry — Backend API Specification"
Cohesion: 0.07
Nodes (26): 0. How to work (instructions for Claude Code), 10.1 Public (`/api/v1`), CDN-cached unless noted, 10.2 Admin (`/api/v1/admin`), session required, no-store, 10.3 Internal, 10. Modules and endpoints, 11. Google Maps location, 12. Phases, 13. Definition of done (every phase) (+18 more)

### Community 52 - "outlets/index.ts"
Cohesion: 0.31
Nodes (7): businessProfileService, outletsService, createOutletsController(), OutletsController, validateOutletSlug, createOutletsPublicRouter(), createOutletsRepository()

### Community 53 - "TransactionRunner"
Cohesion: 0.18
Nodes (20): DbTransaction, TransactionRunner, AdminUsersServiceDeps, AuditService, AuthServiceDeps, BusinessProfileAdminServiceDeps, CatalogAdminServiceDeps, FaqsAdminServiceDeps (+12 more)

### Community 54 - "gallery.admin.service.test.ts"
Cohesion: 0.16
Nodes (14): GalleryItemAdminDto, createGalleryAdminRepository(), GalleryAdminRepository, GalleryDb, GalleryItemAdminRow, GalleryItemChanges, GalleryItemData, itemSelect (+6 more)

### Community 55 - "catalog.admin.controller.ts"
Cohesion: 0.23
Nodes (14): CatalogAdminController, validateCreateCategory, validateCreatePrice, validateCreateService, validateId, validateListCategories, validateListServices, validateReorder (+6 more)

### Community 56 - "media.repository.ts"
Cohesion: 0.17
Nodes (11): createMediaAdminRouter(), MediaAdminDto, createMediaAdminRouter(), adminSelect, createMediaRepository(), MAX_USAGES_LISTED, MediaAdminRow, MediaDb (+3 more)

### Community 57 - "auth/index.ts"
Cohesion: 0.09
Nodes (40): pino, createAdminRouter(), createApp(), CreateAppOptions, isAdminPath(), appWith(), createPublicRouter(), notFound() (+32 more)

### Community 58 - "media/index.ts"
Cohesion: 0.12
Nodes (26): adapter, prisma, TRANSACTION_OPTIONS, adminUsersAdminRouter, service, auditAdminRouter, auditService, siteAdminRouter (+18 more)

### Community 59 - "NotFoundError"
Cohesion: 0.22
Nodes (17): Actor, NotFoundError, definedFields(), applyReorder(), findUnknownIds(), FaqAdminDto, toFaqAdminDto(), createFaqsAdminService() (+9 more)

### Community 60 - "promotions.admin.service.ts"
Cohesion: 0.12
Nodes (19): PromotionAdminDto, promotionState(), toPromotionAdminDto(), createPromotionsAdminRepository(), PromotionAdminRow, PromotionChanges, PromotionData, PromotionsAdminRepository (+11 more)

### Community 61 - "requireRole"
Cohesion: 0.12
Nodes (20): ForbiddenError, requireRole(), createAdminUsersAdminRouter(), AdminUsersController, validateCreate, validateIdParam, validateList, validateResetPassword (+12 more)

### Community 62 - "cloudinary-storage.test.ts"
Cohesion: 0.18
Nodes (10): 13.2 — Media (implemented 2026-10-21), cloudinary, CloudinarySdk, createCloudinaryStorage(), build(), CREDENTIALS, NOW, resourceBody (+2 more)

### Community 63 - "Mailer"
Cohesion: 0.20
Nodes (10): 5. Risks, resend, createMailer(), Mailer, MailMessage, createResendMailer(), ResendMailerOptions, build() (+2 more)

### Community 64 - "catalog.admin.service.test.ts"
Cohesion: 0.26
Nodes (13): 13.4 — Catalog: categories, services, prices (implemented 2026-10-21), CategoryAdminRow, PriceAdminRow, ServiceAdminRow, ACTOR, category(), NOW, Options (+5 more)

### Community 65 - "openapi-drift.test.ts"
Cohesion: 0.30
Nodes (9): collectRouterLayers(), LayerLike, listRoutes(), MOUNT_PROBES, normalizePath(), rootStack(), walk(), ADMIN_ROUTES_NOT_YET_DOCUMENTED (+1 more)

### Community 66 - "testimonials.admin.controller.ts"
Cohesion: 0.25
Nodes (9): CreateTestimonialBody, fields, idParams, ListTestimonialsQuery, status, valid, TESTIMONIAL_STATUSES, UpdateTestimonialBody (+1 more)

### Community 67 - "admin-users.schema.ts"
Cohesion: 0.31
Nodes (8): adminUserParams, CreateAdminUserBody, email, listAdminUsersQuery, resetPasswordBody, role, validCreate, UpdateAdminUserBody

### Community 68 - "inquiries.notification.ts"
Cohesion: 0.23
Nodes (10): buildInquiryNotification(), jakartaTime, NotificationInput, body, input, TYPE_LABELS, CreateInquiryBody, createInquiriesService() (+2 more)

### Community 69 - "background.ts"
Cohesion: 0.40
Nodes (3): @vercel/functions, createVercelBackgroundRunner(), waitUntil

### Community 70 - "promotions.admin.schema.ts"
Cohesion: 0.27
Nodes (8): CreatePromotionBody, fields, idParams, ListPromotionsQuery, PROMOTION_STATES, slug, valid, UpdatePromotionBody

### Community 71 - "inquiries.schema.ts"
Cohesion: 0.20
Nodes (13): 14.2 — OpenAPI: foundation, public API, auth, health, cron (implemented 2026-10-22), multiLine(), removeControlChars(), singleLine(), CreateFaqBody, idParams, ListFaqsQuery, UpdateFaqBody (+5 more)

### Community 72 - "testimonials.admin.controller.ts"
Cohesion: 0.36
Nodes (8): TestimonialsAdminController, validateCreate, validateId, validateList, validateReorder, validateStatus, validateUpdate, TestimonialsAdminService

### Community 73 - "upstash-rate-limiter.test.ts"
Cohesion: 0.40
Nodes (5): @upstash/redis, constructed, constructor(), limit, slidingWindow

### Community 74 - "promotions.admin.controller.ts"
Cohesion: 0.33
Nodes (8): PromotionsAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate, warningsMeta(), PromotionsAdminService

### Community 75 - "faqs.admin.controller.ts"
Cohesion: 0.23
Nodes (9): MAX_REORDER_IDS, ReorderBody, FaqsAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate (+1 more)

### Community 76 - "inquiries.service.ts"
Cohesion: 0.18
Nodes (13): TurnstileVerifier, BackgroundRunner, InquiriesOverrides, createInquiriesRepository(), InquiriesClient, InquiriesRepository, NewInquiry, InquiriesServiceDeps (+5 more)

### Community 77 - "slug.ts"
Cohesion: 0.27
Nodes (9): MAX_SLUG_LENGTH, slugify(), slugParams, uniqueSlug(), createCatalogAdminService(), assertSlugable(), requireCategoryForBody(), resolveSlug() (+1 more)

### Community 78 - "inquiries.admin.schema.ts"
Cohesion: 0.22
Nodes (9): hhmmSchema, hhmmToMinutes(), isoDateTimeSchema, minutesToHHmm(), idParams, INQUIRY_STATUSES, INQUIRY_TYPES, ListInquiriesQuery (+1 more)

### Community 79 - "gallery.admin.controller.ts"
Cohesion: 0.39
Nodes (7): GalleryAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate, GalleryAdminService

### Community 80 - "MediaStorage"
Cohesion: 0.22
Nodes (6): MediaStorage, StoredResource, UploadSignature, MediaOverrides, FAKE_FOLDER, FAKE_SECRET

### Community 81 - "inquiries/index.ts"
Cohesion: 0.39
Nodes (6): INQUIRY_RATE_LIMIT, InquiriesAdminController, validateId, validateList, validateUpdate, createInquiriesAdminRouter()

### Community 82 - "maps-url.ts"
Cohesion: 0.60
Nodes (4): directionsUrl(), Point, searchUrl(), withPlaceId()

### Community 83 - "media.controller.ts"
Cohesion: 0.60
Nodes (4): MediaController, validateId, validateList, validateUpdate

## Knowledge Gaps
- **8 isolated node(s):** `@prisma/client`, `@types/cors`, `@types/express`, `@types/node`, `@types/supertest` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 488 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `Jesi Laundry API — Phase 0 Plan`, `cron-cleanup.test.ts`, `package.json`, `inquiries/index.ts`, `site.service.ts`, `auth.controller.ts`, `admin.ts`, `vitest`, `inquiries.admin.service.ts`, `media/index.ts`, `pagination.ts`, `transaction.ts`, `health/index.ts`, `outlets.admin.schema.ts`, `business-profile/index.ts`, `media.controller.ts`, `business-profile.admin.service.ts`, `outlets.mapper.ts`, `media.service.ts`, `testimonials.admin.service.ts`, `auth.service.ts`, `global-setup.ts`, `catalog.admin.service.ts`, `ok`, `openapi-contract.test.ts`, `faqs.admin.service.ts`, `media/index.ts`, `outlets.admin.service.test.ts`, `promotions/index.ts`, `business-profile.admin.schema.ts`, `express`, `create-app.ts`, `structured-data.ts`, `TransactionRunner`, `gallery.admin.service.test.ts`, `auth/index.ts`, `promotions.admin.service.ts`, `cloudinary-storage.test.ts`, `Mailer`, `catalog.admin.service.test.ts`, `openapi-drift.test.ts`, `testimonials.admin.controller.ts`, `admin-users.schema.ts`, `inquiries.notification.ts`, `background.ts`, `promotions.admin.schema.ts`, `inquiries.schema.ts`, `upstash-rate-limiter.test.ts`, `faqs.admin.controller.ts`, `inquiries.service.ts`, `slug.ts`, `inquiries.admin.schema.ts`, `MediaStorage`, `maps-url.ts`?**
  _High betweenness centrality (0.203) - this node is a cross-community bridge._
- **What connects `@prisma/client`, `@types/cors`, `@types/express` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `catalog.admin.repository.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `express` connect `express` to `cron-cleanup.test.ts`, `package.json`, `site.service.ts`, `auth.controller.ts`, `admin.ts`, `media/index.ts`, `vitest`, `health/index.ts`, `actor.ts`, `outlets.admin.schema.ts`, `faqs/index.ts`, `ok`, `express`, `create-app.ts`, `outlets/index.ts`, `catalog.admin.controller.ts`, `auth/index.ts`, `media/index.ts`, `NotFoundError`, `requireRole`, `openapi-drift.test.ts`, `testimonials.admin.controller.ts`, `promotions.admin.controller.ts`, `faqs.admin.controller.ts`, `gallery.admin.controller.ts`, `inquiries/index.ts`, `media.controller.ts`?**
  _High betweenness centrality (0.110) - this node is a cross-community bridge._
- **Should `Jesi Laundry API — Phase 0 Plan` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `openapi-contract.test.ts` to `Jesi Laundry API — Phase 0 Plan`, `package.json`, `auth.controller.ts`, `inquiries.admin.service.ts`, `cloudinary-storage.ts`, `pagination.ts`, `actor.ts`, `outlets.admin.schema.ts`, `media.controller.ts`, `catalog.admin.service.ts`, `media/index.ts`, `business-profile.admin.schema.ts`, `express`, `NotFoundError`, `testimonials.admin.controller.ts`, `admin-users.schema.ts`, `promotions.admin.schema.ts`, `inquiries.schema.ts`, `slug.ts`, `inquiries.admin.schema.ts`?**
  _High betweenness centrality (0.046) - this node is a cross-community bridge._
- **Should `Jesi Laundry API — Phase 0 Plan` be split into smaller, more focused modules?**
  _Cohesion score 0.06866002214839424 - nodes in this community are weakly interconnected._