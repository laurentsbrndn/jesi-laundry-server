# Graph Report - server  (2026-10-22)

## Corpus Check
- 360 files · ~163,784 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 24 file(s) not represented in the graph (top: .prisma 19, (none) 3, .example 1)

## Summary
- 1752 nodes · 5609 edges · 81 communities (77 shown, 4 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 105 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ad56d214`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- catalog.admin.repository.ts
- catalog/index.ts
- Jesi Laundry API — Phase 0 Plan
- ValidationError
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
- require-auth.test.ts
- vercel.json
- errorHandler
- inquiries.admin.service.ts
- Database
- MediaDto
- media/index.ts
- vitest
- outlets.admin.controller.ts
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
- zod
- promotions.admin.service.test.ts
- media/index.ts
- outlets.admin.service.test.ts
- express
- promotions/index.ts
- catalog.admin.service.ts
- url.ts
- app-error.ts
- create-app.ts
- structured-data.ts
- Jesi Laundry — Backend API Specification
- outlets/index.ts
- TransactionRunner
- gallery.admin.service.test.ts
- catalog.admin.controller.ts
- outlets.service.ts
- RateLimiter
- media/index.ts
- outlets.admin.service.ts
- promotions.admin.repository.ts
- requireRole
- cloudinary-storage.ts
- SKILL.md
- admin-users.controller.ts
- document.test.ts
- testimonials.admin.controller.ts
- admin-users.schema.ts
- phone.ts
- promotions.admin.service.ts
- inquiries.schema.ts
- testimonials.admin.controller.ts
- upstash-rate-limiter.test.ts
- promotions.admin.controller.ts
- faqs.admin.controller.ts
- inquiries.service.ts
- inquiries.admin.schema.ts
- gallery.admin.controller.ts
- inquiries/index.ts
- media.controller.ts
- engines

## God Nodes (most connected - your core abstractions)
1. `vitest` - 101 edges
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
- `5. API conventions` --references--> `requestId()`  [INFERRED]
  docs/PROMPT_JESI_LAUNDRY_BACKEND.md → src/core/middleware/request-id.ts

## Import Cycles
- None detected.

## Communities (81 total, 4 thin omitted)

### Community 0 - "catalog.admin.repository.ts"
Cohesion: 0.10
Nodes (27): 13.4 — Catalog: categories, services, prices (implemented 2026-10-21), CatalogAdminRepository, CatalogDb, CategoryAdminRow, CategoryChanges, CategoryData, categorySelect, createCatalogAdminRepository() (+19 more)

### Community 1 - "catalog/index.ts"
Cohesion: 0.12
Nodes (27): CardRow, CategoryDto, PriceDto, PriceRow, ServiceCardDto, ServiceDetailDto, ServiceDto, toCategoryDto() (+19 more)

### Community 2 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.06
Nodes (34): 0. Phase 0 outcome, 10. Phase 3 — public read API (implemented 2026-10-21), 13.1 — `admin:reset-password` (implemented 2026-10-21), 13.3 — Business profile and outlets (implemented 2026-10-21), 13.6 — Inquiries management (implemented 2026-10-22), 13. Phase 6 — admin content and media, 14.1 — Cleanup cron and retention (implemented 2026-10-22), 14. Phase 8 — hardening and deploy (+26 more)

### Community 3 - "ValidationError"
Cohesion: 0.18
Nodes (12): CliDeps, CliIo, CliOptions, describeDatabase(), emailSchema, parseArgs(), ParseResult, runResetPassword() (+4 more)

### Community 4 - "package.json"
Cohesion: 0.09
Nodes (26): description, name, private, type, version, cors, eslint, eslint-config-prettier (+18 more)

### Community 5 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 6 - "devDependencies"
Cohesion: 0.10
Nodes (21): devDependencies, dotenv, eslint, eslint-config-prettier, eslint-import-resolver-typescript, @eslint/js, eslint-plugin-import-x, globals (+13 more)

### Community 7 - "inquiries/index.ts"
Cohesion: 0.13
Nodes (20): resend, createDisabledTurnstileVerifier(), createTurnstileVerifier(), SiteverifyResponse, build(), logger, TURNSTILE_VERIFY_URL, TurnstileOptions (+12 more)

### Community 8 - "site.service.ts"
Cohesion: 0.16
Nodes (17): businessProfileService, catalogService, faqsService, outletsService, promotionsService, siteService, createSiteController(), SiteController (+9 more)

### Community 9 - "scripts"
Cohesion: 0.12
Nodes (17): scripts, admin:reset-password, db:deploy, db:generate, db:migrate, db:seed, db:studio, dev:node (+9 more)

### Community 10 - "dependencies"
Cohesion: 0.13
Nodes (15): dependencies, cloudinary, cors, express, helmet, @node-rs/argon2, pino, pino-http (+7 more)

### Community 11 - "auth.controller.ts"
Cohesion: 0.18
Nodes (16): decode(), parseCookies(), entries(), AuthControllerDeps, createAuthController(), requestContext(), ADMIN_COOKIE_PATH, baseOptions() (+8 more)

### Community 12 - "Jesi Laundry API"
Cohesion: 0.33
Nodes (5): Code rules (details in spec §4–§7), Commands, graphify, Jesi Laundry API, Working rules

### Community 13 - ".prettierrc.json"
Cohesion: 0.40
Nodes (4): printWidth, semi, singleQuote, trailingComma

### Community 14 - "require-auth.test.ts"
Cohesion: 0.23
Nodes (11): AdminRoleName, AuthContext, AuthUser, getAuth(), UnauthenticatedError, Authenticate, createRequireAuth(), buildApp() (+3 more)

### Community 16 - "errorHandler"
Cohesion: 0.21
Nodes (12): ForbiddenError, errorHandler(), buildApp(), createOriginCheck(), STATE_CHANGING, ALLOWED, buildApp(), buildApp() (+4 more)

### Community 17 - "inquiries.admin.service.ts"
Cohesion: 0.13
Nodes (19): AuditService, InquiryAdminDto, toInquiryAdminDto(), createInquiriesAdminRepository(), InquiriesAdminRepository, InquiriesDb, InquiryAdminRow, InquiryChanges (+11 more)

### Community 18 - "Database"
Cohesion: 0.29
Nodes (6): Conventions, Database, Entity relationship diagram, Relationships and delete behavior, Retention (spec §7), Working with the database

### Community 19 - "MediaDto"
Cohesion: 0.17
Nodes (14): BusinessProfileAdminDto, GalleryItemAdminDto, GalleryItemDto, toGalleryItemDto(), createGalleryRepository(), GalleryClient, GalleryRepository, GalleryRow (+6 more)

### Community 20 - "media/index.ts"
Cohesion: 0.17
Nodes (16): toNullableMediaDto(), createTestimonialsController(), TestimonialsController, validateTestimonialsQuery, row, TestimonialDto, toTestimonialDto(), createTestimonialsPublicRouter() (+8 more)

### Community 21 - "vitest"
Cohesion: 0.06
Nodes (104): 12. Phase 5 — auth and admin core (implemented 2026-10-21), 9. Phase 2 — database (implemented 2026-10-21), 3. Project structure, resolveAdmin(), @node-rs/argon2, supertest, vitest, runInTransaction() (+96 more)

### Community 22 - "outlets.admin.controller.ts"
Cohesion: 0.22
Nodes (14): OutletsAdminController, validateAreaId, validateCreate, validateCreateArea, validateHours, validateId, validateList, validateReorder (+6 more)

### Community 23 - "transaction.ts"
Cohesion: 0.12
Nodes (24): Actor, DbTransaction, AdminUserDto, toAdminUserDto(), AdminUserChanges, AdminUserFilter, AdminUserRow, AdminUsersDb (+16 more)

### Community 24 - "health/index.ts"
Cohesion: 0.16
Nodes (17): createHealthController(), HealthController, createHealthPublicRouter(), createHealthRepository(), DB_PING_TIMEOUT_MS, HealthRepository, PingClient, DbStatus (+9 more)

### Community 25 - "seed-database.ts"
Cohesion: 0.16
Nodes (14): BUSINESS_PROFILE, CATEGORIES, FAQS, OPERATING_HOURS, PRIMARY_OUTLET, SeedPrice, SeedService, SERVICE_AREAS (+6 more)

### Community 26 - "actor.ts"
Cohesion: 0.13
Nodes (15): getClientIp(), PARTS, readPart(), RequestPart, RequestSchemas, validate(), ValidatedInput, ValidationIssue (+7 more)

### Community 28 - "outlets.admin.schema.ts"
Cohesion: 0.12
Nodes (21): MAX_RUPIAH, rupiahSchema, hhmmSchema, hhmmToMinutes(), isoDateTimeSchema, minutesToHHmm(), CreateOutletBody, CreateServiceAreaBody (+13 more)

### Community 29 - "business-profile/index.ts"
Cohesion: 0.23
Nodes (11): whatsappUrl(), BusinessProfileDto, toBusinessProfileDto(), BusinessProfileRepository, BusinessProfileRow, createBusinessProfileRepository(), ProfileClient, ContactDefaults (+3 more)

### Community 30 - "media.controller.ts"
Cohesion: 0.15
Nodes (14): DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, Pagination, paginationQuery, toSkipTake(), altText, createRegisterMediaBody(), listMediaQuery (+6 more)

### Community 31 - "faqs/index.ts"
Cohesion: 0.09
Nodes (32): FaqAdminDto, toFaqAdminDto(), createFaqsAdminRepository(), FaqAdminRow, FaqChanges, FaqData, FaqsAdminRepository, FaqsDb (+24 more)

### Community 32 - "business-profile.admin.service.ts"
Cohesion: 0.15
Nodes (17): toBusinessProfileAdminDto(), adminSelect, BusinessProfileAdminRepository, BusinessProfileAdminRow, BusinessProfileChanges, createBusinessProfileAdminRepository(), ProfileDb, UpdateBusinessProfileBody (+9 more)

### Community 33 - "outlets.mapper.ts"
Cohesion: 0.18
Nodes (13): 11. Google Maps location, AddressParts, formatFullAddress(), base, directionsUrl(), Point, searchUrl(), withPlaceId() (+5 more)

### Community 34 - "media.service.ts"
Cohesion: 0.12
Nodes (21): MediaAdminDto, toMediaAdminDto(), MediaNotConfiguredError, adminSelect, MAX_USAGES_LISTED, MediaAdminRow, MediaDb, MediaRepository (+13 more)

### Community 35 - "testimonials.admin.service.ts"
Cohesion: 0.13
Nodes (22): TestimonialAdminDto, toTestimonialAdminDto(), createTestimonialsAdminRepository(), Status, TestimonialAdminRow, TestimonialChanges, TestimonialData, TestimonialsAdminRepository (+14 more)

### Community 36 - "auth.service.ts"
Cohesion: 0.14
Nodes (18): sha256Hex(), generateSessionToken(), hashSessionToken(), AuthDb, AuthRepository, NewSession, userSelect, Authenticated (+10 more)

### Community 38 - "catalog.admin.service.ts"
Cohesion: 0.13
Nodes (22): catalogAdminPaths, categoryAdminSchema, priceAdminSchema, serviceAdminDetailSchema, serviceAdminSchema, STAFF, atLeastOneFieldRule, CreateCategoryBody (+14 more)

### Community 39 - "ok"
Cohesion: 0.31
Nodes (18): getActor(), created(), noContent(), ok(), PageInput, paginated(), buildApp(), createAdminUsersController() (+10 more)

### Community 40 - "zod"
Cohesion: 0.05
Nodes (95): 14.3 — OpenAPI: admin endpoints (implemented 2026-10-22), zod, zod-openapi, MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, newPasswordSchema, MAX_REORDER_IDS, ReorderBody (+87 more)

### Community 41 - "promotions.admin.service.test.ts"
Cohesion: 0.31
Nodes (8): 13.5 — Testimonials, gallery, FAQs, promotions (implemented 2026-10-22), ACTOR, input, NOW, promotion(), setup(), TX, uuid()

### Community 42 - "media/index.ts"
Cohesion: 0.12
Nodes (16): databaseUrl, emailList, env, envSchema, LOG_LEVELS, mailFrom, optional(), origin (+8 more)

### Community 43 - "outlets.admin.service.test.ts"
Cohesion: 0.12
Nodes (23): areaSelect, createOutletsAdminRepository(), HoursRow, OutletAdminDetailRow, OutletAdminRow, OutletChanges, OutletData, OutletsAdminRepository (+15 more)

### Community 44 - "express"
Cohesion: 0.21
Nodes (11): express, digest(), requireCronSecret(), run(), SECRET, CatalogController, validateServiceSlug, validateServicesQuery (+3 more)

### Community 45 - "promotions/index.ts"
Cohesion: 0.20
Nodes (14): createPromotionsAdminRouter(), createPromotionsController(), PromotionsController, PromotionDto, toPromotionDto(), createPromotionsPublicRouter(), createPromotionsRepository(), PromotionRow (+6 more)

### Community 46 - "catalog.admin.service.ts"
Cohesion: 0.17
Nodes (18): CategoryAdminDto, PriceAdminDto, ServiceAdminDetailDto, ServiceAdminDto, toCategoryAdminDto(), toPriceAdminDto(), toServiceAdminDetailDto(), toServiceAdminDto() (+10 more)

### Community 47 - "url.ts"
Cohesion: 0.52
Nodes (5): AllowedHost, hostMatches(), httpsUrl(), isAllowedHttpsUrl(), URL_ALLOWLISTS

### Community 48 - "app-error.ts"
Cohesion: 0.17
Nodes (13): 8. Phase 1 — scaffold and core (implemented 2026-10-21), AppError, ConflictError, NotFoundError, PayloadTooLargeError, ERROR_STATUS, ErrorCode, isPrismaKnownError() (+5 more)

### Community 49 - "create-app.ts"
Cohesion: 0.13
Nodes (22): NO_STORE, noStore(), PUBLIC_CACHE_CONTROL, publicCache(), buildApp(), createAdminRouter(), createApp(), CreateAppOptions (+14 more)

### Community 50 - "structured-data.ts"
Cohesion: 0.22
Nodes (11): OutletDetailDto, OutletDto, buildStructuredData(), formatRupiah(), PriceRange, priceRangeText(), SCHEMA_DAYS, StructuredDataInput (+3 more)

### Community 51 - "Jesi Laundry — Backend API Specification"
Cohesion: 0.08
Nodes (23): 0. How to work (instructions for Claude Code), 10.1 Public (`/api/v1`), CDN-cached unless noted, 10.2 Admin (`/api/v1/admin`), session required, no-store, 10.3 Internal, 10. Modules and endpoints, 12. Phases, 13. Definition of done (every phase), 14. Open decisions — TODO(owner) (+15 more)

### Community 52 - "outlets/index.ts"
Cohesion: 0.39
Nodes (5): slugParams, createOutletsController(), OutletsController, validateOutletSlug, createOutletsPublicRouter()

### Community 53 - "TransactionRunner"
Cohesion: 0.24
Nodes (9): TransactionRunner, MaintenanceRepository, CleanupResult, MaintenanceServiceDeps, NOW, setup(), TX, PromotionsAdminRepository (+1 more)

### Community 54 - "gallery.admin.service.test.ts"
Cohesion: 0.13
Nodes (21): toGalleryItemAdminDto(), createGalleryAdminRepository(), GalleryAdminRepository, GalleryDb, GalleryItemAdminRow, GalleryItemChanges, GalleryItemData, itemSelect (+13 more)

### Community 55 - "catalog.admin.controller.ts"
Cohesion: 0.21
Nodes (15): CatalogAdminController, validateCreateCategory, validateCreatePrice, validateCreateService, validateId, validateListCategories, validateListServices, validateReorder (+7 more)

### Community 56 - "outlets.service.ts"
Cohesion: 0.21
Nodes (12): BusinessProfileService, createOutletsRepository(), OutletClient, outletSelect, OutletsRepository, createOutletsService(), OutletsService, OutletsServiceDeps (+4 more)

### Community 57 - "RateLimiter"
Cohesion: 0.15
Nodes (20): pino, rateLimit(), RateLimitOptions, logger, createRateLimiter(), RateLimiterConfig, RateLimiter, RateLimitResult (+12 more)

### Community 58 - "media/index.ts"
Cohesion: 0.11
Nodes (22): io, adapter, prisma, TRANSACTION_OPTIONS, adminUsersAdminRouter, recoverAdminAccount(), service, auditAdminRouter (+14 more)

### Community 59 - "outlets.admin.service.ts"
Cohesion: 0.17
Nodes (17): INDONESIA, isInsideIndonesia(), definedFields(), applyReorder(), findUnknownIds(), OperatingHourAdminDto, OutletAdminDetailDto, OutletAdminDto (+9 more)

### Community 60 - "promotions.admin.repository.ts"
Cohesion: 0.24
Nodes (8): PromotionAdminDto, createPromotionsAdminRepository(), PromotionAdminRow, PromotionChanges, PromotionData, PromotionsDb, promotionSelect, PromotionState

### Community 61 - "requireRole"
Cohesion: 0.16
Nodes (13): requireRole(), createAdminUsersAdminRouter(), createAuditAdminRouter(), AuditController, createAuditController(), validateAuditLogsQuery, BusinessProfileAdminController, createBusinessProfileAdminRouter() (+5 more)

### Community 62 - "cloudinary-storage.ts"
Cohesion: 0.08
Nodes (21): 13.2 — Media (implemented 2026-10-21), cloudinary, RateLimitedError, CloudinaryCredentials, CloudinarySdk, CloudinaryStorageOptions, createCloudinaryStorage(), describe() (+13 more)

### Community 63 - "SKILL.md"
Cohesion: 0.25
Nodes (7): Before saying "done", Defaults (a project's spec or CLAUDE.md overrides these), Never, Rules, Security, Serverless (Vercel) specifics, Structure: modular monolith

### Community 64 - "admin-users.controller.ts"
Cohesion: 0.46
Nodes (6): AdminUsersController, validateCreate, validateIdParam, validateList, validateResetPassword, validateUpdate

### Community 65 - "document.test.ts"
Cohesion: 0.09
Nodes (22): modelFiles, NON_MODEL_FILES, SCHEMA_DIR, @seriousme/openapi-schema-validator, check, expected, OUTPUT, buildDocument() (+14 more)

### Community 66 - "testimonials.admin.controller.ts"
Cohesion: 0.25
Nodes (9): CreateTestimonialBody, fields, idParams, ListTestimonialsQuery, status, valid, TESTIMONIAL_STATUSES, UpdateTestimonialBody (+1 more)

### Community 67 - "admin-users.schema.ts"
Cohesion: 0.31
Nodes (8): adminUserParams, CreateAdminUserBody, email, listAdminUsersQuery, resetPasswordBody, role, validCreate, UpdateAdminUserBody

### Community 68 - "phone.ts"
Cohesion: 0.73
Nodes (4): normalizeIndonesianPhone(), phoneSchema, phoneSearchFragment(), withoutTrunkZero()

### Community 70 - "promotions.admin.service.ts"
Cohesion: 0.12
Nodes (23): booleanFlag, MAX_SLUG_LENGTH, slugify(), slugSchema, uniqueSlug(), resolveSlug(), serviceSlugParams, servicesQuery (+15 more)

### Community 71 - "inquiries.schema.ts"
Cohesion: 0.24
Nodes (11): 14.2 — OpenAPI: foundation, public API, auth, health, cron (implemented 2026-10-22), multiLine(), removeControlChars(), singleLine(), createUpdateBusinessProfileBody(), schema, createCreateInquiryBody(), INQUIRY_TYPES (+3 more)

### Community 72 - "testimonials.admin.controller.ts"
Cohesion: 0.42
Nodes (7): TestimonialsAdminController, validateCreate, validateId, validateList, validateReorder, validateStatus, validateUpdate

### Community 73 - "upstash-rate-limiter.test.ts"
Cohesion: 0.40
Nodes (5): @upstash/redis, constructed, constructor(), limit, slidingWindow

### Community 74 - "promotions.admin.controller.ts"
Cohesion: 0.29
Nodes (9): PromotionsAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate, warningsMeta(), idParams (+1 more)

### Community 75 - "faqs.admin.controller.ts"
Cohesion: 0.46
Nodes (6): FaqsAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate

### Community 76 - "inquiries.service.ts"
Cohesion: 0.09
Nodes (28): 11. Phase 4 — inquiries (implemented 2026-10-21), TurnstileVerifier, BotCheckFailedError, BackgroundRunner, waitUntil, Mailer, MailMessage, InquiriesOverrides (+20 more)

### Community 78 - "inquiries.admin.schema.ts"
Cohesion: 0.23
Nodes (8): emptyToNull(), isValidTimeZone(), nullableField(), idParams, INQUIRY_STATUSES, INQUIRY_TYPES, ListInquiriesQuery, UpdateInquiryBody

### Community 79 - "gallery.admin.controller.ts"
Cohesion: 0.46
Nodes (6): GalleryAdminController, validateCreate, validateId, validateList, validateReorder, validateUpdate

### Community 81 - "inquiries/index.ts"
Cohesion: 0.60
Nodes (4): InquiriesAdminController, validateId, validateList, validateUpdate

### Community 83 - "media.controller.ts"
Cohesion: 0.60
Nodes (4): MediaController, validateId, validateList, validateUpdate

## Knowledge Gaps
- **8 isolated node(s):** `@prisma/client`, `@types/cors`, `@types/express`, `@types/node`, `@types/supertest` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 502 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `catalog.admin.repository.ts`, `catalog/index.ts`, `Jesi Laundry API — Phase 0 Plan`, `ValidationError`, `package.json`, `inquiries/index.ts`, `site.service.ts`, `auth.controller.ts`, `require-auth.test.ts`, `errorHandler`, `inquiries.admin.service.ts`, `media/index.ts`, `transaction.ts`, `health/index.ts`, `actor.ts`, `outlets.admin.schema.ts`, `business-profile/index.ts`, `media.controller.ts`, `faqs/index.ts`, `business-profile.admin.service.ts`, `outlets.mapper.ts`, `media.service.ts`, `testimonials.admin.service.ts`, `auth.service.ts`, `global-setup.ts`, `catalog.admin.service.ts`, `ok`, `zod`, `promotions.admin.service.test.ts`, `media/index.ts`, `outlets.admin.service.test.ts`, `express`, `promotions/index.ts`, `url.ts`, `app-error.ts`, `create-app.ts`, `structured-data.ts`, `TransactionRunner`, `gallery.admin.service.test.ts`, `outlets.service.ts`, `RateLimiter`, `outlets.admin.service.ts`, `cloudinary-storage.ts`, `document.test.ts`, `testimonials.admin.controller.ts`, `admin-users.schema.ts`, `phone.ts`, `promotions.admin.service.ts`, `inquiries.schema.ts`, `upstash-rate-limiter.test.ts`, `inquiries.service.ts`, `inquiries.admin.schema.ts`?**
  _High betweenness centrality (0.180) - this node is a cross-community bridge._
- **What connects `@prisma/client`, `@types/cors`, `@types/express` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `catalog.admin.repository.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10114942528735632 - nodes in this community are weakly interconnected._
- **Why does `express` connect `express` to `package.json`, `inquiries/index.ts`, `site.service.ts`, `auth.controller.ts`, `require-auth.test.ts`, `errorHandler`, `media/index.ts`, `vitest`, `outlets.admin.controller.ts`, `health/index.ts`, `actor.ts`, `faqs/index.ts`, `ok`, `promotions/index.ts`, `app-error.ts`, `create-app.ts`, `outlets/index.ts`, `catalog.admin.controller.ts`, `RateLimiter`, `media/index.ts`, `requireRole`, `admin-users.controller.ts`, `document.test.ts`, `testimonials.admin.controller.ts`, `promotions.admin.controller.ts`, `faqs.admin.controller.ts`, `gallery.admin.controller.ts`, `inquiries/index.ts`, `media.controller.ts`?**
  _High betweenness centrality (0.110) - this node is a cross-community bridge._
- **Should `catalog/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11931818181818182 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `zod` to `Jesi Laundry API — Phase 0 Plan`, `ValidationError`, `package.json`, `errorHandler`, `vitest`, `actor.ts`, `outlets.admin.schema.ts`, `media.controller.ts`, `faqs/index.ts`, `catalog.admin.service.ts`, `media/index.ts`, `url.ts`, `gallery.admin.service.test.ts`, `cloudinary-storage.ts`, `testimonials.admin.controller.ts`, `admin-users.schema.ts`, `phone.ts`, `promotions.admin.service.ts`, `inquiries.schema.ts`, `inquiries.admin.schema.ts`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Should `Jesi Laundry API — Phase 0 Plan` be split into smaller, more focused modules?**
  _Cohesion score 0.06219512195121951 - nodes in this community are weakly interconnected._