# Graph Report - server  (2026-10-21)

## Corpus Check
- 216 files · ~61,382 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 24 file(s) not represented in the graph (top: .prisma 19, (none) 3, .example 1)

## Summary
- 973 nodes · 2586 edges · 42 communities (40 shown, 2 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 63 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `04531779`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- require-auth.test.ts
- Jesi Laundry — Backend API Specification
- Jesi Laundry API — Phase 0 Plan
- env.ts
- package.json
- compilerOptions
- devDependencies
- inquiries/index.ts
- site.service.ts
- scripts
- dependencies
- express
- Jesi Laundry API
- .prettierrc.json
- auth.service.ts
- vercel.json
- vitest
- inquiries.schema.ts
- Database
- outlets/index.ts
- media/index.ts
- vitest
- pagination.ts
- admin-users.controller.ts
- health/index.ts
- app-error.ts
- upstash-rate-limiter.test.ts
- prisma.config.ts
- catalog.mapper.ts
- business-profile/index.ts
- structured-data.ts
- faqs/index.ts
- catalog.repository.ts
- outlets.mapper.ts
- NotFoundError
- catalog/index.ts
- prisma-errors.ts
- global-setup.ts
- SKILL.md
- origin-check.test.ts
- validate.ts
- 9. Database

## God Nodes (most connected - your core abstractions)
1. `vitest` - 58 edges
2. `express` - 55 edges
3. `RateLimiter` - 24 edges
4. `NotFoundError` - 22 edges
5. `supertest` - 20 edges
6. `ok()` - 20 edges
7. `hashIp()` - 19 edges
8. `AppError` - 18 edges
9. `createApp()` - 17 edges
10. `createAuthModule()` - 17 edges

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

## Communities (42 total, 2 thin omitted)

### Community 0 - "require-auth.test.ts"
Cohesion: 0.21
Nodes (14): 12. Phase 5 — auth and admin core (implemented 2026-10-21), 3. Project structure, AdminRoleName, AuthContext, getAuth(), UnauthenticatedError, Authenticate, createRequireAuth() (+6 more)

### Community 1 - "Jesi Laundry — Backend API Specification"
Cohesion: 0.11
Nodes (17): 0. How to work (instructions for Claude Code), 10.1 Public (`/api/v1`), CDN-cached unless noted, 10.2 Admin (`/api/v1/admin`), session required, no-store, 10.3 Internal, 10. Modules and endpoints, 11. Google Maps location, 12. Phases, 13. Definition of done (every phase) (+9 more)

### Community 2 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.07
Nodes (25): 0. Phase 0 outcome, 10. Phase 3 — public read API (implemented 2026-10-21), 13.1 — `admin:reset-password` (implemented 2026-10-21), 13. Phase 6 — admin content and media, 1. Owner decisions (approved 2026-10-21), 2. Dependencies (verified versions), 3. Spec deviations required by current docs, 4. Deployment topology (D4) (+17 more)

### Community 3 - "env.ts"
Cohesion: 0.08
Nodes (26): BUSINESS_PROFILE, CATEGORIES, FAQS, OPERATING_HOURS, PRIMARY_OUTLET, SeedPrice, SeedService, SERVICE_AREAS (+18 more)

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
Cohesion: 0.07
Nodes (44): createDisabledTurnstileVerifier(), createTurnstileVerifier(), SiteverifyResponse, build(), logger, TURNSTILE_VERIFY_URL, TurnstileOptions, TurnstileVerifier (+36 more)

### Community 8 - "site.service.ts"
Cohesion: 0.16
Nodes (16): catalogService, faqsService, outletsService, promotionsService, sitePublicRouter, siteService, createSiteController(), SiteController (+8 more)

### Community 9 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, admin:reset-password, db:deploy, db:generate, db:migrate, db:seed, db:studio, dev:node (+7 more)

### Community 10 - "dependencies"
Cohesion: 0.14
Nodes (14): dependencies, cors, express, helmet, @node-rs/argon2, pino, pino-http, @prisma/adapter-neon (+6 more)

### Community 11 - "express"
Cohesion: 0.05
Nodes (69): express, pino, @upstash/ratelimit, AuthUser, RateLimitedError, NO_STORE, noStore(), PUBLIC_CACHE_CONTROL (+61 more)

### Community 12 - "Jesi Laundry API"
Cohesion: 0.33
Nodes (5): Code rules (details in spec §4–§7), Commands, graphify, Jesi Laundry API, Working rules

### Community 13 - ".prettierrc.json"
Cohesion: 0.40
Nodes (4): printWidth, semi, singleQuote, trailingComma

### Community 14 - "auth.service.ts"
Cohesion: 0.06
Nodes (48): @prisma/adapter-neon, adapter, prisma, DbTransaction, TRANSACTION_OPTIONS, TransactionRunner, sha256Hex(), generateSessionToken() (+40 more)

### Community 16 - "vitest"
Cohesion: 0.22
Nodes (3): modelFiles, NON_MODEL_FILES, SCHEMA_DIR

### Community 17 - "inquiries.schema.ts"
Cohesion: 0.22
Nodes (12): zod, normalizeIndonesianPhone(), phoneSchema, withoutTrunkZero(), multiLine(), removeControlChars(), singleLine(), createCreateInquiryBody() (+4 more)

### Community 18 - "Database"
Cohesion: 0.29
Nodes (6): Conventions, Database, Entity relationship diagram, Relationships and delete behavior, Retention (spec §7), Working with the database

### Community 19 - "outlets/index.ts"
Cohesion: 0.16
Nodes (17): BusinessProfileService, businessProfileService, outletsPublicRouter, createOutletsController(), OutletsController, validateOutletSlug, createOutletsPublicRouter(), createOutletsRepository() (+9 more)

### Community 20 - "media/index.ts"
Cohesion: 0.06
Nodes (49): createGalleryController(), GalleryController, validateGalleryQuery, GalleryItemDto, toGalleryItemDto(), createGalleryPublicRouter(), createGalleryRepository(), GalleryClient (+41 more)

### Community 21 - "vitest"
Cohesion: 0.10
Nodes (57): 9. Phase 2 — database (implemented 2026-10-21), supertest, vitest, runInTransaction(), createMemoryRateLimiter(), MemoryRateLimiterOptions, build(), RateLimitResult (+49 more)

### Community 22 - "pagination.ts"
Cohesion: 0.20
Nodes (9): DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, Pagination, paginationQuery, toSkipTake(), booleanFlag, slugParams, slugSchema (+1 more)

### Community 23 - "admin-users.controller.ts"
Cohesion: 0.07
Nodes (46): created(), noContent(), ok(), PageInput, paginated(), buildApp(), createAdminUsersAdminRouter(), AdminUsersController (+38 more)

### Community 24 - "health/index.ts"
Cohesion: 0.16
Nodes (17): createHealthController(), HealthController, createHealthPublicRouter(), createHealthRepository(), DB_PING_TIMEOUT_MS, HealthRepository, PingClient, DbStatus (+9 more)

### Community 25 - "app-error.ts"
Cohesion: 0.22
Nodes (11): 11. Phase 4 — inquiries (implemented 2026-10-21), 8. Phase 1 — scaffold and core (implemented 2026-10-21), AppError, BotCheckFailedError, PayloadTooLargeError, ValidationError, ERROR_STATUS, ErrorCode (+3 more)

### Community 26 - "upstash-rate-limiter.test.ts"
Cohesion: 0.40
Nodes (5): @upstash/redis, constructed, constructor(), limit, slidingWindow

### Community 27 - "prisma.config.ts"
Cohesion: 0.30
Nodes (4): engines, node, dotenv, prisma

### Community 28 - "catalog.mapper.ts"
Cohesion: 0.21
Nodes (15): CardRow, CategoryDto, PriceDto, PriceRow, ServiceCardDto, ServiceDetailDto, ServiceDto, toCategoryDto() (+7 more)

### Community 29 - "business-profile/index.ts"
Cohesion: 0.25
Nodes (10): whatsappUrl(), BusinessProfileDto, toBusinessProfileDto(), BusinessProfileRepository, BusinessProfileRow, createBusinessProfileRepository(), ProfileClient, ContactDefaults (+2 more)

### Community 30 - "structured-data.ts"
Cohesion: 0.22
Nodes (11): OutletDetailDto, OutletDto, buildStructuredData(), formatRupiah(), PriceRange, priceRangeText(), SCHEMA_DAYS, StructuredDataInput (+3 more)

### Community 31 - "faqs/index.ts"
Cohesion: 0.23
Nodes (11): createFaqsController(), FaqsController, FaqDto, toFaqDto(), createFaqsPublicRouter(), createFaqsRepository(), FaqsClient, FaqsRepository (+3 more)

### Community 32 - "catalog.repository.ts"
Cohesion: 0.16
Nodes (12): CatalogClient, CatalogRepository, CategoryRow, priceSelect, serviceCardSelect, ServiceFilter, ServiceRow, serviceSelect (+4 more)

### Community 33 - "outlets.mapper.ts"
Cohesion: 0.17
Nodes (13): AddressParts, formatFullAddress(), base, directionsUrl(), Point, searchUrl(), withPlaceId(), minutesToHHmm() (+5 more)

### Community 34 - "NotFoundError"
Cohesion: 0.27
Nodes (9): NotFoundError, errorHandler(), buildApp(), httpLogger, buildApp(), REQUEST_ID_HEADER, requestId(), buildApp() (+1 more)

### Community 35 - "catalog/index.ts"
Cohesion: 0.27
Nodes (9): CatalogController, createCatalogController(), validateServiceSlug, validateServicesQuery, createCatalogPublicRouter(), createCatalogRepository(), serviceSlugParams, CatalogService (+1 more)

### Community 36 - "prisma-errors.ts"
Cohesion: 0.31
Nodes (5): ConflictError, isPrismaKnownError(), mapPrismaError(), PrismaKnownError, assertNotLastOwner()

### Community 38 - "SKILL.md"
Cohesion: 0.25
Nodes (7): Before saying "done", Defaults (a project's spec or CLAUDE.md overrides these), Never, Rules, Security, Serverless (Vercel) specifics, Structure: modular monolith

### Community 39 - "origin-check.test.ts"
Cohesion: 0.36
Nodes (5): ForbiddenError, createOriginCheck(), STATE_CHANGING, ALLOWED, buildApp()

### Community 40 - "validate.ts"
Cohesion: 0.29
Nodes (7): PARTS, readPart(), RequestPart, RequestSchemas, validate(), ValidatedInput, ValidationIssue

### Community 41 - "9. Database"
Cohesion: 0.29
Nodes (7): 9.1 Conventions, 9.2 Prisma configuration, 9.3 Enums — `prisma/schema/enums.prisma`, 9.4 Models (one file each), 9.5 Relationship summary, 9.6 Seed — `prisma/seed.ts`, 9. Database

## Knowledge Gaps
- **8 isolated node(s):** `@prisma/client`, `@types/cors`, `@types/express`, `@types/node`, `@types/supertest` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 306 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `require-auth.test.ts`, `Jesi Laundry API — Phase 0 Plan`, `env.ts`, `package.json`, `inquiries/index.ts`, `site.service.ts`, `express`, `auth.service.ts`, `vitest`, `inquiries.schema.ts`, `outlets/index.ts`, `media/index.ts`, `pagination.ts`, `admin-users.controller.ts`, `health/index.ts`, `upstash-rate-limiter.test.ts`, `business-profile/index.ts`, `structured-data.ts`, `catalog.repository.ts`, `outlets.mapper.ts`, `NotFoundError`, `prisma-errors.ts`, `global-setup.ts`, `origin-check.test.ts`?**
  _High betweenness centrality (0.224) - this node is a cross-community bridge._
- **What connects `@prisma/client`, `@types/cors`, `@types/express` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Jesi Laundry — Backend API Specification` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Why does `express` connect `express` to `require-auth.test.ts`, `NotFoundError`, `catalog/index.ts`, `package.json`, `origin-check.test.ts`, `validate.ts`, `inquiries/index.ts`, `site.service.ts`, `auth.service.ts`, `outlets/index.ts`, `media/index.ts`, `vitest`, `admin-users.controller.ts`, `health/index.ts`, `app-error.ts`, `faqs/index.ts`?**
  _High betweenness centrality (0.133) - this node is a cross-community bridge._
- **Should `Jesi Laundry API — Phase 0 Plan` be split into smaller, more focused modules?**
  _Cohesion score 0.0748663101604278 - nodes in this community are weakly interconnected._
- **Why does `Jesi Laundry — Backend API Specification` connect `Jesi Laundry — Backend API Specification` to `require-auth.test.ts`, `9. Database`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._
- **Should `env.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08253968253968254 - nodes in this community are weakly interconnected._