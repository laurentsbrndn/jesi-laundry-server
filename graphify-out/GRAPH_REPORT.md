# Graph Report - server  (2026-10-21)

## Corpus Check
- 212 files · ~58,010 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 24 file(s) not represented in the graph (top: .prisma 19, (none) 3, .example 1)

## Summary
- 951 nodes · 2518 edges · 39 communities (35 shown, 4 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 59 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `34c77321`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- error-handler.ts
- Jesi Laundry — Backend API Specification
- Jesi Laundry API — Phase 0 Plan
- prisma.ts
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
- outlets.mapper.ts
- media/index.ts
- vitest
- catalog.mapper.ts
- auth.controller.ts
- admin-users.service.ts
- auth.service.ts
- upstash-rate-limiter.test.ts
- prisma.config.ts
- engines
- business-profile/index.ts
- structured-data.ts
- auth/index.ts
- outlets/index.ts
- maps-url.ts
- turnstile.ts
- inquiries.notification.ts
- resend-mailer.ts
- global-setup.ts
- address.ts

## God Nodes (most connected - your core abstractions)
1. `vitest` - 56 edges
2. `express` - 55 edges
3. `RateLimiter` - 24 edges
4. `supertest` - 20 edges
5. `ok()` - 20 edges
6. `NotFoundError` - 19 edges
7. `hashIp()` - 19 edges
8. `AppError` - 18 edges
9. `createApp()` - 17 edges
10. `createAuthModule()` - 17 edges

## Surprising Connections (you probably didn't know these)
- `4. Deployment topology (D4)` --references--> `getClientIp()`  [INFERRED]
  docs/PLAN.md → src/core/http/client-ip.ts
- `5. API conventions` --references--> `requestId()`  [INFERRED]
  docs/PROMPT_JESI_LAUNDRY_BACKEND.md → src/core/middleware/request-id.ts
- `12. Phases` --references--> `requireRole()`  [INFERRED]
  docs/PROMPT_JESI_LAUNDRY_BACKEND.md → src/core/middleware/require-role.ts
- `10. Phase 3 — public read API (implemented 2026-10-21)` --references--> `hashIp()`  [INFERRED]
  docs/PLAN.md → src/core/security/hash.ts
- `Rules` --references--> `AppError`  [INFERRED]
  .claude/skills/express-modular-backend/SKILL.md → src/core/errors/app-error.ts

## Import Cycles
- None detected.

## Communities (39 total, 4 thin omitted)

### Community 0 - "error-handler.ts"
Cohesion: 0.06
Nodes (52): Before saying "done", Defaults (a project's spec or CLAUDE.md overrides these), Never, Rules, Security, Serverless (Vercel) specifics, Structure: modular monolith, 8. Phase 1 — scaffold and core (implemented 2026-10-21) (+44 more)

### Community 1 - "Jesi Laundry — Backend API Specification"
Cohesion: 0.08
Nodes (25): 0. How to work (instructions for Claude Code), 10.1 Public (`/api/v1`), CDN-cached unless noted, 10.2 Admin (`/api/v1/admin`), session required, no-store, 10.3 Internal, 10. Modules and endpoints, 12. Phases, 13. Definition of done (every phase), 14. Open decisions — TODO(owner) (+17 more)

### Community 2 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.12
Nodes (13): 0. Phase 0 outcome, 10. Phase 3 — public read API (implemented 2026-10-21), 11. Phase 4 — inquiries (implemented 2026-10-21), 1. Owner decisions (approved 2026-10-21), 2. Dependencies (verified versions), 3. Spec deviations required by current docs, 4. Deployment topology (D4), 6. TODO(owner) tracker (+5 more)

### Community 3 - "prisma.ts"
Cohesion: 0.06
Nodes (43): BUSINESS_PROFILE, CATEGORIES, FAQS, OPERATING_HOURS, PRIMARY_OUTLET, SeedPrice, SeedService, SERVICE_AREAS (+35 more)

### Community 4 - "package.json"
Cohesion: 0.10
Nodes (24): description, name, private, type, version, cors, eslint, eslint-config-prettier (+16 more)

### Community 5 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 6 - "devDependencies"
Cohesion: 0.11
Nodes (19): devDependencies, dotenv, eslint, eslint-config-prettier, eslint-import-resolver-typescript, @eslint/js, eslint-plugin-import-x, globals (+11 more)

### Community 7 - "inquiries.service.ts"
Cohesion: 0.12
Nodes (20): 5. Risks, TurnstileVerifier, BackgroundRunner, waitUntil, Mailer, InquiriesOverrides, buildInquiryNotification(), InquiriesClient (+12 more)

### Community 8 - "site.service.ts"
Cohesion: 0.16
Nodes (17): businessProfileService, catalogService, faqsService, outletsService, promotionsService, sitePublicRouter, siteService, createSiteController() (+9 more)

### Community 9 - "scripts"
Cohesion: 0.14
Nodes (14): scripts, db:deploy, db:generate, db:migrate, db:seed, db:studio, dev:node, dev:vercel (+6 more)

### Community 10 - "dependencies"
Cohesion: 0.14
Nodes (14): dependencies, cors, express, helmet, @node-rs/argon2, pino, pino-http, @prisma/adapter-neon (+6 more)

### Community 11 - "express"
Cohesion: 0.06
Nodes (57): express, pino, @upstash/ratelimit, databaseUrl, emailList, env, envSchema, LOG_LEVELS (+49 more)

### Community 12 - "Jesi Laundry API"
Cohesion: 0.33
Nodes (5): Code rules (details in spec §4–§7), Commands, graphify, Jesi Laundry API, Working rules

### Community 13 - ".prettierrc.json"
Cohesion: 0.40
Nodes (4): printWidth, semi, singleQuote, trailingComma

### Community 14 - "audit/index.ts"
Cohesion: 0.13
Nodes (22): createAuditAdminRouter(), AuditController, createAuditController(), validateAuditLogsQuery, AuditLogDto, toAuditLogDto(), AuditAction, AuditDb (+14 more)

### Community 16 - "vitest"
Cohesion: 0.22
Nodes (3): modelFiles, NON_MODEL_FILES, SCHEMA_DIR

### Community 17 - "inquiries.schema.ts"
Cohesion: 0.22
Nodes (12): zod, normalizeIndonesianPhone(), phoneSchema, withoutTrunkZero(), multiLine(), removeControlChars(), singleLine(), createCreateInquiryBody() (+4 more)

### Community 18 - "Database"
Cohesion: 0.29
Nodes (6): Conventions, Database, Entity relationship diagram, Relationships and delete behavior, Retention (spec §7), Working with the database

### Community 19 - "outlets.mapper.ts"
Cohesion: 0.17
Nodes (17): minutesToHHmm(), OutletDetailDto, OutletDto, defaults, toOutletDetailDto(), toOutletDto(), createOutletsRepository(), OutletClient (+9 more)

### Community 20 - "media/index.ts"
Cohesion: 0.06
Nodes (49): createGalleryController(), GalleryController, validateGalleryQuery, GalleryItemDto, toGalleryItemDto(), createGalleryPublicRouter(), createGalleryRepository(), GalleryClient (+41 more)

### Community 21 - "vitest"
Cohesion: 0.09
Nodes (55): supertest, vitest, createMemoryRateLimiter(), MemoryRateLimiterOptions, build(), RateLimitResult, sha256Hex(), generateSessionToken() (+47 more)

### Community 22 - "catalog.mapper.ts"
Cohesion: 0.06
Nodes (45): DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, Pagination, paginationQuery, toSkipTake(), booleanFlag, slugParams, slugSchema (+37 more)

### Community 23 - "auth.controller.ts"
Cohesion: 0.07
Nodes (48): AuthUser, decode(), parseCookies(), entries(), created(), noContent(), ok(), PageInput (+40 more)

### Community 24 - "admin-users.service.ts"
Cohesion: 0.14
Nodes (22): DbTransaction, AdminUserDto, toAdminUserDto(), AdminUserChanges, AdminUserFilter, AdminUserRow, AdminUsersDb, adminUserSelect (+14 more)

### Community 25 - "auth.service.ts"
Cohesion: 0.13
Nodes (17): TRANSACTION_OPTIONS, TransactionRunner, auditService, AuthDb, AuthRepository, NewSession, userSelect, Authenticated (+9 more)

### Community 26 - "upstash-rate-limiter.test.ts"
Cohesion: 0.40
Nodes (5): @upstash/redis, constructed, constructor(), limit, slidingWindow

### Community 29 - "business-profile/index.ts"
Cohesion: 0.24
Nodes (11): whatsappUrl(), BusinessProfileDto, toBusinessProfileDto(), BusinessProfileRepository, BusinessProfileRow, createBusinessProfileRepository(), ProfileClient, BusinessProfileService (+3 more)

### Community 30 - "structured-data.ts"
Cohesion: 0.24
Nodes (9): buildStructuredData(), formatRupiah(), PriceRange, priceRangeText(), SCHEMA_DAYS, StructuredDataInput, input, outlet (+1 more)

### Community 31 - "auth/index.ts"
Cohesion: 0.18
Nodes (18): 12. Phase 5 — auth and admin core (implemented 2026-10-21), 9. Phase 2 — database (implemented 2026-10-21), runInTransaction(), ARGON2_OPTIONS, getDummyPasswordHash(), hashPassword(), verifyPassword(), createAdminUsersAdminRouter() (+10 more)

### Community 32 - "outlets/index.ts"
Cohesion: 0.39
Nodes (6): outletsPublicRouter, createOutletsController(), OutletsController, validateOutletSlug, createOutletsPublicRouter(), OutletsService

### Community 33 - "maps-url.ts"
Cohesion: 0.48
Nodes (5): 11. Google Maps location, directionsUrl(), Point, searchUrl(), withPlaceId()

### Community 34 - "turnstile.ts"
Cohesion: 0.27
Nodes (8): createDisabledTurnstileVerifier(), createTurnstileVerifier(), SiteverifyResponse, build(), logger, TURNSTILE_VERIFY_URL, TurnstileOptions, defaultTurnstile()

### Community 35 - "inquiries.notification.ts"
Cohesion: 0.27
Nodes (7): MailMessage, jakartaTime, NotificationInput, body, input, TYPE_LABELS, CreateInquiryBody

### Community 36 - "resend-mailer.ts"
Cohesion: 0.32
Nodes (6): resend, createResendMailer(), ResendMailerOptions, build(), message, SendMock

### Community 38 - "address.ts"
Cohesion: 0.50
Nodes (3): AddressParts, formatFullAddress(), base

## Knowledge Gaps
- **8 isolated node(s):** `@prisma/client`, `@types/cors`, `@types/express`, `@types/node`, `@types/supertest` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 297 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `error-handler.ts`, `prisma.ts`, `package.json`, `inquiries.service.ts`, `site.service.ts`, `express`, `audit/index.ts`, `vitest`, `inquiries.schema.ts`, `outlets.mapper.ts`, `media/index.ts`, `catalog.mapper.ts`, `auth.controller.ts`, `admin-users.service.ts`, `auth.service.ts`, `upstash-rate-limiter.test.ts`, `business-profile/index.ts`, `structured-data.ts`, `auth/index.ts`, `maps-url.ts`, `turnstile.ts`, `inquiries.notification.ts`, `resend-mailer.ts`, `global-setup.ts`, `address.ts`?**
  _High betweenness centrality (0.232) - this node is a cross-community bridge._
- **What connects `@prisma/client`, `@types/cors`, `@types/express` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `error-handler.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.057942057942057944 - nodes in this community are weakly interconnected._
- **Why does `express` connect `express` to `error-handler.ts`, `outlets/index.ts`, `prisma.ts`, `package.json`, `site.service.ts`, `audit/index.ts`, `media/index.ts`, `vitest`, `catalog.mapper.ts`, `auth.controller.ts`, `auth/index.ts`?**
  _High betweenness centrality (0.140) - this node is a cross-community bridge._
- **Should `Jesi Laundry — Backend API Specification` be split into smaller, more focused modules?**
  _Cohesion score 0.07692307692307693 - nodes in this community are weakly interconnected._
- **Why does `Jesi Laundry — Backend API Specification` connect `Jesi Laundry — Backend API Specification` to `maps-url.ts`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Should `Jesi Laundry API — Phase 0 Plan` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._