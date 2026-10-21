# Graph Report - server  (2026-10-21)

## Corpus Check
- 261 files · ~86,112 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 24 file(s) not represented in the graph (top: .prisma 19, (none) 3, .example 1)

## Summary
- 1218 nodes · 3414 edges · 58 communities (54 shown, 4 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 75 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `222646c7`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- errorHandler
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
- transaction.ts
- outlets.mapper.ts
- media.service.ts
- outlets.admin.service.ts
- auth.service.ts
- global-setup.ts
- SKILL.md
- gallery.controller.ts
- ok
- ValidationError
- promotions/index.ts
- outlets.admin.service.test.ts
- engines
- Jesi Laundry API — Phase 0 Plan
- require-auth.test.ts
- auth/index.ts
- inquiries/index.ts
- create-app.ts
- inquiries.notification.ts
- media/index.ts
- outlets/index.ts
- env.ts
- create-mailer.ts
- url.ts
- maps-url.ts
- create-rate-limiter.ts

## God Nodes (most connected - your core abstractions)
1. `vitest` - 74 edges
2. `express` - 63 edges
3. `NotFoundError` - 29 edges
4. `ValidationError` - 27 edges
5. `ok()` - 26 edges
6. `RateLimiter` - 24 edges
7. `zod` - 23 edges
8. `supertest` - 23 edges
9. `hashIp()` - 22 edges
10. `AppError` - 20 edges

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

## Communities (58 total, 4 thin omitted)

### Community 0 - "errorHandler"
Cohesion: 0.22
Nodes (11): ForbiddenError, errorHandler(), buildApp(), createOriginCheck(), STATE_CHANGING, ALLOWED, buildApp(), REQUEST_ID_HEADER (+3 more)

### Community 1 - "Jesi Laundry — Backend API Specification"
Cohesion: 0.08
Nodes (24): 0. How to work (instructions for Claude Code), 10.1 Public (`/api/v1`), CDN-cached unless noted, 10.2 Admin (`/api/v1/admin`), session required, no-store, 10.3 Internal, 10. Modules and endpoints, 11. Google Maps location, 12. Phases, 13. Definition of done (every phase) (+16 more)

### Community 2 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.14
Nodes (14): 13.1 — `admin:reset-password` (implemented 2026-10-21), 13.3 — Business profile and outlets (implemented 2026-10-21), 13. Phase 6 — admin content and media, io, CliDeps, CliIo, CliOptions, describeDatabase() (+6 more)

### Community 3 - "seed-database.ts"
Cohesion: 0.16
Nodes (14): BUSINESS_PROFILE, CATEGORIES, FAQS, OPERATING_HOURS, PRIMARY_OUTLET, SeedPrice, SeedService, SERVICE_AREAS (+6 more)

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
Cohesion: 0.16
Nodes (14): TurnstileVerifier, BackgroundRunner, waitUntil, Mailer, InquiriesOverrides, InquiriesClient, InquiriesRepository, NewInquiry (+6 more)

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
Cohesion: 0.06
Nodes (55): express, pino, AuthUser, NO_STORE, noStore(), PUBLIC_CACHE_CONTROL, publicCache(), buildApp() (+47 more)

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

### Community 17 - "inquiries.schema.ts"
Cohesion: 0.16
Nodes (18): zod, emptyToNull(), isValidTimeZone(), nullableField(), normalizeIndonesianPhone(), phoneSchema, withoutTrunkZero(), multiLine() (+10 more)

### Community 18 - "Database"
Cohesion: 0.29
Nodes (6): Conventions, Database, Entity relationship diagram, Relationships and delete behavior, Retention (spec §7), Working with the database

### Community 19 - "cloudinary-storage.ts"
Cohesion: 0.08
Nodes (23): 13.2 — Media (implemented 2026-10-21), cloudinary, CloudinaryCredentials, CloudinarySdk, CloudinaryStorageOptions, createCloudinaryStorage(), describe(), destroyResponse (+15 more)

### Community 20 - "media/index.ts"
Cohesion: 0.17
Nodes (16): testimonialsPublicRouter, createTestimonialsController(), TestimonialsController, validateTestimonialsQuery, row, TestimonialDto, toTestimonialDto(), createTestimonialsPublicRouter() (+8 more)

### Community 21 - "vitest"
Cohesion: 0.10
Nodes (62): 9. Phase 2 — database (implemented 2026-10-21), resolveAdmin(), @node-rs/argon2, supertest, vitest, runInTransaction(), createMemoryRateLimiter(), MemoryRateLimiterOptions (+54 more)

### Community 22 - "pagination.ts"
Cohesion: 0.15
Nodes (14): DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, Pagination, paginationQuery, toSkipTake(), booleanFlag, MAX_SLUG_LENGTH, slugify() (+6 more)

### Community 23 - "admin-users.service.ts"
Cohesion: 0.08
Nodes (41): createAdminUsersAdminRouter(), AdminUsersController, validateCreate, validateIdParam, validateList, validateResetPassword, validateUpdate, AdminUserDto (+33 more)

### Community 24 - "health/index.ts"
Cohesion: 0.16
Nodes (17): createHealthController(), HealthController, createHealthPublicRouter(), createHealthRepository(), DB_PING_TIMEOUT_MS, HealthRepository, PingClient, DbStatus (+9 more)

### Community 25 - "app-error.ts"
Cohesion: 0.16
Nodes (14): 8. Phase 1 — scaffold and core (implemented 2026-10-21), AppError, ConflictError, NotFoundError, PayloadTooLargeError, RateLimitedError, ERROR_STATUS, ErrorCode (+6 more)

### Community 26 - "upstash-rate-limiter.test.ts"
Cohesion: 0.28
Nodes (7): @upstash/ratelimit, @upstash/redis, constructed, constructor(), limit, slidingWindow, UpstashRateLimiterOptions

### Community 28 - "outlets.admin.schema.ts"
Cohesion: 0.10
Nodes (32): hhmmSchema, hhmmToMinutes(), minutesToHHmm(), OutletsAdminController, validateAreaId, validateCreate, validateCreateArea, validateHours (+24 more)

### Community 29 - "business-profile/index.ts"
Cohesion: 0.25
Nodes (10): whatsappUrl(), BusinessProfileDto, toBusinessProfileDto(), BusinessProfileRepository, BusinessProfileRow, createBusinessProfileRepository(), ProfileClient, ContactDefaults (+2 more)

### Community 30 - "structured-data.ts"
Cohesion: 0.20
Nodes (12): OutletDetailDto, OutletDto, SiteBundleDto, buildStructuredData(), formatRupiah(), PriceRange, priceRangeText(), SCHEMA_DAYS (+4 more)

### Community 31 - "faqs/index.ts"
Cohesion: 0.23
Nodes (11): createFaqsController(), FaqsController, FaqDto, toFaqDto(), createFaqsPublicRouter(), createFaqsRepository(), FaqsClient, FaqsRepository (+3 more)

### Community 32 - "transaction.ts"
Cohesion: 0.10
Nodes (27): Actor, DbTransaction, TRANSACTION_OPTIONS, TransactionRunner, AdminUsersServiceDeps, AuditService, AuthDb, AuthRepository (+19 more)

### Community 33 - "outlets.mapper.ts"
Cohesion: 0.16
Nodes (17): AddressParts, formatFullAddress(), base, BusinessProfileService, defaults, toOutletDetailDto(), toOutletDto(), OutletClient (+9 more)

### Community 34 - "media.service.ts"
Cohesion: 0.12
Nodes (23): MediaAdminDto, toMediaAdminDto(), MediaNotConfiguredError, adminSelect, MAX_USAGES_LISTED, MediaAdminRow, MediaDb, MediaRepository (+15 more)

### Community 35 - "outlets.admin.service.ts"
Cohesion: 0.14
Nodes (20): INDONESIA, isInsideIndonesia(), definedFields(), applyReorder(), findUnknownIds(), MAX_REORDER_IDS, ReorderBody, OperatingHourAdminDto (+12 more)

### Community 36 - "auth.service.ts"
Cohesion: 0.20
Nodes (13): sha256Hex(), generateSessionToken(), hashSessionToken(), Authenticated, createAuthService(), INVALID_CREDENTIALS_MESSAGE, PasswordHasher, RequestContext (+5 more)

### Community 38 - "SKILL.md"
Cohesion: 0.25
Nodes (7): Before saying "done", Defaults (a project's spec or CLAUDE.md overrides these), Never, Rules, Security, Serverless (Vercel) specifics, Structure: modular monolith

### Community 39 - "gallery.controller.ts"
Cohesion: 0.19
Nodes (13): createGalleryController(), GalleryController, validateGalleryQuery, GalleryItemDto, toGalleryItemDto(), createGalleryPublicRouter(), createGalleryRepository(), GalleryClient (+5 more)

### Community 40 - "ok"
Cohesion: 0.05
Nodes (64): getActor(), created(), noContent(), ok(), PageInput, paginated(), buildApp(), PARTS (+56 more)

### Community 41 - "ValidationError"
Cohesion: 0.60
Nodes (3): ValidationError, createAssertMediaExists(), setup()

### Community 42 - "promotions/index.ts"
Cohesion: 0.20
Nodes (14): promotionsPublicRouter, createPromotionsController(), PromotionsController, PromotionDto, toPromotionDto(), createPromotionsPublicRouter(), createPromotionsRepository(), PromotionRow (+6 more)

### Community 43 - "outlets.admin.service.test.ts"
Cohesion: 0.12
Nodes (22): areaSelect, createOutletsAdminRepository(), HoursRow, OutletAdminDetailRow, OutletAdminRow, OutletChanges, OutletData, OutletsAdminRepository (+14 more)

### Community 45 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.10
Nodes (17): 0. Phase 0 outcome, 10. Phase 3 — public read API (implemented 2026-10-21), 11. Phase 4 — inquiries (implemented 2026-10-21), 12. Phase 5 — auth and admin core (implemented 2026-10-21), 1. Owner decisions (approved 2026-10-21), 2. Dependencies (verified versions), 3. Spec deviations required by current docs, 4. Deployment topology (D4) (+9 more)

### Community 46 - "require-auth.test.ts"
Cohesion: 0.23
Nodes (12): AdminRoleName, AuthContext, getAuth(), UnauthenticatedError, Authenticate, createRequireAuth(), buildApp(), requireRole() (+4 more)

### Community 47 - "auth/index.ts"
Cohesion: 0.23
Nodes (10): env, adapter, prisma, logger, httpLogger, cookieSettingsFromEnv(), createAuthRepository(), createAuthModule() (+2 more)

### Community 48 - "inquiries/index.ts"
Cohesion: 0.22
Nodes (12): createDisabledTurnstileVerifier(), createTurnstileVerifier(), SiteverifyResponse, build(), logger, TURNSTILE_VERIFY_URL, TurnstileOptions, createVercelBackgroundRunner() (+4 more)

### Community 49 - "create-app.ts"
Cohesion: 0.26
Nodes (10): createAdminRouter(), createApp(), CreateAppOptions, isAdminPath(), notFound(), app, auditAdminRouter, AuthModule (+2 more)

### Community 50 - "inquiries.notification.ts"
Cohesion: 0.20
Nodes (11): MailMessage, buildInquiryNotification(), jakartaTime, NotificationInput, body, input, TYPE_LABELS, CreateInquiryBody (+3 more)

### Community 51 - "media/index.ts"
Cohesion: 0.31
Nodes (10): BusinessProfileAdminDto, toBusinessProfileAdminDto(), createMediaAdminRouter(), createMediaAdminRouter(), MediaDto, MediaRow, mediaSelect, toMediaDto() (+2 more)

### Community 52 - "outlets/index.ts"
Cohesion: 0.23
Nodes (10): assertMediaExists, outletsPublicRouter, createOutletsAdminRouter(), createOutletsController(), OutletsController, validateOutletSlug, createOutletsPublicRouter(), createOutletsRepository() (+2 more)

### Community 53 - "env.ts"
Cohesion: 0.18
Nodes (9): databaseUrl, emailList, envSchema, LOG_LEVELS, mailFrom, optional(), origin, parseEnv() (+1 more)

### Community 54 - "create-mailer.ts"
Cohesion: 0.33
Nodes (6): createMailer(), createResendMailer(), ResendMailerOptions, build(), message, SendMock

### Community 55 - "url.ts"
Cohesion: 0.52
Nodes (5): AllowedHost, hostMatches(), httpsUrl(), isAllowedHttpsUrl(), URL_ALLOWLISTS

### Community 56 - "maps-url.ts"
Cohesion: 0.60
Nodes (4): directionsUrl(), Point, searchUrl(), withPlaceId()

### Community 57 - "create-rate-limiter.ts"
Cohesion: 0.60
Nodes (4): createRateLimiter(), RateLimiterConfig, createRedis(), createUpstashRateLimiter()

## Knowledge Gaps
- **8 isolated node(s):** `@prisma/client`, `@types/cors`, `@types/express`, `@types/node`, `@types/supertest` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 375 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `errorHandler`, `Jesi Laundry API — Phase 0 Plan`, `package.json`, `inquiries.service.ts`, `site.service.ts`, `express`, `audit/index.ts`, `vitest`, `inquiries.schema.ts`, `cloudinary-storage.ts`, `media/index.ts`, `pagination.ts`, `admin-users.service.ts`, `health/index.ts`, `app-error.ts`, `upstash-rate-limiter.test.ts`, `outlets.admin.schema.ts`, `business-profile/index.ts`, `structured-data.ts`, `transaction.ts`, `outlets.mapper.ts`, `media.service.ts`, `outlets.admin.service.ts`, `auth.service.ts`, `global-setup.ts`, `ok`, `ValidationError`, `promotions/index.ts`, `outlets.admin.service.test.ts`, `require-auth.test.ts`, `inquiries/index.ts`, `inquiries.notification.ts`, `env.ts`, `create-mailer.ts`, `url.ts`, `maps-url.ts`?**
  _High betweenness centrality (0.215) - this node is a cross-community bridge._
- **What connects `@prisma/client`, `@types/cors`, `@types/express` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Jesi Laundry — Backend API Specification` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Why does `express` connect `express` to `errorHandler`, `package.json`, `site.service.ts`, `audit/index.ts`, `media/index.ts`, `vitest`, `admin-users.service.ts`, `health/index.ts`, `app-error.ts`, `outlets.admin.schema.ts`, `faqs/index.ts`, `gallery.controller.ts`, `ok`, `promotions/index.ts`, `require-auth.test.ts`, `auth/index.ts`, `inquiries/index.ts`, `create-app.ts`, `media/index.ts`, `outlets/index.ts`?**
  _High betweenness centrality (0.135) - this node is a cross-community bridge._
- **Should `Jesi Laundry API — Phase 0 Plan` be split into smaller, more focused modules?**
  _Cohesion score 0.1380952380952381 - nodes in this community are weakly interconnected._
- **Why does `Jesi Laundry — Backend API Specification` connect `Jesi Laundry — Backend API Specification` to `Jesi Laundry API — Phase 0 Plan`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.0873015873015873 - nodes in this community are weakly interconnected._