# Transit DZ - Design Decisions

## Decision Log
One line per decision: what and why.

- Use `useSyncExternalStore` for theme hydration detection: avoids React 19 `react-hooks/set-state-in-effect` lint error.
- Disable `cacheComponents` and `partialPrefetching` in `next.config.ts`: satisfies Section 3 instruction and prevents build-time prerender failures on cookies.
- Remove `export const runtime = 'nodejs'` from `proxy.ts`: Next.js 16 runs proxy on Node.js runtime by default and forbids segment configs in proxy.
- Omit `getSession()` across the entire app in favor of `getUser()` / `getClaims()`: strictly adheres to guard tests and Supabase security recommendations.
- Add flexible argument order for `formatDate`: accommodates both `(date, format, locale)` and `(date, locale, format)` callers.
- Add `scripts/bundle-sql.mjs` exposed as `pnpm sql:bundle`: bundles numbered SQL files in `queries/` into `queries/_all.sql`.
- Configure security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`) in `next.config.ts`: hardens response headers against MIME sniffing, clickjacking, and unneeded browser features.
- Omit Content-Security-Policy (CSP) in `next.config.ts`: prevents breaking Next.js 16 Turbopack inline hydration scripts and streaming chunk execution per Section 12.
- Anchor demo seed (`queries/090_demo_seed.sql`) dynamically to oldest existing firm: ensures seed script is idempotent and never collides with multi-tenant firms.
- Read-only verification suite (`queries/098_verify.sql`): verifies RLS posture (0 unprotected tables, 1 counter table), reference matrix (6/28/85), anon privilege lockdown, and storage configuration without state modification.

## Package Versions
- Next.js: `16.4.6`
- React: `19.3.0`
- React DOM: `19.3.0`
- Tailwind CSS: `4.3.3`
- next-intl: `4.15.3`
- @supabase/ssr: `0.12.7`
- @supabase/supabase-js: `2.119.2`
- vitest: `5.1.1`
- eslint: `9`
- zod: `4.6.7`
- nuqs: `2.10.3`
- date-fns: `4.4.0`
- libphonenumber-js: `1.13.17`

## Conventions
- Server Components by default; Client Components only for interactive leaves.
- CSS-first design tokens in `app/globals.css`; zero raw colors or physical direction classes in application code.
- All numeric/currency formatting uses `fr-DZ` locale; month names in Arabic use `ar-DZ`; dates anchored in `Africa/Algiers`.
