# Jesi Laundry API

REST API for the company-profile website of Jesi Laundry (UMKM). Node 24 + Express 5 + TypeScript, Prisma 7 on Neon Postgres, deployed to Vercel.

Full spec: `docs/PROMPT_JESI_LAUNDRY_BACKEND.md`. Read only the sections needed for the current phase (§12 lists phases).

## Commands
- `npm run dev:vercel` — local server via `vercel dev` (Vercel runtime) · `npm run dev:node` — plain Node via tsx watch
- `npm run lint` · `npm run typecheck` · `npm test`
- `npm run db:migrate` (Neon `dev` branch) · `npm run db:seed` · `npm run db:studio`
- `npm run db:seed` — cre   ates the first OWNER only (safe for any database)
- `npm run db:seed:sample` — sample content; refused when NODE_ENV=production, asks to confirm the target
- `npm run admin:reset-password -- --email <email>` — recover an admin account (check the target host first)
- `npm run test:unit` — database-free tests (what CI runs); `npm test` runs everything

## Working rules
- One phase at a time. Plan first, wait for my approval, then implement. Stop after each phase.
- Reply to me in Bahasa Indonesia. Code, comments, commit messages in English.
- Before saying a phase is done: lint, typecheck, and tests must pass; report the results.
- Verify current docs/versions before installing a dependency. Ask before adding one not in the spec.
- Ask before: committing, pushing, editing an applied migration, running `migrate reset`/`db push`, or any destructive query outside the Neon `test` branch.

## Code rules (details in spec §4–§7)
- route → controller → service → repository; Prisma only in repositories.
- Modules import each other only via `index.ts`.
- Zod validation on every input; mapper on every output.
- Money = integer Rupiah. Timestamps = timestamptz UTC; business tz Asia/Jakarta.
- Prisma schema: one model per file in `prisma/schema/`.
- `process.env` only in `src/config/env.ts`. Sole exception: `prisma.config.ts` (tooling, outside `src/`) may read it if Prisma's `env()` breaks `prisma generate` without DB vars (docs/PLAN.md D6). No `any`, no `console.log`.
- `src/index.ts` is the only `index`/`app`/`server` file at repo root or directly in `src/`.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
