# AGENTS.md
 
Prototype therapy booking web app (React 19 + Vite + TS, Tailwind v4, shadcn/ui, React Router, Supabase) for a guided demo. Not production; fictional data only.
 
## Context (save tokens)
- If `docs/milestones/` exists, read **only the current milestone brief** (`Mx_*.md`); it is self-contained.
- `docs/SPEC.md` is the source of truth. Open it only for gaps or conflicts, and read only the section you need.
- Scope is a hard boundary (see each brief). Other ideas go in `docs/MVP_BACKLOG.md`.
- Don't re-read files you just wrote or paste long command output; use quiet/short reporters.
 
## Commands
`npm run dev` · `typecheck` · `lint` · `test` (Vitest) · `test:db` (pgTAP, needs local Supabase) · `test:e2e` (Playwright) · `test:all`
While iterating, run only the affected tests. `test:all` must be green before a milestone is done.
 
## Rules
1. Work milestone by milestone, in order. Don't start the next with failing tests.
2. Ambiguity: take the simplest reading within scope, add one line to `docs/DECISIONS.md`, continue. Ask the owner only when blocked.
3. UI text is Indonesian, in `src/i18n/id.ts`. Code, comments, commits and docs are English.
4. Never call `Date.now()` or `new Date()` in feature code; use the app clock (`src/lib/clock.ts`). ESLint enforces this.
5. The Supabase service role key never appears in front-end code or commits. Only `scripts/seed.ts` reads it, from the environment.
6. RLS on every table. Writes to `appointments` and `session_notes` only through the database functions in the spec.
7. No new dependencies without a `docs/DECISIONS.md` entry. Exception: shadcn/ui and the packages its components need (Radix, `lucide-react`, `sonner`, `react-day-picker`, etc.).
8. UI is built from `src/components/ui` (shadcn/ui). Add components with `npx shadcn@latest add <name>`; do not hand-write lookalikes. Edit a generated component only to localize its text to Indonesian or to apply theme decisions, and log each edit in `docs/DECISIONS.md`.
9. Theme (colors, radius, font) lives in the tokens at the top of `src/index.css`. Use semantic classes (`bg-primary`, `text-muted-foreground`), not hard-coded colors; combine classes with `cn()` from `@/lib/utils`. No dark mode.
10. Icons: `lucide-react` only, named imports. Icon-only buttons need an accessible label from `id.ts`; decorative icons get `aria-hidden`.
11. Small commits. Update `docs/PROGRESS.md` at the end of each milestone.
