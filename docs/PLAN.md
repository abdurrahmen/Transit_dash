# Transit DZ - Project Plan

## Overview
A back-office web app for Algerian customs brokers (transitaires) to manage client files, documents, ministry authorisations, deadlines and team permissions. Built with Next.js 16, Supabase, shadcn/ui, and full bilingual support (French/Arabic with RTL).

## Folder Structure
```
app/
  (auth)/              # Login, register, password reset, invitations
  (onboarding)/        # Firm creation or joining with invitation
  (app)/               # Main app with sidebar layout
    dashboard/         # Home screen with role-based widgets
    files/             # File management (list, create, detail, edit)
    clients/           # Client management
    documents/         # Document queue and verification
    authorisations/    # Ministry authorisations tracker
    team/              # Members, invitations, signing authority
    notifications/     # Notification center
    settings/          # Profile, firm, rules, checklists
    audit/             # Audit log
  auth/confirm/        # Email confirmation handler
  layout.tsx, globals.css, not-found.tsx, global-error.tsx

components/
  ui/                  # shadcn components (button, input, dialog, etc.)
  layout/              # AppShell, Sidebar, Topbar, PageHeader, CommandPalette
  data/                # DataTable, FilterBar, StatusBadge, DeadlineChip, EmptyState
  files/               # File-specific components and forms
  clients/             # Client-specific components
  team/                # Team management components
  documents/           # Document upload and verification
  authorisations/      # Authorisation forms

lib/
  supabase/            # Client creation (browser, server, proxy)
  auth/                # Authentication helpers
  data/                # Data fetching functions per module
  validation/          # Zod schemas for forms
  format/              # Money, dates, phones, numbers, file sizes
  deadlines/           # Deadline calculations and labels
  i18n/                # next-intl configuration
  domain/              # Constants (stages, roles, permissions, rules)
  errors.ts            # Error code translations

messages/
  fr.json              # French translations
  ar.json              # Arabic translations

queries/                # SQL files to run in Supabase console
  000_extensions_schemas.sql
  001_types_helpers.sql
  002_firms_people.sql
  003_clients_checklists.sql
  004_files.sql
  005_documents_authorisations.sql
  006_rules_notifications_audit.sql
  007_seed_reference.sql
  008_helpers.sql
  009_triggers.sql
  010_rls_policies.sql
  011_views.sql
  012_functions_firm_team.sql
  013_functions_files.sql
  014_functions_documents_misc.sql
  015_storage.sql
  090_demo_seed.sql (optional)
  098_verify.sql
  dev/reset.sql
  README.md
  _all.sql (generated bundle)

docs/
  PLAN.md              # This file
  PROGRESS.md          # Milestone checklist
  DECISIONS.md         # Design decisions log

types/
  database.ts          # Supabase types (hand-written to match SQL)

proxy.ts               # Session refresh (replaces middleware.ts in Next.js 16)
```

## SQL Files by Milestone

| Milestone | New Files | Re-run Files |
|-----------|-----------|--------------|
| M0 | None | None |
| M1 | 000, 001, 002, 006, 007, 008, 009, 010, 011 (team_members), 012 | None |
| M2 | 003 | 009, 010, 012 |
| M3 | 004, 011 (file_list, file_deadlines), 013 (file functions) | 009, 010 |
| M4 | 005, 014, 015 | 009, 010, 011 (add file_checklist, missing_count) |
| M5 | None (authorisations in 005) | 005, 009, 010, 011 |
| M6 | None (declaration functions in 013) | 013, 010 |
| M7 | None (search, notifications in 014) | 014 |
| M8 | 090, 098 | None |

## Milestone Breakdown

### M0: Foundation (2-3 hours)
- Git initialization with .gitignore
- Project scaffold with shadcn CLI (Next.js 16, Tailwind 4, RTL)
- Design tokens in globals.css (colours, typography, spacing, motion)
- IBM Plex fonts (Sans, Sans Arabic, Mono) with next/font
- next-intl setup with locale cookie (no routing)
- Supabase client configuration (browser, server, proxy)
- lib/format utilities with Vitest tests
- Required shadcn components
- AppShell with Sidebar, Topbar (temporary /preview route)
- Guard tests for forbidden patterns
- .env.example

**Done when:** `pnpm build` passes; shell works in FR/AR, light/dark, 1440px and 390px; format and guard tests pass

### M1: Accounts, Firm & Team (4-5 hours)
- Auth pages (login, register, password reset)
- Onboarding (create firm, join with invitation)
- Team management (members, invitations, signing authority)
- Firm settings page
- get_my_context and permission system
- Dashboard with greeting and signing_authority widget

**Done when:** User can register, create firm, invite others; roles work; permissions enforced; dashboard shows correctly

### M2: Clients, Checklists & Rules (3-4 hours)
- Client list, create, edit, archive
- Client detail page (overview, contacts tabs)
- Product families and document types management
- Checklists configuration
- Business rules settings
- Audit log for changes

