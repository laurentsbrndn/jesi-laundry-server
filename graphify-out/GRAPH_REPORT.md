# Graph Report - server  (2026-10-21)

## Corpus Check
- 166 files · ~40,939 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 24 file(s) not represented in the graph (top: .prisma 19, (none) 3, .example 1)

## Summary
- 740 nodes · 1763 edges · 35 communities (31 shown, 4 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 31 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5e3ebdfa`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- error-handler.ts
- Jesi Laundry — Backend API Specification
- database.test.ts
- express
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
- express.d.ts
- vercel.json
- vitest
- inquiries.schema.ts
- Database
- outlets.mapper.ts
- media/index.ts
- vitest
- catalog.mapper.ts
- faqs/index.ts
- eslint.config.js
- testimonials/index.ts
- upstash-rate-limiter.test.ts
- prisma.config.ts
- engines
- business-profile/index.ts
- structured-data.ts
- SKILL.md
- outlets/index.ts
- maps-url.ts
- vitest

## God Nodes (most connected - your core abstractions)
1. `vitest` - 42 edges
2. `express` - 38 edges
3. `RateLimiter` - 17 edges
4. `compilerOptions` - 17 edges
5. `AppError` - 16 edges
6. `NotFoundError` - 16 edges
7. `ok()` - 16 edges
8. `Jesi Laundry — Backend API Specification` - 16 edges
9. `scripts` - 14 edges
10. `createApp()` - 14 edges

## Surprising Connections (you probably didn't know these)
- `Rules` --references--> `AppError`  [INFERRED]
  .claude/skills/express-modular-backend/SKILL.md → src/core/errors/app-error.ts
- `5. Risks` --references--> `Mailer`  [INFERRED]
  docs/PLAN.md → src/core/mail/mailer.ts
- `5. API conventions` --references--> `requestId()`  [INFERRED]
  docs/PROMPT_JESI_LAUNDRY_BACKEND.md → src/core/middleware/request-id.ts
- `10. Phase 3 — public read API (implemented 2026-10-21)` --references--> `hashIp()`  [INFERRED]
  docs/PLAN.md → src/core/security/hash.ts
- `11. Phase 4 — inquiries (implemented 2026-10-21)` --references--> `BotCheckFailedError`  [INFERRED]
  docs/PLAN.md → src/core/errors/app-error.ts

## Import Cycles
- None detected.

## Communities (35 total, 4 thin omitted)

### Community 0 - "error-handler.ts"
Cohesion: 0.10
Nodes (28): 11. Phase 4 — inquiries (implemented 2026-10-21), 8. Phase 1 — scaffold and core (implemented 2026-10-21), AppError, BotCheckFailedError, ConflictError, NotFoundError, PayloadTooLargeError, ValidationError (+20 more)

### Community 1 - "Jesi Laundry — Backend API Specification"
Cohesion: 0.08
Nodes (24): 0. How to work (instructions for Claude Code), 10.1 Public (`/api/v1`), CDN-cached unless noted, 10.2 Admin (`/api/v1/admin`), session required, no-store, 10.3 Internal, 10. Modules and endpoints, 12. Phases, 13. Definition of done (every phase), 14. Open decisions — TODO(owner) (+16 more)

### Community 2 - "database.test.ts"
Cohesion: 0.07
Nodes (30): 0. Phase 0 outcome, 10. Phase 3 — public read API (implemented 2026-10-21), 1. Owner decisions (approved 2026-10-21), 2. Dependencies (verified versions), 3. Spec deviations required by current docs, 5. Risks, 6. TODO(owner) tracker, 7. Resolved questions (2026-10-21) (+22 more)

### Community 3 - "express"
Cohesion: 0.13
Nodes (20): @prisma/adapter-neon, adapter, prisma, createHealthController(), HealthController, createHealthPublicRouter(), createHealthRepository(), DB_PING_TIMEOUT_MS (+12 more)

### Community 4 - "package.json"
Cohesion: 0.11
Nodes (18): description, name, private, type, version, cors, helmet, pino-http (+10 more)

### Community 5 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 6 - "devDependencies"
Cohesion: 0.11
Nodes (19): devDependencies, dotenv, eslint, eslint-config-prettier, eslint-import-resolver-typescript, @eslint/js, eslint-plugin-import-x, globals (+11 more)

### Community 7 - "inquiries/index.ts"
Cohesion: 0.07
Nodes (43): createDisabledTurnstileVerifier(), createTurnstileVerifier(), SiteverifyResponse, build(), logger, TURNSTILE_VERIFY_URL, TurnstileOptions, TurnstileVerifier (+35 more)

### Community 8 - "site.service.ts"
Cohesion: 0.15
Nodes (18): businessProfileService, CatalogService, catalogService, faqsService, outletsService, promotionsService, siteService, createSiteController() (+10 more)

### Community 9 - "scripts"
Cohesion: 0.14
Nodes (14): scripts, db:deploy, db:generate, db:migrate, db:seed, db:studio, dev:node, dev:vercel (+6 more)

### Community 10 - "dependencies"
Cohesion: 0.14
Nodes (14): dependencies, cors, express, helmet, @node-rs/argon2, pino, pino-http, @prisma/adapter-neon (+6 more)

### Community 11 - "express"
Cohesion: 0.05
Nodes (58): 4. Deployment topology (D4), express, pino, @upstash/ratelimit, databaseUrl, emailList, env, envSchema (+50 more)

### Community 12 - "Jesi Laundry API"
Cohesion: 0.33
Nodes (5): Code rules (details in spec §4–§7), Commands, graphify, Jesi Laundry API, Working rules

### Community 13 - ".prettierrc.json"
Cohesion: 0.40
Nodes (4): printWidth, semi, singleQuote, trailingComma

### Community 16 - "vitest"
Cohesion: 0.13
Nodes (5): modelFiles, NON_MODEL_FILES, SCHEMA_DIR, databaseIdentity(), setup()

### Community 17 - "inquiries.schema.ts"
Cohesion: 0.11
Nodes (22): zod, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, Pagination, paginationQuery, toSkipTake(), normalizeIndonesianPhone(), phoneSchema (+14 more)

### Community 18 - "Database"
Cohesion: 0.29
Nodes (6): Conventions, Database, Entity relationship diagram, Relationships and delete behavior, Retention (spec §7), Working with the database

### Community 19 - "outlets.mapper.ts"
Cohesion: 0.15
Nodes (19): AddressParts, formatFullAddress(), base, OutletDetailDto, OutletDto, defaults, toOutletDetailDto(), toOutletDto() (+11 more)

### Community 20 - "media/index.ts"
Cohesion: 0.10
Nodes (31): createGalleryController(), GalleryController, validateGalleryQuery, GalleryItemDto, toGalleryItemDto(), createGalleryPublicRouter(), createGalleryRepository(), GalleryClient (+23 more)

### Community 21 - "vitest"
Cohesion: 0.18
Nodes (27): supertest, createBusinessProfile(), createCategory(), createFaq(), createGalleryItem(), createMedia(), createOperatingHours(), createOutlet() (+19 more)

### Community 22 - "catalog.mapper.ts"
Cohesion: 0.09
Nodes (33): CatalogController, validateServiceSlug, validateServicesQuery, CardRow, CategoryDto, PriceDto, PriceRow, ServiceCardDto (+25 more)

### Community 23 - "faqs/index.ts"
Cohesion: 0.17
Nodes (16): created(), ok(), PageInput, paginated(), buildApp(), createCatalogController(), createFaqsController(), FaqsController (+8 more)

### Community 24 - "eslint.config.js"
Cohesion: 0.25
Nodes (7): eslint, eslint-config-prettier, eslint-import-resolver-typescript, @eslint/js, eslint-plugin-import-x, globals, typescript-eslint

### Community 25 - "testimonials/index.ts"
Cohesion: 0.18
Nodes (15): createTestimonialsController(), TestimonialsController, validateTestimonialsQuery, row, TestimonialDto, toTestimonialDto(), createTestimonialsPublicRouter(), createTestimonialsRepository() (+7 more)

### Community 26 - "upstash-rate-limiter.test.ts"
Cohesion: 0.40
Nodes (5): @upstash/redis, constructed, constructor(), limit, slidingWindow

### Community 29 - "business-profile/index.ts"
Cohesion: 0.24
Nodes (11): whatsappUrl(), BusinessProfileDto, toBusinessProfileDto(), BusinessProfileRepository, BusinessProfileRow, createBusinessProfileRepository(), ProfileClient, BusinessProfileService (+3 more)

### Community 30 - "structured-data.ts"
Cohesion: 0.24
Nodes (9): buildStructuredData(), formatRupiah(), PriceRange, priceRangeText(), SCHEMA_DAYS, StructuredDataInput, input, outlet (+1 more)

### Community 31 - "SKILL.md"
Cohesion: 0.25
Nodes (7): Before saying "done", Defaults (a project's spec or CLAUDE.md overrides these), Never, Rules, Security, Serverless (Vercel) specifics, Structure: modular monolith

### Community 32 - "outlets/index.ts"
Cohesion: 0.46
Nodes (5): createOutletsController(), OutletsController, validateOutletSlug, createOutletsPublicRouter(), OutletsService

### Community 33 - "maps-url.ts"
Cohesion: 0.48
Nodes (5): 11. Google Maps location, directionsUrl(), Point, searchUrl(), withPlaceId()

### Community 34 - "vitest"
Cohesion: 0.40
Nodes (3): vitest, waitUntil, minutesToHHmm()

## Knowledge Gaps
- **8 isolated node(s):** `@prisma/client`, `@types/cors`, `@types/express`, `@types/node`, `@types/supertest` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 260 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `error-handler.ts`, `maps-url.ts`, `express`, `package.json`, `inquiries/index.ts`, `site.service.ts`, `express`, `vitest`, `inquiries.schema.ts`, `outlets.mapper.ts`, `media/index.ts`, `vitest`, `catalog.mapper.ts`, `faqs/index.ts`, `testimonials/index.ts`, `upstash-rate-limiter.test.ts`, `business-profile/index.ts`, `structured-data.ts`?**
  _High betweenness centrality (0.241) - this node is a cross-community bridge._
- **What connects `@prisma/client`, `@types/cors`, `@types/express` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `error-handler.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09966777408637874 - nodes in this community are weakly interconnected._
- **Why does `express` connect `express` to `error-handler.ts`, `outlets/index.ts`, `express`, `package.json`, `inquiries/index.ts`, `site.service.ts`, `media/index.ts`, `vitest`, `catalog.mapper.ts`, `faqs/index.ts`, `testimonials/index.ts`?**
  _High betweenness centrality (0.123) - this node is a cross-community bridge._
- **Should `Jesi Laundry — Backend API Specification` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Why does `Jesi Laundry — Backend API Specification` connect `Jesi Laundry — Backend API Specification` to `maps-url.ts`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `database.test.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06827880512091039 - nodes in this community are weakly interconnected._