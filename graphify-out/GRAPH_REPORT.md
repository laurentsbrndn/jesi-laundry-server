# Graph Report - server  (2026-10-21)

## Corpus Check
- 38 files · ~12,048 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .example 1)

## Summary
- 230 nodes · 361 edges · 16 communities (14 shown, 2 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 17 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- error-handler.ts
- Jesi Laundry — Backend API Specification
- create-app.ts
- express
- package.json
- compilerOptions
- devDependencies
- Jesi Laundry API — Phase 0 Plan
- SKILL.md
- scripts
- dependencies
- cache.test.ts
- Jesi Laundry API
- .prettierrc.json
- express.d.ts
- vercel.json

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 17 edges
2. `Jesi Laundry — Backend API Specification` - 16 edges
3. `express` - 15 edges
4. `AppError` - 12 edges
5. `Jesi Laundry API — Phase 0 Plan` - 10 edges
6. `vitest` - 9 edges
7. `createApp()` - 9 edges
8. `scripts` - 8 edges
9. `ValidationError` - 8 edges
10. `NotFoundError` - 8 edges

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

## Communities (16 total, 2 thin omitted)

### Community 0 - "error-handler.ts"
Cohesion: 0.11
Nodes (25): 8. Phase 1 — scaffold and core (implemented 2026-10-21), AppError, NotFoundError, PayloadTooLargeError, ValidationError, ERROR_STATUS, ErrorCode, BodyParserError (+17 more)

### Community 1 - "Jesi Laundry — Backend API Specification"
Cohesion: 0.08
Nodes (25): 0. How to work (instructions for Claude Code), 10.1 Public (`/api/v1`), CDN-cached unless noted, 10.2 Admin (`/api/v1/admin`), session required, no-store, 10.3 Internal, 10. Modules and endpoints, 11. Google Maps location, 12. Phases, 13. Definition of done (every phase) (+17 more)

### Community 2 - "create-app.ts"
Cohesion: 0.13
Nodes (15): cors, helmet, pino, pino-http, vitest, zod, env, envSchema (+7 more)

### Community 3 - "express"
Cohesion: 0.17
Nodes (16): express, supertest, created(), ok(), PageInput, paginated(), buildApp(), createHealthController() (+8 more)

### Community 4 - "package.json"
Cohesion: 0.11
Nodes (21): description, engines, node, name, private, type, version, eslint (+13 more)

### Community 5 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 6 - "devDependencies"
Cohesion: 0.12
Nodes (17): devDependencies, eslint, eslint-config-prettier, eslint-import-resolver-typescript, @eslint/js, eslint-plugin-import-x, globals, prettier (+9 more)

### Community 7 - "Jesi Laundry API — Phase 0 Plan"
Cohesion: 0.17
Nodes (11): 0. Phase 0 outcome, 1. Owner decisions (approved 2026-10-21), 2. Dependencies (verified versions), 3. Spec deviations required by current docs, 4. Deployment topology (D4), 5. Risks, 6. TODO(owner) tracker, 7. Resolved questions (2026-10-21) (+3 more)

### Community 8 - "SKILL.md"
Cohesion: 0.25
Nodes (7): Before saying "done", Defaults (a project's spec or CLAUDE.md overrides these), Never, Rules, Security, Serverless (Vercel) specifics, Structure: modular monolith

### Community 9 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, dev:node, dev:vercel, format, lint, test, test:watch, typecheck

### Community 10 - "dependencies"
Cohesion: 0.29
Nodes (7): dependencies, cors, express, helmet, pino, pino-http, zod

### Community 11 - "cache.test.ts"
Cohesion: 0.57
Nodes (5): NO_STORE, noStore(), PUBLIC_CACHE_CONTROL, publicCache(), buildApp()

### Community 12 - "Jesi Laundry API"
Cohesion: 0.33
Nodes (5): Code rules (details in spec §4–§7), Commands, graphify, Jesi Laundry API, Working rules

### Community 13 - ".prettierrc.json"
Cohesion: 0.40
Nodes (4): printWidth, semi, singleQuote, trailingComma

## Knowledge Gaps
- **7 isolated node(s):** `@types/cors`, `@types/express`, `@types/node`, `@types/supertest`, `prettier` (+2 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 130 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `express` connect `express` to `error-handler.ts`, `create-app.ts`, `cache.test.ts`, `package.json`?**
  _High betweenness centrality (0.192) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `AppError` (e.g. with `Rules` and `8. Phase 1 — scaffold and core (implemented 2026-10-21)`) actually correct?**
  _`AppError` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `@types/cors`, `@types/express`, `@types/node` to the rest of the system?**
  _7 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `error-handler.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11095305832147938 - nodes in this community are weakly interconnected._
- **Why does `requestId()` connect `error-handler.ts` to `Jesi Laundry — Backend API Specification`, `create-app.ts`?**
  _High betweenness centrality (0.168) - this node is a cross-community bridge._
- **Should `Jesi Laundry — Backend API Specification` be split into smaller, more focused modules?**
  _Cohesion score 0.07692307692307693 - nodes in this community are weakly interconnected._
- **Should `create-app.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.13043478260869565 - nodes in this community are weakly interconnected._