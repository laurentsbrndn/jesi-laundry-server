# Graph Report - server  (2026-10-22)

## Corpus Check
- 316 files · ~117,139 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 24 file(s) not represented in the graph (top: .prisma 19, (none) 3, .example 1)

## Summary
- 1557 nodes · 4707 edges · 72 communities (70 shown, 2 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 91 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d7474df7`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- catalog.admin.repository.ts
- Jesi Laundry API — Phase 0 Plan
- Jesi Laundry API — Phase 0 Plan
- outlets.admin.service.ts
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
- zod
- Database
- cloudinary-storage.ts
- media/index.ts
- vitest
- pagination.ts
- transaction.ts
- env.ts
- requireRole
- catalog.admin.controller.ts
- prisma.config.ts
- outlets.admin.schema.ts
- business-profile/index.ts
- gallery/index.ts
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
- errorHandler
- AppError
- create-app.ts
- structured-data.ts
- Jesi Laundry — Backend API Specification
- outlets/index.ts
- TransactionRunner
- gallery.admin.service.test.ts
- auth/index.ts
- media.repository.ts
- create-public-router.ts
- create-admin-router.ts
- reorder.ts
- promotions.admin.service.ts
- transaction.ts
- 13. Phase 6 — admin content and media
- 9. Database
- cache.ts
- 2. Dependencies (verified versions)
- testimonials.admin.controller.ts
- admin-users.schema.ts
- 10. Modules and endpoints
- SKILL.md
- upstash-rate-limiter.test.ts
- time.ts

## God Nodes (most connected - your core abstractions)
1. `vitest` - 92 edges
2. `express` - 75 edges
3. `NotFoundError` - 47 edges
4. `ValidationError` - 42 edges
5. `ok()` - 38 edges
6. `TransactionRunner` - 34 edges
7. `zod` - 30 edges
8. `DbTransaction` - 30 edges
9. `paginated()` - 30 edges
10. `supertest` - 29 edges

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

## Communities (72 total, 2 thin omitted)

### Community 0 - "catalog.admin.repository.ts"
Cohesion: 0.11
Nodes (26): 13.4 — Catalog: categories, services, prices (implemented 2026-10-21), CatalogAdminRepository, CatalogDb, CategoryAdminRow, CategoryChanges, CategoryData, categorySelect, createCatalogAdminRepository() (+18 more)

### Community 1 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.15
Nodes (12): 0. Phase 0 outcome, 10. Phase 3 — public read API (implemented 2026-10-21), 12. Phase 5 — auth and admin core (implemented 2026-10-21), 1. Owner decisions (approved 2026-10-21), 3. Spec deviations required by current docs, 4. Deployment topology (D4), 5. Risks, 6. TODO(owner) tracker (+4 more)

### Community 2 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.18
Nodes (10): io, CliDeps, CliIo, CliOptions, describeDatabase(), emailSchema, parseArgs(), ParseResult (+2 more)

### Community 3 - "outlets.admin.service.ts"
Cohesion: 0.21
Nodes (14): INDONESIA, isInsideIndonesia(), OperatingHourAdminDto, OutletAdminDetailDto, OutletAdminDto, ServiceAreaAdminDto, toOutletAdminDetailDto(), toOutletAdminDto() (+6 more)

### Community 4 - "package.json"
Cohesion: 0.09
Nodes (25): description, name, private, type, version, cors, eslint, eslint-config-prettier (+17 more)

### Community 5 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 6 - "devDependencies"
Cohesion: 0.11
Nodes (19): devDependencies, dotenv, eslint, eslint-config-prettier, eslint-import-resolver-typescript, @eslint/js, eslint-plugin-import-x, globals (+11 more)

### Community 7 - "inquiries/index.ts"
Cohesion: 0.05
Nodes (55): 11. Phase 4 — inquiries (implemented 2026-10-21), resend, @vercel/functions, createDisabledTurnstileVerifier(), createTurnstileVerifier(), SiteverifyResponse, build(), logger (+47 more)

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
Cohesion: 0.11
Nodes (25): AuthUser, decode(), parseCookies(), entries(), AuthRoutesDeps, createAuthProtectedRouter(), createAuthPublicRouter(), AuthController (+17 more)

### Community 12 - "Jesi Laundry API"
Cohesion: 0.33
Nodes (5): Code rules (details in spec §4–§7), Commands, graphify, Jesi Laundry API, Working rules

### Community 13 - ".prettierrc.json"
Cohesion: 0.40
Nodes (4): printWidth, semi, singleQuote, trailingComma

### Community 14 - "audit/index.ts"
Cohesion: 0.13
Nodes (21): 13.6 — Inquiries management (implemented 2026-10-22), createAuditAdminRouter(), AuditController, createAuditController(), validateAuditLogsQuery, AuditLogDto, toAuditLogDto(), AuditAction (+13 more)

### Community 16 - "vitest"
Cohesion: 0.22
Nodes (3): modelFiles, NON_MODEL_FILES, SCHEMA_DIR

### Community 17 - "zod"
Cohesion: 0.05
Nodes (54): zod, Actor, emptyToNull(), isValidTimeZone(), nullableField(), normalizeIndonesianPhone(), phoneSchema, phoneSearchFragment() (+46 more)

### Community 18 - "Database"
Cohesion: 0.29
Nodes (6): Conventions, Database, Entity relationship diagram, Relationships and delete behavior, Retention (spec §7), Working with the database

### Community 19 - "cloudinary-storage.ts"
Cohesion: 0.10
Nodes (19): 13.2 — Media (implemented 2026-10-21), cloudinary, CloudinaryCredentials, CloudinarySdk, CloudinaryStorageOptions, createCloudinaryStorage(), describe(), destroyResponse (+11 more)

### Community 20 - "media/index.ts"
Cohesion: 0.17
Nodes (16): toNullableMediaDto(), createTestimonialsController(), TestimonialsController, validateTestimonialsQuery, row, TestimonialDto, toTestimonialDto(), createTestimonialsPublicRouter() (+8 more)

### Community 21 - "vitest"
Cohesion: 0.09
Nodes (78): supertest, vitest, createMemoryRateLimiter(), MemoryRateLimiterOptions, build(), hashIp(), sha256Hex(), generateSessionToken() (+70 more)

### Community 22 - "pagination.ts"
Cohesion: 0.16
Nodes (13): DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, Pagination, paginationQuery, toSkipTake(), booleanFlag, MAX_SLUG_LENGTH, slugParams (+5 more)

### Community 23 - "transaction.ts"
Cohesion: 0.14
Nodes (20): AdminUserDto, toAdminUserDto(), AdminUserChanges, AdminUserFilter, AdminUserRow, AdminUsersDb, adminUserSelect, AdminUsersRepository (+12 more)

### Community 24 - "env.ts"
Cohesion: 0.06
Nodes (44): BUSINESS_PROFILE, CATEGORIES, FAQS, OPERATING_HOURS, PRIMARY_OUTLET, SeedPrice, SeedService, SERVICE_AREAS (+36 more)

### Community 25 - "requireRole"
Cohesion: 0.26
Nodes (11): express, AdminRoleName, AuthContext, getAuth(), UnauthenticatedError, Authenticate, createRequireAuth(), buildApp() (+3 more)

### Community 26 - "catalog.admin.controller.ts"
Cohesion: 0.23
Nodes (14): CatalogAdminController, validateCreateCategory, validateCreatePrice, validateCreateService, validateId, validateListCategories, validateListServices, validateReorder (+6 more)

### Community 27 - "prisma.config.ts"
Cohesion: 0.30
Nodes (4): engines, node, dotenv, prisma

### Community 28 - "outlets.admin.schema.ts"
Cohesion: 0.14
Nodes (16): MAX_RUPIAH, rupiahSchema, CreateOutletBody, CreateServiceAreaBody, hoursEntry, idParams, latitude, listOutletsQuery (+8 more)

### Community 29 - "business-profile/index.ts"
Cohesion: 0.25
Nodes (10): whatsappUrl(), BusinessProfileDto, toBusinessProfileDto(), BusinessProfileRepository, BusinessProfileRow, createBusinessProfileRepository(), ProfileClient, ContactDefaults (+2 more)

### Community 30 - "gallery/index.ts"
Cohesion: 0.20
Nodes (13): createGalleryController(), GalleryController, validateGalleryQuery, GalleryItemDto, toGalleryItemDto(), createGalleryPublicRouter(), createGalleryRepository(), GalleryClient (+5 more)

### Community 31 - "faqs/index.ts"
Cohesion: 0.25
Nodes (10): createFaqsController(), FaqsController, FaqDto, toFaqDto(), createFaqsPublicRouter(), createFaqsRepository(), FaqsClient, FaqsRepository (+2 more)

### Community 32 - "business-profile.admin.service.ts"
Cohesion: 0.13
Nodes (20): BusinessProfileAdminDto, toBusinessProfileAdminDto(), adminSelect, BusinessProfileAdminRepository, BusinessProfileAdminRow, BusinessProfileChanges, createBusinessProfileAdminRepository(), ProfileDb (+12 more)

### Community 33 - "outlets.mapper.ts"
Cohesion: 0.13
Nodes (19): 11. Google Maps location, AddressParts, formatFullAddress(), base, directionsUrl(), Point, searchUrl(), withPlaceId() (+11 more)

### Community 34 - "media.service.ts"
Cohesion: 0.17
Nodes (14): MediaAdminDto, toMediaAdminDto(), MediaNotConfiguredError, MediaAdminRow, ALLOWED_FORMATS, createMediaService(), MAX_BYTES, MediaService (+6 more)

### Community 35 - "testimonials.admin.service.ts"
Cohesion: 0.13
Nodes (20): definedFields(), toTestimonialAdminDto(), createTestimonialsAdminRepository(), Status, TestimonialAdminRow, TestimonialChanges, TestimonialData, TestimonialsAdminRepository (+12 more)

### Community 36 - "auth.service.ts"
Cohesion: 0.13
Nodes (17): DbTransaction, auditService, AuthDb, AuthRepository, createAuthRepository(), NewSession, userSelect, AuthServiceDeps (+9 more)

### Community 38 - "catalog.admin.service.ts"
Cohesion: 0.15
Nodes (16): atLeastOneFieldRule, CreateCategoryBody, CreatePriceBody, CreateServiceBody, idParams, ListCategoriesQuery, ListServicesQuery, PRICE_UNITS (+8 more)

### Community 39 - "ok"
Cohesion: 0.05
Nodes (82): getActor(), created(), noContent(), ok(), PageInput, paginated(), buildApp(), requireRole() (+74 more)

### Community 40 - "catalog/index.ts"
Cohesion: 0.10
Nodes (32): CatalogController, createCatalogController(), validateServiceSlug, validateServicesQuery, CardRow, CategoryDto, PriceDto, PriceRow (+24 more)

### Community 41 - "faqs.admin.service.ts"
Cohesion: 0.14
Nodes (19): FaqAdminDto, toFaqAdminDto(), createFaqsAdminRepository(), FaqAdminRow, FaqChanges, FaqData, FaqsAdminRepository, FaqsDb (+11 more)

### Community 42 - "media/index.ts"
Cohesion: 0.23
Nodes (8): runInTransaction(), MediaStorage, createMediaAdminRouter(), MediaOverrides, createMediaAdminRouter(), MediaRow, mediaSelect, createMediaRepository()

### Community 43 - "outlets.admin.service.test.ts"
Cohesion: 0.12
Nodes (22): areaSelect, createOutletsAdminRepository(), HoursRow, OutletAdminDetailRow, OutletAdminRow, OutletChanges, OutletData, OutletsAdminRepository (+14 more)

### Community 44 - "outlets.admin.controller.ts"
Cohesion: 0.24
Nodes (13): OutletsAdminController, validateAreaId, validateCreate, validateCreateArea, validateHours, validateId, validateList, validateReorder (+5 more)

### Community 45 - "promotions/index.ts"
Cohesion: 0.22
Nodes (13): createPromotionsController(), PromotionsController, PromotionDto, toPromotionDto(), createPromotionsPublicRouter(), createPromotionsRepository(), PromotionRow, PromotionsClient (+5 more)

### Community 46 - "catalog.admin.service.ts"
Cohesion: 0.16
Nodes (20): slugify(), CategoryAdminDto, PriceAdminDto, ServiceAdminDetailDto, ServiceAdminDto, toCategoryAdminDto(), toPriceAdminDto(), toServiceAdminDetailDto() (+12 more)

### Community 47 - "errorHandler"
Cohesion: 0.24
Nodes (10): errorHandler(), httpLogger, createOriginCheck(), STATE_CHANGING, ALLOWED, buildApp(), REQUEST_ID_HEADER, requestId() (+2 more)

### Community 48 - "AppError"
Cohesion: 0.13
Nodes (17): 8. Phase 1 — scaffold and core (implemented 2026-10-21), AppError, ConflictError, ForbiddenError, NotFoundError, PayloadTooLargeError, RateLimitedError, ValidationError (+9 more)

### Community 49 - "create-app.ts"
Cohesion: 0.16
Nodes (19): @upstash/ratelimit, createAdminRouter(), createApp(), CreateAppOptions, isAdminPath(), appWith(), createPublicRouter(), notFound() (+11 more)

### Community 50 - "structured-data.ts"
Cohesion: 0.20
Nodes (12): OutletDetailDto, OutletDto, SiteBundleDto, buildStructuredData(), formatRupiah(), PriceRange, priceRangeText(), SCHEMA_DAYS (+4 more)

### Community 51 - "Jesi Laundry — Backend API Specification"
Cohesion: 0.15
Nodes (12): 0. How to work (instructions for Claude Code), 12. Phases, 13. Definition of done (every phase), 14. Open decisions — TODO(owner), 1. Context and goals, 2. Tech stack, 4. Architecture rules, 5. API conventions (+4 more)

### Community 52 - "outlets/index.ts"
Cohesion: 0.26
Nodes (10): BusinessProfileService, createOutletsController(), OutletsController, validateOutletSlug, createOutletsPublicRouter(), createOutletsRepository(), OutletsRepository, OutletsService (+2 more)

### Community 53 - "TransactionRunner"
Cohesion: 0.36
Nodes (12): TransactionRunner, AdminUsersServiceDeps, AuditService, BusinessProfileAdminServiceDeps, CatalogAdminServiceDeps, GalleryAdminServiceDeps, InquiriesAdminServiceDeps, AssertMediaExists (+4 more)

### Community 54 - "gallery.admin.service.test.ts"
Cohesion: 0.15
Nodes (17): toGalleryItemAdminDto(), createGalleryAdminRepository(), GalleryAdminRepository, GalleryDb, GalleryItemAdminRow, GalleryItemChanges, GalleryItemData, itemSelect (+9 more)

### Community 55 - "auth/index.ts"
Cohesion: 0.22
Nodes (13): 9. Phase 2 — database (implemented 2026-10-21), ARGON2_OPTIONS, getDummyPasswordHash(), hashPassword(), verifyPassword(), ChangePasswordBody, LoginBody, MAX_PASSWORD_LENGTH (+5 more)

### Community 56 - "media.repository.ts"
Cohesion: 0.21
Nodes (9): createAssertMediaExists(), setup(), adminSelect, MAX_USAGES_LISTED, MediaDb, MediaRepository, MediaUsage, MediaUsageType (+1 more)

### Community 57 - "create-public-router.ts"
Cohesion: 0.16
Nodes (12): PUBLIC_RATE_LIMIT, rateLimit(), RateLimitOptions, buildApp(), logger, catalogPublicRouter, faqsPublicRouter, galleryPublicRouter (+4 more)

### Community 58 - "create-admin-router.ts"
Cohesion: 0.18
Nodes (10): adminUsersAdminRouter, auditAdminRouter, siteAdminRouter, catalogAdminRouter, faqsAdminRouter, galleryAdminRouter, inquiriesAdminRouter, outletsAdminRouter (+2 more)

### Community 59 - "reorder.ts"
Cohesion: 0.39
Nodes (6): applyReorder(), findUnknownIds(), MAX_REORDER_IDS, ReorderBody, createFaqsAdminService(), createGalleryAdminService()

### Community 60 - "promotions.admin.service.ts"
Cohesion: 0.12
Nodes (23): PromotionAdminDto, promotionState(), toPromotionAdminDto(), createPromotionsAdminRepository(), PromotionAdminRow, PromotionChanges, PromotionData, PromotionsAdminRepository (+15 more)

### Community 61 - "transaction.ts"
Cohesion: 0.27
Nodes (6): adapter, prisma, TRANSACTION_OPTIONS, createAdminUsersRepository(), service, sessionRevoker

### Community 62 - "13. Phase 6 — admin content and media"
Cohesion: 0.40
Nodes (5): 13.1 — `admin:reset-password` (implemented 2026-10-21), 13.3 — Business profile and outlets (implemented 2026-10-21), 13.5 — Testimonials, gallery, FAQs, promotions (implemented 2026-10-22), 13. Phase 6 — admin content and media, recoverAdminAccount()

### Community 63 - "9. Database"
Cohesion: 0.29
Nodes (7): 9.1 Conventions, 9.2 Prisma configuration, 9.3 Enums — `prisma/schema/enums.prisma`, 9.4 Models (one file each), 9.5 Relationship summary, 9.6 Seed — `prisma/seed.ts`, 9. Database

### Community 64 - "cache.ts"
Cohesion: 0.57
Nodes (5): NO_STORE, noStore(), PUBLIC_CACHE_CONTROL, publicCache(), buildApp()

### Community 65 - "2. Dependencies (verified versions)"
Cohesion: 0.50
Nodes (3): 2. Dependencies (verified versions), Dev, Runtime

### Community 66 - "testimonials.admin.controller.ts"
Cohesion: 0.17
Nodes (17): TestimonialsAdminController, validateCreate, validateId, validateList, validateReorder, validateStatus, validateUpdate, CreateTestimonialBody (+9 more)

### Community 67 - "admin-users.schema.ts"
Cohesion: 0.31
Nodes (8): adminUserParams, CreateAdminUserBody, email, listAdminUsersQuery, resetPasswordBody, role, validCreate, UpdateAdminUserBody

### Community 68 - "10. Modules and endpoints"
Cohesion: 0.50
Nodes (4): 10.1 Public (`/api/v1`), CDN-cached unless noted, 10.2 Admin (`/api/v1/admin`), session required, no-store, 10.3 Internal, 10. Modules and endpoints

### Community 71 - "SKILL.md"
Cohesion: 0.25
Nodes (7): Before saying "done", Defaults (a project's spec or CLAUDE.md overrides these), Never, Rules, Security, Serverless (Vercel) specifics, Structure: modular monolith

### Community 73 - "upstash-rate-limiter.test.ts"
Cohesion: 0.40
Nodes (5): @upstash/redis, constructed, constructor(), limit, slidingWindow

### Community 74 - "time.ts"
Cohesion: 0.48
Nodes (5): hhmmSchema, hhmmToMinutes(), isoDateTimeSchema, minutesToHHmm(), OperatingHoursBody

## Knowledge Gaps
- **8 isolated node(s):** `@prisma/client`, `@types/cors`, `@types/express`, `@types/node`, `@types/supertest` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 462 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `catalog.admin.repository.ts`, `Jesi Laundry API — Phase 0 Plan`, `outlets.admin.service.ts`, `package.json`, `inquiries/index.ts`, `site.service.ts`, `auth.controller.ts`, `audit/index.ts`, `vitest`, `zod`, `cloudinary-storage.ts`, `media/index.ts`, `pagination.ts`, `transaction.ts`, `env.ts`, `requireRole`, `outlets.admin.schema.ts`, `business-profile/index.ts`, `business-profile.admin.service.ts`, `outlets.mapper.ts`, `media.service.ts`, `testimonials.admin.service.ts`, `auth.service.ts`, `global-setup.ts`, `catalog.admin.service.ts`, `ok`, `catalog/index.ts`, `faqs.admin.service.ts`, `outlets.admin.service.test.ts`, `promotions/index.ts`, `errorHandler`, `AppError`, `create-app.ts`, `structured-data.ts`, `gallery.admin.service.test.ts`, `auth/index.ts`, `media.repository.ts`, `create-public-router.ts`, `reorder.ts`, `promotions.admin.service.ts`, `cache.ts`, `testimonials.admin.controller.ts`, `admin-users.schema.ts`, `upstash-rate-limiter.test.ts`, `time.ts`?**
  _High betweenness centrality (0.209) - this node is a cross-community bridge._
- **What connects `@prisma/client`, `@types/cors`, `@types/express` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `catalog.admin.repository.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10591133004926108 - nodes in this community are weakly interconnected._
- **Why does `express` connect `requireRole` to `package.json`, `inquiries/index.ts`, `site.service.ts`, `auth.controller.ts`, `audit/index.ts`, `media/index.ts`, `vitest`, `env.ts`, `catalog.admin.controller.ts`, `gallery/index.ts`, `faqs/index.ts`, `ok`, `catalog/index.ts`, `media/index.ts`, `outlets.admin.controller.ts`, `promotions/index.ts`, `errorHandler`, `AppError`, `create-app.ts`, `outlets/index.ts`, `auth/index.ts`, `create-public-router.ts`, `create-admin-router.ts`, `cache.ts`, `testimonials.admin.controller.ts`?**
  _High betweenness centrality (0.129) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.09116809116809117 - nodes in this community are weakly interconnected._
- **Why does `devDependencies` connect `devDependencies` to `package.json`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._
- **Should `compilerOptions` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._