# Graph Report - server  (2026-10-22)

## Corpus Check
- 325 files · ~120,293 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 24 file(s) not represented in the graph (top: .prisma 19, (none) 3, .example 1)

## Summary
- 1595 nodes · 4834 edges · 83 communities (80 shown, 3 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 95 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e677d265`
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
- audit/index.ts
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
- catalog/index.ts
- faqs.admin.service.ts
- media/index.ts
- outlets.admin.service.test.ts
- outlets.admin.controller.ts
- promotions/index.ts
- catalog.admin.service.ts
- business-profile.admin.schema.ts
- express
- create-app.ts
- structured-data.ts
- Jesi Laundry — Backend API Specification
- outlets/index.ts
- TransactionRunner
- gallery.admin.service.ts
- auth/index.ts
- media.repository.ts
- RateLimiter
- create-admin-router.ts
- reorder.ts
- promotions.admin.service.ts
- admin-users.controller.ts
- cloudinary-storage.test.ts
- Mailer
- inquiries.controller.ts
- 2. Dependencies (verified versions)
- testimonials.admin.controller.ts
- admin-users.schema.ts
- inquiries.notification.ts
- inquiries.service.ts
- promotions.admin.schema.ts
- inquiries.schema.ts
- testimonials.admin.controller.ts
- upstash-rate-limiter.test.ts
- promotions.admin.controller.ts
- faqs.admin.controller.ts
- inquiries.service.test.ts
- slug.ts
- inquiries.admin.schema.ts
- phone.ts
- MediaStorage
- media.references.ts
- zod

## God Nodes (most connected - your core abstractions)
1. `vitest` - 95 edges
2. `express` - 79 edges
3. `NotFoundError` - 47 edges
4. `ValidationError` - 42 edges
5. `ok()` - 40 edges
6. `TransactionRunner` - 37 edges
7. `DbTransaction` - 32 edges
8. `zod` - 30 edges
9. `supertest` - 30 edges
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

## Communities (83 total, 3 thin omitted)

### Community 0 - "catalog.admin.repository.ts"
Cohesion: 0.10
Nodes (27): 13.4 — Catalog: categories, services, prices (implemented 2026-10-21), CatalogAdminRepository, CatalogDb, CategoryAdminRow, CategoryChanges, CategoryData, categorySelect, createCatalogAdminRepository() (+19 more)

### Community 1 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.14
Nodes (12): 0. Phase 0 outcome, 10. Phase 3 — public read API (implemented 2026-10-21), 11. Phase 4 — inquiries (implemented 2026-10-21), 14.1 — Cleanup cron and retention (implemented 2026-10-22), 14. Phase 8 — hardening and deploy, 1. Owner decisions (approved 2026-10-21), 3. Spec deviations required by current docs, 4. Deployment topology (D4) (+4 more)

### Community 2 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.13
Nodes (15): 13.1 — `admin:reset-password` (implemented 2026-10-21), 13.3 — Business profile and outlets (implemented 2026-10-21), 13.6 — Inquiries management (implemented 2026-10-22), 13. Phase 6 — admin content and media, io, CliDeps, CliIo, CliOptions (+7 more)

### Community 3 - "cron-cleanup.test.ts"
Cohesion: 0.13
Nodes (21): digest(), requireCronSecret(), auditService, maintenanceInternalRouter, maintenanceService, createMaintenanceController(), MaintenanceController, createMaintenanceInternalRouter() (+13 more)

### Community 4 - "package.json"
Cohesion: 0.09
Nodes (26): description, name, private, type, version, cors, eslint, eslint-config-prettier (+18 more)

### Community 5 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 6 - "devDependencies"
Cohesion: 0.11
Nodes (19): devDependencies, dotenv, eslint, eslint-config-prettier, eslint-import-resolver-typescript, @eslint/js, eslint-plugin-import-x, globals (+11 more)

### Community 7 - "inquiries/index.ts"
Cohesion: 0.18
Nodes (15): pino, createDisabledTurnstileVerifier(), createTurnstileVerifier(), SiteverifyResponse, build(), logger, TURNSTILE_VERIFY_URL, TurnstileOptions (+7 more)

### Community 8 - "site.service.ts"
Cohesion: 0.17
Nodes (16): businessProfileService, catalogService, faqsService, outletsService, promotionsService, siteService, createSiteController(), SiteController (+8 more)

### Community 9 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, admin:reset-password, db:deploy, db:generate, db:migrate, db:seed, db:studio, dev:node (+7 more)

### Community 10 - "dependencies"
Cohesion: 0.13
Nodes (15): dependencies, cloudinary, cors, express, helmet, @node-rs/argon2, pino, pino-http (+7 more)

### Community 11 - "auth.controller.ts"
Cohesion: 0.12
Nodes (24): AuthUser, decode(), parseCookies(), entries(), AuthRoutesDeps, AuthController, AuthControllerDeps, createAuthController() (+16 more)

### Community 12 - "Jesi Laundry API"
Cohesion: 0.33
Nodes (5): Code rules (details in spec §4–§7), Commands, graphify, Jesi Laundry API, Working rules

### Community 13 - ".prettierrc.json"
Cohesion: 0.40
Nodes (4): printWidth, semi, singleQuote, trailingComma

### Community 14 - "audit/index.ts"
Cohesion: 0.14
Nodes (20): createAuditAdminRouter(), AuditController, createAuditController(), validateAuditLogsQuery, AuditLogDto, toAuditLogDto(), AuditAction, AuditDb (+12 more)

### Community 16 - "vitest"
Cohesion: 0.22
Nodes (3): modelFiles, NON_MODEL_FILES, SCHEMA_DIR

### Community 17 - "inquiries.admin.service.ts"
Cohesion: 0.13
Nodes (19): Actor, InquiryAdminDto, toInquiryAdminDto(), createInquiriesAdminRepository(), InquiriesAdminRepository, InquiriesDb, InquiryAdminRow, InquiryChanges (+11 more)

### Community 18 - "Database"
Cohesion: 0.29
Nodes (6): Conventions, Database, Entity relationship diagram, Relationships and delete behavior, Retention (spec §7), Working with the database

### Community 19 - "cloudinary-storage.ts"
Cohesion: 0.19
Nodes (9): CloudinaryCredentials, CloudinaryStorageOptions, describe(), destroyResponse, failure(), resourceResponse, statusOf(), StoredResource (+1 more)

### Community 20 - "media/index.ts"
Cohesion: 0.13
Nodes (21): GalleryItemAdminDto, MediaDto, MediaRow, mediaSelect, toNullableMediaDto(), TestimonialAdminDto, createTestimonialsController(), TestimonialsController (+13 more)

### Community 21 - "vitest"
Cohesion: 0.08
Nodes (85): 9. Phase 2 — database (implemented 2026-10-21), resolveAdmin(), @node-rs/argon2, supertest, vitest, createMemoryRateLimiter(), MemoryRateLimiterOptions, build() (+77 more)

### Community 22 - "pagination.ts"
Cohesion: 0.18
Nodes (11): DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, Pagination, paginationQuery, toSkipTake(), booleanFlag, CreateFaqBody, idParams (+3 more)

### Community 23 - "transaction.ts"
Cohesion: 0.12
Nodes (22): ConflictError, AdminUserDto, toAdminUserDto(), AdminUserChanges, AdminUserFilter, AdminUserRow, AdminUsersDb, adminUserSelect (+14 more)

### Community 24 - "health/index.ts"
Cohesion: 0.16
Nodes (17): createHealthController(), HealthController, createHealthPublicRouter(), createHealthRepository(), DB_PING_TIMEOUT_MS, HealthRepository, PingClient, DbStatus (+9 more)

### Community 25 - "seed-database.ts"
Cohesion: 0.16
Nodes (14): BUSINESS_PROFILE, CATEGORIES, FAQS, OPERATING_HOURS, PRIMARY_OUTLET, SeedPrice, SeedService, SERVICE_AREAS (+6 more)

### Community 26 - "actor.ts"
Cohesion: 0.17
Nodes (13): PARTS, readPart(), RequestPart, RequestSchemas, validate(), ValidatedInput, ValidationIssue, createBusinessProfileAdminController() (+5 more)

### Community 27 - "prisma.config.ts"
Cohesion: 0.30
Nodes (4): engines, node, dotenv, prisma

### Community 28 - "outlets.admin.schema.ts"
Cohesion: 0.14
Nodes (18): hhmmSchema, hhmmToMinutes(), isoDateTimeSchema, CreateOutletBody, CreateServiceAreaBody, hoursEntry, idParams, latitude (+10 more)

### Community 29 - "business-profile/index.ts"
Cohesion: 0.26
Nodes (9): whatsappUrl(), toBusinessProfileDto(), BusinessProfileRepository, BusinessProfileRow, createBusinessProfileRepository(), ProfileClient, ContactDefaults, createBusinessProfileService() (+1 more)

### Community 30 - "media.controller.ts"
Cohesion: 0.21
Nodes (13): MediaController, validateId, validateList, validateUpdate, altText, createRegisterMediaBody(), listMediaQuery, MAX_ALT_TEXT_LENGTH (+5 more)

### Community 31 - "faqs/index.ts"
Cohesion: 0.25
Nodes (10): createFaqsController(), FaqsController, FaqDto, toFaqDto(), createFaqsPublicRouter(), createFaqsRepository(), FaqsClient, FaqsRepository (+2 more)

### Community 32 - "business-profile.admin.service.ts"
Cohesion: 0.15
Nodes (17): BusinessProfileAdminDto, toBusinessProfileAdminDto(), adminSelect, BusinessProfileAdminRepository, BusinessProfileAdminRow, BusinessProfileChanges, createBusinessProfileAdminRepository(), ProfileDb (+9 more)

### Community 33 - "outlets.mapper.ts"
Cohesion: 0.18
Nodes (14): 11. Google Maps location, AddressParts, formatFullAddress(), base, directionsUrl(), Point, searchUrl(), withPlaceId() (+6 more)

### Community 34 - "media.service.ts"
Cohesion: 0.17
Nodes (14): MediaAdminDto, toMediaAdminDto(), MediaNotConfiguredError, MediaUsage, ALLOWED_FORMATS, createMediaService(), MAX_BYTES, MediaService (+6 more)

### Community 35 - "testimonials.admin.service.ts"
Cohesion: 0.14
Nodes (19): toTestimonialAdminDto(), createTestimonialsAdminRepository(), Status, TestimonialAdminRow, TestimonialChanges, TestimonialData, TestimonialsAdminRepository, TestimonialsDb (+11 more)

### Community 36 - "auth.service.ts"
Cohesion: 0.13
Nodes (16): DbTransaction, TRANSACTION_OPTIONS, AuthDb, AuthRepository, NewSession, userSelect, AuthServiceDeps, createAuthService() (+8 more)

### Community 38 - "catalog.admin.service.ts"
Cohesion: 0.10
Nodes (31): CatalogAdminController, validateCreateCategory, validateCreatePrice, validateCreateService, validateId, validateListCategories, validateListServices, validateReorder (+23 more)

### Community 39 - "ok"
Cohesion: 0.35
Nodes (17): getActor(), created(), noContent(), ok(), PageInput, paginated(), buildApp(), createAdminUsersController() (+9 more)

### Community 40 - "catalog/index.ts"
Cohesion: 0.10
Nodes (33): CatalogController, validateServiceSlug, validateServicesQuery, CardRow, CategoryDto, PriceDto, PriceRow, ServiceCardDto (+25 more)

### Community 41 - "faqs.admin.service.ts"
Cohesion: 0.14
Nodes (19): 13.5 — Testimonials, gallery, FAQs, promotions (implemented 2026-10-22), definedFields(), FaqAdminDto, toFaqAdminDto(), createFaqsAdminRepository(), FaqAdminRow, FaqChanges, FaqData (+11 more)

### Community 42 - "media/index.ts"
Cohesion: 0.13
Nodes (19): databaseUrl, emailList, env, envSchema, LOG_LEVELS, mailFrom, optional(), origin (+11 more)

### Community 43 - "outlets.admin.service.test.ts"
Cohesion: 0.09
Nodes (36): INDONESIA, isInsideIndonesia(), OperatingHourAdminDto, OutletAdminDetailDto, OutletAdminDto, ServiceAreaAdminDto, toOutletAdminDetailDto(), toOutletAdminDto() (+28 more)

### Community 44 - "outlets.admin.controller.ts"
Cohesion: 0.24
Nodes (13): OutletsAdminController, validateAreaId, validateCreate, validateCreateArea, validateHours, validateId, validateList, validateReorder (+5 more)

### Community 45 - "promotions/index.ts"
Cohesion: 0.22
Nodes (13): createPromotionsController(), PromotionsController, PromotionDto, toPromotionDto(), createPromotionsPublicRouter(), createPromotionsRepository(), PromotionRow, PromotionsClient (+5 more)

### Community 46 - "catalog.admin.service.ts"
Cohesion: 0.17
Nodes (18): ValidationError, CategoryAdminDto, PriceAdminDto, ServiceAdminDetailDto, ServiceAdminDto, toCategoryAdminDto(), toPriceAdminDto(), toServiceAdminDetailDto() (+10 more)

### Community 47 - "business-profile.admin.schema.ts"
Cohesion: 0.27
Nodes (10): emptyToNull(), isValidTimeZone(), nullableField(), AllowedHost, hostMatches(), httpsUrl(), isAllowedHttpsUrl(), URL_ALLOWLISTS (+2 more)

### Community 48 - "express"
Cohesion: 0.06
Nodes (52): Before saying "done", Defaults (a project's spec or CLAUDE.md overrides these), Never, Rules, Security, Serverless (Vercel) specifics, Structure: modular monolith, 12. Phase 5 — auth and admin core (implemented 2026-10-21) (+44 more)

### Community 49 - "create-app.ts"
Cohesion: 0.13
Nodes (22): NO_STORE, noStore(), PUBLIC_CACHE_CONTROL, publicCache(), buildApp(), createAdminRouter(), createApp(), CreateAppOptions (+14 more)

### Community 50 - "structured-data.ts"
Cohesion: 0.21
Nodes (13): BusinessProfileDto, OutletDetailDto, OutletDto, SiteBundleDto, buildStructuredData(), formatRupiah(), PriceRange, priceRangeText() (+5 more)

### Community 51 - "Jesi Laundry — Backend API Specification"
Cohesion: 0.08
Nodes (23): 0. How to work (instructions for Claude Code), 10.1 Public (`/api/v1`), CDN-cached unless noted, 10.2 Admin (`/api/v1/admin`), session required, no-store, 10.3 Internal, 10. Modules and endpoints, 12. Phases, 13. Definition of done (every phase), 14. Open decisions — TODO(owner) (+15 more)

### Community 52 - "outlets/index.ts"
Cohesion: 0.16
Nodes (17): BusinessProfileService, createOutletsAdminRouter(), createOutletsController(), OutletsController, validateOutletSlug, createOutletsPublicRouter(), createOutletsRepository(), OutletClient (+9 more)

### Community 53 - "TransactionRunner"
Cohesion: 0.33
Nodes (13): TransactionRunner, AdminUsersServiceDeps, AuditService, BusinessProfileAdminServiceDeps, CatalogAdminServiceDeps, FaqsAdminServiceDeps, GalleryAdminServiceDeps, MaintenanceServiceDeps (+5 more)

### Community 54 - "gallery.admin.service.ts"
Cohesion: 0.07
Nodes (39): GalleryAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate, toGalleryItemAdminDto(), createGalleryAdminRepository() (+31 more)

### Community 55 - "auth/index.ts"
Cohesion: 0.23
Nodes (11): createAuthProtectedRouter(), createAuthPublicRouter(), createAuthRepository(), ChangePasswordBody, LoginBody, MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, newPasswordSchema (+3 more)

### Community 56 - "media.repository.ts"
Cohesion: 0.29
Nodes (6): adminSelect, MAX_USAGES_LISTED, MediaAdminRow, MediaDb, MediaUsageType, NewMediaAsset

### Community 57 - "RateLimiter"
Cohesion: 0.21
Nodes (11): RateLimitedError, rateLimit(), RateLimitOptions, createRateLimiter(), RateLimiterConfig, RateLimiter, RateLimitResult, createRedis() (+3 more)

### Community 58 - "create-admin-router.ts"
Cohesion: 0.18
Nodes (10): adminUsersAdminRouter, auditAdminRouter, siteAdminRouter, catalogAdminRouter, faqsAdminRouter, galleryAdminRouter, inquiriesAdminRouter, outletsAdminRouter (+2 more)

### Community 59 - "reorder.ts"
Cohesion: 0.43
Nodes (5): applyReorder(), findUnknownIds(), MAX_REORDER_IDS, ReorderBody, createGalleryAdminService()

### Community 60 - "promotions.admin.service.ts"
Cohesion: 0.12
Nodes (24): PromotionAdminDto, promotionState(), toPromotionAdminDto(), createPromotionsAdminRepository(), PromotionAdminRow, PromotionChanges, PromotionData, PromotionsAdminRepository (+16 more)

### Community 61 - "admin-users.controller.ts"
Cohesion: 0.29
Nodes (9): createAdminUsersAdminRouter(), AdminUsersController, validateCreate, validateIdParam, validateList, validateResetPassword, validateUpdate, service (+1 more)

### Community 62 - "cloudinary-storage.test.ts"
Cohesion: 0.18
Nodes (9): 13.2 — Media (implemented 2026-10-21), cloudinary, CloudinarySdk, createCloudinaryStorage(), build(), CREDENTIALS, NOW, resourceBody (+1 more)

### Community 63 - "Mailer"
Cohesion: 0.19
Nodes (9): 5. Risks, resend, Mailer, MailMessage, createResendMailer(), ResendMailerOptions, build(), message (+1 more)

### Community 64 - "inquiries.controller.ts"
Cohesion: 0.27
Nodes (7): getClientIp(), createInquiriesController(), InquiriesController, InquiryCreatedDto, toInquiryCreatedDto(), InquiriesRoutesDeps, InquiriesService

### Community 65 - "2. Dependencies (verified versions)"
Cohesion: 0.50
Nodes (3): 2. Dependencies (verified versions), Dev, Runtime

### Community 66 - "testimonials.admin.controller.ts"
Cohesion: 0.25
Nodes (9): CreateTestimonialBody, fields, idParams, ListTestimonialsQuery, status, valid, TESTIMONIAL_STATUSES, UpdateTestimonialBody (+1 more)

### Community 67 - "admin-users.schema.ts"
Cohesion: 0.31
Nodes (8): adminUserParams, CreateAdminUserBody, email, listAdminUsersQuery, resetPasswordBody, role, validCreate, UpdateAdminUserBody

### Community 68 - "inquiries.notification.ts"
Cohesion: 0.23
Nodes (10): buildInquiryNotification(), jakartaTime, NotificationInput, body, input, TYPE_LABELS, CreateInquiryBody, createInquiriesService() (+2 more)

### Community 69 - "inquiries.service.ts"
Cohesion: 0.27
Nodes (6): TurnstileVerifier, BackgroundRunner, waitUntil, InquiriesOverrides, InquiriesRepository, InquiriesServiceDeps

### Community 70 - "promotions.admin.schema.ts"
Cohesion: 0.24
Nodes (9): slugSchema, CreatePromotionBody, fields, idParams, ListPromotionsQuery, PROMOTION_STATES, slug, valid (+1 more)

### Community 71 - "inquiries.schema.ts"
Cohesion: 0.31
Nodes (8): multiLine(), removeControlChars(), singleLine(), createCreateInquiryBody(), INQUIRY_TYPES, NOW, schema, valid

### Community 72 - "testimonials.admin.controller.ts"
Cohesion: 0.31
Nodes (9): TestimonialsAdminController, validateCreate, validateId, validateList, validateReorder, validateStatus, validateUpdate, createTestimonialsAdminRouter() (+1 more)

### Community 73 - "upstash-rate-limiter.test.ts"
Cohesion: 0.40
Nodes (5): @upstash/redis, constructed, constructor(), limit, slidingWindow

### Community 74 - "promotions.admin.controller.ts"
Cohesion: 0.33
Nodes (8): PromotionsAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate, warningsMeta(), createPromotionsAdminRouter()

### Community 75 - "faqs.admin.controller.ts"
Cohesion: 0.39
Nodes (7): FaqsAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate, createFaqsAdminRouter()

### Community 76 - "inquiries.service.test.ts"
Cohesion: 0.25
Nodes (7): InquiriesClient, NewInquiry, InquiryContext, BODY, CONTEXT, logger, NOW

### Community 77 - "slug.ts"
Cohesion: 0.46
Nodes (5): MAX_SLUG_LENGTH, slugify(), slugParams, uniqueSlug(), resolveSlug()

### Community 78 - "inquiries.admin.schema.ts"
Cohesion: 0.32
Nodes (5): idParams, INQUIRY_STATUSES, INQUIRY_TYPES, ListInquiriesQuery, UpdateInquiryBody

### Community 79 - "phone.ts"
Cohesion: 0.73
Nodes (4): normalizeIndonesianPhone(), phoneSchema, phoneSearchFragment(), withoutTrunkZero()

### Community 81 - "media.references.ts"
Cohesion: 0.60
Nodes (3): createAssertMediaExists(), setup(), MediaRepository

### Community 82 - "zod"
Cohesion: 0.50
Nodes (3): zod, MAX_RUPIAH, rupiahSchema

## Knowledge Gaps
- **8 isolated node(s):** `@prisma/client`, `@types/cors`, `@types/express`, `@types/node`, `@types/supertest` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 473 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `catalog.admin.repository.ts`, `Jesi Laundry API — Phase 0 Plan`, `cron-cleanup.test.ts`, `package.json`, `inquiries/index.ts`, `site.service.ts`, `auth.controller.ts`, `audit/index.ts`, `vitest`, `inquiries.admin.service.ts`, `media/index.ts`, `pagination.ts`, `transaction.ts`, `health/index.ts`, `outlets.admin.schema.ts`, `business-profile/index.ts`, `media.controller.ts`, `business-profile.admin.service.ts`, `outlets.mapper.ts`, `media.service.ts`, `testimonials.admin.service.ts`, `auth.service.ts`, `global-setup.ts`, `catalog.admin.service.ts`, `ok`, `catalog/index.ts`, `faqs.admin.service.ts`, `media/index.ts`, `outlets.admin.service.test.ts`, `promotions/index.ts`, `business-profile.admin.schema.ts`, `express`, `create-app.ts`, `structured-data.ts`, `outlets/index.ts`, `gallery.admin.service.ts`, `auth/index.ts`, `reorder.ts`, `promotions.admin.service.ts`, `cloudinary-storage.test.ts`, `Mailer`, `inquiries.controller.ts`, `testimonials.admin.controller.ts`, `admin-users.schema.ts`, `inquiries.notification.ts`, `inquiries.service.ts`, `promotions.admin.schema.ts`, `inquiries.schema.ts`, `upstash-rate-limiter.test.ts`, `inquiries.service.test.ts`, `slug.ts`, `inquiries.admin.schema.ts`, `phone.ts`, `media.references.ts`?**
  _High betweenness centrality (0.190) - this node is a cross-community bridge._
- **What connects `@prisma/client`, `@types/cors`, `@types/express` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `catalog.admin.repository.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10114942528735632 - nodes in this community are weakly interconnected._
- **Why does `express` connect `express` to `cron-cleanup.test.ts`, `package.json`, `inquiries/index.ts`, `site.service.ts`, `auth.controller.ts`, `audit/index.ts`, `media/index.ts`, `vitest`, `health/index.ts`, `actor.ts`, `media.controller.ts`, `faqs/index.ts`, `catalog.admin.service.ts`, `ok`, `catalog/index.ts`, `media/index.ts`, `outlets.admin.controller.ts`, `promotions/index.ts`, `create-app.ts`, `outlets/index.ts`, `gallery.admin.service.ts`, `auth/index.ts`, `RateLimiter`, `create-admin-router.ts`, `admin-users.controller.ts`, `inquiries.controller.ts`, `testimonials.admin.controller.ts`, `promotions.admin.controller.ts`, `faqs.admin.controller.ts`?**
  _High betweenness centrality (0.129) - this node is a cross-community bridge._
- **Should `Jesi Laundry API — Phase 0 Plan` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._
- **Why does `devDependencies` connect `devDependencies` to `package.json`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._
- **Should `Jesi Laundry API — Phase 0 Plan` be split into smaller, more focused modules?**
  _Cohesion score 0.12987012987012986 - nodes in this community are weakly interconnected._