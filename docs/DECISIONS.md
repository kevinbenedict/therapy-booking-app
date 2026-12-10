# Decisions

One line per decision: what, why.

- M0: Single `tsconfig.json` (no project references) to keep `tsc --noEmit` simple.
- M0: Tailwind CSS v3 (stable, simple PostCSS setup) rather than v4.
- M0: ESLint flat config with `no-restricted-syntax` banning `Date.now()` and `new Date()` outside `src/lib/clock.ts`, tests, e2e and scripts.
- M0: Both SPA fallbacks (`vercel.json`, `public/_redirects`) are included; delete the unused one.
- M0: `supabase` CLI is a devDependency so `npx supabase ...` works without a global install.
- M0: shadcn/ui adopted (owner decision). Tailwind moved to v4 (`@tailwindcss/vite`, CSS-based theme, no `tailwind.config.js` or PostCSS config) because that is shadcn's current default.
- M0: React moved to 19 (and `@types/react` 19) because current shadcn components use the React 19 ref-as-prop pattern, which misbehaves on React 18. React Router stays on v6 (supports React 19). Package manager stays npm.
- M0: `components.json` written by hand (style `new-york`, Lucide icons, `@/` alias). If the shadcn CLI rejects it, run `npx shadcn@latest init`, keep the theme tokens in `src/index.css`, and record what changed.
- M0: `src/components/ui/button.tsx` is a hand-written stand-in for the official component (no CLI access when scaffolding). Button sizes are set to at least 44px tall to meet the spec's tap-target rule; re-apply this if the file is regenerated.
- M0: Dark mode is out of scope. `@custom-variant dark` is bound to a `.dark` class that is never set, so `dark:` classes in generated components stay inert. No `.dark` token block.
- M0: Icons are Lucide only (shadcn's default icon library).
- M0: Added `@testing-library/dom` (peer of Testing Library 16) and `@types/node` (for the `@/` alias in `vite.config.ts`).
- M0: Theme tokens translated from the original palette: background `#F2F6F5`, foreground `#12322F`, primary `#2F7F79`.
- M0: jsdom stubs (ResizeObserver, matchMedia, pointer capture, scrollIntoView) added to `src/test/setup.ts` for Radix, calendar and toast tests.
- M1: Hosted Supabase project. `VITE_SUPABASE_ANON_KEY` holds the publishable key (`sb_publishable_...`) and `SUPABASE_SERVICE_ROLE_KEY` holds the secret key (`sb_secret_...`); the variable names are kept to match the spec, and the legacy anon/service_role keys also work.
- M1: Explicit grants on `profiles` (select for authenticated; update on `name` only; nothing for anon) instead of relying on project default grants. The role cannot be changed through the API because there is no update grant on that column.
- M1: The spec's third profiles select policy (a therapist reading the clients on their own appointments) is deferred to M3, because `appointments` does not exist yet. Until then a therapist sees only therapist profiles.
- M1: Sign-up trigger falls back to the email's local part (then `Pengguna`) when no name is sent.
- M1: Client-side password minimum is 8 characters (Supabase's own default minimum is lower).
- M1: Auth state is driven only by `onAuthStateChange` (INITIAL_SESSION covers the first load); profile fetching is deferred with `setTimeout(0)` to avoid the known Supabase deadlock when calling the client inside that callback.
- M1: If sign-up returns no session, the UI shows a `confirmationRequired` message (email confirmation is still on in the Supabase project).
- M1: `input`, `label`, `card` and `alert` in `src/components/ui` are hand-written stand-ins (no CLI access). `label` is a plain `<label>` with no Radix. Replace with `npx shadcn@latest add <name> --overwrite` and re-apply 44px heights.
- M1: Removed the M0 hello-world home page; `/` now redirects by role (or to /login).
- M1: Role routing uses nested route trees `/app/*` and `/therapist/*`, each guarded by `RequireRole`, with a not-found child so wrong-role visitors are redirected before any child renders.
- Setup: Vitest runs without globals, so `src/test/setup.ts` registers Testing Library's `cleanup` in `afterEach` explicitly (rather than enabling `globals: true`). Symptom without it: "Found multiple elements with the role ...".
- Environment: development uses a hosted Supabase dev project; production will be a separate project. This repo stays linked to dev only. Email confirmation is off on dev only.
- Testing: migrations are applied with `npx supabase db push --remote`; `test:db` is `supabase test db --remote`. Docker is required (pg_prove runs in a container). The pgtap extension must be enabled on the dev project (`create extension if not exists pgtap with schema extensions;`) or tests fail with `function plan(integer) does not exist`.
- Delivery: M1 is delivered as `m1.patch` (git diff, includes deletions) plus a changes-only zip, so it does not overwrite the owner's local fixes.
- Workflow: work continues in a Claude Project; knowledge files are the scope doc, the build spec, `docs/PROGRESS.md` and `docs/DECISIONS.md`. Re-upload after each milestone.
- Docs: the Prototype Scope Document and Agent Build Spec (Claude Docs) were updated for shadcn/ui, Tailwind v4, React 19, Lucide and the dark-mode exclusion. Re-export them to Markdown into the Project after any further edit.
- Testing: pgTAP test files switch to `postgres` at the start and after every role change (`set local role postgres;`), because the remote CLI login role `cli_login_postgres` cannot use the `extensions` schema. A data-modifying CTE in a test is written as a top-level `WITH ... SELECT is(...)` statement.
- M1 closed: all 20 pgTAP assertions plus the app checks pass.
