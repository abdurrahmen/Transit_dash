# Transit DZ - Progress Tracker

## Milestones

- [x] M0: Foundation
  - [x] Git initialization
  - [x] Project scaffold with shadcn CLI
  - [x] Design tokens and typography
  - [x] next-intl setup
  - [x] Supabase clients
  - [x] lib/format with tests
  - [x] AppShell components
  - [x] Guard tests
  - [x] Quality: build passes, shell works in FR/AR + light/dark + 1440px/390px

- [x] M1: Accounts, Firm & Team
  - [x] SQL: 000, 001, 002, 006, 007, 008, 009, 010, 011 (team_members), 012a, 012b
  - [x] Auth pages (login, register, forgot-password, reset-password, invite/[token], auth/confirm)
  - [x] Onboarding (create firm, join)
  - [x] Team management (members tab, invitations tab, signing tab, team/[memberId] detail page)
  - [x] Settings (profile, firm with optimistic locking)
  - [x] get_my_context and permissions
  - [x] Dashboard with greeting + signing_authority widget
  - [x] Quality: build, typecheck, lint, test (62/62 passing) pass; /preview deleted

- [x] M2: Clients, Checklists & Rules
  - [x] SQL: 003, updated 009, 010, 012a (families & doc types seeding) bundled in _all.sql
  - [x] Client list and CRUD with search & archived toggle
  - [x] Client detail (overview, contacts manager, M4 docs placeholder, M3 files placeholder)
  - [x] Product families management (master-detail editor with 3-state requirement toggles)
  - [x] Document types and checklists (reorder sort Move Up/Down, scope locking, archive/restore)
  - [x] Business rules settings (3 groups, warning banner, reset to default, confirmation dialog for BAD disable)
  - [x] Quality: client CRUD works; duplicate NIF refused; audit records changes; 19 routes compiled; 65/65 tests passing

- [x] M3: Files
  - [x] SQL: 004, 011 (file_list, file_deadlines), 013 (file functions), re-run 008/009/010
  - [x] File list with views and filters
  - [x] Create file (<1 minute rapid creation)
  - [x] File detail (overview, timeline, containers, notes)
  - [x] Stage rail and transitions
  - [x] Containers, notes, live deadlines
  - [x] Change stage, assign, close, cancel, BAD, channel actions
  - [x] Next step card with 11 domain priority rules
  - [x] Client Files tab with live summary chips and + New file prefill
  - [x] Dashboard role-tailored widgets (My Files, Deadlines at Risk, Stuck Files, Team Workload, Stage distribution, Recently Closed)
  - [x] Quality: 98/98 vitest tests passing; 0 ESLint warnings; 21/21 production Next.js routes compiled; 100% FR/AR i18n parity

- [x] M4: Documents
  - [x] SQL: 005, 014, 015, re-run 009/010/011
  - [x] Document checklist
  - [x] Upload flow with FileDropzone
  - [x] Verify/reject documents
  - [x] Document versions
  - [x] Documents queue (3 tabs)
  - [x] Download with signed URLs
  - [x] Quality: upload→verify→reject workflow; permissions work; URLs secured (105/105 vitest tests pass; 0 lint errors; 22/22 routes build)

- [x] M5: Authorisations
  - [x] SQL: re-run 005, 009, 010, 011
  - [x] Authorisation tracker
  - [x] Create/edit with status workflow
  - [x] Expiry tracking
  - [x] Scan attachment
  - [x] File authorisation views
  - [x] Quality: CRUD works; expiry warnings accurate; file deadlines include auths (111/111 vitest tests pass; 0 lint errors; 23/23 routes build)

- [x] M6: Declaration & Customs Channel
  - [x] SQL: re-run 013, 010 (added start_declaration, mark_ready_to_lodge, mark_declaration_lodged)
  - [x] Declaration tab (4 states: not_started, in_preparation, ready_to_lodge, lodged)
  - [x] Incomplete checklist flow (ConfirmIncompleteDialog with 10-char reason saved to timeline)
  - [x] Mark as lodged (signing authority enforcement + BAD rule check and inline alert)
  - [x] Customs channel recording (Green, Orange, Red dialog + auto stage advance)
  - [x] Customs dates (inspection_on, channel_recorded_on, overview dates)
  - [x] Close/cancel workflows (close only at delivery_invoicing, cancel requires reason)
  - [x] Read-only closed files (database RLS/functions + UI banner and disabled actions)
  - [x] Quality: declaration workflow complete; signing enforced; 122/122 tests pass; 0 lint errors; 23/23 routes build

