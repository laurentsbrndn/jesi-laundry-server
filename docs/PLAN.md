# Jesi Laundry API — Phase 0 Plan

Verified on 2026-10-21 against the npm registry and the official docs. Source of truth remains `PROMPT_JESI_LAUNDRY_BACKEND.md`; this file records the verified versions, approved deviations, risks, and owner decisions.

## 0. Phase 0 outcome

- **Stack pinned**: Node 24, Express 5.3, Prisma 7.10.1 (explicit pin, never `latest`), TypeScript ~6.0.3, Zod 4, Vitest 5. Full list in §2.
- **Decisions D1–D10 are final** (§1). No open questions remain for Phase 1.
- **Phase 1 prerequisites (owner)**: install `vercel@65` globally (D2); provide the new serverless `SKILL.md` (D9).
- **Phase 2 prerequisite (owner)**: Neon project with `main` / `dev` / `test` branches and their connection strings.
- **Deferred verifications**: Prisma `env()` vs `prisma generate` without DB vars (Phase 2, D6) · Neon `connect_timeout` with the driver adapter (Phase 2, §3.5) · client IP behind the proxy (Phases 3–5, §4) · rewrite caching and `x-vercel-cache` (Phase 5, D8) · argon2 binary on Vercel (Phase 5).

## 1. Owner decisions (approved 2026-10-21)

| #   | Decision                                                                                     | Effect                                                                                                                                                                                           |
| --- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| D1  | **Node 24.x** (not 22)                                                                       | `engines.node: "24.x"`, `.nvmrc` = `24`, Vercel project Node 24. Node 22 enters EOL on 2027-04-30; Vercel offers 24.x (default) and 22.x. Spec §2, CLAUDE.md, and the skill updated.             |
| D2  | Vercel CLI installed **globally** by the owner (`vercel@65`)                                 | Not a devDependency. `vercel dev` needs CLI ≥ 47.0.5.                                                                                                                                            |
| D3  | `git init` in `server/` at the start of Phase 1 (backend-only repo)                          | `.gitignore`, `.github/workflows/`, and the Vercel Root Directory all live in `server/`. No commits without approval. **Done** (Phase 1).                                                        |
| D4  | Frontend and API on `*.vercel.app`; frontend proxies `/api/*` to the API via Vercel rewrites | Same-origin cookie, `COOKIE_SAMESITE=lax`. Fallback without the proxy: `none` + `Secure`. See §4.                                                                                                |
| D5  | Resend sender `onboarding@resend.dev` for now                                                | Resend's sandbox sender only delivers to the Resend account's own email, so `INQUIRY_NOTIFY_TO` must be that address. A verified domain comes later.                                             |
| D6  | `prisma.config.ts` uses `env()` from `prisma/config` (available in 7.10.1)                   | If Phase 2 shows `env()` makes `prisma generate` / `postinstall` fail when `DATABASE_URL_UNPOOLED` is unset, read `process.env` **in `prisma.config.ts` only**. Exception recorded in CLAUDE.md. |
| D7  | Session cookie read by a small parser in `src/core/http/` (Phase 5), no new dependency       | Unit tests: missing/empty header, multiple cookies, URL-encoded values, malformed input (no `=`, stray `;`, whitespace, invalid encoding → never throws).                                        |
| D8  | Frontend sets `x-vercel-enable-rewrite-caching: 0` on `/api/*`                               | Only the API project's CDN caches. In Phase 5 re-check the Vercel docs and inspect `x-vercel-cache` on a preview deployment. Admin and auth responses always `no-store`.                         |
| D9  | Replace `.claude/skills/express-modular-backend/SKILL.md` in Phase 1                         | Base: the owner's new serverless/Vercel version, with Node 22 changed to Node 24. **Done**: the owner placed the file directly; it is excluded from Prettier.                                    |
| D10 | No `pino-pretty`                                                                             | JSON logs everywhere, including local dev.                                                                                                                                                       |

## 2. Dependencies (verified versions)

Rule: the major is pinned with `^` unless noted. Each package is installed in the phase that first needs it, and its version is re-checked at install time.

### Runtime

| Package              | Latest | Pin       | Phase | Notes                                                                        |
| -------------------- | ------ | --------- | ----- | ---------------------------------------------------------------------------- |
| express              | 5.3.0  | `^5.3.0`  | 1     | 5.3: an invalid body `limit` throws at init; qs/proxy-addr CVE fixes.        |
| zod                  | 4.6.7  | `^4.6.7`  | 1     | Zod 4 API (see §3).                                                          |
| helmet               | 8.3.0  | `^8.3.0`  | 1     |                                                                              |
| cors                 | 2.8.6  | `^2.8.6`  | 1     |                                                                              |
| pino                 | 10.4.0 | `^10.4.0` | 1     | v10 only drops Node 18.                                                      |
| pino-http            | 11.0.0 | `^11.0.0` | 1     | v11 is the pino-10 line.                                                     |
| @prisma/client       | 7.10.1 | `^7.10.1` | 2     | Requires TS ≥ 5.4.                                                           |
| @prisma/adapter-neon | 7.10.1 | `^7.10.1` | 2     | Bundles `@neondatabase/serverless`; do not install it or `ws`.               |
| resend               | 6.34.1 | `^6.34.1` | 4     |                                                                              |
| @vercel/functions    | 3.10.2 | `^3.10.2` | 4     | `waitUntil` works in Node functions; outside Vercel the promise simply runs. |
| @node-rs/argon2      | 2.2.2  | `^2.2.2`  | 2     | Prebuilt linux-x64-gnu binary.                                               |
| cloudinary           | 2.11.0 | `^2.11.0` | 6     |                                                                              |

### Dev

| Package                           | Latest                     | Pin        | Phase | Notes                                                                           |
| --------------------------------- | -------------------------- | ---------- | ----- | ------------------------------------------------------------------------------- |
| typescript                        | 7.0.2 (latest) / **6.0.3** | `~6.0.3`   | 1     | **Not 7**: typescript-eslint supports `>=4.8.4 <6.1.0`.                         |
| tsx                               | 4.23.15                    | `^4.23.15` | 1     | `dev:node`, seed.                                                               |
| @types/node                       | 24.19.2 (24 line)          | `^24.19.2` | 1     | Matches the Node 24 runtime, not `latest` (26.x).                               |
| @types/express                    | 5.0.6                      | `^5.0.6`   | 1     |                                                                                 |
| @types/cors                       | 2.8.19                     | `^2.8.19`  | 1     |                                                                                 |
| vitest                            | 5.0.5                      | `^5.0.5`   | 1     | Needs Node ≥ 22.12 and Vite ≥ 6.4 (peer, auto-installed by npm).                |
| supertest + @types/supertest      | 7.3.1 / 7.2.1              | `^7`       | 1     |                                                                                 |
| eslint                            | 10.13.0                    | `^10.13.0` | 1     | Flat config only.                                                               |
| @eslint/js                        | 10.0.1                     | `^10.0.1`  | 1     |                                                                                 |
| typescript-eslint                 | 8.72.0                     | `^8.72.0`  | 1     |                                                                                 |
| eslint-plugin-import-x            | 4.17.1                     | `^4.17.1`  | 1     | `import-x/no-cycle`, which the spec requires ("enforce no import cycles").      |
| eslint-import-resolver-typescript | 4.4.5                      | `^4.4.5`   | 1     | Resolver for import-x with NodeNext `.js` specifiers.                           |
| eslint-config-prettier            | 10.1.8                     | `^10.1.8`  | 1     |                                                                                 |
| globals                           | 17.13.0                    | `^17.13.0` | 1     | Node globals for the flat config.                                               |
| prettier                          | 3.9.10                     | `^3.9.10`  | 1     |                                                                                 |
| prisma (CLI)                      | **7.10.1**                 | `^7.10.1`  | 2     | ⚠ npm `latest` tag = `8.0.0-rc.24`. Always install `prisma@^7.10.1` explicitly. |
| dotenv                            | 18.0.8                     | `^18.0.8`  | 2     | Only in `prisma.config.ts` (Prisma 7 no longer loads `.env`).                   |

Packages not in the spec but needed by it: `eslint-plugin-import-x` + resolver (no-cycle rule), `eslint-config-prettier`, `globals`, `@types/*`. Packages **not** added: `vercel` (D2), `pino-pretty` (D10), `cookie-parser` (D7), `vite` (peer, auto).

## 3. Spec deviations required by current docs

