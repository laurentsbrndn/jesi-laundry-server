# Graph Report - server  (2026-10-21)

## Corpus Check
- 232 files · ~70,274 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 24 file(s) not represented in the graph (top: .prisma 19, (none) 3, .example 1)

## Summary
- 1065 nodes · 2888 edges · 45 communities (41 shown, 4 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 68 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d87e8f17`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- create-app.ts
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
- catalog.mapper.ts
- business-profile/index.ts
- structured-data.ts
- faqs/index.ts
- catalog.repository.ts
- outlets.mapper.ts
- media.service.ts
- catalog/index.ts
- auth.service.ts
- global-setup.ts
- SKILL.md
- gallery.controller.ts
- admin-users.controller.ts
- media.service.test.ts
- promotions/index.ts
- pagination.ts
- engines

## God Nodes (most connected - your core abstractions)
1. `vitest` - 63 edges
2. `express` - 59 edges
3. `NotFoundError` - 24 edges
4. `RateLimiter` - 24 edges
5. `ok()` - 22 edges
6. `supertest` - 21 edges
7. `AppError` - 20 edges
8. `hashIp()` - 20 edges
9. `ValidationError` - 19 edges
10. `env` - 18 edges

## Surprising Connections (you probably didn't know these)
- `Rules` --references--> `AppError`  [INFERRED]
  .claude/skills/express-modular-backend/SKILL.md → src/core/errors/app-error.ts
- `4. Deployment topology (D4)` --references--> `getClientIp()`  [INFERRED]
  docs/PLAN.md → src/core/http/client-ip.ts
- `5. Risks` --references--> `Mailer`  [INFERRED]
  docs/PLAN.md → src/core/mail/mailer.ts
- `5. API conventions` --references--> `requestId()`  [INFERRED]
  docs/PROMPT_JESI_LAUNDRY_BACKEND.md → src/core/middleware/request-id.ts
- `10. Phase 3 — public read API (implemented 2026-10-21)` --references--> `hashIp()`  [INFERRED]
  docs/PLAN.md → src/core/security/hash.ts

## Import Cycles
- None detected.

## Communities (45 total, 4 thin omitted)

### Community 0 - "create-app.ts"
Cohesion: 0.06
Nodes (55): 8. Phase 1 — scaffold and core (implemented 2026-10-21), 12. Phases, AdminRoleName, AuthContext, AuthUser, getAuth(), AppError, ForbiddenError (+47 more)

### Community 1 - "Jesi Laundry — Backend API Specification"
Cohesion: 0.08
Nodes (24): 0. How to work (instructions for Claude Code), 10.1 Public (`/api/v1`), CDN-cached unless noted, 10.2 Admin (`/api/v1/admin`), session required, no-store, 10.3 Internal, 10. Modules and endpoints, 13. Definition of done (every phase), 14. Open decisions — TODO(owner), 1. Context and goals (+16 more)

### Community 2 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.07
Nodes (25): 0. Phase 0 outcome, 10. Phase 3 — public read API (implemented 2026-10-21), 13.1 — `admin:reset-password` (implemented 2026-10-21), 13. Phase 6 — admin content and media, 1. Owner decisions (approved 2026-10-21), 2. Dependencies (verified versions), 3. Spec deviations required by current docs, 4. Deployment topology (D4) (+17 more)

### Community 3 - "env.ts"
Cohesion: 0.08
Nodes (26): BUSINESS_PROFILE, CATEGORIES, FAQS, OPERATING_HOURS, PRIMARY_OUTLET, SeedPrice, SeedService, SERVICE_AREAS (+18 more)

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
Nodes (47): 11. Phase 4 — inquiries (implemented 2026-10-21), pino, createDisabledTurnstileVerifier(), createTurnstileVerifier(), SiteverifyResponse, build(), logger, TURNSTILE_VERIFY_URL (+39 more)

### Community 8 - "site.service.ts"
Cohesion: 0.13
Nodes (21): BusinessProfileService, catalogService, faqsService, outletsService, OutletsService, promotionsService, sitePublicRouter, siteService (+13 more)

### Community 9 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, admin:reset-password, db:deploy, db:generate, db:migrate, db:seed, db:studio, dev:node (+7 more)

### Community 10 - "dependencies"
Cohesion: 0.13
Nodes (15): dependencies, cloudinary, cors, express, helmet, @node-rs/argon2, pino, pino-http (+7 more)

### Community 11 - "express"
Cohesion: 0.07
Nodes (54): express, @upstash/ratelimit, getActor(), RateLimitedError, getClientIp(), decode(), parseCookies(), entries() (+46 more)

### Community 12 - "Jesi Laundry API"
Cohesion: 0.33
Nodes (5): Code rules (details in spec §4–§7), Commands, graphify, Jesi Laundry API, Working rules

### Community 13 - ".prettierrc.json"
Cohesion: 0.40
Nodes (4): printWidth, semi, singleQuote, trailingComma

### Community 14 - "audit/index.ts"
Cohesion: 0.14
Nodes (20): DbTransaction, AuditController, createAuditController(), validateAuditLogsQuery, AuditLogDto, toAuditLogDto(), AuditAction, AuditDb (+12 more)

### Community 16 - "vitest"
Cohesion: 0.22
Nodes (3): modelFiles, NON_MODEL_FILES, SCHEMA_DIR

### Community 17 - "inquiries.schema.ts"
Cohesion: 0.22
Nodes (12): zod, normalizeIndonesianPhone(), phoneSchema, withoutTrunkZero(), multiLine(), removeControlChars(), singleLine(), createCreateInquiryBody() (+4 more)

### Community 18 - "Database"
Cohesion: 0.29
Nodes (6): Conventions, Database, Entity relationship diagram, Relationships and delete behavior, Retention (spec §7), Working with the database

### Community 19 - "cloudinary-storage.ts"
Cohesion: 0.09
Nodes (21): 13.2 — Media (implemented 2026-10-21), cloudinary, CloudinaryCredentials, CloudinarySdk, CloudinaryStorageOptions, createCloudinaryStorage(), describe(), destroyResponse (+13 more)

### Community 20 - "media/index.ts"
Cohesion: 0.16
Nodes (19): BusinessProfileDto, MediaDto, MediaRow, mediaSelect, toMediaDto(), toNullableMediaDto(), PromotionDto, toPromotionDto() (+11 more)

### Community 21 - "vitest"
Cohesion: 0.08
Nodes (65): 12. Phase 5 — auth and admin core (implemented 2026-10-21), 9. Phase 2 — database (implemented 2026-10-21), supertest, vitest, runInTransaction(), createMemoryRateLimiter(), MemoryRateLimiterOptions, build() (+57 more)

### Community 22 - "pagination.ts"
Cohesion: 0.38
Nodes (4): booleanFlag, slugParams, slugSchema, testimonialsQuery

### Community 23 - "admin-users.service.ts"
Cohesion: 0.11
Nodes (25): Actor, AdminUserDto, toAdminUserDto(), AdminUserChanges, AdminUserFilter, AdminUserRow, AdminUsersDb, adminUserSelect (+17 more)

### Community 24 - "health/index.ts"
Cohesion: 0.18
Nodes (14): createHealthController(), HealthController, createHealthPublicRouter(), DB_PING_TIMEOUT_MS, DbStatus, HealthDto, createHealthService(), HealthService (+6 more)

### Community 25 - "app-error.ts"
Cohesion: 0.32
Nodes (4): ConflictError, ERROR_STATUS, ErrorCode, assertNotLastOwner()

### Community 26 - "upstash-rate-limiter.test.ts"
Cohesion: 0.40
Nodes (5): @upstash/redis, constructed, constructor(), limit, slidingWindow

### Community 28 - "catalog.mapper.ts"
Cohesion: 0.26
Nodes (13): CardRow, CategoryDto, PriceDto, PriceRow, ServiceCardDto, ServiceDetailDto, ServiceDto, toCategoryDto() (+5 more)

### Community 29 - "business-profile/index.ts"
Cohesion: 0.19
Nodes (12): adapter, prisma, toBusinessProfileDto(), BusinessProfileRepository, BusinessProfileRow, createBusinessProfileRepository(), ProfileClient, ContactDefaults (+4 more)

### Community 30 - "structured-data.ts"
Cohesion: 0.24
Nodes (10): OutletDto, buildStructuredData(), formatRupiah(), PriceRange, priceRangeText(), SCHEMA_DAYS, StructuredDataInput, input (+2 more)

### Community 31 - "faqs/index.ts"
Cohesion: 0.23
Nodes (11): createFaqsController(), FaqsController, FaqDto, toFaqDto(), createFaqsPublicRouter(), createFaqsRepository(), FaqsClient, FaqsRepository (+3 more)

### Community 32 - "catalog.repository.ts"
Cohesion: 0.16
Nodes (13): CatalogClient, CatalogRepository, CategoryRow, priceSelect, serviceCardSelect, ServiceDetailRow, ServiceFilter, ServiceRow (+5 more)

### Community 33 - "outlets.mapper.ts"
Cohesion: 0.10
Nodes (25): 11. Google Maps location, AddressParts, formatFullAddress(), base, directionsUrl(), Point, searchUrl(), withPlaceId() (+17 more)

### Community 34 - "media.service.ts"
Cohesion: 0.14
Nodes (18): TransactionRunner, AdminUsersServiceDeps, AuditService, AuthServiceDeps, MediaAdminDto, toMediaAdminDto(), adminSelect, createMediaRepository() (+10 more)

### Community 35 - "catalog/index.ts"
Cohesion: 0.27
Nodes (9): CatalogController, createCatalogController(), validateServiceSlug, validateServicesQuery, createCatalogPublicRouter(), createCatalogRepository(), serviceSlugParams, CatalogService (+1 more)

### Community 36 - "auth.service.ts"
Cohesion: 0.12
Nodes (14): TRANSACTION_OPTIONS, AuthDb, AuthRepository, NewSession, userSelect, Authenticated, INVALID_CREDENTIALS_MESSAGE, PasswordHasher (+6 more)

### Community 38 - "SKILL.md"
Cohesion: 0.25
Nodes (7): Before saying "done", Defaults (a project's spec or CLAUDE.md overrides these), Never, Rules, Security, Serverless (Vercel) specifics, Structure: modular monolith

### Community 39 - "gallery.controller.ts"
Cohesion: 0.19
Nodes (13): createGalleryController(), GalleryController, validateGalleryQuery, GalleryItemDto, toGalleryItemDto(), createGalleryPublicRouter(), createGalleryRepository(), GalleryClient (+5 more)

### Community 40 - "admin-users.controller.ts"
Cohesion: 0.06
Nodes (51): created(), noContent(), ok(), PageInput, paginated(), buildApp(), PARTS, readPart() (+43 more)

### Community 41 - "media.service.test.ts"
Cohesion: 0.17
Nodes (12): ValidationError, MediaNotConfiguredError, createMediaService(), ACTOR, NOW, row(), setup(), TX (+4 more)

### Community 42 - "promotions/index.ts"
Cohesion: 0.22
Nodes (12): promotionsPublicRouter, createPromotionsController(), PromotionsController, createPromotionsPublicRouter(), createPromotionsRepository(), PromotionRow, PromotionsClient, PromotionsRepository (+4 more)

### Community 43 - "pagination.ts"
Cohesion: 0.29
Nodes (6): DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, Pagination, paginationQuery, toSkipTake(), isoDate

## Knowledge Gaps
- **8 isolated node(s):** `@prisma/client`, `@types/cors`, `@types/express`, `@types/node`, `@types/supertest` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 337 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `create-app.ts`, `Jesi Laundry API — Phase 0 Plan`, `env.ts`, `package.json`, `inquiries/index.ts`, `site.service.ts`, `express`, `audit/index.ts`, `vitest`, `inquiries.schema.ts`, `cloudinary-storage.ts`, `media/index.ts`, `pagination.ts`, `admin-users.service.ts`, `health/index.ts`, `upstash-rate-limiter.test.ts`, `structured-data.ts`, `catalog.repository.ts`, `outlets.mapper.ts`, `auth.service.ts`, `global-setup.ts`, `admin-users.controller.ts`, `media.service.test.ts`, `promotions/index.ts`, `pagination.ts`?**
  _High betweenness centrality (0.235) - this node is a cross-community bridge._
- **What connects `@prisma/client`, `@types/cors`, `@types/express` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `create-app.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05700852189244784 - nodes in this community are weakly interconnected._
- **Why does `express` connect `express` to `create-app.ts`, `catalog/index.ts`, `package.json`, `gallery.controller.ts`, `admin-users.controller.ts`, `inquiries/index.ts`, `promotions/index.ts`, `site.service.ts`, `audit/index.ts`, `media/index.ts`, `vitest`, `health/index.ts`, `faqs/index.ts`?**
  _High betweenness centrality (0.131) - this node is a cross-community bridge._
- **Should `Jesi Laundry — Backend API Specification` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Why does `devDependencies` connect `devDependencies` to `package.json`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **Should `Jesi Laundry API — Phase 0 Plan` be split into smaller, more focused modules?**
  _Cohesion score 0.0748663101604278 - nodes in this community are weakly interconnected._