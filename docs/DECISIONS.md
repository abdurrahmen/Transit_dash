# Transit DZ - Design Decisions

## Decision Log
One line per decision: what and why.

- Use `useSyncExternalStore` for theme hydration detection: avoids React 19 `react-hooks/set-state-in-effect` lint error.
- Disable `cacheComponents` and `partialPrefetching` in `next.config.ts`: satisfies Section 3 instruction and prevents build-time prerender failures on cookies.
- Remove `export const runtime = 'nodejs'` from `proxy.ts`: Next.js 16 runs proxy on Node.js runtime by default and forbids segment configs in proxy.
- Omit `getSession()` across the entire app: use `supabase.auth.getClaims()` in `lib/supabase/proxy.ts` for fast request-level session validation without a per-request network round-trip to Auth, and keep `getUser()` in server actions and sensitive server routes.
- Fail closed in `lib/supabase/proxy.ts` when Supabase env vars are missing: throws a named configuration error instead of letting requests pass through unauthenticated.
- Validate `next` redirect paths via `safeNextPath()` in `lib/validation/url.ts`: rejects control characters, protocol-relative URLs, and cross-origin targets across login, `/auth/confirm`, and proxy redirects.
- Validate the `locale` cookie through `resolveLocale()` in `lib/i18n/locale.ts`: prevents invalid cookie values from crashing dynamic message imports (`500`) by safely falling back to `'fr'`.
- Separate "no active firm membership" (`null`) from Supabase RPC failures (throw) in `lib/auth/context.ts`: ensures transient database errors render `error.tsx` with a retry button rather than misrouting active users to `/onboarding`.
- Fail closed with HTTP `503` in `/documents/[versionId]/download` when `log_access` fails: never issue a signed download URL without a recorded audit log entry.
- Standardize every Server Action on `ActionResult<T = void>` (`{ ok: true; data: T } | { ok: false; error: string }`) in `lib/errors.ts`: provides consistent error handling with translated error messages and no thrown validation errors.
- Wrap `<Topbar>` in `<Suspense>` with a skeleton fallback in `components/layout/app-shell.tsx`: prevents topbar notification/deadline queries from blocking page streaming.
- Position Sonner toasts at bottom inline-end (`bottom-right` in French LTR, `bottom-left` in Arabic RTL) with `visibleToasts={3}` in `app/layout.tsx`: keeps notifications out of page headers and aligned with reading direction.
- Configure `poweredByHeader: false` and security headers (`Strict-Transport-Security` with `max-age=63072000; includeSubDomains`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`) in `next.config.ts`: hardens response headers against fingerprinting, downgrade, MIME sniffing, and clickjacking.
- Omit Content-Security-Policy (CSP) in `next.config.ts`: prevents breaking Next.js 16 Turbopack inline hydration scripts and streaming chunk execution per Section 12.
- Add flexible argument order for `formatDate`: accommodates both `(date, format, locale)` and `(date, locale, format)` callers.
- Add `scripts/bundle-sql.mjs` exposed as `pnpm sql:bundle`: bundles numbered SQL files in `queries/` into `queries/_all.sql`.
- Anchor demo seed (`queries/090_demo_seed.sql`) dynamically to oldest existing firm: ensures seed script is idempotent and never collides with multi-tenant firms.
- Read-only verification suite (`queries/098_verify.sql`): verifies RLS posture (0 unprotected tables, 1 counter table), reference matrix (6/28/85), anon privilege lockdown, and storage configuration without state modification.
- Use `vitest.config.mts` with ESM `import.meta.url`: eliminates Node/Vite CommonJS-in-ESM startup warnings.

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
- All Server Actions return `ActionResult<T>`; `'use server'` action modules stay split by domain concern with no barrel re-exports.