**Done when:** Clients CRUD works; checklists configurable; rules validate and save; audit trail records changes

### M3: Files (5-6 hours)
- File list with quick views and filters
- Create file (5 required fields)
- File detail with Overview and Timeline tabs
- Stage rail and stage transitions
- Containers, notes, deadlines
- Change stage, assign, close, cancel
- Delivery order recording
- Next step card logic

**Done when:** Files can be created in <1 min; stage changes follow rules; next step card accurate; conflict detection works; visibility rules apply

### M4: Documents (4-5 hours)
- Document checklist per file and client
- Upload flow (FileDropzone, storage, register_document_version)
- Verify and reject documents
- Document versions and history
- Documents queue (to verify, rejected, missing tabs)
- Download with signed URLs
- Client document tab

**Done when:** Upload/verify/reject workflow complete; queue tabs correct; permissions enforced; signed URLs secured

### M5: Authorisations (3-4 hours)
- Authorisation tracker with tabs
- Create/edit authorisations
- Status transitions with date fields
- Expiry tracking and warnings
- Scan attachment
- File and client authorisation views

**Done when:** Authorisations can be created and tracked; expiry warnings work; file deadlines include authorisations

### M6: Declaration & Customs Channel (4-5 hours)
- Declaration tab on file
- Three declaration states with actions
- Incomplete checklist confirmation flow
- Mark as lodged (signing + delivery order rules)
- Customs channel recording
- Customs and release dates
- Close/cancel file workflows
- Read-only closed files

**Done when:** Declaration workflow complete; signing rules enforced; delivery order rule blocks lodging; channel moves stages; closed files read-only

### M7: Home, Notifications, Search & Audit (3-4 hours)
- Role-based dashboard widgets (all 10)
- Global search (command palette)
- Notifications (bell + page)
- Notification generation
- Audit log page with filters
- Export for Excel
- Print summary

**Done when:** Dashboard widgets assemble by permission; search works; notifications appear; audit shows diffs; export and print functional

### M8: Polish & Handover (3-4 hours)
- Demo seed data
- Verify SQL queries
- Full three-user permission test
- Both languages and themes review
- README with setup steps
- Final quality checks (accessibility, performance, security)
- pnpm audit review

**Done when:** All quality checks pass; README complete; demo data loads; three-user test successful; ready for production

## Total Estimated Time
28-36 hours of development work across 8 milestones

## Key Risks & Mitigations

### 1. Next.js 16 Breaking Changes
**Risk:** New async APIs, proxy.ts instead of middleware, no built-in linting
**Mitigation:** Read node_modules/next/dist/docs before implementing; follow brief's exact conventions

### 2. Supabase Grants Change (2026)
**Risk:** Tables/functions need explicit grants to authenticated role
**Mitigation:** Every table file has: create table → enable RLS → grant operations → policies later in 010_rls_policies.sql

### 3. RTL Layout Complexity
**Risk:** Overlays, Calendar, Pagination not auto-converted by shadcn; animation direction issues
**Mitigation:** Use logical classes only (ms-, ps-, start-, end-); guard tests enforce; check each overlay in Arabic; build custom sidebar

### 4. PGlite Local SQL Testing
**Risk:** May not load pg_trgm/unaccent extensions
**Mitigation:** Attempt check:sql script; if fails, document in DECISIONS.md and manually review SQL twice

### 5. Arabic ICU Plurals
**Risk:** Need all 6 forms (zero, one, two, few, many, other)
**Mitigation:** Message file tests verify both languages have same keys; check Arabic forms with native speaker

### 6. Complex Permission Model
**Risk:** Union of roles, file visibility, signing authority - easy to miss edge cases
**Mitigation:** Three-user test at M3, M6, M8; SQL checks for permissions; never branch on role names in code

### 7. Deadline Calculations
**Risk:** Time zone issues (UTC vs Africa/Algiers), month-end edge cases
**Mitigation:** Unit tests for lib/deadlines covering month end, leap year, midnight edge in Algiers; always use private.today_dz() in SQL

### 8. File Upload Security
**Risk:** Storage bucket policies, signed URLs, file size/type validation
**Mitigation:** Validate in browser and bucket policy; RLS on storage.objects checks document_versions; 60-second signed URLs; never render as HTML

## Questions for Human
1. Do you have Supabase project credentials ready, or should I provide setup instructions?
2. After SQL files are ready, should I wait for confirmation before proceeding with that milestone's code?
3. Should I create a simple logo placeholder SVG, or will you provide brand assets?

## Success Criteria
- All 8 milestones accepted
- pnpm build passes (no type/lint errors)
- No console errors on any screen
- SQL files run from scratch in order without errors
- README has ≤10 setup steps
- Three-user permission test passes
- Works in French and Arabic with RTL
- Responsive (390px to 1920px)
- Accessible (keyboard, screen reader, WCAG AA)
