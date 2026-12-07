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
