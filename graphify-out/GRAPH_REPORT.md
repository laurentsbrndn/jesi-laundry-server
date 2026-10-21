# Graph Report - server  (2026-10-21)

## Corpus Check
- 144 files · ~33,120 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 24 file(s) not represented in the graph (top: .prisma 19, (none) 3, .example 1)

## Summary
- 641 nodes · 1464 edges · 29 communities (24 shown, 5 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 29 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7178058a`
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
- Jesi Laundry API — Phase 0 Plan
- site.service.ts
- scripts
- dependencies
- express
- Jesi Laundry API
- .prettierrc.json
- express.d.ts
- vercel.json
- vitest
- catalog.controller.ts
- Database
- outlets.mapper.ts
- media/index.ts
- vitest
- catalog.mapper.ts
- faqs/index.ts
- eslint.config.js
- global-setup.ts
- upstash-rate-limiter.test.ts
- prisma.config.ts
- engines

## God Nodes (most connected - your core abstractions)
1. `express` - 35 edges
2. `vitest` - 34 edges
3. `compilerOptions` - 17 edges
4. `NotFoundError` - 16 edges
5. `ok()` - 16 edges
6. `Jesi Laundry — Backend API Specification` - 16 edges
7. `AppError` - 15 edges
8. `scripts` - 14 edges
9. `MediaDto` - 14 edges
10. `createApp()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `5. API conventions` --references--> `requestId()`  [INFERRED]
  docs/PROMPT_JESI_LAUNDRY_BACKEND.md → src/core/middleware/request-id.ts
- `10. Phase 3 — public read API (implemented 2026-10-21)` --references--> `hashIp()`  [INFERRED]
  docs/PLAN.md → src/core/security/hash.ts
- `Rules` --references--> `AppError`  [INFERRED]
  .claude/skills/express-modular-backend/SKILL.md → src/core/errors/app-error.ts
- `4. Deployment topology (D4)` --references--> `getClientIp()`  [INFERRED]
  docs/PLAN.md → src/core/http/client-ip.ts
- `8. Phase 1 — scaffold and core (implemented 2026-10-21)` --references--> `getClientIp()`  [INFERRED]
  docs/PLAN.md → src/core/http/client-ip.ts

## Import Cycles
- None detected.

## Communities (29 total, 5 thin omitted)

### Community 0 - "error-handler.ts"
Cohesion: 0.10
Nodes (23): Before saying "done", Defaults (a project's spec or CLAUDE.md overrides these), Never, Rules, Security, Serverless (Vercel) specifics, Structure: modular monolith, 8. Phase 1 — scaffold and core (implemented 2026-10-21) (+15 more)

### Community 1 - "Jesi Laundry — Backend API Specification"
Cohesion: 0.08
Nodes (24): 0. How to work (instructions for Claude Code), 10.1 Public (`/api/v1`), CDN-cached unless noted, 10.2 Admin (`/api/v1/admin`), session required, no-store, 10.3 Internal, 10. Modules and endpoints, 12. Phases, 13. Definition of done (every phase), 14. Open decisions — TODO(owner) (+16 more)

### Community 2 - "database.test.ts"
Cohesion: 0.08
Nodes (28): 9. Phase 2 — database (implemented 2026-10-21), BUSINESS_PROFILE, CATEGORIES, FAQS, OPERATING_HOURS, PRIMARY_OUTLET, SeedPrice, SeedService (+20 more)

### Community 3 - "express"
Cohesion: 0.15
Nodes (18): pino, createHealthController(), HealthController, createHealthPublicRouter(), createHealthRepository(), DB_PING_TIMEOUT_MS, HealthRepository, PingClient (+10 more)

### Community 4 - "package.json"
Cohesion: 0.11
Nodes (17): description, name, private, type, version, cors, helmet, pino-http (+9 more)

### Community 5 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 6 - "devDependencies"
Cohesion: 0.11
Nodes (19): devDependencies, dotenv, eslint, eslint-config-prettier, eslint-import-resolver-typescript, @eslint/js, eslint-plugin-import-x, globals (+11 more)

### Community 7 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.15
Nodes (11): 0. Phase 0 outcome, 10. Phase 3 — public read API (implemented 2026-10-21), 1. Owner decisions (approved 2026-10-21), 2. Dependencies (verified versions), 3. Spec deviations required by current docs, 5. Risks, 6. TODO(owner) tracker, 7. Resolved questions (2026-10-21) (+3 more)

### Community 8 - "site.service.ts"
Cohesion: 0.06
Nodes (54): adapter, prisma, BusinessProfileDto, BusinessProfileService, businessProfileService, CatalogService, catalogService, faqsService (+46 more)

### Community 9 - "scripts"
Cohesion: 0.14
Nodes (14): scripts, db:deploy, db:generate, db:migrate, db:seed, db:studio, dev:node, dev:vercel (+6 more)

### Community 10 - "dependencies"
Cohesion: 0.17
Nodes (12): dependencies, cors, express, helmet, @node-rs/argon2, pino, pino-http, @prisma/adapter-neon (+4 more)

### Community 11 - "express"
Cohesion: 0.07
Nodes (45): 4. Deployment topology (D4), express, supertest, @upstash/ratelimit, NO_STORE, noStore(), PUBLIC_CACHE_CONTROL, publicCache() (+37 more)

### Community 12 - "Jesi Laundry API"
Cohesion: 0.33
Nodes (5): Code rules (details in spec §4–§7), Commands, graphify, Jesi Laundry API, Working rules

### Community 13 - ".prettierrc.json"
Cohesion: 0.40
Nodes (4): printWidth, semi, singleQuote, trailingComma

### Community 16 - "vitest"
Cohesion: 0.22
Nodes (3): modelFiles, NON_MODEL_FILES, SCHEMA_DIR

### Community 17 - "catalog.controller.ts"
Cohesion: 0.07
Nodes (36): zod, created(), ok(), PageInput, paginated(), buildApp(), PARTS, readPart() (+28 more)

### Community 18 - "Database"
Cohesion: 0.29
Nodes (6): Conventions, Database, Entity relationship diagram, Relationships and delete behavior, Retention (spec §7), Working with the database

### Community 19 - "outlets.mapper.ts"
Cohesion: 0.08
Nodes (30): 11. Google Maps location, AddressParts, formatFullAddress(), base, directionsUrl(), Point, searchUrl(), withPlaceId() (+22 more)

### Community 20 - "media/index.ts"
Cohesion: 0.11
Nodes (25): createGalleryController(), GalleryController, validateGalleryQuery, GalleryItemDto, toGalleryItemDto(), createGalleryPublicRouter(), createGalleryRepository(), GalleryClient (+17 more)

### Community 21 - "vitest"
Cohesion: 0.20
Nodes (24): vitest, createBusinessProfile(), createCategory(), createFaq(), createGalleryItem(), createMedia(), createOperatingHours(), createOutlet() (+16 more)

### Community 22 - "catalog.mapper.ts"
Cohesion: 0.11
Nodes (27): CardRow, CategoryDto, PriceDto, PriceRow, ServiceCardDto, ServiceDetailDto, ServiceDto, toCategoryDto() (+19 more)

### Community 23 - "faqs/index.ts"
Cohesion: 0.25
Nodes (10): createFaqsController(), FaqsController, FaqDto, toFaqDto(), createFaqsPublicRouter(), createFaqsRepository(), FaqsClient, FaqsRepository (+2 more)

### Community 24 - "eslint.config.js"
Cohesion: 0.25
Nodes (7): eslint, eslint-config-prettier, eslint-import-resolver-typescript, @eslint/js, eslint-plugin-import-x, globals, typescript-eslint

### Community 26 - "upstash-rate-limiter.test.ts"
Cohesion: 0.40
Nodes (5): @upstash/redis, constructed, constructor(), limit, slidingWindow

## Knowledge Gaps
- **8 isolated node(s):** `@prisma/client`, `@types/cors`, `@types/express`, `@types/node`, `@types/supertest` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 228 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `error-handler.ts`, `database.test.ts`, `express`, `package.json`, `site.service.ts`, `express`, `vitest`, `catalog.controller.ts`, `outlets.mapper.ts`, `media/index.ts`, `catalog.mapper.ts`, `global-setup.ts`, `upstash-rate-limiter.test.ts`?**
  _High betweenness centrality (0.230) - this node is a cross-community bridge._
- **What connects `@prisma/client`, `@types/cors`, `@types/express` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `error-handler.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1006006006006006 - nodes in this community are weakly interconnected._
- **Why does `express` connect `express` to `error-handler.ts`, `express`, `package.json`, `site.service.ts`, `catalog.controller.ts`, `media/index.ts`, `vitest`, `faqs/index.ts`?**
  _High betweenness centrality (0.135) - this node is a cross-community bridge._
- **Should `Jesi Laundry — Backend API Specification` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Why does `Jesi Laundry — Backend API Specification` connect `Jesi Laundry — Backend API Specification` to `outlets.mapper.ts`?**
  _High betweenness centrality (0.066) - this node is a cross-community bridge._
- **Should `database.test.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07965860597439545 - nodes in this community are weakly interconnected._