1. **Node 24** (D1, approved).
2. **Prisma generator** (§9.2): `provider = "prisma-client"` (`prisma-client-js` is deprecated), with `output` required. Import from `../../generated/prisma/client.js`, not `index.js`. Set `moduleFormat = "esm"`; `importFileExtension` is decided in Phase 2 after checking tsx, Vitest, and the Vercel build.
3. **`prisma.config.ts` and the env var**: `env('DATABASE_URL_UNPOOLED')` throws when the variable is missing, even for `prisma generate`. Because `postinstall` runs `prisma generate`, a fresh clone or a CI job without that variable would fail on install. Rule (D6): use `env()` first; if Phase 2 confirms the failure, read `process.env.DATABASE_URL_UNPOOLED` in `prisma.config.ts` only (tooling outside `src/`, recorded in CLAUDE.md).
4. **Prisma 7 CLI**: `migrate dev` no longer runs `generate` or the seed. Scripts become `db:migrate` = `prisma migrate dev && prisma generate` and `db:generate` = `prisma generate` (new). The seed command lives in `prisma.config.ts` → `migrations.seed`, and is run explicitly with `npm run db:seed`.
5. **Neon timeout**: `connect_timeout=15` is a Postgres/Prisma URL parameter. With the driver adapter (Neon serverless driver), pool settings come from the driver and the parameter may be ignored. Phase 2 checks this. It is kept on the direct URL (CLI); for the app, the adapter or driver options are set if needed.
6. **TypeScript 6** (not 7). The TS 6 defaults changed: `types` is now `[]`, so set `"types": ["node"]`; `rootDir` defaults to `.`, so set it explicitly; `strict` defaults to true. Keep `module`/`moduleResolution: NodeNext` (Prisma's docs suggest `bundler`, but Vercel does not bundle, so Node needs the `.js` extensions). Target `ES2024`.
7. **Zod 4 idioms**: `z.email()`, `z.uuid()` (UUIDv7 passes the RFC 9562 check), and `z.object()` (strips unknown keys by default, as the spec requires). Use the `error` parameter instead of `message`. Error `details` are built from `error.issues`. For query params, `z.coerce.*` takes `unknown` input, so defaults go in explicitly. For Phase 8 OpenAPI, Zod 4 has native `z.toJSONSchema()`; the library is chosen in Phase 8.
8. **Vitest 5**: config is no longer looked up in parent directories; `clearMocks` defaults to true; `vi.mock` must be at the top level; artifacts go to `.vitest/` (gitignored).
9. **Vercel**: zero-config Express detects `src/index.ts`, so **no `build` script** is needed. `express.static` is ignored. `vercel.json` stays as in §10.3 (crons).
10. **Cookies**: Express 5 does not parse `req.cookies`. Needed in Phase 5. → D7 (own parser in `core/http`).

## 4. Deployment topology (D4)

```
browser ──► https://<fe>.vercel.app/api/v1/...   (frontend project, vercel.json rewrite)
                 └──► https://<api>.vercel.app/api/v1/...   (this repo, Root Directory = server/)
```

Frontend `vercel.json` (frontend repo, documented in README in Phase 8):

```json
{ "rewrites": [{ "source": "/api/:path*", "destination": "https://<api>.vercel.app/api/:path*" }] }
```

- **Cookie**: a host-only cookie on the frontend host with `SameSite=Lax`, `Secure`, `Path=/api/v1/admin`, and `COOKIE_DOMAIN` empty. `*.vercel.app` is on the Public Suffix List, so cookies cannot be shared across subdomains; the proxy is what makes this work.
- **CSRF**: on same-origin POST/PATCH/DELETE requests the browser still sends `Origin`, so `CORS_ORIGINS` must contain the frontend origin.
- **Fallback without the proxy**: `COOKIE_SAMESITE=none`, which `env.ts` requires to come with `Secure`, plus CORS `credentials: true` on admin routes, as the spec already describes.
- **Client IP**: Vercel forwards the visitor's `x-real-ip` / `x-forwarded-for` on external rewrites. Whether the API project's own edge keeps that value is **verified on a preview deployment** before rate limiting relies on it (Phases 3–5). One `getClientIp()` helper lives in `core`.
- **Double CDN cache**: frontend projects created after 2026-04-06 cache upstream `Cache-Control` on rewrites by default, so public GETs can be cached in both projects (worst case about 2 × `s-maxage`). → D8: the frontend disables rewrite caching on `/api/*`; verified via `x-vercel-cache` in Phase 5.
- **Preview deployments**: frontend preview origins change per deploy. The Preview environment's `CORS_ORIGINS` and the rewrite destination must follow them; this goes in the README runbook.

## 5. Risks

| Risk                                                                                                                                                         | Mitigation                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| `npm i prisma` installs 8.0.0-rc (the `latest` tag)                                                                                                          | Pin `^7.10.1` explicitly; client, adapter, and CLI on the same version.              |
| TypeScript 7 incompatible with typescript-eslint                                                                                                             | `~6.0.3`; re-check when typescript-eslint supports TS 7.                             |
| Local Node 26.8.2 ≠ runtime 24                                                                                                                               | `.nvmrc` + `engines`; use nvm or fnm locally.                                        |
| Neon cold start + adapter timeout semantics (§3.5)                                                                                                           | Verify in Phase 2; 2 s health-check timeout per the spec.                            |
| Rate-limit key is wrong behind the proxy (all requests share one IP)                                                                                         | Verify headers on a preview deployment before Phase 4 goes live.                     |
| Double caching makes admin edits slower to appear                                                                                                            | D8 (frontend disables rewrite caching; checked in Phase 5).                          |
| Resend sandbox can only send to the account email                                                                                                            | D5; verified domain before go-live.                                                  |
| Native argon2 binary on Vercel                                                                                                                               | `@node-rs` ships prebuilt binaries; test on the first preview deployment in Phase 5. |
| `waitUntil` is a no-op outside Vercel                                                                                                                        | Behind the `Mailer` interface; tests mock it.                                        |
| Project skill `express-modular-backend` contradicts the spec (app.ts/server.ts, graceful shutdown, Dockerfile, compression, in-process cache, `/ready`, JWT) | The spec wins; skill replaced in Phase 1 (D9).                                       |

## 6. TODO(owner) tracker

| Item                                                                      | Status                                                                                       | Blocks                                 |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | -------------------------------------- |
| Production domains                                                        | Decided: `*.vercel.app` + proxy (D4). Exact project URLs still needed.                       | Phase 5 (`CORS_ORIGINS` prod), Phase 8 |
| Neon project with `main`/`dev`/`test` branches + connection strings       | Needed (setup, not in §14)                                                                   | **Phase 2**                            |
| Business data (WA, phone, email, socials, address, coordinates, Place ID) | Open; seed uses placeholders                                                                 | Go-live only                           |
| Real services and prices                                                  | Open; seed uses placeholders                                                                 | Go-live only                           |
| Resend                                                                    | Sandbox sender (D5); notification email = Resend account email (env only, never in the repo) | Phase 4                                |
| Turnstile keys                                                            | Open; Cloudflare test keys are used locally                                                  | Phase 4 (prod)                         |
| Cloudinary account                                                        | Open                                                                                         | Phase 6                                |
| Inquiry retention (SPAM 30 d, CLOSED 365 d)                               | Confirmed 2026-10-22: SPAM 30 d, CLOSED 365 d (8.1)                                          | Phase 8                                |

**Nothing blocks Phase 1.**

## 7. Resolved questions (2026-10-21)

| Question                                 | Answer        |
| ---------------------------------------- | ------------- |
| Q1 — `process.env` in `prisma.config.ts` | D6            |
| Q2 — cookie parsing                      | D7 (option A) |
| Q3 — double caching on the proxy         | D8            |
| Q4 — realign the project skill           | D9            |
| Q5 — `pino-pretty`                       | D10 (no)      |

No open questions remain for Phase 1.

## 8. Phase 1 — scaffold and core (implemented 2026-10-21)

Built: tooling (`package.json`, `.nvmrc`, `tsconfig.json`, `eslint.config.js`, Prettier, `vitest.config.ts`, `.gitignore`, `.env.example`, `vercel.json`), `src/config/env.ts`, `src/core/*` (errors, response and cache helpers, request id, logger, validate, not-found, error handler, `create-app`), `src/index.ts`, `src/local.ts`, the `health` module, and 37 tests.

Deviations from spec §12 phase 1:

1. **`postinstall` and `db:*` scripts move to Phase 2**: Prisma is not installed yet, so `prisma generate` would fail on install.
2. **`vercel.json` has no `crons` yet**: they are added in Phase 8 with the cleanup route, so no cron hits a 404.
3. **`PORT` env key** (default 3000): used only by `src/local.ts`.
4. **`dev:node`** = `tsx watch --env-file-if-exists=.env src/local.ts` (Node loads `.env`; verified that tsx passes the flag through).
5. **Only the error classes in use exist** (`AppError`, `ValidationError`, `NotFoundError`, `PayloadTooLargeError`), per the "no unused exports" rule. The other codes are in `ERROR_STATUS`; their subclasses are added in the phase that first throws them.
6. **`validate()` returns a middleware with a typed `.get(res)`**: Express 5's `req.query` is a read-only getter, so parsed input lives in `res.locals.validated`.
7. **Owner files are excluded from Prettier** (`.claude/`, `CLAUDE.md`, the spec).
8. **`dev` script renamed to `dev:vercel`** (owner-approved): Vercel CLI 65 refuses to start when `scripts.dev` matches `/\b(now|vercel)\b\W+\bdev\b/` (`DEV_RECURSIVE_INVOCATION`). Spec §12 and CLAUDE.md updated.

Notes:

- npm 11 blocks the install scripts of `esbuild` and `unrs-resolver`. Both work without them (checked), so they were not approved.
- `graphify-out/cache/` is gitignored; `graph.json`, `graph.html`, and `GRAPH_REPORT.md` stay tracked.
- **Done criterion met**: `npm run dev:vercel` (project `jesi-laundry-api`, preset Express, Node 24.x) detects `src/index.ts` without changes (Vercel's detector matches `from 'express'`, so the extra `import 'express'` was not needed). `GET /api/v1/health` → 200 `{"data":{"status":"ok","db":"skipped"}}` with `no-store` and a generated `X-Request-Id`; a valid incoming id is echoed; unknown routes → 404 envelope with `no-store`; the allowlisted origin gets `Access-Control-Allow-Origin` + `Vary: Origin`.
- `vercel dev` forwards `x-real-ip`, `x-forwarded-for`, and `x-vercel-forwarded-for`; input for `getClientIp()` in Phase 3.
- `vercel link` appended `.vercel` and `.env*` to `.gitignore`; `.env*` re-ignored `.env.example`, so both lines were removed (`.vercel/`, `.env`, `.env.*` already cover them). `vercel link` also wrote `.env.local` (`VERCEL_OIDC_TOKEN` only, gitignored).
- Local Node is v26.8.2; `engines`/`.nvmrc`/Vercel use 24.x. Tests and `vercel dev` work on 26, but install nvm or fnm and run `nvm use` to match production.

## 9. Phase 2 — database (implemented 2026-10-21)

Built: `prisma.config.ts`, 19 files in `prisma/schema/` (17 models, enums, generator), the `20261021101858_init` migration (17 tables, 8 enums, 20 foreign keys: 4 Cascade, 2 Restrict, 14 SetNull), `src/core/db/prisma.ts`, an idempotent seed (`prisma/seed.ts`, `seed-database.ts`, `seed-data.ts`), a real `SELECT 1` health check, Prisma error mapping, `docs/DATABASE.md`, and the test database tooling.

Deviations and findings:

1. **`@node-rs/argon2` moved from Phase 5 to Phase 2**: the seed hashes the OWNER password. `core/security/password.ts` has only `hashPassword`; `verifyPassword` arrives with login in Phase 5.
2. **D6 confirmed**: with `env()`, `prisma generate` fails when `DATABASE_URL_UNPOOLED` is unset (`PrismaConfigEnvError`). `prisma.config.ts` reads `process.env` instead and omits the datasource when the variable is missing, so `postinstall` works on Vercel and CI while `migrate` fails with a clear message. This is the only `process.env` read outside `env.ts` (ESLint override and CLAUDE.md note in place).
3. **Generator**: `prisma-client` with `moduleFormat = "esm"`; imports use `generated/prisma/client.js`. tsx, Vitest, and `vercel dev` all load it without `importFileExtension`.
4. **`connect_timeout` (PLAN §3.5)**: the Neon driver does not take it from the URL, so `connectionTimeoutMillis: 15_000` is passed to `PrismaNeon`. `.env.example` keeps `connect_timeout=15` in the URL as documentation for other tools.
5. **Shadow database**: `migrate dev` worked on Neon without a `shadowDatabaseUrl`.
6. **New env keys**: `DATABASE_URL` (required), `TEST_DATABASE_URL`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` (optional; both or neither, password 12+ characters). Empty values count as unset.
7. **Health**: `db: "up"` or `"down"`; a failing database returns HTTP 200 with `status: "degraded"` and logs a warning. The `skipped` state from Phase 1 is gone.
8. **Prisma error mapping** is by shape (`PrismaClientKnownRequestError` + `code`), so `core` does not import the generated client. P2002 and P2003 give `CONFLICT`, P2025 gives `NOT_FOUND`.
9. **Seed rules**: a row is created only when missing and never updated, so owner edits survive. Prices are created together with their service. The primary outlet is found by `isPrimary`, not by slug, so renaming it does not create a second one.
10. **Enforced mechanically**: ESLint blocks imports of the generated client outside `*.repository.ts` and `src/core/db`; `prisma/schema.test.ts` checks one model per file, snake_case `@@map`, explicit `onDelete`, an index on every foreign key, and UUIDv7 ids.
11. **Integration tests** (`tests/integration`) run on the Neon `test` branch only. `tests/setup/global-setup.ts` applies migrations there and refuses to run if `TEST_DATABASE_URL` is the same database as `DATABASE_URL` or `DATABASE_URL_UNPOOLED`; `resetDatabase()` refuses to run unless the connected URL is `TEST_DATABASE_URL`. When it is empty the suite is skipped.

Pending from the owner: `TEST_DATABASE_URL` and `SEED_ADMIN_*` in `.env`; `DATABASE_URL` in the Vercel Preview/Development environments.

## 10. Phase 3 — public read API (implemented 2026-10-21)

Built: `site` (homepage bundle + JSON-LD), `outlets`, `catalog` (categories and services), `testimonials`, `gallery`, `faqs`, `promotions`, plus two small supporting modules, `media` (shared DTO mapper) and `business-profile` (singleton reads). Public router in `core/http/create-public-router.ts`; rate limiters in `core/rate-limit/`; utilities in `core/utils/` (`pagination`, `maps-url`, `whatsapp-url`, `time`, `address`, `slug`, `query`); `core/security/hash.ts` (`hashIp`); `core/http/client-ip.ts`.

Deviations and findings:

1. **New `business-profile` module** (the plan had `site` owning the repository): `outlets` needs the business WhatsApp number, greeting, and timezone, and `site` composes `outlets`, so putting the repository in `site` would create an import cycle. `site` is still the only module that composes others.
2. **Fail open on the public limiter**: when the limiter store is unreachable the request is allowed and a warning is logged, so a store outage never takes the public site down. Login (Phase 5) and inquiries (Phase 4) decide their own policy.
3. **`IP_HASH_SALT` is required** (32+ characters) in every environment, so the app cannot start with a weak default. (Redis/Upstash was dropped in 14.7: limiters now use Postgres.)
4. **`SITE_URL`** (optional origin) is the JSON-LD `url`; it falls back to the first `CORS_ORIGINS` entry. Set it for production.
5. **Bounded lists**: `/services`, `/testimonials`, `/gallery` are paginated (max 100 per page). `/outlets`, `/service-categories` (and the services inside a category), `/faqs`, `/promotions` are capped at 100 rows.
6. **Visibility rules**: a service is public only if it and its category are active; a testimonial's service link is shown only while that service is public; outlets need `isActive`; the `/site` primary outlet must also be active (otherwise `primaryOutlet: null`); `/site` and `/site/structured-data` answer 404 when the business profile row is missing.
7. **JSON-LD** is returned inside `{ data }` (owner decision). `priceRange` is `Rp{min} - Rp{max}` over active prices of public services; closed days are left out of `openingHoursSpecification`.
8. **Cache headers**: public GETs get `Cache-Control: public, max-age=0, s-maxage=60, stale-while-revalidate=600`; every error response (400, 404, 429) overrides it with `no-store`, and `/health` is never limited or cached. `Retry-After` is sent with 429.
9. **Client IP** (`x-real-ip`, then `x-forwarded-for`, then the socket) still has to be verified behind the frontend's Vercel rewrite on a preview deployment before the production rate limit is relied on (section 4).
10. **Tests**: 301 in total. Unit tests cover utilities, both limiters, the middleware, mappers, services, and JSON-LD. Integration tests (`tests/integration/public-*.test.ts`) run every endpoint on the Neon `test` branch: shape, filters, pagination, hidden inactive/unpublished/pending/expired items, 404 and 400, cache headers, and no leaked internal fields. Integration files run serially (`fileParallelism: false`) and the full suite takes about 100 s because of the remote database; the per-test timeout is 60 s.
11. **Manual checks**: against the seeded dev data, `/site` returned the bundle with the primary outlet, 4 featured services, and 5 FAQs under `tsx` and `vercel dev`; a burst of 310 requests from one IP gave 300 allowed and 10 `429` responses (`Retry-After: 60`), while `/health` and another IP were unaffected.

Pending from the owner: `IP_HASH_SALT` in `.env` and in the Vercel env; `SITE_URL` before the first production deploy.

## 11. Phase 4 — inquiries (implemented 2026-10-21)

Built: `POST /api/v1/inquiries` (module `inquiries`), `core/bot/turnstile.ts`, `core/mail/` (Resend), `core/http/background.ts` (`waitUntil`), `core/utils/phone.ts`, a `BotCheckFailedError`, a `failOpen` option on the rate-limit middleware, and `findPublicServiceId` / `findPublicOutletId` lookups in `catalog` and `outlets`. No migration: the `Inquiry` table came with Phase 2.

Request flow: public limiter (300 per minute) → inquiry limiter (5 per hour per hashed IP, every attempt counts) → Zod validation → honeypot → Turnstile → slug lookups → insert → `201 { data: { id } }` → `waitUntil` sends the email and then sets `notifiedAt`.

Decisions and findings:

1. **Honeypot (`website` filled)**: the request answers `201` with a real id and the row is stored with status `SPAM`; Turnstile, lookups, and email are skipped. The Phase 8 cron removes `SPAM` rows after 30 days.
2. **Turnstile** fails closed: a missing token, a rejected token, a non-200 reply, a network error, a timeout (5 s), or malformed JSON all give `400 BOT_CHECK_FAILED` and store nothing. Checked live against Cloudflare with the dummy secrets: `1x...AA` passes, `2x...AA` and the "already spent" `3x...AA` fail. The `hostname` in the siteverify reply is not checked: a token is bound to the widget's sitekey/secret pair, so a token from another site cannot pass.
3. **Rate-limit policy**: the inquiry limiter fails open if the limiter store is down (Turnstile and the honeypot remain), via the new `failOpen` option (default `true`). Login in Phase 5 should pass `failOpen: false`.
4. **Phone numbers** are stored as E.164. Accepted: `08...`, `628...`, `+628...`, `+62 08...` (stray trunk zero), landlines; rejected: foreign numbers, letters, fewer than 8 or more than 13 digits after `+62`.
5. **Body rules**: names are single-line (control characters and repeated whitespace collapsed), messages keep line breaks, `pickupAddress` is required for `PICKUP_REQUEST`, `preferredPickupAt` must lie between now and 60 days ahead. Server-controlled columns (`status`, `adminNote`, `handledById`, `ipHash`, `notifiedAt`, `id`) are not in the schema, so clients cannot set them (tested). Because Zod skips object-level checks when a field already failed, the missing-pickup-address error appears only once the other fields are valid.
6. **Env**: `TURNSTILE_ENABLED` (default `true`; needs `TURNSTILE_SECRET_KEY`), `RESEND_API_KEY`, `MAIL_FROM` (`Name <a@b.c>` or an address, no line breaks), `INQUIRY_NOTIFY_TO` (1 to 5 emails). Production requires Turnstile on and all three mail keys; outside production without a Resend key the notification is skipped with a log line (no false "sent").
7. **Email** is plain text (nothing to inject into), the subject is forced onto one line and capped at 150 characters, `replyTo` is the sender's email when given, and the idempotency key is `inquiry/<id>`. The raw IP never appears in the database, the response, or the email.
8. **No retry** for a failed notification: the row keeps `notifiedAt = NULL`, which the Phase 6 admin list can show as "not notified".
9. **Sandbox sender**: `onboarding@resend.dev` only delivers to the Resend account's own address (`docs/PLAN.md` D5). A verified domain is needed before go-live.
10. **Tests**: 428 in total. New unit tests cover phone normalization, the schema, the Turnstile verifier (mocked `fetch`), the Resend mailer, the notification text, the service (spam paths, email failure, slug lookups), the `failOpen` option, and the env rules. Integration tests (`tests/integration/inquiries.test.ts`, Neon `test` branch, injected fakes, real database and real in-memory limiter) cover storage, the response shape, honeypot, Turnstile failure, validation, mass assignment, the 5-per-hour limit (including that rejected attempts count and other IPs are unaffected), email failure, unconfigured mail, and the CORS preflight.
11. **Manual checks** (dev database, Turnstile and Resend off in the shell only): a valid POST, a honeypot POST, an invalid body, malformed JSON, and a 6-request burst (five `201`, then `429` with `Retry-After: 3600`). The seven rows created were verified (`+62` phones, 64-hex `ipHash`, no `notifiedAt` because mail was off) and then deleted by their own user agent; the dev table is empty again. One real email was sent through Resend to `INQUIRY_NOTIFY_TO` and accepted by the API; whether it reached the inbox is for the owner to confirm.

Pending from the owner: confirm the test email arrived; a verified Resend domain; production Turnstile site key and secret (the frontend widget needs the site key).

## 12. Phase 5 — auth and admin core (implemented 2026-10-21)

Built: modules `auth`, `audit`, `admin-users`; `core/http/create-admin-router.ts` (the place Phase 6 mounts its admin modules); `core/http/cookies.ts` (own parser, D7); `core/middleware/{origin-check,require-auth,require-role}.ts`; `core/security/session-token.ts`; `verifyPassword` and a dummy hash in `core/security/password.ts`; `core/db/transaction.ts`; shared text helpers in `core/utils/text.ts`. No migration and no new dependency.

Endpoints (`/api/v1/admin`): `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PATCH /auth/password`, `GET|POST /admin-users`, `GET|PATCH|DELETE /admin-users/:id`, `POST /admin-users/:id/reset-password`, `GET /audit-logs` (OWNER only for the last two groups).

Decisions and findings:

1. **Sessions**: a random 32-byte token (base64url) in an `HttpOnly` cookie scoped to `Path=/api/v1/admin`; only its sha256 is stored. `Secure` is on in production and whenever `COOKIE_SAMESITE=none`. TTL is `SESSION_TTL_DAYS` (default 7); a session with less than one day left is extended to a full TTL and the cookie re-issued; `lastUsedAt` is written only on renewal or when older than 15 minutes, so most requests make no write. The user's role and active flag are read live on every request, so a demotion or deactivation applies immediately.
2. **Login** gives one generic 401 for unknown email, wrong password, and inactive account, and always runs exactly one argon2 verify (against a real throwaway hash for unknown or inactive accounts). A coarse timing test checks the two paths are of the same order. Failed attempts are logged with the hashed IP but not written to the audit table; there is no per-email limiter, so an attacker cannot lock the OWNER out by spamming their address.
3. **Rate limits**: login 5 per 15 minutes per hashed IP with `failOpen: false` (if the store is down, login answers 429 + `Retry-After`; a 503 would need a new error code), and `PATCH /auth/password` 5 per 15 minutes per admin, also fail closed, so a stolen session cannot guess the current password.
4. **CSRF**: every POST, PUT, PATCH, and DELETE under `/admin` (login included) needs an `Origin` header that exactly matches one of `CORS_ORIGINS`; a missing header or `null` is refused with 403. Non-browser clients such as curl must therefore send `Origin`. CORS allows credentials only on `/api/v1/admin/**`; public routes never do.
5. **Admin router order**: it is mounted before the public router, because the public router's `Cache-Control: s-maxage` and 300 per minute limit must never apply to admin responses; it ends with a 404 so unknown admin paths never fall through. Unknown admin paths answer 401 without a session and 404 with one.
6. **Logout** is tolerant (small deviation from "any role"): it always clears the cookie and answers 204, so an expired cookie can still be removed; it audits `LOGOUT` only for a session that was still valid. The Origin check still applies.
7. **Password change**: a wrong current password is `400 VALIDATION_ERROR` on `body.currentPassword`, not 401, so the frontend does not mistake it for an expired session. New passwords are 12 to 128 characters with no composition rules and must differ from the current one. Other sessions of that user are revoked and the current one stays.
8. **Audit in the same transaction**: services call `runInTransaction` and pass the transaction to the repository and to `audit.record`, so a change and its audit row commit or roll back together (tested with a forced audit failure for create, deactivate, and login). Interactive transactions work with `@prisma/adapter-neon`. Audit `metadata` holds field names and flags only, never values; the API never returns `ipHash`.
9. **admin-users rules**: the OWNER types passwords (12 to 128 characters); deactivation and password reset end all of the target's sessions; deletion is a hard delete (sessions cascade, audit rows keep their text with the author set to NULL). Guards (409): you cannot demote, deactivate, or delete yourself or reset your own password through these endpoints, and the last active OWNER can never be demoted, deactivated, or deleted. Because only an active OWNER can call these endpoints, the last-owner guard can only trigger in a race (two OWNERs demoting each other at the same moment); the check is not serializable, which is an accepted limitation.
10. **Expired sessions** are deleted when presented; the Phase 8 cleanup cron removes the rest.
11. **Deployment**: with the Vercel rewrite from the frontend project (D4) keep `COOKIE_SAMESITE=lax` and leave `COOKIE_DOMAIN` empty; `none` is only the fallback without the proxy. `CORS_ORIGINS` must contain the exact frontend origin, or every admin write is refused by the Origin check. Local development with `http://localhost:5173` works as is.
12. **Tests**: 664 in total. New unit tests cover the cookie parser (D7), session tokens, password verify and the dummy hash, the Origin check, `requireAuth` and `requireRole`, cookie attributes, the auth and admin-users services, schemas, and the credentialed-CORS rules. Integration tests (Neon `test` branch) cover wrong password, unknown email, inactive user, expired session, deactivated user, role denial (EDITOR 403, anonymous 401), CSRF Origin denial, the login rate limit including fail-closed, sliding renewal, the `lastUsedAt` throttle, logout, password change with session revocation, admin-users CRUD with every guard, and audit rows for login, logout, password change, and each admin-users action.
13. **Manual check** (a temporary script, deleted afterwards, pointed the app at the `test` branch): login without Origin 403, wrong password 401 with the generic message, login 200 with `Set-Cookie: jl_session=…; Max-Age=604799; Path=/api/v1/admin; HttpOnly; SameSite=Lax`, `/me` 200, `/me` without cookie 401, the OWNER-only list 200, an admin preflight with `Access-Control-Allow-Credentials: true`, logout without Origin 403, logout 204 clearing the cookie, and `/me` afterwards 401. Nothing was written to `dev`; the seeded OWNER there was not used because its password is only in `.env`.

## 13. Phase 6 — admin content and media

Phase 6 is split into six sub-phases, each verified and committed on its own (6.1 CLI, 6.2 media, 6.3 business profile and outlets, 6.4 catalog, 6.5 testimonials/gallery/FAQs/promotions, 6.6 inquiries). Owner decisions: the primary outlet cannot be deleted or deactivated (409) until another outlet is made primary, and one real Cloudinary round trip is allowed in 6.2.

### 13.1 — `admin:reset-password` (implemented 2026-10-21)

Run: `npm run admin:reset-password -- --email owner@example.id [--activate] [--yes] [--password-stdin]`.

1. **The password is never an argument.** It is asked twice without echo (raw-mode prompt, checked in a pseudo-terminal), or read from standard input with `--password-stdin`, which requires `--yes` because standard input then carries the password. Same rule as the API: 12 to 128 characters.
2. **Before changing anything it prints the target `host/database`** (never user or password) and the account, and waits for `yes` unless `--yes` is given. The database is the same `DATABASE_URL` the app uses; to target another branch run `DATABASE_URL=… npm run admin:reset-password -- …`. Empty or closed standard input counts as "no".
3. **Effect**: one transaction sets the argon2id hash, ends every session of the account, optionally re-enables it (`--activate`, for a locked-out OWNER), and writes an `UPDATE` audit row with no author and `metadata { fields: ['password' (+ 'isActive')], source: 'cli', activated }`. An unknown email changes nothing and exits 1. Exit code is 0 only on success. No password or hash is ever printed or logged.
4. **Code**: `recoverAccount()` in the admin-users service (exported as `recoverAdminAccount`), command logic and argument parsing in `src/cli/admin-reset-password.ts`, a thin entry in `scripts/admin-reset-password.ts` (`scripts/` is now part of the TypeScript and ESLint scope). No new dependency, no API change.
5. **A bug the integration test caught**: with empty standard input and no `--yes`, the confirmation never resolved and Node exited with code 13 (unsettled top-level await). A closed input is now treated as an empty answer, and the command aborts with exit 1.
6. **Tests**: unit tests for argument parsing, the confirmation and password flows, error messages, and the service function; integration tests on the `test` branch for the service function and for the real command run as a child process. A temporary script also drove the interactive prompt in a pseudo-terminal against the test branch: the typed password did not appear in the output, the old password stopped working, the account was re-enabled, and the audit row had the expected shape.

### 13.2 — Media (implemented 2026-10-21)

Endpoints under `/api/v1/admin/media` for OWNER and EDITOR: `GET /media`, `POST /media/sign`, `POST /media`, `PATCH /media/:id`, `DELETE /media/:id`. New: `cloudinary@^2.11.0`, env `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (all three or none; required in production) and `CLOUDINARY_FOLDER` (default `jesi-laundry`), `core/media/*` (a `MediaStorage` interface, the Cloudinary adapter, a factory that returns `null` when unconfigured), the `media` admin files, and `core/auth/actor.ts` (`getActor`, shared with admin-users).

**Upload contract for the frontend**

1. `POST /api/v1/admin/media/sign` returns `{ cloudName, apiKey, timestamp, signature, folder }`.
2. The browser sends a multipart `POST https://api.cloudinary.com/v1_1/<cloudName>/image/upload` with `file`, `api_key`, `timestamp`, `signature`, and `folder` (exactly the signed values). Cloudinary answers with a random `public_id` that starts with `<folder>/`. A signature is valid for one hour.
3. `POST /api/v1/admin/media` with `{ publicId, altText? }` registers it. Everything stored (URL, width, height, format, bytes) comes from Cloudinary's own description of the asset.
4. Format and size are checked at step 3, not at upload: `jpg`, `png`, `webp`, or `avif`, at most 5 MiB. An upload that breaks the rules is deleted from Cloudinary and answers 400 on `publicId`.

Decisions and findings:

1. **Only the public ids inside our folder are ever looked up or deleted.** The schema rejects anything that does not start with `<folder>/` (also `..`, `//`, a trailing slash, odd characters) before Cloudinary is contacted, so a register or cleanup can never touch an asset that is not ours.
2. **Delete order**: usage check, row delete, and audit in one transaction; then the file on Cloudinary. If the Cloudinary call fails the request still succeeds and an "orphaned file" error with the public id is logged (the reverse order could leave a row pointing at a missing file). An unconfigured storage deletes the row and logs a warning.
3. **Usage check** covers the business logo and OG image, outlet photo, service image, testimonial avatar, gallery item, promotion image, and article cover, and answers `409` with `details: [{ type, id, name }]` (at most 50). `GET /media` shows `usageCount` per asset. The gallery Restrict foreign key stays as the database-level safety net.
4. **Cloudinary errors are never forwarded as they are.** The SDK's rejected errors carry the request options (including the API key), so the adapter keeps only the HTTP status and Cloudinary's message. A 404 on lookup means "not found"; 420 and 429 map to `RATE_LIMITED`; anything else becomes a plain 500. The Admin API limit is 500 requests per hour on the free plan; register uses one call and delete one.
5. **Signature**: the SDK helper signs `folder` and `timestamp` with SHA-1 (sorted `name=value` pairs joined by `&`, secret appended). A unit test reproduces Cloudinary's documented example (`timestamp=1315060510` with secret `abcd` gives `a21ad0f6…`) and checks our output against an independent SHA-1.
6. **Not configured** (local development): `sign` and `register` answer 500 `INTERNAL_ERROR` "Media storage is not configured"; list and alt-text edits still work.
7. **Dependency note**: the SDK is imported as `import { v2 } from 'cloudinary'` and works under NodeNext, tsx, and Vitest. It is configured once at startup (`config`), not per call.
8. **Verification**: unit tests (adapter with a fake SDK, schemas, service with fake storage and repository) and integration tests on the Neon `test` branch with a fake Cloudinary: role matrix, Origin check, sign shape, register rules and cleanup, client-supplied metadata ignored, search and pagination, `usageCount`, alt text, delete for each of the eight referencing tables, the 50-usage cap, Cloudinary failure after the row delete, audit atomicity, and no secret in any response. A temporary script also walked every endpoint with `curl` against the test branch and a fake Cloudinary. **No call was made to the real Cloudinary account**; the owner's explicit go-ahead is required before the prepared one-time round trip (upload, register, delete) is run.

### 13.3 — Business profile and outlets (implemented 2026-10-21)

Endpoints under `/api/v1/admin`. **OWNER only**: `GET, PATCH /site`; `GET, POST /outlets`; `PATCH /outlets/reorder`; `GET, PATCH, DELETE /outlets/:id`; `POST /outlets/:id/set-primary`; `PUT /outlets/:id/operating-hours`. **OWNER and EDITOR**: `GET, POST /outlets/:id/service-areas`; `PATCH /outlets/:id/service-areas/reorder`; `PATCH, DELETE /service-areas/:id`. Roles are set per route, so an EDITOR reaches service areas without reaching the rest of `/outlets`. No new dependency, no migration, no new environment variable.

Decisions:

1. **Primary outlet.** A new outlet becomes primary only when it is active and no primary exists. `set-primary` needs an active target, clears the old flag and sets the new one in one transaction, and is a no-op (no audit row) for the current primary. The primary outlet cannot be deleted or deactivated (409); `isPrimary` and `sortOrder` are not accepted on create or PATCH.
2. **URLs** must be `https`, carry no credentials, and match a per-field host allowlist (subdomains allowed; table in `core/utils/url.ts`). Look-alike hosts such as `instagram.com.evil.example` are rejected.
3. **Missing profile.** `GET /site` answers 404 "Business profile is not set up"; `PATCH /site` creates the row (audit `CREATE`) and then requires `name` and `whatsappNumber`. `name` and `whatsappNumber` can be changed but never cleared; other optional fields are cleared with `null` or an empty string.
4. **Operating hours** are `"HH:mm"`, exactly 7 entries (days 1 to 7 once), closing strictly after opening; a closed day carries no times. `24:00` is not accepted (use `23:59`). Replacement is delete-then-create in one transaction.
5. **Slugs** are generated from the name (diacritics removed, max 120) and made unique with `-2`, `-3`; a supplied slug that is taken gives 409; a name that yields an empty slug gives 400 on `name`. Changing a slug changes the public URL at once (no redirect).
6. **Coordinates** outside Indonesia are saved and reported as `meta.warnings` (`field: 'latitude,longitude'`); `meta` is absent otherwise.
7. **Reorder** takes 1 to 100 unique ids, all must exist (service areas: must belong to that outlet), renumbers 1…n in one transaction, answers 204; otherwise 400 and nothing changes.
8. **Media references** (`logoId`, `ogImageId`, `photoId`) are checked by `assertMediaExists` (media module) and fail with 400 on the field instead of a foreign-key error.
9. **Audit** rows are written in the same transaction (`business_profile` with entity id `1`, `outlet`, `service_area`); metadata holds field names (and a count for reorder), never values. Deleting an outlet cascades hours and service areas; inquiries keep their rows with `outletId` set to NULL.
10. **Public cache** is unchanged: edits show on the public API within about 60 seconds.

Findings: the first integration run showed that firing requests in parallel against one service area made a delete race a patch (expected, not a bug), so role-matrix calls now run in sequence.

Verification: unit tests for the new helpers, schemas, services, and mapper, and integration tests on the Neon `test` branch (`admin-site`, `admin-outlets`): role matrix, Origin check, CRUD, filters and pagination, slug rules, primary rules including an atomicity test with a failing audit write, hours replacement and invalid shapes, reorder scope, cascade, audit rows, no secrets, and public checks (`/site`, `/outlets`, `/outlets/:slug` reflect admin edits; deactivated outlets and areas disappear). These run over real HTTP through the full app, so no separate curl walk was made. No external service was called.

### 13.4 — Catalog: categories, services, prices (implemented 2026-10-21)

Endpoints under `/api/v1/admin`, all for **OWNER and EDITOR**: `GET, POST /service-categories`; `PATCH /service-categories/reorder`; `GET, PATCH, DELETE /service-categories/:id`; `GET, POST /services`; `PATCH /services/reorder` (body `{ categoryId, ids }`); `GET, PATCH, DELETE /services/:id`; `GET, POST /services/:id/prices`; `PATCH /services/:id/prices/reorder`; `PATCH, DELETE /service-prices/:id`. No migration, no new dependency, no new environment variable. A service is created first and its prices are added afterwards (two steps; there is no nested `prices` in `POST /services`).

Decisions:

1. **Slugs** (categories and services, each unique globally): generated from the name and made unique with `-2`, `-3`; a supplied slug that is taken gives 409; a name that yields an empty slug gives 400 on `name`. Changing a slug changes the public URL at once (no redirect).
2. **Deleting a category** with services gives 409 and `details` lists them (`{ type: 'service', id, name }`, at most 50); deactivate it instead. Deactivating a category does not change its services, but they disappear from the public API. A test confirms that `/service-categories`, `/services`, and `/services/:slug` hide the services of an inactive category and show them again after reactivation (Phase 3 rule: public only when the service and its category are active).
3. **Deleting a service** removes its prices; testimonials and inquiries keep their rows with `serviceId` set to NULL. Media used by a service image is protected by the usage check from 6.2.
4. **Moving a service** to another category (`PATCH categoryId`) puts it last there; a missing target category gives 400 on `categoryId`.
5. **Order**: `sortOrder` is never edited through PATCH; new items go last; reorder follows the Phase 6 rules (1 to 100 unique UUIDs, same parent, atomic, 204, 400 and no change on unknown or foreign ids). Services are reordered per category, prices per service.
6. **Prices**: `price` is integer Rupiah from 0 to 100 000 000, and **0 means free**. `unit` is `KG`, `ITEM`, `PAIR`, `SQUARE_METER`, or `SET`. `minQuantity` is greater than 0 and at most 10 000 (decimals allowed); `turnaroundHours` is an integer from 1 to 8760; `note` at most 200 characters. The `label` is unique per service, compared ignoring letter case (409).
7. **Warning instead of refusal**: an active service without an active price is allowed, and the response carries `meta.warnings: [{ field: 'prices', message }]` (same shape as the coordinate warning in 6.3). It appears on create and update of a service and on create and update of a price (for example when the last active price is deactivated); delete answers 204, so it cannot carry one.
8. **Lists**: services are ordered by category order, then service order; each shows `activePriceCount`, categories show `serviceCount`. The detail of a service returns all prices, including inactive ones.
9. **Audit** rows are written in the same transaction (`service_category`, `service`, `service_price`), with field names only (plus ids of the parent and a count for reorder), never values.
10. **Public cache** is unchanged: edits show on the public API within about 60 seconds. `MAX_RUPIAH` moved from the outlets schema to `core/utils/money.ts` (`rupiahSchema`), now shared with prices.

Verification: unit tests for the schemas and the service (fakes), and integration tests on the Neon `test` branch (`admin-catalog`): access (OWNER and EDITOR allowed, 401, 403), CRUD with filters and pagination, slugs, 409 cases, moving between categories, cascade and SET NULL on delete, reorder scope and atomicity, price rules and every invalid shape, warnings, audit rows, no secrets, and public checks. No external service was called.

### 13.5 — Testimonials, gallery, FAQs, promotions (implemented 2026-10-22)

Endpoints under `/api/v1/admin`, all for **OWNER and EDITOR**. Each module has `GET` (list with filters and pagination), `POST`, `GET, PATCH, DELETE /<name>/:id`, and `PATCH /<name>/reorder` (declared before `/:id`): `/testimonials` (plus `PATCH /testimonials/:id/status`), `/gallery`, `/faqs`, `/promotions`. No migration, no new dependency, no new environment variable. New shared helper: `isoDateTimeSchema` in `core/utils/time.ts`.

Decisions:

1. **Testimonials.** Fields: `customerName` (2 to 100), `customerLabel` (nullable), `rating` (integer 1 to 5), `content` (1 to 1000, line breaks kept), `avatarId` and `serviceId` (nullable; a missing media or service gives 400 on that field), `isFeatured`. A testimonial added by the admin is **APPROVED by default** (no public submission exists); `status` can be given on create. After creation `status` changes only through `PATCH /testimonials/:id/status`; any status may move to any other; setting the current value is a no-op without an audit row. Plain PATCH rejects `status`. Only APPROVED ones are public (`/testimonials`, `/site`), and the reviewed service shows only while it is active (existing Phase 3 rule, covered by a test).
2. **Gallery.** `POST { mediaId, caption?, isPublished? }`. The media must exist (400 on `mediaId`) and cannot be added twice (409). `mediaId` cannot be changed later (PATCH accepts only `caption` and `isPublished`); to swap an image, delete the item and add a new one. Deleting removes only the gallery row; the media stays, and while an item uses it the media delete from 6.2 answers 409 (covered by a test).
3. **FAQs.** `question` 5 to 300 (single line), `answer` 1 to 5000 (line breaks kept, plain text), `isPublished` default true.
4. **Promotions.** `title` 3 to 120, slug generated and made unique like in 6.3/6.4 (supplied taken slug gives 409), nullable `description`, `terms` (≤5000), `badgeText` (≤40), `imageId`, `isActive`. `startsAt` and `endsAt` are ISO 8601 date-times with `Z` or an offset (a date without offset or time gives 400) and are stored as UTC. `endsAt` must be after `startsAt` (400 on `endsAt`); on PATCH the check uses the stored value for a date that was not sent. A promotion that has already ended is allowed and answers `meta.warnings` (`field: 'endsAt'`). Admin responses carry a computed `state` (`running`, `scheduled`, `ended`, `inactive`) from an injected clock, and the list accepts `?state=` with the same windows the public API uses.
5. **Shared rules** from 6.3/6.4: `null` or `""` clears optional fields; `sortOrder` is never edited through PATCH and new items go last; reorder takes 1 to 100 unique UUIDs that must all exist, renumbers 1…n in one transaction, answers 204, and gives 400 with no change otherwise; audit rows are written in the same transaction with field names only (entity types `testimonial`, `gallery_item`, `faq`, `promotion`); public edits show within about 60 seconds.
6. **Limit worth knowing.** Reorder renumbers only the ids that are sent. For these four global lists (no parent), sending a subset puts those items first and leaves the others with their old numbers, so the admin UI should send the full list (at most 100) when it reorders.

Verification: unit tests for the schemas and services (fakes), and integration tests on the Neon `test` branch (`admin-testimonials`, `admin-gallery`, `admin-faqs`, `admin-promotions`): access (401, 403, both roles), CRUD, filters, pagination, invalid-input tables, reference checks, status moves, duplicate gallery media, window rules, warnings, reorder, delete, audit rows, no secrets, and public checks for each module and `/site`. No external service was called.

**Test helper note (6.5).** `resetDatabase` (`tests/helpers/db.ts`) runs 17 `deleteMany` calls against the remote Neon `test` branch inside one transaction. With Prisma's default 5 s transaction timeout, a slow run produced `The timeout for this transaction was 5000 ms, however … ms passed` or `Unable to start a transaction in the given time`, and each failure made the following tests of the same file fail too (18 tests in one full run; the same files passed when run again). The array form of `$transaction` accepts no `maxWait`/`timeout`, so the helper now uses the interactive form with `maxWait` and `timeout` of 30 s. No test was skipped and the vitest timeouts (60 s) are unchanged.

### 13.6 — Inquiries management (implemented 2026-10-22)

Endpoints under `/api/v1/admin`: `GET /inquiries` and `GET /inquiries/:id` and `PATCH /inquiries/:id` for **OWNER and EDITOR**, and `DELETE /inquiries/:id` for **OWNER only**. No migration, no new dependency, no new environment variable. New shared helper: `phoneSearchFragment` in `core/utils/phone.ts`.

Decisions:

1. **What an admin sees**: type, status, name, phone (E.164), email, message, pickup address and time, service and outlet (id, name, slug; `null` after they are deleted), admin note, `handledBy` (`{ id, name }`), `notifiedAt`, and timestamps. `ipHash` and `userAgent` are never selected from the database, so they cannot leak (a test checks this).
2. **PATCH** changes only `status` (`NEW`, `CONTACTED`, `CONVERTED`, `CLOSED`, `SPAM`; any status may move to any other, including back to `NEW`) and `adminNote` (≤1000, `null` or empty clears). Fields the visitor wrote cannot be changed (a body with only such fields is a 400; extra ones next to a valid change are ignored).
3. **`handledBy`** is the admin who last changed the status or the note. A request that changes nothing writes nothing (no audit row, same handler). Reading never changes anything: there is no automatic "read" status.
4. **Filters**: `status`, `type`, `serviceId`, `outletId` match exactly. `from` and `to` accept an ISO date-time with an offset or a plain date read as a day in Asia/Jakarta (UTC+7); a plain `to` covers its whole day; `from` after `to` is a 400. Newest first, with the id as tie-breaker so pages are stable.
5. **Search `q`** is case-insensitive over name, email, and message, and also over the phone. When `q` looks like a phone number the Phase 4 normalization is used: `0812-3456-7890`, `+62 812 3456 7890`, and `6281234567890` all find `+6281234567890`; a partial number such as `0812` or `+62812` matches the national digits (at least 3). Text without a number shape (for example `selimut`) adds no phone term.
6. **Delete** is permanent (204, 404 when missing). Its audit row carries the status only: no name, phone, email, or message. It also gives the owner a way to answer a personal-data deletion request before the Phase 8 retention cron exists.
7. **Audit** rows are written in the same transaction (`entityType: 'inquiry'`). `AuditMetadata` allows only flat values, so a status change is recorded as `{ fields, statusFrom, statusTo }`; the note and the visitor's text never appear.
8. **Cache**: admin responses stay `no-store` (the global default); a test of the public inquiry flow shows that an inquiry sent through `POST /inquiries` appears in the admin list as `NEW`, and that admin changes do not change the public response (`201 { id }` only).

Findings: an anonymous write without an `Origin` header answers 403, not 401, because the Origin check runs before authentication (Phase 5 order); the tests send an allowed `Origin` when they want to see the 401.

Verification: unit tests for the schema, the service (fakes), and `phoneSearchFragment`; integration tests on the Neon `test` branch (`admin-inquiries`): roles (EDITOR cannot delete), 401 and 403, listing and every filter, date handling across the Jakarta day boundary, text and phone search in all typed forms, detail, update rules, no-op behavior, audit rows without personal data, delete, and the end-to-end flow with the public form. No external service was called (Turnstile and mail are the existing fakes).

## 14. Phase 8 — hardening and deploy

Phase 8 is split into six sub-phases, each verified and committed on its own: 8.1 cleanup cron and retention, 8.2 OpenAPI (foundation, public API, auth, health), 8.3 OpenAPI (admin endpoints), 8.4 CI/CD and deploy configuration, 8.5 README and runbook, 8.6 security review and hardening. Phase 7 (articles) is skipped by the owner's decision. Owner decisions (2026-10-22): retention 30 days (SPAM) and 365 days (CLOSED) with no automatic deletion of the audit log; `zod-openapi` after checking its current version and documentation; the owner creates the GitHub repository and secrets (8.4 lists them); the Vercel region is not set in `vercel.json` until the owner confirms the Neon region (`sin1` is the documented default in the README); placeholders for the production domains; the production seed creates only the first OWNER.

### 14.1 — Cleanup cron and retention (implemented 2026-10-22)

`GET /api/v1/internal/cron/cleanup` (module `maintenance`, router mounted at `/api/v1/internal` before the admin and public routers, so it is outside the public rate limiter and cache). `vercel.json` schedules it daily at `0 19 * * *` (02:00 WIB). New env: `CRON_SECRET` (32+ characters, required in production), `INQUIRY_RETENTION_SPAM_DAYS` (default 30), `INQUIRY_RETENTION_CLOSED_DAYS` (default 365), both 1 to 3650.

1. **Authentication**: `Authorization: Bearer <CRON_SECRET>`, compared in constant time (both sides hashed to the same length first). A missing, malformed, or wrong token answers 401, and so does a deployment with no secret configured, so the route can never be open by accident. The answer never says which case it was. Responses are `no-store`; there is no Origin or CORS handling because it is a plain GET.
2. **What is deleted**: sessions whose `expiresAt` is in the past; `SPAM` inquiries and `CLOSED` inquiries past their retention. Other statuses (`NEW`, `CONTACTED`, `CONVERTED`) are never deleted by the cron.
3. **How age is counted**: from the last change (`updatedAt`), not from creation. An untouched row is as old as its creation; a row an admin has just closed or marked as spam keeps its full retention instead of being deleted at once. A row is deleted only when it is strictly older than the cutoff (exactly 30 days is kept). Editing an old row later (for example a note) restarts its clock, which only makes retention slightly longer. Switching to creation time later is a one-line change in the repository.
4. **Result and audit**: the response is `{ data: { expiredSessions, spamInquiries, closedInquiries } }`, and the counts are logged (counts only, no personal data). When something was deleted, one `DELETE` audit row (`entityType: 'maintenance'`, no author, metadata `{ source: 'cron', …counts }`) is written in the same transaction as the deletes; a run that deletes nothing writes nothing. A second run is a no-op.
5. **Testing seam**: `createApp` and the test helper accept an `internalRouter`, so integration tests use a known secret and a fixed clock.
6. **Not automated**: the audit log has no retention job (owner decision), and the cron does not delete inquiries in other statuses; both are for the owner to revisit.

Verification: unit tests for the env rules, the constant-time guard, and the service (cutoffs, counts, audit rules); integration tests on the Neon `test` branch (`cron-cleanup`): 401 cases that delete nothing, closed route without a secret, GET only, exact retention boundaries, statuses that must stay, retention counted from the last change, custom retention, expired versus valid sessions, response and audit row without personal data, and idempotence. The real cron schedule was not run (it needs a deployed project).

### 14.2 — OpenAPI: foundation, public API, auth, health, cron (implemented 2026-10-22)

`docs/openapi.json` (OpenAPI 3.1, 18 operations) is generated from the Zod schemas with `npm run docs:openapi`; `npm run docs:openapi:check` fails when the committed file is out of date (8.4 runs it in CI). The generator needs no `.env`, database, or external service. It is not served by the API: the file is for Bruno, Postman, and the frontend team.

**Dependencies (dev only, verified 2026-10-22).** `zod-openapi` 6.0.2 (released 2026-08-31; peer `zod ^4.0.0`, installed Zod 4.6.7; Node ≥22.14; MIT; uses Zod's native `.meta()`, no patching of Zod). `@seriousme/openapi-schema-validator` 2.11.0 (released 2026-09-25; MIT; monthly releases, about 190 000 downloads a week, not deprecated) validates the generated document in a test.

**Structure.**

- Each module owns `src/modules/<module>/<module>.openapi.ts`: its operations and response schemas, next to the request schemas it reuses (`*.schema.ts`). These files import only schemas and types, so they have no side effects.
- `src/openapi/common.ts` holds the shared pieces (success and paginated envelopes, `PageMeta`, `WarningsMeta`, the `ErrorResponse` envelope, `errorResponses()`, `Media`). `src/openapi/site.ts` defines `/site`, because the homepage bundle combines schemas of several modules. `src/openapi/document.ts` merges all paths (a path and method defined twice throws), adds the info, servers, tags, and security schemes, and renders the file. `scripts/generate-openapi.ts` writes or checks it.
- **ESLint** (`import-x/no-restricted-paths`): only `src/openapi/` (and tests and scripts, which are outside `src/`) may import a module's `*.openapi.ts`, so the runtime never depends on the documentation layer. Checked with a temporary violation.
- `singleLine`, `multiLine` (`core/utils/text.ts`) now carry `minLength`/`maxLength` in `.meta()`, because JSON Schema cannot see through their `transform().pipe()`. Validation behavior is unchanged.
- `servers`: `http://localhost:3000/api/v1` and a placeholder `https://{apiProject}.vercel.app/api/v1` (domains are still placeholders).

**Drift guards (three layers).**

1. _Compile time_: every response schema is wrapped in `describesDto<Dto>()`, so a field that the mapper's DTO has and the schema lacks, or with another type, fails `npm run typecheck`.
2. _Run time_: `tests/integration/openapi-contract.test.ts` parses real responses of every documented endpoint (and the error envelope) with the strict schemas, so a documented field that the API does not return, or a returned field that is not documented, fails. Both guards were shown to fail by removing a documented field.
3. _Routes_: `tests/openapi/openapi-drift.test.ts` lists the routes of the real app (`tests/helpers/routes.ts` walks the Express router tree and finds each mount point with probe paths) and checks both directions: every documented operation exists, and every route is documented. A new mount point makes the helper throw until a probe is added.

Other tests: the document is valid OpenAPI 3.1; it equals the committed file; operation ids are unique; every operation has a tag, a summary, and a 500; tags and security schemes are declared; path parameters match; no internal column (`ipHash`, `sortOrder`, …) appears in a schema; `mergePaths`; the text helpers.

**Mandatory step for 8.3 (done in 14.3).** The drift test had an explicit list of the 73 admin routes that were not documented yet (`ADMIN_ROUTES_NOT_YET_DOCUMENTED`); 8.3 documented them and deleted the list and the test that checked it, so every route of the app must now be documented.

Findings and limits:

1. Integers render with `maximum: 9007199254740991` and `uuid`/`date-time` with long `pattern` strings (Zod's JSON Schema output). Harmless for clients; left as generated.
2. The `Origin` rule for admin writes cannot be modeled as a header parameter, so it is described in the document description and in each admin write operation.
3. `docs/openapi.json` is in `.prettierignore`: the generator owns its formatting (2-space JSON and a trailing newline).
4. The README with usage instructions comes in 8.5.

### 14.3 — OpenAPI: admin endpoints (implemented 2026-10-22)

`docs/openapi.json` now documents all 91 operations of the app (73 admin operations added). Same pattern as 14.2: each module has an `<module>.admin.openapi.ts` (new `admin-users.openapi.ts`, `audit.openapi.ts`, `media.openapi.ts` for modules without a public part) with its operations and strict response schemas wrapped in `describesDto`, merged by `src/openapi/document.ts`. No new dependency.

1. **Roles and the Origin rule** are stated in every operation's description by one helper (`adminDescription`: "Roles: OWNER and EDITOR." or "Role: OWNER only.", plus the Origin rule on writes). Tests check that every admin operation requires the session cookie, answers 401 and 403, states its roles, and mentions `Origin` on writes, and that the OWNER-only areas (admin users, audit log, business profile, outlets, inquiry delete) are not documented as open to EDITOR.
2. **Errors**: `adminErrors()` adds 401 and 403 to the listed statuses (400, 404, 409, 413) plus the 500 every operation has. 404 is checked wherever a path has an `{id}`; 400 on every write with a body.
3. **`meta.warnings`** is declared (through `dataWithWarnings`) on the operations that can answer it: create and update of outlets, services, prices, and promotions, with the cause in each description (coordinates outside Indonesia, an active service without an active price, a promotion that already ended). A test lists them, and the contract tests parse real warnings.
4. **Conflict details**: the 409 of deleting a category or a media asset that is still used is documented together with its `details` shape.
5. **Contract test** (`tests/integration/openapi-admin-contract.test.ts`, Neon `test` branch): every admin endpoint is called as an OWNER with realistic data, and each response is parsed with its strict schema (including the warnings, the 204 answers, and the error envelope).
6. **Drift test**: the exclusion list is gone. Two-way equality between the documented operations and the routes of the real app now covers the whole app (admin routes included), and a new route without an operation fails the test.
7. **Generator environment**: `tests/openapi/generator-environment.test.ts` runs the generator in a child process with an empty environment. It caught a real problem while writing 8.3: `admin-users.schema.ts` imported `newPasswordSchema` through the `auth` module's `index.ts`, which pulls in the database client and env parsing. The password rule now lives in `core/security/password-policy.ts` (re-exported by `auth.schema.ts`, so the auth module's API is unchanged), and the admin schema imports it from core.
8. **Document description** now explains the admin conventions (sign-in, roles, pagination, warnings, reorder).

Limits: the media register body documents the default upload folder (`jesi-laundry`); a deployment that sets `CLOUDINARY_FOLDER` differently accepts public ids inside its own folder. The cookie name in the security scheme is the default of `SESSION_COOKIE_NAME`.

### 14.4 — CI/CD and deploy configuration (implemented 2026-10-22; points 2, 3, 4, and 7 are superseded by 14.4b)

Files: `.github/workflows/ci.yml`, `docs/CI_CD.md` (owner runbook in Indonesian: secrets, how to create them, how to run the migration, how to switch to an approval gate), `vercel.json` (`"regions": ["sin1"]`), and `tests/ci/workflow.test.ts`. No dependency was added. The workflow was only written and checked locally (YAML syntax, and tests that pin its safety properties); GitHub, Vercel, and the production database were not contacted, and `migrate deploy` was never run.

1. **Region.** The owner confirmed that all Neon branches live in `ap-southeast-1` (Singapore), so the functions run in `sin1`. Vercel documents `regions` in `vercel.json` (Hobby: one region). With a Sydney project it would be `syd1`.
2. **Secrets and variables.** Two repository secrets and no variables: `TEST_DATABASE_URL` (Neon `test` branch; only the check and test steps see it) and `PRODUCTION_DATABASE_URL_UNPOOLED` (Neon `main`, direct, no `-pooler`; only the two migration steps see it). Nothing else is needed in CI: `vitest.config.ts` already sets every other variable the tests read (`loadEnv` also reads the process environment, so no `.env` file is needed), `postinstall` (`prisma generate`) works without a database URL (PLAN D6), and the global test setup applies the migrations to the test branch itself.
3. **Job `verify`** (push and pull request to `main`, and manual runs): `npm ci`, lint, typecheck, `docs:openapi:check`, a guard that **fails** when `TEST_DATABASE_URL` is empty (otherwise the integration tests would be skipped and the run would look green), and `npm test`. It uses Node from `.nvmrc`, `ubuntu-24.04`, `permissions: contents: read`, and `persist-credentials: false`.
4. **One test branch, one run at a time.** `concurrency: { group: neon-test-branch, cancel-in-progress: false, queue: max }` makes runs wait in a queue (GitHub documents `queue: max`, up to 100 pending) instead of cancelling each other, which the default would do to all but one pending run. Running `npm test` from a laptop at the same time still collides, which `docs/CI_CD.md` states.
5. **Production migrations are manual.** GitHub documents (checked 2026-10-22) that on Free, Pro, and Team plans _required reviewers_ and _environment secrets_ exist only for public repositories, so the planned approval gate cannot be used for a private repository on a free account. Instead the migration is a job of the same workflow that runs only for `workflow_dispatch`, with the box `migrate_production` ticked, the word `migrate-production` typed, the branch `main`, and **after `verify` passed in the same run** (`needs: verify`). It serializes with `production-migrations` and prints `prisma migrate status` before `prisma migrate deploy`. The secret is therefore a repository secret; `docs/CI_CD.md` explains the trade-off and the exact steps to move to an Environment with Required reviewers once that is available (one extra line, `environment: production`, marked in the file).
6. **Actions.** `actions/checkout@v7.0.1` and `actions/setup-node@v7.0.0`, pinned to exact versions (released 2026-07-20 and 2026-07-14 according to their release pages). Commit SHAs were not pinned because they could not be verified without calling GitHub's API; switching to SHAs (or Dependabot for Actions) is a good hardening step.
7. **Tests of the workflow** (`tests/ci/workflow.test.ts`) read the YAML as text, because a YAML parser would be a new dependency. They pin: read-only token; triggers (no `pull_request_target`); queue settings; step order; the empty-secret guard; that the test URL reaches only two steps and production credentials never reach the test job; that migrations need `workflow_dispatch`, `main`, the confirmation, and `needs: verify`; exact action versions; no printed secrets; that `docs/CI_CD.md` lists exactly the secrets the workflow uses; and the region and cron in `vercel.json`. A mutation check (removing `needs: verify`) made the suite fail.
8. **Deploy order.** Vercel deploys on its own when `main` changes, while migrations are manual, so schema changes must be backward compatible (expand, then contract); the rules are in `docs/CI_CD.md` and go into the README in 8.5.

Findings and limits: the repository already has a remote (`origin`, GitHub), added by the owner after Phase 1; nothing was pushed. Branch protection and other repository settings were not checked. The first real run will show whether the secrets are named and filled correctly.

### 14.4b — Faster test reset and a lighter CI (implemented 2026-10-22)

Why: the runners of GitHub are far from the Neon branches in Singapore, and every integration test does dozens of database round trips, so running them in CI would be very slow. Measured from the laptop (one round trip to Neon is about 31 ms): the whole suite takes about 15 minutes at today's database speed (earlier runs took about 7 to 8), and `resetDatabase`, which runs before each of the 416 integration tests, took 19 round trips (about 591 ms). The owner chose option 1 of the proposals and a lighter CI.

1. **`resetDatabase` in levels** (`tests/helpers/db.ts`, order in `tests/helpers/reset-levels.ts`). It still uses Prisma `deleteMany` only (no `TRUNCATE`, spec §9.1). The 17 tables are emptied in 4 levels, the tables of a level in parallel: level 1 the child tables, level 2 `service` and `outlet`, level 3 `serviceCategory` and `mediaAsset`, level 4 `adminUser`. That is **4 sequential round trips instead of 19** (BEGIN, 17 deletes, COMMIT); measured 591 ms to 163 ms with empty tables and 605 ms to 167 ms with rows in six tables. It is no longer one transaction, which a reset does not need (a half-finished reset is finished by the next test's reset), so the 30-second transaction options added in 8.4 are gone.
2. **Coverage tests** (`tests/helpers/reset-levels.test.ts`, database-free): the levels must list every model of the Prisma schema (read from `prisma/schema/*.prisma`), each only once, and a table protected by `onDelete: Restrict` must be emptied in a later level than the tables that point at it. Both were shown to fail by dropping a table and by moving a category into the wrong level.
3. **`npm run test:unit`**: `vitest run --exclude 'tests/integration/**'`, 78 files and 1121 tests, no database, about 7 to 9 seconds. Run with `TEST_DATABASE_URL` empty (as in CI) nothing is skipped. `tests/ci/unit-suite.test.ts` fails when a test outside `tests/integration` imports the database helper, so the unit suite stays database-free.
4. **CI is lighter** (`.github/workflows/ci.yml`): job `verify` runs lint, typecheck, `docs:openapi:check`, and `test:unit`, with **no secrets, no database, and no concurrency group** (`TEST_DATABASE_URL`, the `neon-test-branch` queue, and the empty-secret guard are gone); `timeout-minutes: 15`. The manual production migration job is unchanged (`workflow_dispatch`, branch `main`, typed confirmation, `needs: verify`), and `PRODUCTION_DATABASE_URL_UNPOOLED` is now the **only** secret. `tests/ci/workflow.test.ts` pins what is left: read-only token, triggers, no secrets or database settings or integration run in `verify`, the migration conditions, a single use of the production secret in its own two steps, exact action versions, and that `docs/CI_CD.md` lists exactly that one secret.
5. **Integration tests are not run in CI.** The owner runs `npm test` on the laptop before each push (written in `docs/CI_CD.md`). Upgrade path, if wanted later: run them in CI against a Postgres service container with `@prisma/adapter-pg` behind one switch (nearly zero latency, but it needs changes in `src/core/db/prisma.ts` and `tests/helpers/db.ts`, and CI would then not test against real Neon). Not done now.
6. **No CI duration is claimed.** Measured on the laptop: the full suite took 905 s and 972 s in two runs just before the change (the Neon branch was slow that day) and **342 s** after it (101 files, 1543 tests). Database speed varies a lot between runs, so the difference is not only the reset; the part that follows from the reset is about 0.43 s per test times 416 tests, roughly 3 minutes at 31 ms per round trip. How long `verify` takes on GitHub is unknown until the first run.

### 14.5 — README, runbook, and the production seed (implemented 2026-10-22)

Files: `README.md` (Indonesian: local setup, Neon branches, the full environment table, Vercel setup including the frontend proxy, OpenAPI import into Bruno or Postman, filling in data through the admin API, data retention, CI, the runbook, and the go-live checklist), `src/cli/seed.ts`, `prisma/seed.ts`, `prisma/seed-database.ts`, `tests/ci/docs.test.ts`, and small updates to `docs/DATABASE.md`, `docs/CI_CD.md`, and `.env.example`. No dependency was added.

**The seed decision.** The owner approved: in production the seed creates only the first OWNER and refuses placeholder data. Three guards were considered:

1. _`NODE_ENV=production` alone._ Too weak. The real risk is the owner running the seed from the laptop with a production `DATABASE_URL` in the shell; `NODE_ENV` is `development` there, so the check would not fire. (It is kept as an extra check.)
2. _A host allowlist or denylist in the environment._ Another setting to forget, and the app cannot tell `main` from `dev` by itself (same project, different branch hosts).
3. **Chosen: a safe default plus an explicit opt-in.** `npm run db:seed` (and `prisma db seed`) now creates **only the OWNER** from `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`, so running it by habit against any database can never insert placeholder data. Sample content needs the separate command `npm run db:seed:sample` (`--sample`): it is refused when `NODE_ENV=production`, always prints `Target database: <host>/<database>` with a warning, and asks for a typed `yes` (`--yes` skips the question, never in production). Unknown flags are errors, and `--yes` without `--sample` is an error. This changes what `npm run db:seed` does for development (it used to insert sample data); `CLAUDE.md` still lists `npm run db:seed`, and `db:seed:sample` is the new command for the old behavior.

`seedOwner` is idempotent and never touches an existing account (not even its password; `admin:reset-password` does that). The CLI logic is in `src/cli/seed.ts` with injected dependencies (`runSeed`), like `admin:reset-password`. Tests: `src/cli/seed.test.ts` (argument parsing; OWNER only by default and allowed in production; missing credentials fail; `--sample` refused in production before anything is asked; the confirmation text, `yes` only, `--yes`; help and bad input) and, on the Neon `test` branch, `tests/integration/database.test.ts` (the OWNER-only seed creates the account and no row in any table, is idempotent, and leaves live data alone).

**README and runbook.** Accuracy is guarded by `tests/ci/docs.test.ts`: every key read by `src/config/env.ts` has a row in the README table and a line in `.env.example` (and no row for a key the code does not read), every `npm run` in the README and `docs/CI_CD.md` is a real script, links to files resolve, and the runbook sections exist (a removed row made the test fail). Choices worth knowing: the first OWNER is created from the laptop with `DATABASE_URL` and the credentials typed at a prompt (not stored in shell history), and the screen shows the target host so it can be compared with the `main` branch; the first migration goes through the manual GitHub workflow (`docs/CI_CD.md`); rollback is a Vercel promotion of the previous deployment plus forward-only migrations (no down migrations), which is why the expand-then-contract rules are in the runbook; rotating `CRON_SECRET` needs a redeploy because environment variables apply to new deployments only.

**Go-live checklist.** It collects every `TODO(owner)` and the "before production" notes of this file: production domains and `CORS_ORIGINS`/`SITE_URL`/`COOKIE_SAMESITE`, the `Secure` cookie attribute, the visitor IP behind the rewrite (compare the hashed IPs in the Vercel logs from two networks) and the login limiter on Postgres (fail closed for login, fail open for the public API and the contact form), real Turnstile keys, the Resend domain and recipients, Cloudinary, unique `IP_HASH_SALT` and `CRON_SECRET`, real business data and prices entered through the admin API, the first cron log, the argon2 binary on Vercel, rewrite caching (D8), and region `sin1`. Things that cannot be checked from here (Vercel's `NODE_ENV` on Preview deployments, the exact header name for D8, the Bruno and Postman menu names, Neon restore limits) are worded as "verify" in the README.

### 14.6 — Security review and hardening (implemented 2026-10-22)

`/security-review` was run over the whole codebase and the checklist of the owner was reviewed by hand (`npm audit`: 0 vulnerabilities in production and in all dependencies). The skill reads `git diff origin/HEAD...`, and `origin/HEAD` does not exist here, so a temporary empty baseline commit, a local `refs/remotes/origin/HEAD`, and a `.git/info/attributes` that hid generated and non-code files (`graphify-out`, `docs`, the lock file, tests) were used to get a diff of all 403 files; all of it was removed afterwards. The owner approved fixing findings 2, 3, 4, 6, and 7, preparing finding 1, and recording the rest in the go-live checklist.

| #   | Finding                                                                                                                                                                  | Status                                                                                |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| 1   | Visitor IP behind the frontend's rewrite may be the proxy's, so all visitors share one rate-limit key (login lockout for everyone, contact form closed after 5 per hour) | **Prepared, undecided: go-live is held until it is measured on a Preview deployment** |
| 2   | (Superseded by 14.7) The Upstash library answered "allowed" with `reason: "timeout"` after 5 s, so the fail-closed login limiter was open while Redis was slow           | Fixed                                                                                 |
| 3   | Request logs held personal data (query strings of admin searches, visitor IP and geolocation headers, user agent, response headers)                                      | Fixed                                                                                 |
| 4   | `CORS_ORIGINS` accepted `http://` and localhost in production                                                                                                            | Fixed                                                                                 |
| 5   | Turnstile verification does not check the `hostname` of the token                                                                                                        | No code change; Cloudflare hostname restriction is in the go-live checklist           |
| 6   | The dummy password hash was created lazily, so the first failed login for an unknown account per instance was slower                                                     | Fixed                                                                                 |
| 7   | `npm run dev:node` listened on all network interfaces                                                                                                                    | Fixed                                                                                 |
| 8   | Operational notes: Preview deployments are public, repository secrets are readable by anyone with write access, Actions are pinned by tag not SHA                        | In the go-live checklist and `docs/CI_CD.md`                                          |

**Fixes.**

- _Finding 2_ (superseded by 14.7, where the Upstash limiter was removed; the fail-closed policy is unchanged): the wrapper raised an error when the result has `reason: "timeout"`, so the middleware's `failOpen` policy decides: login and password change (`failOpen: false`) answer 429, the public API and the contact form (`failOpen: true`) pass. Tested with the middleware and with the real limiter wrapper over a mocked library.
- _Finding 3_: `core/middleware/http-logger.ts` now serializes a request as `{ id, method, path }` (the path without its query) and a response as `{ statusCode }`. Tests send a query with a phone number, IP and geolocation headers, a user agent, a cookie, and an authorization header, and check that none of them reaches a log line (for 200 and for 500). The hashed IP stays on failed-login lines.
- _Finding 4_: in production every `CORS_ORIGINS` entry must be `https` and must not be `localhost`, `*.localhost`, `127.x.x.x`, `[::1]`, or `0.0.0.0`; development and tests are unchanged.
- _Finding 6_: `warmDummyPasswordHash()` starts the dummy hash when the auth module is built; a failed warm-up is forgotten so the next login retries. Tested with a mocked argon2 (one computation, shared by the warm-up and the first login).
- _Finding 7_: `core/http/listen-local.ts` listens on `127.0.0.1`; tested by listening on a real port and reading the bound address.

**Finding 1: the selector (no final choice made).** New env `CLIENT_IP_HEADER` with the values `x-real-ip`, `x-forwarded-for`, `x-vercel-forwarded-for`, `socket`, and `auto` (development and tests only: `x-real-ip`, then `x-forwarded-for`, then the socket, which is the behavior until now and the default there). **Production has no default**: it refuses to start without a value and refuses `auto`, so the choice cannot be skipped. `createClientIpResolver` reads exactly the chosen header: a missing, blank, or malformed value (text, markup, a port, a list in a single-value header, an out-of-range address) falls back to the socket address, never to another header, because the others are what a visitor can forge when the platform does not overwrite them; the forwarded-for headers use their first entry. Tests cover every setting, every fallback, forged and malformed values, IPv6, and the missing socket. To make the measurement cheap, failed-login log lines carry `ipSources`: a salted hash of what each source holds (`null` when absent, `"invalid"` when not an address), so two networks can be compared in one Preview deployment. What the Vercel documentation says (checked 2026-10-22): `x-forwarded-for` is overwritten and external IPs are not forwarded when Vercel sits behind a proxy; `x-real-ip` is identical to it; `x-vercel-forwarded-for` is identical "however `x-forwarded-for` could be overwritten if you're using a proxy on top of Vercel". Whether any of them carries the visitor through a Vercel-to-Vercel rewrite is exactly what the measurement decides. **Go-live is held until `CLIENT_IP_HEADER` is measured and set** (README, go-live checklist).

**Reviewed and found sound** (no change): `npm audit`; helmet headers (CSP, HSTS, `nosniff`, `X-Frame-Options`, COOP/CORP, `Referrer-Policy: no-referrer`) with `no-store` on admin responses; the error envelope (no stacks, generic 500, mapped Prisma errors); CORS and the Origin check (exact list, missing or `null` refused, credentials on admin routes only); cookie attributes and `Secure` in production; the cron secret (constant-time, closed when unset, authorization header redacted); mass assignment (every body is a stripping `z.object`, repositories map explicit fields); regular expressions (none is vulnerable to catastrophic backtracking, and inputs are length-capped); SQL (Prisma only, `SELECT 1` is the one raw query); server-side requests (fixed hosts only); route authorization (every admin route is guarded, role matrices are tested); and no secrets in the repository.

### 14.7 — Postgres rate limiter instead of Upstash (implemented 2026-10-22)

Why: production refused to start because `UPSTASH_REDIS_REST_URL/TOKEN` were mandatory, and the owner uses no Redis.

1. **Model** `RateLimitCounter` (`prisma/schema/rate-limit-counter.prisma`, table `rate_limit_counters`): `key` (primary key), `count`, `expires_at` (indexed). Added to the existing init migration (owner-approved edit); the dev and test branches were reset, production must be reset or migrated by the owner (see README).
2. **Algorithm: fixed window.** Key = `<limiter>:<hashed IP>:<window start ms>`; one `upsert` (`INSERT ... ON CONFLICT DO UPDATE count = count + 1`, Prisma's native upsert, no raw SQL) returns the new count. One query per limited request, atomic under concurrency. Cost of a fixed window: up to 2x the limit around a boundary (login: 10 in a few seconds at worst), accepted. A sliding window needs two rows and a read per request.
3. **Same interface** (`RateLimiter`) and limits: login 5 per 15 min and password change 5 per 15 min (fail closed), inquiries 5 per hour (fail open).
4. **Public API (300/min): in-memory per instance, no query.** A Postgres write on every cacheable GET would add latency and Neon load to the path the CDN is meant to absorb; serverless instances do not share memory, so it is a best-effort brake only. Real flood protection belongs to Vercel's CDN cache and Firewall.
5. **Cleanup:** the daily cron deletes counters past `expires_at`, at most 10,000 per run (`expiredRateLimits` in the response); no audit row for them alone.
6. Removed: `@upstash/ratelimit`, `@upstash/redis`, both env keys and their validation, tests, and docs.

### 14.8 — Two languages with translation tables (implemented 2026-10-22)

Why: the frontend shows Indonesian and English and must be able to add languages without a migration.

1. **Pattern.** One translation model per entity with visitor-facing text, one model per file in `prisma/schema/`: `ServiceCategoryTranslation`, `ServiceTranslation`, `ServicePriceTranslation`, `FaqTranslation`, `TestimonialTranslation`, `PromotionTranslation`, `GalleryItemTranslation`, `BusinessProfileTranslation` (26 models, 26 tables). Each has `locale VarChar(12)` (a plain string, not an enum), `@@unique([parentId, locale])` (which is also the lookup index), and `onDelete: Cascade`. The text columns **moved** out of the parent tables (no duplicated source of truth); the init migration was edited again (owner-approved; Neon `main` had never been migrated; the dev and test branches were reset).
2. **Audit of the text fields** (from the code): translated: category `name`/`description`; service `name`/`summary`/`description`; price `label`/`note`; FAQ `question`/`answer`; testimonial `content`/`customerLabel`; promotion `title`/`description`/`badgeText`/`terms`; gallery `caption`; business `tagline`/`about`/`whatsappGreeting`/`metaTitle`/`metaDescription`. Not translated: business `name`/`legalName`, outlet name and address, service area name (proper names and places), customer name, slugs, media `altText` (admin-only), numbers, URLs, images. Articles have no public route yet, so no translation model.
3. **One place for the languages**: `src/core/i18n/locales.ts` (`LOCALES`, `DEFAULT_LOCALE = 'id'`). A constant, not an env variable: the list decides what data and tests exist, it is not a per-environment setting. Adding a language = one entry there (tested with a fake `fr`).
4. **Public API**: the language comes **only** from `?lang=`; `Accept-Language` is ignored on purpose and nothing redirects, so one URL is one language and the CDN can cache it with the unchanged `Cache-Control` and no `Vary` (a header-based choice would need `Vary: Accept-Language` and fragment the cache). A missing `lang` means the default language; an unsupported one is `400 VALIDATION_ERROR` (`query.lang`). Responses are flat; `meta` carries `locale` and `fallback`, every top-level item has `fallback`. Fallback is per item: the requested language, else the default one. `GET /locales` lists the languages. The logic is in `src/core/i18n/` (`public-locale.ts`, `pick.ts`), not repeated per module.
5. **Admin API**: every read returns all languages (`translations: { id: {...}, en: {...} }`); a write takes the map in the same request and transaction as the audit row (nested Prisma upsert, no extra queries). Zod: keys must be supported, the default language is required on create. `DELETE …/{id}/translations/{locale}` removes one language (`400` for the default one, `404` when absent). The gallery caption and the business profile texts are all optional, so the gallery creates an empty default-language row when `translations` is omitted, and the profile needs its default-language entry on first creation.
6. **Ordering** of public lists changed from name to `sortOrder` then slug (names are per language); the admin `…/reorder` endpoints set `sortOrder`. Admin text search (`q`) looks in every language. Price labels are unique per service per language.
7. **Unchanged on purpose**: error messages stay English with stable `error.code`s (the frontend translates); one slug per entity; the inquiry notification email stays in the default language; the owner seed (`db:seed`) is unchanged and `db:seed:sample` seeds Indonesian and English.
8. **Tests**: fallback (item, nested, list flag), unsupported language, required default, atomic writes (a failing audit write rolls back), cache headers per language (same `Cache-Control`, own ETag, no `Vary: Accept-Language`), `Accept-Language` ignored, and a third language by configuration only (`tests/integration/third-language.test.ts`).
