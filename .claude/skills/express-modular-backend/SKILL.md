---
name: express-modular-backend
description: Conventions for Express.js + TypeScript backends deployed on Vercel serverless (modular monolith, Prisma, Zod). Use when creating or changing API endpoints, modules, middleware, database schema, config, or deployment setup.
---

## Defaults (a project's spec or CLAUDE.md overrides these)
Node 24 LTS, TypeScript strict ESM, Express 5, Prisma 7 + Postgres (Neon adapter on serverless), Zod, Pino, Vitest + Supertest.

## Structure: modular monolith
```
src/
  index.ts              # Vercel entry: export default app (only index/app/server file in src root)
  local.ts              # local listener for development
  config/env.ts         # the ONLY reader of process.env, Zod-validated, fail fast
  core/                 # http (create-app, response, cache), errors, middleware, db, security, utils
  modules/<name>/
    <name>.public.routes.ts / <name>.admin.routes.ts
    <name>.controller.ts   # HTTP only
    <name>.service.ts      # business logic, no req/res, no Prisma
    <name>.repository.ts   # the ONLY layer that touches Prisma
    <name>.schema.ts       # Zod schemas
    <name>.mapper.ts       # entity -> DTO
    <name>.test.ts
    index.ts               # public surface of the module
```

## Rules
- Flow: route -> controller -> service -> repository. Never skip a layer.
- Cross-module imports only via `index.ts`. No circular imports.
- Services built by factory functions with injected dependencies.
- Zod on body, params, query; strip unknown keys. Mapper on every response.
- `/api/v1`, plural nouns. Success `{ data, meta }`. Error `{ error: { code, message, details, requestId } }`.
- Lists paginated, max pageSize 100. No unbounded queries.
- Typed `AppError` subclasses, one central error middleware. No stack traces in production.
- Money as integer minor units. Timestamps timestamptz UTC.

## Security
- helmet, CORS allowlist from env, `express.json` limit 100kb.
- Rate limit sensitive endpoints (login, forms) with a shared store; this project uses a Postgres counter table. An in-memory limiter is only a best-effort brake for cacheable reads.
- Passwords: argon2id. Admin sessions: opaque token in httpOnly cookie, hash stored in DB. Origin check on state-changing requests.
- Bot protection (Turnstile/honeypot) on public forms. Hash IPs, never store raw.
- No secrets in the repo; document every env key in `.env.example`.

## Serverless (Vercel) specifics
- No Docker, PM2, graceful shutdown, `express.static`, or `compression` middleware.
- Prisma client is a module-level singleton; use the pooled connection for the app, direct connection for the CLI.
- Cache public GETs at the CDN with `Cache-Control: s-maxage` + `stale-while-revalidate`; admin/auth/POST use `no-store`. Do not rely on in-process caches.
- Do not compute time-dependent values in cached responses.
- Files go to object storage via signed direct upload (function request body is size-limited).
- Post-response work via `waitUntil`; scheduled work via Vercel Cron with `CRON_SECRET`.
- Migrations run in CI (`prisma migrate deploy`), never in the Vercel build.

## Never
- Business logic in controllers, Prisma outside repositories, `process.env` outside `config/env.ts`, `console.log`, `any`.

## Before saying "done"
Run lint, typecheck and tests, and report the result.
