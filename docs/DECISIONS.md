# Decisions

One line per decision: what, why.

- M0: Single `tsconfig.json` (no project references) to keep `tsc --noEmit` simple.
- M0: Tailwind CSS v3 (stable, simple PostCSS setup) rather than v4.
- M0: ESLint flat config with `no-restricted-syntax` banning `Date.now()` and `new Date()` outside `src/lib/clock.ts`, tests, e2e and scripts.
- M0: Both SPA fallbacks (`vercel.json`, `public/_redirects`) are included; delete the unused one.
- M0: `supabase` CLI is a devDependency so `npx supabase ...` works without a global install.
