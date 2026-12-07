# AGENTS.md

Prototype of a therapy booking web app (React + Vite + TypeScript, Supabase backend), built for a guided demo. Not production software; fictional data only.

**Source of truth:** `docs/SPEC.md`. Read it before starting any task. Scope is a hard boundary: build only what its section 4 lists. Log other ideas in `docs/MVP_BACKLOG.md`.

## Commands
- `npm run dev` start the dev server
- `npm run typecheck`, `npm run lint`, `npm test` (Vitest)
- `npm run test:db` (pgTAP, needs local Supabase), `npm run test:e2e` (Playwright)
- `npm run test:all` runs everything; it must be green before a milestone is done

## Rules
1. Work milestone by milestone (spec section 11). Do not start the next one with failing tests.
2. Ambiguity: choose the simplest reading that fits the scope, add a line to `docs/DECISIONS.md`, continue. Ask the owner only when blocked.
3. All UI text is Indonesian and lives in `src/i18n/id.ts`. Code, comments, commits and docs are English.
4. Never call `Date.now()` or `new Date()` in feature code; use the app clock (`src/lib/clock.ts`, from M4). ESLint enforces this.
5. Never use or commit the Supabase service role key in front-end code. Only `scripts/seed.ts` may read it, from the environment.
6. RLS on every table; writes to `appointments` and `session_notes` only through the database functions in the spec.
7. No new dependencies without a `docs/DECISIONS.md` entry.
8. Small commits. Update `docs/PROGRESS.md` at the end of each milestone.
