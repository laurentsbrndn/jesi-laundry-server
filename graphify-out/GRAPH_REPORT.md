# Graph Report - server  (2026-10-22)

## Corpus Check
- 307 files · ~111,445 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 24 file(s) not represented in the graph (top: .prisma 19, (none) 3, .example 1)

## Summary
- 1510 nodes · 4529 edges · 76 communities (72 shown, 4 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 88 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `67fd9928`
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
- inquiries/index.ts
- outlets/index.ts
- scripts
- dependencies
- auth.controller.ts
- Jesi Laundry API
- .prettierrc.json
- audit/index.ts
- vercel.json
- vitest
- zod
- Database
- cloudinary-storage.ts
- media/index.ts
- vitest
- promotions.admin.schema.ts
- transaction.ts
- health/index.ts
- requireRole
- rate-limiter.ts
- prisma.config.ts
- outlets.admin.schema.ts
- business-profile/index.ts
- gallery/index.ts
- faqs/index.ts
- business-profile.admin.service.ts
- outlets.mapper.ts
- media.service.ts
- NotFoundError
- auth.service.ts
- global-setup.ts
- catalog.admin.service.ts
- ok
- catalog/index.ts
- faqs.admin.service.ts
- media/index.ts
- outlets.admin.service.test.ts
- engines
- promotions/index.ts
- catalog.admin.service.ts
- errorHandler
- AppError
- create-app.ts
- RateLimiter
- media.schema.ts
- express
- env.ts
- gallery.admin.service.test.ts
- auth/index.ts
- inquiries.schema.ts
- create-public-router.ts
- validate.ts
- gallery.admin.controller.ts
- promotions.admin.repository.ts
- admin-users.controller.ts
- promotions.admin.service.test.ts
- pagination.ts
- faqs.admin.controller.ts
- promotions.admin.controller.ts
- testimonials.admin.controller.ts
- admin-users.schema.ts
- auth.cookie.ts
- testimonials.admin.schema.ts
- audit.controller.ts
- SKILL.md
- testimonials.controller.ts
- upstash-rate-limiter.test.ts
- time.ts
- phone.ts

## God Nodes (most connected - your core abstractions)
1. `vitest` - 89 edges
2. `express` - 73 edges
3. `NotFoundError` - 44 edges
4. `ValidationError` - 42 edges
5. `ok()` - 36 edges
6. `TransactionRunner` - 31 edges
7. `zod` - 29 edges
8. `supertest` - 28 edges
9. `DbTransaction` - 28 edges
10. `paginated()` - 28 edges

## Surprising Connections (you probably didn't know these)
- `Rules` --references--> `AppError`  [INFERRED]
  .claude/skills/express-modular-backend/SKILL.md → src/core/errors/app-error.ts
- `4. Deployment topology (D4)` --references--> `getClientIp()`  [INFERRED]
  docs/PLAN.md → src/core/http/client-ip.ts
- `5. Risks` --references--> `Mailer`  [INFERRED]
  docs/PLAN.md → src/core/mail/mailer.ts
- `5. API conventions` --references--> `requestId()`  [INFERRED]
  docs/PROMPT_JESI_LAUNDRY_BACKEND.md → src/core/middleware/request-id.ts
- `12. Phases` --references--> `requireRole()`  [INFERRED]
  docs/PROMPT_JESI_LAUNDRY_BACKEND.md → src/core/middleware/require-role.ts

## Import Cycles
- None detected.

## Communities (76 total, 4 thin omitted)

### Community 0 - "catalog.admin.repository.ts"
Cohesion: 0.09
Nodes (31): 13.4 — Catalog: categories, services, prices (implemented 2026-10-21), CategoryAdminDto, PriceAdminDto, ServiceAdminDetailDto, ServiceAdminDto, CatalogAdminRepository, CatalogDb, CategoryAdminRow (+23 more)

### Community 1 - "Jesi Laundry — Backend API Specification"
Cohesion: 0.05
Nodes (38): 0. Phase 0 outcome, 10. Phase 3 — public read API (implemented 2026-10-21), 12. Phase 5 — auth and admin core (implemented 2026-10-21), 1. Owner decisions (approved 2026-10-21), 2. Dependencies (verified versions), 3. Spec deviations required by current docs, 4. Deployment topology (D4), 5. Risks (+30 more)

### Community 2 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.16
Nodes (12): 13.1 — `admin:reset-password` (implemented 2026-10-21), io, CliDeps, CliIo, CliOptions, describeDatabase(), emailSchema, parseArgs() (+4 more)

### Community 3 - "seed-database.ts"
Cohesion: 0.18
Nodes (12): BUSINESS_PROFILE, CATEGORIES, FAQS, OPERATING_HOURS, PRIMARY_OUTLET, SeedPrice, SeedService, SERVICE_AREAS (+4 more)

### Community 4 - "package.json"
Cohesion: 0.08
Nodes (27): description, name, private, type, version, cors, eslint, eslint-config-prettier (+19 more)

### Community 5 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 6 - "devDependencies"
Cohesion: 0.11
Nodes (19): devDependencies, dotenv, eslint, eslint-config-prettier, eslint-import-resolver-typescript, @eslint/js, eslint-plugin-import-x, globals (+11 more)

### Community 7 - "inquiries/index.ts"
Cohesion: 0.06
Nodes (49): 11. Phase 4 — inquiries (implemented 2026-10-21), createDisabledTurnstileVerifier(), createTurnstileVerifier(), SiteverifyResponse, build(), logger, TURNSTILE_VERIFY_URL, TurnstileOptions (+41 more)

### Community 8 - "outlets/index.ts"
Cohesion: 0.11
Nodes (31): adapter, prisma, runInTransaction(), BusinessProfileDto, businessProfileService, catalogService, faqsService, assertMediaExists (+23 more)

### Community 9 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, admin:reset-password, db:deploy, db:generate, db:migrate, db:seed, db:studio, dev:node (+7 more)

### Community 10 - "dependencies"
Cohesion: 0.13
Nodes (15): dependencies, cloudinary, cors, express, helmet, @node-rs/argon2, pino, pino-http (+7 more)

### Community 11 - "auth.controller.ts"
Cohesion: 0.19
Nodes (12): getClientIp(), decode(), parseCookies(), entries(), AuthRoutesDeps, createAuthPublicRouter(), AuthController, AuthControllerDeps (+4 more)

### Community 12 - "Jesi Laundry API"
Cohesion: 0.33
Nodes (5): Code rules (details in spec §4–§7), Commands, graphify, Jesi Laundry API, Working rules

### Community 13 - ".prettierrc.json"
Cohesion: 0.40
Nodes (4): printWidth, semi, singleQuote, trailingComma

### Community 14 - "audit/index.ts"
Cohesion: 0.18
Nodes (15): AuditLogDto, toAuditLogDto(), AuditAction, AuditDb, AuditFilter, AuditLogRow, AuditMetadata, AuditRepository (+7 more)

### Community 16 - "vitest"
Cohesion: 0.22
Nodes (3): modelFiles, NON_MODEL_FILES, SCHEMA_DIR

### Community 17 - "zod"
Cohesion: 0.24
Nodes (12): zod, emptyToNull(), isValidTimeZone(), nullableField(), AllowedHost, hostMatches(), httpsUrl(), isAllowedHttpsUrl() (+4 more)

### Community 18 - "Database"
Cohesion: 0.29
Nodes (6): Conventions, Database, Entity relationship diagram, Relationships and delete behavior, Retention (spec §7), Working with the database

### Community 19 - "cloudinary-storage.ts"
Cohesion: 0.09
Nodes (21): 13.2 — Media (implemented 2026-10-21), cloudinary, CloudinaryCredentials, CloudinarySdk, CloudinaryStorageOptions, createCloudinaryStorage(), describe(), destroyResponse (+13 more)

### Community 20 - "media/index.ts"
Cohesion: 0.24
Nodes (11): row, TestimonialDto, toTestimonialDto(), createTestimonialsRepository(), TestimonialFilter, TestimonialRow, TestimonialsClient, testimonialSelect (+3 more)

### Community 21 - "vitest"
Cohesion: 0.08
Nodes (82): 9. Phase 2 — database (implemented 2026-10-21), SeedAdmin, seedDatabase(), resolveAdmin(), supertest, vitest, logger, hashIp() (+74 more)

### Community 22 - "promotions.admin.schema.ts"
Cohesion: 0.20
Nodes (11): booleanFlag, MAX_SLUG_LENGTH, slugParams, slugSchema, CreatePromotionBody, fields, ListPromotionsQuery, PROMOTION_STATES (+3 more)

### Community 23 - "transaction.ts"
Cohesion: 0.10
Nodes (26): DbTransaction, TRANSACTION_OPTIONS, AdminUserDto, toAdminUserDto(), AdminUserChanges, AdminUserFilter, AdminUserRow, AdminUsersDb (+18 more)

### Community 24 - "health/index.ts"
Cohesion: 0.16
Nodes (17): createHealthController(), HealthController, createHealthPublicRouter(), createHealthRepository(), DB_PING_TIMEOUT_MS, HealthRepository, PingClient, DbStatus (+9 more)

### Community 25 - "requireRole"
Cohesion: 0.12
Nodes (20): AdminRoleName, AuthContext, AuthUser, getAuth(), ForbiddenError, UnauthenticatedError, Authenticate, createRequireAuth() (+12 more)

### Community 26 - "rate-limiter.ts"
Cohesion: 0.26
Nodes (9): createRateLimiter(), RateLimiterConfig, createMemoryRateLimiter(), MemoryRateLimiterOptions, build(), RateLimitResult, createRedis(), createUpstashRateLimiter() (+1 more)

### Community 28 - "outlets.admin.schema.ts"
Cohesion: 0.10
Nodes (31): MAX_RUPIAH, rupiahSchema, OutletsAdminController, validateAreaId, validateCreate, validateCreateArea, validateHours, validateId (+23 more)

### Community 29 - "business-profile/index.ts"
Cohesion: 0.23
Nodes (9): whatsappUrl(), toBusinessProfileDto(), BusinessProfileRepository, BusinessProfileRow, createBusinessProfileRepository(), ProfileClient, ContactDefaults, createBusinessProfileService() (+1 more)

### Community 30 - "gallery/index.ts"
Cohesion: 0.17
Nodes (15): createGalleryAdminRouter(), createGalleryController(), GalleryController, validateGalleryQuery, GalleryItemDto, toGalleryItemDto(), createGalleryPublicRouter(), createGalleryRepository() (+7 more)

### Community 31 - "faqs/index.ts"
Cohesion: 0.23
Nodes (11): createFaqsController(), FaqsController, FaqDto, toFaqDto(), createFaqsPublicRouter(), createFaqsRepository(), FaqsClient, FaqsRepository (+3 more)

### Community 32 - "business-profile.admin.service.ts"
Cohesion: 0.17
Nodes (15): BusinessProfileAdminDto, toBusinessProfileAdminDto(), adminSelect, BusinessProfileAdminRepository, BusinessProfileAdminRow, BusinessProfileChanges, createBusinessProfileAdminRepository(), ProfileDb (+7 more)

### Community 33 - "outlets.mapper.ts"
Cohesion: 0.12
Nodes (23): 11. Google Maps location, AddressParts, formatFullAddress(), base, directionsUrl(), Point, searchUrl(), withPlaceId() (+15 more)

### Community 34 - "media.service.ts"
Cohesion: 0.11
Nodes (25): ValidationError, requireCategoryForBody(), unknownIds(), MediaAdminDto, toMediaAdminDto(), MediaNotConfiguredError, createAssertMediaExists(), setup() (+17 more)

### Community 35 - "NotFoundError"
Cohesion: 0.20
Nodes (12): NotFoundError, requireOutletId(), TestimonialsAdminRepository, createTestimonialsAdminService(), assertServiceExists(), ACTOR, input, NOW (+4 more)

### Community 36 - "auth.service.ts"
Cohesion: 0.14
Nodes (23): TransactionRunner, AdminUsersServiceDeps, AuditService, AuthRepository, AuthServiceDeps, createAuthService(), INVALID_CREDENTIALS_MESSAGE, PasswordHasher (+15 more)

### Community 38 - "catalog.admin.service.ts"
Cohesion: 0.10
Nodes (32): CatalogAdminController, validateCreateCategory, validateCreatePrice, validateCreateService, validateId, validateListCategories, validateListServices, validateReorder (+24 more)

### Community 39 - "ok"
Cohesion: 0.32
Nodes (18): getActor(), created(), noContent(), ok(), PageInput, paginated(), buildApp(), createAdminUsersController() (+10 more)

### Community 40 - "catalog/index.ts"
Cohesion: 0.10
Nodes (33): CatalogController, validateServiceSlug, validateServicesQuery, CardRow, CategoryDto, PriceDto, PriceRow, ServiceCardDto (+25 more)

### Community 41 - "faqs.admin.service.ts"
Cohesion: 0.17
Nodes (16): FaqAdminDto, toFaqAdminDto(), createFaqsAdminRepository(), FaqAdminRow, FaqChanges, FaqData, FaqsAdminRepository, FaqsDb (+8 more)

### Community 42 - "media/index.ts"
Cohesion: 0.16
Nodes (16): createMediaAdminRouter(), createMediaAdminRouter(), MediaRow, mediaSelect, toMediaDto(), toNullableMediaDto(), createMediaRepository(), TestimonialAdminDto (+8 more)

### Community 43 - "outlets.admin.service.test.ts"
Cohesion: 0.09
Nodes (35): INDONESIA, isInsideIndonesia(), OperatingHourAdminDto, OutletAdminDetailDto, OutletAdminDto, ServiceAreaAdminDto, toOutletAdminDetailDto(), toOutletAdminDto() (+27 more)

### Community 45 - "promotions/index.ts"
Cohesion: 0.22
Nodes (13): createPromotionsController(), PromotionsController, PromotionDto, toPromotionDto(), createPromotionsPublicRouter(), createPromotionsRepository(), PromotionRow, PromotionsClient (+5 more)

### Community 46 - "catalog.admin.service.ts"
Cohesion: 0.15
Nodes (26): Actor, ConflictError, definedFields(), applyReorder(), findUnknownIds(), slugify(), uniqueSlug(), auditService (+18 more)

### Community 47 - "errorHandler"
Cohesion: 0.25
Nodes (11): pino-http, errorHandler(), buildApp(), httpLogger, createOriginCheck(), ALLOWED, buildApp(), REQUEST_ID_HEADER (+3 more)

### Community 48 - "AppError"
Cohesion: 0.18
Nodes (11): 8. Phase 1 — scaffold and core (implemented 2026-10-21), AppError, PayloadTooLargeError, ERROR_STATUS, ErrorCode, isPrismaKnownError(), mapPrismaError(), PrismaKnownError (+3 more)

### Community 49 - "create-app.ts"
Cohesion: 0.18
Nodes (15): env, createAdminRouter(), createApp(), CreateAppOptions, isAdminPath(), appWith(), createPublicRouter(), notFound() (+7 more)

### Community 50 - "RateLimiter"
Cohesion: 0.21
Nodes (13): pino, RateLimitedError, rateLimit(), RateLimitOptions, buildApp(), logger, RateLimiter, createAuthProtectedRouter() (+5 more)

### Community 51 - "media.schema.ts"
Cohesion: 0.25
Nodes (9): altText, createRegisterMediaBody(), listMediaQuery, MAX_ALT_TEXT_LENGTH, MAX_PUBLIC_ID_LENGTH, mediaParams, RegisterMediaBody, register (+1 more)

### Community 52 - "express"
Cohesion: 0.18
Nodes (10): express, STATE_CHANGING, createOutletsController(), OutletsController, validateOutletSlug, createOutletsPublicRouter(), createSiteController(), SiteController (+2 more)

### Community 53 - "env.ts"
Cohesion: 0.18
Nodes (9): databaseUrl, emailList, envSchema, LOG_LEVELS, mailFrom, optional(), origin, parseEnv() (+1 more)

### Community 54 - "gallery.admin.service.test.ts"
Cohesion: 0.16
Nodes (14): GalleryItemAdminDto, createGalleryAdminRepository(), GalleryAdminRepository, GalleryDb, GalleryItemAdminRow, GalleryItemChanges, GalleryItemData, itemSelect (+6 more)

### Community 55 - "auth/index.ts"
Cohesion: 0.24
Nodes (9): cookieSettingsFromEnv(), ChangePasswordBody, LoginBody, MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, newPasswordSchema, LOGIN_RATE_LIMIT, PASSWORD_RATE_LIMIT (+1 more)

### Community 56 - "inquiries.schema.ts"
Cohesion: 0.23
Nodes (11): multiLine(), removeControlChars(), singleLine(), CreateFaqBody, ListFaqsQuery, UpdateFaqBody, createCreateInquiryBody(), INQUIRY_TYPES (+3 more)

### Community 57 - "create-public-router.ts"
Cohesion: 0.20
Nodes (12): NO_STORE, noStore(), PUBLIC_CACHE_CONTROL, publicCache(), buildApp(), PUBLIC_RATE_LIMIT, catalogPublicRouter, faqsPublicRouter (+4 more)

### Community 58 - "validate.ts"
Cohesion: 0.19
Nodes (12): PARTS, readPart(), RequestPart, RequestSchemas, validate(), ValidatedInput, ValidationIssue, MediaController (+4 more)

### Community 59 - "gallery.admin.controller.ts"
Cohesion: 0.19
Nodes (11): MAX_REORDER_IDS, ReorderBody, GalleryAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate (+3 more)

### Community 60 - "promotions.admin.repository.ts"
Cohesion: 0.19
Nodes (11): PromotionAdminDto, promotionState(), toPromotionAdminDto(), createPromotionsAdminRepository(), PromotionAdminRow, PromotionChanges, PromotionData, PromotionsDb (+3 more)

### Community 61 - "admin-users.controller.ts"
Cohesion: 0.26
Nodes (10): createAdminUsersAdminRouter(), AdminUsersController, validateCreate, validateIdParam, validateList, validateResetPassword, validateUpdate, AdminUsersService (+2 more)

### Community 62 - "promotions.admin.service.test.ts"
Cohesion: 0.21
Nodes (11): 13.3 — Business profile and outlets (implemented 2026-10-21), 13.5 — Testimonials, gallery, FAQs, promotions (implemented 2026-10-22), 13. Phase 6 — admin content and media, PromotionsAdminRepository, ACTOR, input, NOW, promotion() (+3 more)

### Community 63 - "pagination.ts"
Cohesion: 0.26
Nodes (7): DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, Pagination, paginationQuery, toSkipTake(), CreateGalleryItemBody, UpdateGalleryItemBody

### Community 64 - "faqs.admin.controller.ts"
Cohesion: 0.29
Nodes (9): FaqsAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate, createFaqsAdminRouter(), idParams (+1 more)

### Community 65 - "promotions.admin.controller.ts"
Cohesion: 0.29
Nodes (9): PromotionsAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate, warningsMeta(), idParams (+1 more)

### Community 66 - "testimonials.admin.controller.ts"
Cohesion: 0.31
Nodes (9): TestimonialsAdminController, validateCreate, validateId, validateList, validateReorder, validateStatus, validateUpdate, idParams (+1 more)

### Community 67 - "admin-users.schema.ts"
Cohesion: 0.31
Nodes (8): adminUserParams, CreateAdminUserBody, email, listAdminUsersQuery, resetPasswordBody, role, validCreate, UpdateAdminUserBody

### Community 68 - "auth.cookie.ts"
Cohesion: 0.36
Nodes (8): ADMIN_COOKIE_PATH, baseOptions(), clearSessionCookie(), SessionCookieSettings, setSessionCookie(), cookieHeader(), lax, NOW

### Community 69 - "testimonials.admin.schema.ts"
Cohesion: 0.29
Nodes (8): CreateTestimonialBody, fields, ListTestimonialsQuery, status, valid, TESTIMONIAL_STATUSES, UpdateTestimonialBody, updateTestimonialStatusBody

### Community 70 - "audit.controller.ts"
Cohesion: 0.31
Nodes (6): createAuditAdminRouter(), AuditController, createAuditController(), validateAuditLogsQuery, auditLogsQuery, isoDate

### Community 71 - "SKILL.md"
Cohesion: 0.25
Nodes (7): Before saying "done", Defaults (a project's spec or CLAUDE.md overrides these), Never, Rules, Security, Serverless (Vercel) specifics, Structure: modular monolith

### Community 72 - "testimonials.controller.ts"
Cohesion: 0.38
Nodes (5): createTestimonialsController(), TestimonialsController, validateTestimonialsQuery, createTestimonialsPublicRouter(), testimonialsQuery

### Community 73 - "upstash-rate-limiter.test.ts"
Cohesion: 0.40
Nodes (5): @upstash/redis, constructed, constructor(), limit, slidingWindow

### Community 74 - "time.ts"
Cohesion: 0.60
Nodes (4): hhmmSchema, hhmmToMinutes(), isoDateTimeSchema, minutesToHHmm()

### Community 75 - "phone.ts"
Cohesion: 0.80
Nodes (3): normalizeIndonesianPhone(), phoneSchema, withoutTrunkZero()

## Knowledge Gaps
- **8 isolated node(s):** `@prisma/client`, `@types/cors`, `@types/express`, `@types/node`, `@types/supertest` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 450 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `catalog.admin.repository.ts`, `Jesi Laundry API — Phase 0 Plan`, `package.json`, `inquiries/index.ts`, `outlets/index.ts`, `auth.controller.ts`, `audit/index.ts`, `vitest`, `zod`, `cloudinary-storage.ts`, `media/index.ts`, `promotions.admin.schema.ts`, `transaction.ts`, `health/index.ts`, `requireRole`, `rate-limiter.ts`, `outlets.admin.schema.ts`, `business-profile/index.ts`, `business-profile.admin.service.ts`, `outlets.mapper.ts`, `media.service.ts`, `NotFoundError`, `auth.service.ts`, `global-setup.ts`, `catalog.admin.service.ts`, `ok`, `catalog/index.ts`, `faqs.admin.service.ts`, `outlets.admin.service.test.ts`, `promotions/index.ts`, `errorHandler`, `AppError`, `create-app.ts`, `RateLimiter`, `media.schema.ts`, `env.ts`, `gallery.admin.service.test.ts`, `auth/index.ts`, `inquiries.schema.ts`, `create-public-router.ts`, `gallery.admin.controller.ts`, `promotions.admin.service.test.ts`, `pagination.ts`, `admin-users.schema.ts`, `auth.cookie.ts`, `testimonials.admin.schema.ts`, `upstash-rate-limiter.test.ts`, `time.ts`, `phone.ts`?**
  _High betweenness centrality (0.207) - this node is a cross-community bridge._
- **What connects `@prisma/client`, `@types/cors`, `@types/express` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `catalog.admin.repository.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0907563025210084 - nodes in this community are weakly interconnected._
- **Why does `express` connect `express` to `package.json`, `inquiries/index.ts`, `auth.controller.ts`, `vitest`, `health/index.ts`, `requireRole`, `outlets.admin.schema.ts`, `gallery/index.ts`, `faqs/index.ts`, `catalog.admin.service.ts`, `ok`, `catalog/index.ts`, `media/index.ts`, `promotions/index.ts`, `catalog.admin.service.ts`, `errorHandler`, `AppError`, `create-app.ts`, `RateLimiter`, `auth/index.ts`, `create-public-router.ts`, `validate.ts`, `gallery.admin.controller.ts`, `admin-users.controller.ts`, `faqs.admin.controller.ts`, `promotions.admin.controller.ts`, `testimonials.admin.controller.ts`, `auth.cookie.ts`, `audit.controller.ts`, `testimonials.controller.ts`?**
  _High betweenness centrality (0.137) - this node is a cross-community bridge._
- **Should `Jesi Laundry — Backend API Specification` be split into smaller, more focused modules?**
  _Cohesion score 0.04878048780487805 - nodes in this community are weakly interconnected._
- **Why does `devDependencies` connect `devDependencies` to `package.json`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.08374384236453201 - nodes in this community are weakly interconnected._