- [x] M7: Home, Notifications, Search & Audit
  - [x] SQL: 014 (search_global RPC, reject_document notification payload) bundled in _all.sql
  - [x] 10 dashboard widgets dynamically rendered by permission with WidgetErrorBoundary
  - [x] Command palette search (Ctrl+K / Cmd+K with 200ms debounce, files, clients, quick actions, localStorage recent items)
  - [x] Notifications (bell in Topbar with unread dot, live deadline counter, visibilitychange refresh, /notifications page with tabs, 25/page pagination, mark all read)
  - [x] Audit log with actor, entity, date range, action, and file filters, expandable diff view with `<bdi>` and Show more
  - [x] Export to Excel (files.read_all gated, paginated `.range()` up to 5,000 files, CSV with UTF-8 BOM, semicolon, CRLF, comma decimal, formula injection guard)
  - [x] Print summary (window.print() with A4 15mm print stylesheet, print header, avoid page breaks)
  - [x] Quality: 133/133 tests passing at M7

- [x] M8: Polish, Review Remediation & Handover
  - [x] SQL tracked in git (`queries/` including `090_demo_seed.sql`, `091_seed_demurrage_containers.sql`, `092_file_debours.sql`, `098_verify.sql`, and bundled `_all.sql`)
  - [x] Security & routing hardening: `safeNextPath` open-redirect guard, `resolveLocale()` cookie validation, fail-closed `proxy.ts` using `getClaims()`, `/auth/` route match, client breadcrumbs, `getContext()` error separation + root `error.tsx`, 10-char password minimum, OTP type allow-list on `/auth/confirm`, fail-closed `503` on document access-log failure
  - [x] Domain & i18n fixes: Algiers clock across all date logic, zero hard-coded JSX prop strings, complete Arabic ICU plurals, paginated CSV export with tab/CR formula guard, `normalizeSearchQuery` mirroring SQL `private.norm`
  - [x] Code health & docs: unified `ActionResult<T>` across all server actions, split `files/actions.ts` and top 5 oversized view components under 250 lines, resolved all lint/TS issues, renamed `vitest.config.mts`, added missing `error.tsx`/`not-found.tsx`/`loading.tsx` boundaries, inline-end Toaster (`visibleToasts={3}`), `<Suspense>` around `<Topbar>`, `poweredByHeader: false` + HSTS, repo hygiene cleanup, and README/docs aligned with code

## Current Quality Metrics
- **Tests (`pnpm test`):** 29 test files, 213 tests passing (0 Vitest ESM warnings)
- **Routes (`app/`):** 30 App Router endpoints (28 pages + 2 route handlers: `/auth/confirm`, `/documents/[versionId]/download`)
- **TypeScript (`pnpm typecheck`):** 0 errors
- **ESLint (`pnpm lint`):** 0 errors, 0 warnings
- **i18n (`messages/fr.json`, `messages/ar.json`):** 1,593 leaf keys each (100% FR/AR parity, complete Arabic plural forms)
- **Production build (`pnpm build`):** passes cleanly

## Current Status
**Working on:** All milestones (M0–M8) and full code-review remediation completed and verified.
**Next step:** Manual Supabase Dashboard configuration (URL Configuration, Email Templates, 10-char password policy) and production deployment.

## Blockers
None

## Notes
- SQL gate: Each milestone waits for SQL confirmation before proceeding with code that depends on database
- Guard tests (`tests/guards.test.ts`) enforce logical CSS, design tokens, Algiers date helpers, no `getSession()`, no `select('*')`, no role-name branching, and no literal letters in JSX `placeholder`/`aria-label`/`title`/`alt` props
- Three-user permission test runs at M3, M6, M8
