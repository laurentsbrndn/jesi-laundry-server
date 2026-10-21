# Graph Report - server  (2026-10-21)

## Corpus Check
- 54 files · ~19,096 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 24 file(s) not represented in the graph (top: .prisma 19, (none) 3, .example 1)

## Summary
- 322 nodes · 528 edges · 19 communities (17 shown, 2 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 19 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `81b5fd86`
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
- SKILL.md
- scripts
- dependencies
- create-app.ts
- Jesi Laundry API
- .prettierrc.json
- express.d.ts
- vercel.json
- vitest
- seed-database.ts
- Database

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 17 edges
2. `express` - 16 edges
3. `Jesi Laundry — Backend API Specification` - 16 edges
4. `scripts` - 14 edges
5. `AppError` - 14 edges
6. `vitest` - 12 edges
7. `Jesi Laundry API — Phase 0 Plan` - 11 edges
8. `NotFoundError` - 10 edges
9. `ValidationError` - 8 edges
10. `mapPrismaError()` - 8 edges

## Surprising Connections (you probably didn't know these)
- `Rules` --references--> `AppError`  [INFERRED]
  .claude/skills/express-modular-backend/SKILL.md → src/core/errors/app-error.ts
- `5. API conventions` --references--> `requestId()`  [INFERRED]
  docs/PROMPT_JESI_LAUNDRY_BACKEND.md → src/core/middleware/request-id.ts
- `8. Phase 1 — scaffold and core (implemented 2026-10-21)` --references--> `AppError`  [INFERRED]
  docs/PLAN.md → src/core/errors/app-error.ts
- `8. Phase 1 — scaffold and core (implemented 2026-10-21)` --references--> `ValidationError`  [INFERRED]
  docs/PLAN.md → src/core/errors/app-error.ts
- `8. Phase 1 — scaffold and core (implemented 2026-10-21)` --references--> `NotFoundError`  [INFERRED]
  docs/PLAN.md → src/core/errors/app-error.ts

## Import Cycles
- None detected.

## Communities (19 total, 2 thin omitted)

### Community 0 - "error-handler.ts"
Cohesion: 0.08
Nodes (33): 8. Phase 1 — scaffold and core (implemented 2026-10-21), 5. API conventions, pino-http, zod, AppError, ConflictError, NotFoundError, PayloadTooLargeError (+25 more)

### Community 1 - "Jesi Laundry — Backend API Specification"
Cohesion: 0.08
Nodes (24): 0. How to work (instructions for Claude Code), 10.1 Public (`/api/v1`), CDN-cached unless noted, 10.2 Admin (`/api/v1/admin`), session required, no-store, 10.3 Internal, 10. Modules and endpoints, 11. Google Maps location, 12. Phases, 13. Definition of done (every phase) (+16 more)

### Community 2 - "database.test.ts"
Cohesion: 0.11
Nodes (22): 9. Phase 2 — database (implemented 2026-10-21), SeedAdmin, seedDatabase(), resolveAdmin(), @node-rs/argon2, @prisma/adapter-neon, databaseUrl, env (+14 more)

### Community 3 - "express"
Cohesion: 0.13
Nodes (23): express, pino, created(), ok(), PageInput, paginated(), buildApp(), createHealthController() (+15 more)

### Community 4 - "package.json"
Cohesion: 0.09
Nodes (24): description, engines, node, name, private, type, version, dotenv (+16 more)

### Community 5 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 6 - "devDependencies"
Cohesion: 0.11
Nodes (19): devDependencies, dotenv, eslint, eslint-config-prettier, eslint-import-resolver-typescript, @eslint/js, eslint-plugin-import-x, globals (+11 more)

### Community 7 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.17
Nodes (11): 0. Phase 0 outcome, 1. Owner decisions (approved 2026-10-21), 2. Dependencies (verified versions), 3. Spec deviations required by current docs, 4. Deployment topology (D4), 5. Risks, 6. TODO(owner) tracker, 7. Resolved questions (2026-10-21) (+3 more)

### Community 8 - "SKILL.md"
Cohesion: 0.25
Nodes (7): Before saying "done", Defaults (a project's spec or CLAUDE.md overrides these), Never, Rules, Security, Serverless (Vercel) specifics, Structure: modular monolith

### Community 9 - "scripts"
Cohesion: 0.14
Nodes (14): scripts, db:deploy, db:generate, db:migrate, db:seed, db:studio, dev:node, dev:vercel (+6 more)

### Community 10 - "dependencies"
Cohesion: 0.20
Nodes (10): dependencies, cors, express, helmet, @node-rs/argon2, pino, pino-http, @prisma/adapter-neon (+2 more)

### Community 11 - "create-app.ts"
Cohesion: 0.21
Nodes (10): cors, helmet, supertest, NO_STORE, noStore(), PUBLIC_CACHE_CONTROL, publicCache(), buildApp() (+2 more)

### Community 12 - "Jesi Laundry API"
Cohesion: 0.33
Nodes (5): Code rules (details in spec §4–§7), Commands, graphify, Jesi Laundry API, Working rules

### Community 13 - ".prettierrc.json"
Cohesion: 0.40
Nodes (4): printWidth, semi, singleQuote, trailingComma

### Community 16 - "vitest"
Cohesion: 0.13
Nodes (6): modelFiles, NON_MODEL_FILES, SCHEMA_DIR, vitest, databaseIdentity(), setup()

### Community 17 - "seed-database.ts"
Cohesion: 0.18
Nodes (12): BUSINESS_PROFILE, CATEGORIES, FAQS, OPERATING_HOURS, PRIMARY_OUTLET, SeedPrice, SeedService, SERVICE_AREAS (+4 more)

### Community 18 - "Database"
Cohesion: 0.29
Nodes (6): Conventions, Database, Entity relationship diagram, Relationships and delete behavior, Retention (spec §7), Working with the database

## Knowledge Gaps
- **8 isolated node(s):** `@prisma/client`, `@types/cors`, `@types/express`, `@types/node`, `@types/supertest` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 176 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `error-handler.ts`, `database.test.ts`, `express`, `package.json`, `create-app.ts`?**
  _High betweenness centrality (0.163) - this node is a cross-community bridge._
- **What connects `@prisma/client`, `@types/cors`, `@types/express` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `error-handler.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08392156862745098 - nodes in this community are weakly interconnected._
- **Why does `requestId()` connect `error-handler.ts` to `create-app.ts`?**
  _High betweenness centrality (0.129) - this node is a cross-community bridge._
- **Should `Jesi Laundry — Backend API Specification` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Why does `express` connect `express` to `error-handler.ts`, `create-app.ts`, `package.json`?**
  _High betweenness centrality (0.129) - this node is a cross-community bridge._
- **Should `database.test.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11363636363636363 - nodes in this community are weakly interconnected._