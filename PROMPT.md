# Web app build prompt: transitaire platform

## 1. Role, mission and way of working

You are a senior full-stack engineer and product designer. Build the web app described in this brief, from an empty repository to a working, polished first version.

**Mission.** A back-office web app for Algerian customs brokers (transitaires). It gives a brokerage one place for its client files, documents, ministry authorisations, deadlines and team, with the right permissions for each person. The users are office staff who work in it all day. Many are not technical, and their work carries legal deadlines and signing rules. So clarity, correctness and trust matter more than novelty. Build it complete and polished: real data from Supabase, real permissions, every screen in French and Arabic.

**How to work**

1. Read this whole brief first. It is the source of truth. Then write `docs/PLAN.md` (folder structure, SQL file list, milestone breakdown, risks) in no more than two pages, and start.
2. Work milestone by milestone (section 13). At the end of each one, run `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm build`, fix every failure, commit, update `docs/PROGRESS.md` and send the report described in section 13. Then continue with the next milestone without waiting, unless you are blocked.
3. Your training data is older than parts of this stack. When you set up Next.js 16, Supabase SSR, shadcn/ui, next-intl and Tailwind 4, read their current docs; Next.js ships version-matched docs in `node_modules/next/dist/docs/`. Where the docs and your memory differ, follow the docs. Section 3 lists the changes I verified on 21 November 2026, and section 9 covers a Supabase change that affects every SQL file.
4. Decide small ambiguities yourself, using the simplest option that fits this brief, and write each decision in `docs/DECISIONS.md` (one line: what and why). Ask the human only when a choice changes the data model, the security model or the scope.
5. Keep to the scope. Implement what this brief specifies, in full. Do not add features, libraries, abstractions or settings it does not call for, and do not write helpers for one-off operations. Validate at the edges (forms, server actions, SQL constraints), not everywhere. Comment only where the reason is not obvious. Depth inside the scope is required: every screen has loading, empty, error and no-permission states and works with keyboard and screen reader.
6. Use real data paths. All data comes from Supabase; there are no mock arrays in the UI. Demo data exists only in the optional seed file (section 9).
7. Write in pieces. Keep each file under about 400 lines, splitting long SQL across several files, and avoid single tool calls that produce thousands of lines, because very large outputs get cut off.
8. Stay safe. Local, reversible steps are fine: editing files, installing the packages named here, running scripts. Do not run destructive git commands (reset --hard, force-push), skip hooks, commit secrets or `.env*` files, or touch files outside the project folder.
9. Keep state in the repository. `docs/PROGRESS.md` (milestone checklist and next steps), `docs/DECISIONS.md` and `git log` are the project's memory. If your context is compacted or restarted, resume from them. Do not stop early because of context limits: save progress and continue.
10. Verify before you claim. Check each milestone against its "done when" lines. If you have a browser tool, run the dev server and look at every new screen at 1440 px and 390 px wide, in French (left-to-right) and in Arabic (right-to-left), and fix what looks wrong. If a requirement here is wrong or cannot be met, say so in your report instead of working around it in silence.
11. Language: code, comments, commit messages and docs in English; interface text in French and Arabic.

**Done means:** all milestones accepted; `pnpm build` passes without type or lint errors; no console errors on any screen; the SQL files run from scratch, in order, without errors; the README explains setup in ten steps or fewer.

## 2. Product context and glossary

### Who this is for

A transitaire is a licensed customs broker (commissionnaire en douane agréé) who clears goods through customs for importers. A typical brokerage is a small office: the licence holder, a head declarant (chef déclarant), a few declarants, one or two document clerks, port agents and an accountant. Each person handles many open files at once, and each file collects documents, deadlines and paperwork from banks, shipping agents, ministries and customs. Most of that tracking probably lives in paper folders, spreadsheets and chat messages today (an assumption to confirm with brokers).

### What the app is, and what it is not

The app is the brokerage's own system of record for each clearance: who the client is, where the file stands, which documents and authorisations are present or missing, what is due and when, who works on it, and who may sign. Its value is that nobody has to ask "where is file X?" and that deadlines and signing rules are not missed.

It does not connect to customs (ALCES), the single window, banks or shipping lines, because no API for outside software was found. Staff keep using those systems, and this app records what they did there. It does not calculate duties or taxes, give legal advice, take payments or file anything with an authority.

### Usability targets

Use these to settle trade-offs the brief leaves open.

- Creating a file takes under a minute: five required fields, and everything else can be added later.
- From the home screen, one click reaches the work that needs attention today.
- Every list can be searched and filtered by what staff actually ask: client, stage, assignee, deadline.
- Labels use the staff's own words (glossary below), never database terms or English jargon.
- Data entry works from the keyboard alone, and a first-time user completes the main tasks without a manual.
- Design for a 1366 × 768 office laptop first, since many offices probably use that size (an assumption), then scale up to 1920 px and down to a phone. Assume a modest connection: no heavy images and no third-party scripts.

### The nine stages of a sea import

A file moves through nine stages. The keys are fixed because they appear in SQL and in code. Section 8 defines the enum and section 10 the transitions.

| Key | Stage | What staff note here |
| --- | --- | --- |
| `pre_domiciliation` | Bank pre-domiciliation | Domiciliation done at the importer's bank; for some imports, a forecast import programme |
| `shipment` | Shipment | Bill of lading, shipping line, vessel, expected arrival |
| `arrival` | Arrival | Actual arrival date; the shipping agent files the summary declaration |
| `delivery_order` | Delivery order | Waiting for the shipping agent's delivery order (BAD); number and date once received |
| `declaration` | Detailed declaration | Preparing, ready to lodge, lodged, with the number registered in ALCES |
| `inspection` | Channel and checks | Green, orange or red channel; inspection date |
| `duties` | Duties and taxes | Whether duties are settled (no amounts are calculated) |
| `release` | Release and removal | Release date and the removal deadline |
| `delivery_invoicing` | Delivery and invoicing | Goods delivered to the client; file ready to close |

Customs channels: green means no check, orange means a documents check, red means documents and goods are checked.

### Rules the app enforces

Hard rules are enforced in the database, so no screen can bypass them. Soft rules warn but do not block.

1. **Hard rule: delivery order before lodging.** Since a customs note of 21 September 2026, a broker may not lodge the detailed declaration before holding the shipping line's delivery order. The app refuses to mark a declaration as lodged until the delivery order is recorded. Preparing the declaration earlier is allowed.
2. **Hard rule: only declared delegates sign.** Only the licence holder and the staff declared to customs as delegates may sign declarations (Decree 10-288, arts. 11 to 14). A person can mark a declaration as lodged only if they hold the signing permission and appear in the delegate register.
3. **Hard rule: every change is logged.** Each change to a file is attributed to a person and written to the audit trail.
4. **Soft rule: missing documents.** Marking a declaration ready to lodge with an incomplete checklist asks for confirmation and a reason, which is logged.
5. **Soft rule: deadlines.** The app shows when a time limit is near or passed. It does not enforce it.

The time limits (21 days to lodge the declaration, 15 days to remove goods after release, 21 days of temporary storage) come from a 2014 thesis and a 2023 guide, both written before ALCES, so they may be out of date. Store them as editable business rules (section 8), never as constants in code, and tell owners on the rules screen to check them against current texts.

### Glossary

Use these terms in the interface. The French and Arabic labels are in section 15.

| Term in this brief | French | Meaning |
| --- | --- | --- |
| Firm | Société de transit | The brokerage; the tenant that owns all data |
| Client | Client, importateur | The company the broker clears goods for |
| File | Dossier | One clearance: one client, one shipment, one set of goods |
| Delegate | Délégué | A staff member the licence holder has declared to customs as allowed to act and sign |
| Mandate | Mandat | Written authority from the client for the broker to act for it |
| Declaration | Déclaration en détail | The detailed customs declaration, lodged in ALCES |
| Delivery order | Bon à délivrer (BAD) | Issued by the shipping agent; some sources call it bon à enlever |
| Shipping agent | Consignataire | Represents the shipping line at the port |
| Bill of lading | Connaissement (B/L) | The transport document |
| Domiciliation | Domiciliation bancaire | Bank registration of the import before shipment |
| Channel | Circuit | Customs' routing result: green, orange or red |
| Authorisation | Autorisation | A ministry authorisation or certificate required for certain goods, now entered in the single window |
| Single window | Guichet unique | Customs' electronic window for ministry authorisations, in service since August 2026 |
| Release | Mainlevée | Customs' permission to take the goods |
| Removal | Enlèvement | Taking the goods out of the port |
| ALCES | ALCES | Customs' information system, replacing SIGAD |

## 3. Tech stack and conventions

I verified the versions below on 21 November 2026. Install the latest stable release of each package, pin exact versions in `package.json`, and list them in `docs/DECISIONS.md`. Where current docs differ from what you remember, follow the docs.

### Stack

| Layer | Choice | Notes |
| --- | --- | --- |
| Runtime | Node 22 or newer (LTS), pnpm | Next.js 16 needs Node 20.9 or newer |
| Framework | Next.js 16 (latest 16.x), App Router, React 19, TypeScript in strict mode | Turbopack is the default bundler. No Pages Router and no `src` folder |
| Styling and UI | Tailwind CSS 4, shadcn/ui on the Radix base with RTL enabled, lucide-react | Tailwind 4 is CSS-first: tokens live in `app/globals.css` and there is no `tailwind.config` file |
| Backend | Supabase (Postgres, Auth, Storage) with `@supabase/supabase-js` 2.x and `@supabase/ssr` | Section 9 |
| Language support | next-intl 4, no locale in the URL | French by default, Arabic right-to-left |
| Forms | react-hook-form 7, Zod 4, `@hookform/resolvers` | One Zod schema per form, shared with its Server Action |
| URL state | nuqs | Filters, sort, page and tabs |
| Feedback | sonner for toasts, cmdk through the shadcn `Command` for the search palette, next-themes for light and dark |  |
| Dates and phones | `Intl` for formatting, date-fns 4 for date arithmetic, libphonenumber-js |  |
| Tables | A custom `DataTable` on the shadcn `Table`, with sorting, filtering and pagination done on the server through the URL | Do not add TanStack Table |
| Charts | shadcn `chart` (Recharts) | Dashboard bar charts only |
| Quality | Vitest, ESLint flat config with `eslint-config-next`, Prettier |  |

### Project setup

Scaffold the project with the shadcn CLI in the empty folder. The options were checked against CLI 4.23, so run it with `--help` if they have changed:

`pnpm dlx shadcn@latest create --template next --base radix --rtl --pointer`

Use the Radix base: its APIs (for example `asChild`) are the ones you will know best. The `--rtl` flag sets `"rtl": true` in `components.json`, so components you add later use logical classes (`start`, `end`, `ms`, `ps`) instead of left and right. `--pointer` gives buttons a pointer cursor. If the CLI creates a subfolder, move its contents up so the repository root is the project root.

Then add the shadcn `direction` component and wrap the app in its `DirectionProvider` inside the root layout, with `lang` and `dir` taken from the active language. shadcn does not convert its Sidebar, Calendar and Pagination components for RTL automatically: build the app sidebar yourself (sections 5 and 6) and adjust the other two by hand. Overlays (dropdown, popover, tooltip, dialog, sheet) have a known animation-direction issue in RTL, so check each one in Arabic and pass `dir` explicitly where one renders the wrong way.

### Folder structure

```
app/
  (auth)/                login, register, forgot-password, reset-password, invite/[token]
  (onboarding)/          create a firm or join with an invitation (signed in, no firm yet)
  (app)/                 the signed-in app: layout with sidebar and top bar
    dashboard/ files/ clients/ documents/ authorisations/ team/ notifications/ settings/ audit/
  auth/confirm/          route.ts: email confirmation and password reset links
  layout.tsx  globals.css  not-found.tsx  global-error.tsx
components/
  ui/                    shadcn components
  layout/                shell, sidebar, top bar, page header, command palette
  data/                  DataTable, filter bar, status badges, deadline chip, empty states
  <module>/              components and forms per module (files, clients, team, ...)
lib/
  supabase/ auth/ data/ validation/ format/ deadlines/ i18n/
  domain/                stage, role, permission and rule keys as constants
messages/                fr.json, ar.json
queries/                 SQL files for the human to run (section 9)
docs/                    PLAN.md, PROGRESS.md, DECISIONS.md
types/                   database.ts
proxy.ts                 session refresh and sign-in redirect
```

### What changed in Next.js 16

- `middleware.ts` became `proxy.ts`, exporting a function named `proxy` (Node.js runtime). The Supabase session refresh lives there.
- `params`, `searchParams`, `cookies()` and `headers()` are asynchronous only, so always `await` them. After you run `next typegen`, the global `PageProps<'/files/[fileId]'>` and `LayoutProps` helpers type them.
- `next lint` is gone and `next build` no longer lints. `pnpm lint` runs `eslint .`.
- Caching is opt-in. This app avoids cache tags and `use cache`: after a mutation, call `revalidatePath` (or `refresh()` from `next/cache`) inside the Server Action. Leave `cacheComponents` and the React Compiler off.
- Next.js ships its docs in `node_modules/next/dist/docs/`. Check them before using any API you are unsure of.

### Supabase with the App Router

- Environment: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (the publishable key; older projects call it the anon key). These are the only variables. Commit `.env.example` and never `.env.local`. The app never uses the secret (service-role) key.
- `lib/supabase/client.ts` exports a browser client made with `createBrowserClient`. `lib/supabase/server.ts` exports an async `createClient()` built with `createServerClient` and the `cookies()` store (`getAll` and `setAll`; wrap `setAll` in try/catch because Server Components cannot write cookies). Create the client inside each request and never keep it in module scope.
- `proxy.ts` calls a session helper in `lib/supabase/proxy.ts` that refreshes the session, redirects signed-out visitors to `/login`, and returns the response object that carries the refreshed cookies.
- Protect pages and actions with `supabase.auth.getClaims()`, which verifies the token signature. Do not trust `getSession()` on the server.
- Write `types/database.ts` by hand to mirror the SQL files: tables, enums, and the arguments and results of each function. The human may later replace it with the output of `supabase gen types`.
- Do not use Supabase Realtime in version 1. Screens refresh on navigation and after actions.

### Conventions

- Server Components by default; `'use client'` only on interactive leaves such as forms, menus and table toolbars.
- Reads live in `lib/data/<module>.ts`: server-only functions (import `server-only`) with explicit column lists and no `select('*')` on lists. Writes are Server Actions in `app/(app)/<module>/actions.ts`. Route Handlers exist only for `auth/confirm` and document downloads.
- Every Server Action gets the user context, validates its input with Zod, calls a table or function, translates known database errors (section 9), revalidates, and returns `{ ok: true, data }` or `{ ok: false, error }`. Expected failures never throw.
- Filters, sort, page and tab live in the URL: `searchParams` on the server, nuqs on the client. The default page size is 25.
- Keep column names in snake\_case as Supabase returns them. Do not write mapping layers.
- Every string lives in `messages/fr.json` and `messages/ar.json`, grouped by module, with English keys. Use ICU plurals; Arabic needs all six forms (`zero`, `one`, `two`, `few`, `many`, `other`). No hard-coded text, including `aria-label`s and toasts. The language comes from a `locale` cookie (default `fr`) that the language switcher sets and that also saves `profiles.locale`. Do not add next-intl routing or middleware.
- Formatting goes through helpers in `lib/format` (money, numbers, dates, phones, file sizes), and no screen calls `toLocaleString` directly. The rules are in section 4.
- A calendar day (arrival, deadline) is a `date` column and travels as a `YYYY-MM-DD` string; a moment is a `timestamptz`. Never rely on the server's or the browser's time zone: pass `Africa/Algiers` explicitly, and compute "today" in that zone.
- Imports use the `@/` alias. Files are kebab-case and components PascalCase. Keep component files under about 250 lines.
- Each route group has `error.tsx` and `not-found.tsx`, plus a `global-error.tsx` at the root.

### Scripts and repository

`package.json` scripts: `dev`, `build`, `start`, `lint` (`eslint .`), `typecheck` (`next typegen && tsc --noEmit`), `test` (`vitest run`), `format`, and optionally `check:sql` (section 9). Initialise git in the first step, add a `.gitignore` that excludes `node_modules`, `.next` and `.env*` except `.env.example`, and commit at the end of each milestone with a short imperative message.

## 4. Design system: foundations

You are also the product designer. This section and the next define the look and the behaviour precisely. Follow them as written, and where something is not specified, extend the same logic instead of inventing a new style. Every value is a token: no screen uses a raw hex value or a Tailwind palette colour such as `bg-blue-500`.

### Direction: Harbour office

The product should feel like a well-kept port office: deep navy structure, paper-white working surfaces, a restrained palette, and identifiers set in a monospaced face, like the tags on a shipping document. Staff spend all day here, so the design is calm, dense enough to scan, and quiet. Decoration that carries no information is left out.

- Calm and precise: few colours, few shadows, consistent spacing.
- Show state, not just data: every file shows its stage, what blocks it and its next deadline at a glance.
- One obvious next action per screen region: a single filled primary button, with the rest outlined or plain.
- Familiar patterns: lists, tabs, forms and dialogs behave the way people expect, and nothing is clever.
- Arabic is a first-class layout: designed and checked in right-to-left, not mirrored as an afterthought.

### Colour

Define these tokens in `app/globals.css` for the light theme (`:root`) and the dark theme (`.dark`, applied by next-themes). Keep shadcn's variable names, add the extra ones below, and map every token to a Tailwind colour in `@theme inline`. Write the values as hex exactly as given. Light is the default theme; users can switch to dark or to the system setting from the top bar menu.

```css
:root {
  /* Surfaces and text */
  --background: #F5F7FA;  --foreground: #0E1A2B;
  --card: #FFFFFF;        --card-foreground: #0E1A2B;
  --popover: #FFFFFF;     --popover-foreground: #0E1A2B;
  --muted: #EDF1F6;       --muted-foreground: #4B5B72;
  --secondary: #EDF1F6;   --secondary-foreground: #0E1A2B;
  --accent: #EDF1F6;      --accent-foreground: #0E1A2B;
  --border: #DCE2EA;      --input: #7C8A9E;       --ring: #0B5C8A;

  /* Brand */
  --primary: #0B5C8A;     --primary-foreground: #FFFFFF;   --primary-hover: #094A70;
  --primary-subtle: #E3F0F8;   --primary-subtle-foreground: #08486C;
  --teal: #0F766E;        --teal-foreground: #FFFFFF;
  --teal-subtle: #DDF2EF; --teal-subtle-foreground: #0B5A54;

  /* Status */
  --success: #15803D;     --success-subtle: #E4F4EA;   --success-subtle-foreground: #14532D;
  --warning: #B7791F;     --warning-subtle: #FFF3D6;   --warning-subtle-foreground: #7A4A00;
  --destructive: #B42318; --destructive-foreground: #FFFFFF;
  --destructive-subtle: #FDECEA;   --destructive-subtle-foreground: #8F1D14;

  /* Customs channel dots (always next to a text label) */
  --channel-green: #1F9D55;  --channel-orange: #E8710A;  --channel-red: #D64545;

  /* Charts */
  --chart-1: #0B5C8A;  --chart-2: #0F766E;  --chart-3: #B7791F;  --chart-4: #64748B;  --chart-5: #B42318;

  /* Sidebar (navy in both themes) */
  --sidebar: #0B2239;  --sidebar-foreground: #D5DFEC;  --sidebar-muted: #93A7C0;
  --sidebar-accent: #12304F;  --sidebar-accent-foreground: #FFFFFF;  --sidebar-active: #1A4066;
  --sidebar-primary: #2DD4BF;  --sidebar-border: #1C3856;  --sidebar-ring: #5BB0E6;

  --radius: 0.5rem;
}

.dark {
  --background: #0A1626;  --foreground: #E8EEF5;
  --card: #0F2036;        --card-foreground: #E8EEF5;
  --popover: #12263F;     --popover-foreground: #E8EEF5;
  --muted: #15283F;       --muted-foreground: #9BAFC6;
  --secondary: #15283F;   --secondary-foreground: #E8EEF5;
  --accent: #15283F;      --accent-foreground: #E8EEF5;
  --border: #22364F;      --input: #5F7592;       --ring: #5BB0E6;

  --primary: #58AEE3;     --primary-foreground: #06121F;   --primary-hover: #7BC0EC;
  --primary-subtle: #12324D;   --primary-subtle-foreground: #A9D6F2;
  --teal: #2DB9AC;        --teal-foreground: #04201D;
  --teal-subtle: #0F3733; --teal-subtle-foreground: #8FE3DA;

  --success: #4CC38A;     --success-subtle: #10341F;   --success-subtle-foreground: #9BE3BD;
  --warning: #F0B440;     --warning-subtle: #3A2A08;   --warning-subtle-foreground: #F7D68A;
  --destructive: #F4786C; --destructive-foreground: #240A07;
  --destructive-subtle: #3D1612;   --destructive-subtle-foreground: #F9B4AC;

  --channel-green: #3FBF78;  --channel-orange: #F08A24;  --channel-red: #F26B5E;

  --chart-1: #58AEE3;  --chart-2: #2DB9AC;  --chart-3: #F0B440;  --chart-4: #94A3B8;  --chart-5: #F4786C;

  --sidebar: #07111E;  --sidebar-foreground: #C9D5E4;  --sidebar-muted: #8AA0BA;
  --sidebar-accent: #10253B;  --sidebar-accent-foreground: #FFFFFF;  --sidebar-active: #17385A;
  --sidebar-primary: #2DD4BF;  --sidebar-border: #17304A;  --sidebar-ring: #5BB0E6;
}
```

How to use them:

- Navy is structure (sidebar, headings), blue is interactive (links, primary buttons, selected rows, focus ring), teal marks progress (the current stage, completed steps, the active nav indicator), amber warns, red means overdue or destructive, and green means done.
- shadcn's `accent` token is the hover background of menu items, not the brand teal. The brand teal has its own tokens.
- The page uses `background`, panels use `card` with a 1px `border` and no shadow, and selected table rows use `primary-subtle`.
- I checked every foreground and background pair above against WCAG AA (text 4.5:1, input borders and icons 3:1). Two rules follow from the numbers. `--warning` is for icons and borders only: text on amber uses `--warning-subtle-foreground`. On a hovered or active sidebar item the text is `--sidebar-accent-foreground`, never `--sidebar-muted`. If you change a value, recheck it.
- Status never relies on colour alone: it always has an icon and a text label. A customs channel is a coloured dot plus the word.
- Charts use one hue where possible, label bars directly, and use `chart-1` to `chart-5` only when several series are needed.

### Typography

Three free families, self-hosted by `next/font` so no screen requests anything from Google at run time. The Latin and Arabic cuts of IBM Plex share proportions and stroke weight, so lines that mix French and Arabic look even, and the monospaced face gives identifiers the character of a shipping label.

| Role | Family | Used for | Loading |
| --- | --- | --- | --- |
| Latin text | IBM Plex Sans | French text and Latin characters | `IBM_Plex_Sans`, subset `latin`, variable weight, `--font-plex-sans`, `display: swap` |
| Arabic text | IBM Plex Sans Arabic | Arabic text | `IBM_Plex_Sans_Arabic`, subsets `arabic` and `latin`, weights 400, 500, 600 and 700, `--font-plex-arabic` |
| Identifiers | IBM Plex Mono | File numbers, bill of lading, container, declaration, NIF, NIS and RC numbers | `IBM_Plex_Mono`, subset `latin`, weights 400 and 500, `--font-plex-mono` |

Set `--font-sans` to the Latin family followed by `system-ui`. Under `[lang="ar"]`, put the Arabic family first, then the Latin one. Use weights 400, 500 and 600 only. The type scale below has Latin and Arabic columns because Arabic needs a larger size and more line height to stay readable.

| Token | Latin size / line | Arabic size / line | Weight | Used for |
| --- | --- | --- | --- | --- |
| `display` | 30 / 36 | 30 / 44 | 600 | Auth screen titles and the dashboard greeting only |
| `h1` | 24 / 32 | 24 / 40 | 600 | Page title, once per page |
| `h2` | 20 / 28 | 20 / 32 | 600 | Section and dialog titles |
| `h3` | 16 / 24 | 16 / 28 | 600 | Card titles and form groups |
| `body` | 14 / 20 | 15 / 24 | 400 | Default text, table cells, inputs |
| `body-strong` | 14 / 20 | 15 / 24 | 500 | Field labels, row titles, nav items |
| `small` | 13 / 20 | 14 / 22 | 400 | Helper text and secondary lines |
| `caption` | 12 / 16 | 13 / 20 | 500 | Badges, timestamps, table headers (weight 600, `muted-foreground`) |
| `overline` | 11 / 16 | 12 / 16 | 600 | Sidebar group labels only |
| `mono` | 13 / 20 | 13 / 20 | 400 | Identifiers |

- Define the scale as tokens in `@theme` and override the Arabic row under `[lang="ar"]`, so components never test the language themselves.
- Inputs are 16px on phones so browsers do not zoom on focus.
- Amounts, dates and numeric table columns use tabular figures (`font-variant-numeric: tabular-nums`).
- Headings use `text-wrap: balance`, and running text stays under 72 characters per line.
- Overline is uppercase with 0.06em tracking in French only. Never letter-space or uppercase Arabic text, because it breaks the joined letters.

### Spacing, size and layout

| Aspect | Value |
| --- | --- |
| Grid | 4px. Use 4, 8, 12, 16, 20, 24, 32, 40, 48 and 64 only |
| Control height | `sm` 32px, `md` 40px (default), `lg` 48px for auth screens and main actions on phones. Controls grow to 44px under `@media (pointer: coarse)` |
| Inputs | 12px inline padding. Label to field 6px, field to field 16px, group to group 24px |
| Cards | 20px padding (24px from 1280px up), 16px between header and body |
| Tables | Header row 40px, body rows 44px, 12px cell padding (16px at both ends of a row) |
| Page | 24px gutters (16px on phones), 24px between blocks, 32px between page sections |
| Radius | `radius-sm` 6px (badges, key hints), `radius-md` 8px (inputs, buttons, menu items), `radius-lg` 12px (cards, popovers), `radius-xl` 16px (dialogs, sheets) |
| Elevation | Panels are flat with a border. `shadow-sm` for hovered interactive cards, `shadow-md` for menus and popovers, `shadow-lg` for dialogs. In the dark theme a lighter surface and the border replace shadows |
| Shell | Sidebar 248px (64px when collapsed), top bar 56px |
| Content width | Lists and dashboards fill the width up to 1440px. Forms are at most 672px wide (one column) or 896px (two columns). The file detail page adds a 320px side column from 1280px up |
| Breakpoints | Tailwind defaults: 640, 768, 1024, 1280, 1536. Below 1024px the sidebar becomes a drawer, and below 768px list tables become stacked cards |

Define the shadows as `--shadow-sm: 0 1px 2px rgb(14 26 43 / 0.06)`, `--shadow-md: 0 8px 24px rgb(14 26 43 / 0.12)` and `--shadow-lg: 0 16px 48px rgb(14 26 43 / 0.20)`.

### Motion

Motion confirms what just happened and keeps people oriented. It never decorates. Define the durations and easings as CSS variables in `:root` and use them everywhere.

| Token | Value | Used for |
| --- | --- | --- |
| `--duration-fast` | 120ms | Hover, press, focus, checkboxes, colour changes |
| `--duration-base` | 160ms | Tooltips, menus, popovers, tab indicator, accordions |
| `--duration-slow` | 240ms | Dialogs, sheets, toasts |
| `--duration-slower` | 300ms | Sidebar collapse, progress bars and the stage rail |
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | Things that enter |
| `--ease-in-out` | `cubic-bezier(0.4, 0, 0.2, 1)` | Things that move or resize |

- Overlays fade in and move 8px (menus, popovers) or scale from 0.98 (dialogs). Exits take about 70% of the entrance time.
- Buttons scale to 0.98 while pressed. Toasts slide in from the inline-end edge, so they mirror in Arabic.
- After a save, the changed row or card flashes `primary-subtle` for 1.2 seconds, which shows where the change landed.
- Loading uses skeletons that match the final layout (a slow 1.4 second shimmer), and spinners only inside buttons.
- Animate only `transform`, `opacity` and colours, never width, height or margins. Use the Radix content-height variable for accordions.
- There are no page transitions, parallax, bouncing or looping decorative animation.
- Under `prefers-reduced-motion: reduce`, transitions and animations drop to near zero, nothing slides or scales, and the shimmer becomes a static tint.

### Icons, logo and imagery

- Icons come from lucide-react at 16px (inside text, buttons and inputs), 20px (navigation and toolbars) and 24px (empty states), with stroke width 1.75. An icon-only button always has an accessible name.
- Icons that carry direction (arrows, chevrons, back, next, the sidebar collapse toggle) flip in right-to-left with `rtl:-scale-x-100`. Icons such as search, plus, file, calendar and bell do not.
- Draw a placeholder logo as an inline SVG component: a rounded navy square holding a simple white container shape, next to the wordmark in IBM Plex Sans 600. Keep the product name in one constant, `APP_NAME` in `lib/domain/brand.ts`, so renaming is a one-line change. The human will replace both.
- No photographs and no stock illustrations. An empty state is a 24px icon in a `primary-subtle` circle, a title, one sentence and one action.

### Language, direction and number formats

The interface switches between French (left-to-right) and Arabic (right-to-left). Use Latin digits in both languages (checked: `Intl` gives `latn` for `ar-DZ`). Build every numeric format with the `fr-DZ` locale in both languages, because the Arabic locale uses a dot for thousands and a comma for decimals, which looks unfamiliar next to Algerian business documents and inserts invisible direction marks into dates. Use `ar-DZ` only for month names, weekday names and relative times, because it returns the names used in Algeria (جانفي, فيفري, أفريل, جوان, جويلية, أوت, and so on). Do not hand-write these.

| Thing | Rule | French and Arabic example |
| --- | --- | --- |
| Numbers | Narrow no-break space for thousands, comma for decimals | 1 234 567,89 |
| Dinar amounts | Two decimals, then the label `DA` in French or `د.ج` in Arabic | 1 250 000,00 DA and 1 250 000,00 د.ج |
| Other currencies | Number, space, ISO code | 12 400,00 USD |
| Dates in tables and forms | `dd/MM/yyyy` | 21/11/2026 |
| Long dates | `Intl` with `fr-DZ` or `ar-DZ` | samedi 21 novembre 2026 and السبت، 21 نوفمبر 2026 |
| Times | 24-hour `HH:mm` | 14:31 |
| Relative times | `Intl.RelativeTimeFormat`, with the absolute date in a tooltip | il y a 2 jours and قبل يومين |
| Time zone | Always `Africa/Algiers`, passed explicitly |  |
| Week | Starts on Saturday, with Friday and Saturday as the weekend (checked in the CLDR data for Algeria) |  |
| Phone numbers | Stored as E.164, shown in national form | 0550 12 34 56 |

Right-to-left rules:

- Use logical utilities only: `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`, `border-s`, `border-e`, `rounded-s`, `rounded-e`. Never use `ml`, `mr`, `pl`, `pr`, `left`, `right`, `text-left`, `text-right`, `rounded-l` or `rounded-r` in your own code. A test in section 12 checks this.
- Mirror the layout, direction-bearing icons, breadcrumb separators, pagination arrows, progress fills and the stage rail (step 1 sits on the right in Arabic). Do not mirror the logo, photos, code or numbers.
- Charts stay left-to-right in both languages: wrap each in `dir="ltr"` and translate its labels.
- Text typed by users (names, descriptions, notes) is rendered with `dir="auto"`. Identifiers, emails, URLs, phone numbers and amounts are wrapped in `<bdi>` or `dir="ltr"`, so a French file number inside an Arabic sentence keeps its order. Inputs for identifiers, emails and phone numbers use `dir="ltr"`.
- Numeric columns align to the end of the cell, text columns to the start.

### Accessibility foundations

- Contrast: text 4.5:1, interface boundaries and icons 3:1, as checked above.
- Focus: every interactive element shows a 2px `--ring` outline with a 2px offset on `:focus-visible` (`--sidebar-ring` on the navy sidebar). Never remove an outline without replacing it.
- Target size: at least 24 by 24 CSS pixels everywhere, 40px for default controls and 44px on touch screens.
- No colour-only meaning. Links inside running text are underlined. Errors have an icon and a sentence, not just a red border.
- The layout works at 200% zoom and at 320px width without horizontal scrolling of the page.
- Set `lang` and `dir` on `<html>`, and add a skip-to-content link as the first focusable element.

### What to avoid

The look of a generic AI-built dashboard defeats the purpose here. Do not use purple or indigo gradients, Inter or Roboto as the main face, glass or blur effects (except the dimmed backdrop behind dialogs), large soft shadows on everything, pill shapes everywhere, emoji as icons, decorative blobs or mesh backgrounds, centred hero layouts, full-width coloured banners for routine information, grey text on grey backgrounds, animated gradients, or any colour that is not a token.

## 5. Design system: components, states and behaviour

Build each of these once and reuse it. A screen never styles a button, a badge or a table by hand; if it needs something new, it extends the shared component. The example texts in this brief are in English, but the interface itself is in French and Arabic.

### Components to build

Add these shadcn components and no others: `button`, `input`, `textarea`, `label`, `select`, `checkbox`, `radio-group`, `switch`, `badge`, `card`, `table`, `tabs`, `dialog`, `alert-dialog`, `sheet`, `dropdown-menu`, `popover`, `command`, `calendar`, `tooltip`, `sonner`, `skeleton`, `separator`, `avatar`, `breadcrumb`, `pagination`, `progress`, `alert`, `scroll-area`, `chart` and `direction`. Restyle them with the tokens from section 4. Build these on top of them: `AppShell`, `Sidebar`, `Topbar`, `PageHeader`, `FormField`, `DataTable`, `FilterBar`, `StatusBadge`, `StageRail`, `DeadlineChip`, `DateField`, `PhoneField`, `ClientCombobox`, `FileDropzone`, `AvatarStack`, `ConfirmDialog`, `EmptyState`, `ErrorState`, `NoPermission`, `CommandPalette`, `LanguageSwitch` and `ThemeMenu`.

### App shell

- **Sidebar.** Navy, 248px, collapsible to a 64px rail with tooltips; the state is saved in a cookie so the server renders it correctly. At the top: the logo and the firm's name. Groups carry `overline` labels: Work (Dashboard, Files, Clients), Checks (Documents, Authorisations), Team (Team and signing authority) and Admin (Settings, Audit log). A nav item is 40px high with a 20px icon and a `body-strong` label. Hover uses `sidebar-accent`; the active item uses `sidebar-active`, white text and a 3px teal bar at the inline start. Items the user has no permission for are hidden, and a direct visit to such a page shows the no-permission state.
- **Top bar.** 56px, `card` background, bottom border. At the start: the menu button (below 1024px) and the breadcrumb. In the middle: a search button that opens the command palette, with a `Ctrl K` hint. At the end: the notification bell with an unread dot, a one-click language switch that shows the other language's name (Français or العربية), and the user menu (profile, appearance, sign out).
- Below 1024px the sidebar becomes a drawer that opens from the inline-start edge, and the search button shrinks to an icon.
- Use the landmarks `header`, `nav` and `main`, one `h1` per page, and the skip link from section 4.

### Page patterns

- **List page.** Page header, filter bar, data table, footer. Files is the model.
- **Detail page.** A header with the identifier in `mono`, the status badges and the main action; tabs below it; a main column plus a 320px side column from 1280px up. The active tab is stored in the URL as `?tab=`.
- **Form page.** One column, sections with an `h3` title, actions at the end of the form (a sticky bar at the bottom on phones). Use the browser's `beforeunload` prompt only when the form has unsaved changes.
- **Dashboard.** A grid of cards: one column on phones, two from 768px, three from 1280px. Each card has a title, the figure or list, and a link to the full view (section 11).
- **Auth pages.** A 400px card centred on `background`, the logo above it, a `display` title, one column, the language switch in the top corner, and no marketing panel.
- **Page header.** Breadcrumb (only when the page is two or more levels deep), `h1`, an optional one-line description in `small`, and the actions at the inline end: one primary button, then an overflow menu.

### Component behaviour

- **Buttons.** Variants: `default` (filled primary), `secondary` (outline), `ghost`, `destructive` (red outline, filled only inside a confirmation dialog) and `link`. Hover uses `primary-hover`, pressed scales to 0.98, focus shows the ring, disabled drops to 50% opacity with `cursor-not-allowed`. Loading keeps the label and the width, swaps the icon for a spinner, sets `aria-busy` and blocks a second click. Labels are verbs.
- **Fields.** A visible label above the control, never a placeholder acting as a label. `FormField` wires the label, hint and error together with `id`, `aria-describedby` and `aria-invalid`. Required fields end their label with `*` (hidden from screen readers, with `aria-required` on the control), and a form with required fields says "\* required" once. The border is `--input`; focus adds the 2px ring; an error turns the border `destructive` and shows an icon and a sentence below; read-only values show as plain text.
- **Select and combobox.** A `Select` for up to about ten fixed options, and a searchable combobox (Popover plus Command) for longer lists such as clients and product families. `ClientCombobox` searches on the server as the user types (debounced 250ms) and ends the list with "Create a client" for users who hold `clients.write`.
- **DateField.** A text input that accepts `dd/MM/yyyy` and inserts the slashes while typing, with a calendar button that opens a popover. The calendar starts on Saturday, shades Friday and Saturday, has a Today shortcut and shows the Algerian month names. An impossible date shows an error. Dates are exchanged as `YYYY-MM-DD`.
- **PhoneField.** Accepts national (`0550 12 34 56`) or international (`+213 550 12 34 56`) input, stores E.164, and shows an error for numbers that libphonenumber-js rejects.
- **StatusBadge.** One component with a typed map from value to style (table below): a 12px icon and a label, `radius-sm`, a subtle background with the matching `-subtle-foreground` text.
- **Avatars.** Initials on `primary-subtle`, 32px (24px inside a stack), at most three in an `AvatarStack` followed by "+N".
- **StageRail.** The nine stages as a row of 24px steps with a `caption` label under each. Done is teal-filled with a check, current is a teal ring with its number, upcoming is an outline. Connectors fill with teal over 300ms, and the rail flows right-to-left in Arabic. Below 1024px it collapses to "Step 4 of 9: Delivery order" with a menu that lists all stages. Clicking a step opens the change-stage dialog for users who hold `files.change_stage`, and does nothing for everyone else.
- **DeadlineChip.** An icon plus relative text ("in 3 days", "2 days late"): neutral when the date is further away than the warning window, `warning` inside it, `destructive` once passed. The tooltip shows the absolute date and the rule it comes from.
- **DataTable.** Sticky header. Sortable columns show an arrow and set `aria-sort`. Sort, filters and page live in the URL. The main cell holds the only link, stretched over the whole row so a click anywhere opens the record, with a `muted` hover. A trailing `⋯` menu holds row actions. A checkbox column appears only where bulk actions exist (assigning files). The footer shows the range ("1 to 25 of 128", as an ICU message), a page-size menu (10, 25, 50, 100) and previous and next buttons. Below 768px each row becomes a card with the title, the status badge and two meta lines.
- **FilterBar.** A search field (debounced 300ms, stored as `q` in the URL), the module's filters as selects or comboboxes, and a Reset button that appears only while a filter is active. On phones the filters move into a bottom sheet, and its button shows how many are active.
- **Dialogs.** Widths 400, 520 and 720px, for confirmations and forms of up to about five fields; anything longer gets its own page. Title in `h2`, a one-sentence description, actions at the inline end with the main action last. Escape closes, focus is trapped and returns to the trigger. On phones they fill the width with 16px margins.
- **Toasts.** Sonner, at the bottom inline-end, three at most. Success lasts 4 seconds and names the thing ("File DT-2026-00042 created"). Errors stay until dismissed.
- **Alerts.** Inline banners with an icon, a title and one or two sentences, in the `info`, `warning`, `destructive` or `success` style (the subtle tokens). They explain a rule where it applies, for example the delivery-order rule on a file that cannot be lodged yet.
- **Tooltips.** Only on icon-only buttons and truncated text, after 400ms. They never hold essential information.
- **Tabs.** Underline style, 40px high, a 2px `primary` underline on the active tab, state stored in the URL.
- **FileDropzone.** A dashed drop area with a Choose files button. It accepts PDF, JPG, PNG, DOCX and XLSX up to 20 MB each, several files at once, shows progress per file and reports a wrong type or size next to the file. On phones it also offers Take a photo (an image input with `capture`).
- **CommandPalette.** Opens with `Ctrl K` or `⌘ K`, or with `/` outside a text field. It searches files and clients, groups the results, lists quick actions (new file, new client) and recent items, and works fully from the keyboard.

### Status styles

Every badge has an icon and a label. Neutral means `muted` with `muted-foreground`.

| Concept | Value: style |
| --- | --- |
| File status | open: primary; closed: success; cancelled: neutral |
| Stage | Always primary, with the stage name. The stage rail shows progress |
| Declaration | not started: neutral; in preparation: primary; ready to lodge: teal; lodged: success |
| Customs channel | Neutral badge with a coloured dot and the word (Vert, Orange, Rouge) |
| Document | missing: warning; to verify: primary; verified: success; rejected: destructive |
| Authorisation | to request: neutral; requested: primary; obtained: success; refused: destructive. Also expiring soon: warning and expired: destructive, derived from the expiry date |
| Member and invitation | active: success; invited: primary; deactivated: neutral |
| Delegate | declared: teal; no longer declared: neutral |
| Deadline | beyond the warning window: neutral; inside it: warning; passed: destructive |

### Screen states

Every screen, and every data region on it, handles all five of these.

- **Loading.** A `loading.tsx` per route with skeletons that match the final layout. No full-page spinners.
- **Empty.** Two kinds. First use: the empty-state pattern from section 4 with the main action ("No files yet. Create your first file."). No results: "No file matches these filters." with a Reset filters button.
- **Error.** An inline panel with an icon, a plain sentence, a Retry button and a short reference (the error digest) for support. Never show a stack trace or a raw database message.
- **No permission.** A panel with a lock icon, "You do not have access to this page", who can grant it ("Ask an owner") and a link to the dashboard. Hide actions a user cannot perform. The one exception is an action whose absence would confuse people, such as Mark as lodged: show it disabled, with a tooltip that says why ("Only declared delegates can sign").
- **Confirmation.** Irreversible actions (cancel a file, deactivate a member, remove a delegate) use `ConfirmDialog`: a title that names the action, a body that states the consequence, a reason field when the audit trail needs one, a plain Cancel button, and a button labelled with the verb ("Cancel the file"), never "OK".

### Forms

- Validate each field when it loses focus, and the whole form on submit. On submit, scroll to the first invalid field and focus it.
- Never disable the submit button because the form is invalid; disable it only while a request is running. Keep what the user typed when a request fails.
- Error text says what to do ("Enter the bill of lading number"), not what is wrong ("Invalid value").
- Enter submits a single-line form, and Ctrl or ⌘ Enter submits a form with a textarea. Set `autoComplete` and `inputMode` (numeric for counts, `tel` for phones, `email` for emails).

### Writing the interface

- French: formal "vous", sentence case, verbs on buttons ("Créer un dossier"), no exclamation marks. Arabic: Modern Standard Arabic with verbal nouns for actions ("إنشاء ملف", "حفظ"), so no gendered address. Both use the glossary terms from section 2.
- Say it once and plainly: one sentence for an empty state or a hint, two at most for an error (what happened, what to do). No jokes and no jargon.
- Leave room for text that grows by about 30% in buttons, tabs and table headers, since French is longer than English and Arabic needs taller lines. Check each screen in both languages.

## 6. App structure, routes and navigation

### Layouts and access flow

There are four layouts: the root layout (fonts, providers, `lang` and `dir` on `<html>`), `(auth)` (a centred card), `(onboarding)`, and `(app)` (the shell). `(app)/layout.tsx` calls the SQL function `get_my_context()` once per request, wrapped in React `cache`, and puts the result in a context provider. The context holds the user id, the profile (name, language), the firm (id, name), the membership status, the role keys, the permission keys and the user's signing status (section 7).

Redirect rules. `proxy.ts` handles sign-in, and the layouts handle membership.

1. Signed out on a non-public path: go to `/login?next=<path>`. Accept only relative, same-site `next` values.
2. Signed in without an active membership: go to `/onboarding`. If the membership was deactivated, that page says so and offers only Sign out.
3. Signed in with an active membership: `/login`, `/register` and `/onboarding` redirect to `/dashboard`.
4. Public paths: `/login`, `/register`, `/forgot-password`, `/reset-password`, `/invite/*` and `/auth/*`.

A person belongs to one firm in version 1 (the database enforces it), so there is no firm switcher.

### Route map

Page titles are translated and built as "File DT-2026-00042 · Transit DZ" from `APP_NAME`. Set `robots: noindex` in the root metadata, because this is a private app.

| Route | Screen | Needs |
| --- | --- | --- |
| `/login` | Sign in with email and password | Public |
| `/register` | Create an account: full name, email, password | Public |
| `/forgot-password` and `/reset-password` | Password reset by email link | Public |
| `/invite/[token]` | Invitation preview and acceptance | Public to preview, signed in to accept |
| `/onboarding` | Create a firm, or join with an invitation link | Signed in, no active membership |
| `/dashboard` | Home screen assembled from permission-gated widgets (section 11) | Any member |
| `/files` | File list | Any member; what they see follows file visibility |
| `/files/new` | New file | `files.create` |
| `/files/[fileId]` | File detail with tabs: overview, documents, authorisations, declaration, timeline | A visible file |
| `/files/[fileId]/edit` | Edit file details | `files.update` |
| `/clients` | Client list | `clients.read` |
| `/clients/new` | New client | `clients.write` |
| `/clients/[clientId]` | Client detail with tabs: overview, contacts, documents, files | `clients.read` |
| `/clients/[clientId]/edit` | Edit client | `clients.write` |
| `/documents` | Documents queue with tabs: to verify, rejected, missing | `documents.read` |
| `/documents/[versionId]/download` | Route Handler: checks access, then redirects to a 60-second signed URL | `documents.read` |
| `/authorisations` | Authorisation tracker across files | `authorisations.read` |
| `/team` | Tabs: members, invitations (needs `members.invite`), signing authority | `members.read` |
| `/team/[memberId]` | Member detail: roles, status, delegate record, assigned files | `members.read` |
| `/notifications` | All notifications | Any member |
| `/settings/profile` | Name, phone, language, password | Any member |
| `/settings/firm` | Firm details | `firm.manage` |
| `/settings/rules` | Business rules | `rules.manage` |
| `/settings/checklists` | Product families and their required documents | `checklists.manage` |
| `/audit` | Audit log | `audit.read` |

The sidebar shows an item when the user passes the check of its top-level route. Dashboard, Files, Notifications and the profile page always show. Settings has its own secondary navigation on the inline-start side, listing only the pages the user may open. The Missing tab of the documents queue is derived: required documents with no uploaded version, on open files the user can see.

### Search, notifications and defaults

- **Global search.** The command palette calls the SQL function `search_global(q)` through a Server Action, debounced 200ms. It returns at most eight results per group: files (number, client, goods description, bill of lading, container numbers) and clients (name, NIF). It runs with the caller's rights, so row-level security limits the results.
- **Notifications.** The bell opens a popover with the eight latest notifications and a link to `/notifications`. Its first line shows how many visible files have a deadline inside the warning window or already passed, computed live from the `file_deadlines` view, and links to Files filtered by deadline. Stored notifications exist only for `file_assigned`, `document_rejected`, `invitation_accepted` and `roles_changed`. Opening one marks it read.
- **Defaults.** Lists show 25 rows. Files sort by last update, newest first. Clients sort by name. Documents and authorisations sort by the date they need attention.
- **Not found.** `not-found.tsx` says "This record does not exist, or you do not have access to it", because row-level security makes both cases look the same.

## 7. Roles, permissions and signing authority

Permissions are what the app checks. Roles are named bundles of permissions that people recognise. A member can hold several roles at once, because brokerage staff often wear two hats, and their permissions are the union of their roles' permissions. Signing authority is a separate legal status, kept in the delegate register.

### Rules of the model

- Never branch on a role name in code. Branch on permission keys. Role names appear only in labels and seed data. Dashboards are assembled from widgets gated by permission (section 11), which is how combined roles work without special cases.
- The database is the guard. Row-level security policies and SQL functions decide what each person may read and write (section 9). The permission list sent to the browser only decides what to show or hide.
- The six roles are built in and shared by all firms. Their permission sets cannot be edited in version 1; owners assign roles to members. Custom roles come later.
- The first user of a firm receives the `owner` role through `create_firm`. A firm always keeps at least one active owner: the database refuses a role change or a deactivation that would remove the last one.
- Deactivating a member blocks their access at once and keeps their history attributed to them. Nothing is deleted.

### Permission keys and roles

Roles: `owner` (Propriétaire), `chef_declarant` (Chef déclarant), `declarant` (Déclarant), `documentation_clerk` (Agent de documentation), `port_agent` (Agent de port) and `accountant` (Comptable). Store exactly these 28 keys and this matrix in the SQL seed (section 9).

| Permission | Allows | Owner | Chef | Declarant | Clerk | Port agent | Accountant |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `firm.manage` | Edit the firm's details | ✓ |  |  |  |  |  |
| `members.read` | See the team list | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `members.invite` | Create and revoke invitations | ✓ |  |  |  |  |  |
| `members.manage_roles` | Change a member's roles | ✓ |  |  |  |  |  |
| `members.deactivate` | Deactivate and reactivate members | ✓ |  |  |  |  |  |
| `delegates.read` | See the signing-authority register | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `delegates.manage` | Add, edit and cancel delegate records | ✓ |  |  |  |  |  |
| `clients.read` | See clients and their contacts | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `clients.write` | Create and edit clients and contacts | ✓ | ✓ | ✓ | ✓ |  |  |
| `clients.archive` | Archive and restore clients | ✓ | ✓ |  |  |  |  |
| `files.read_all` | See every file of the firm | ✓ | ✓ |  | ✓ |  | ✓ |
| `files.create` | Create files | ✓ | ✓ | ✓ | ✓ |  |  |
| `files.update` | Edit file details, containers and notes; record the delivery order | ✓ | ✓ | ✓ | ✓ |  |  |
| `files.assign` | Assign and reassign files | ✓ | ✓ |  |  |  |  |
| `files.change_stage` | Move a file between stages; record the customs channel | ✓ | ✓ | ✓ |  |  |  |
| `files.close` | Close a file | ✓ | ✓ |  |  |  |  |
| `files.cancel` | Cancel a file | ✓ |  |  |  |  |  |
| `documents.read` | See and download documents | ✓ | ✓ | ✓ | ✓ | ✓ |  |
| `documents.upload` | Upload documents and new versions | ✓ | ✓ | ✓ | ✓ | ✓ |  |
| `documents.verify` | Verify or reject documents | ✓ | ✓ | ✓ | ✓ |  |  |
| `documents.delete` | Delete documents | ✓ | ✓ |  |  |  |  |
| `authorisations.read` | See ministry authorisations | ✓ | ✓ | ✓ | ✓ | ✓ |  |
| `authorisations.write` | Create and edit authorisations | ✓ | ✓ | ✓ | ✓ |  |  |
| `declarations.prepare` | Prepare declaration data and mark it ready to lodge | ✓ | ✓ | ✓ |  |  |  |
| `declarations.sign` | Mark a declaration as lodged, subject to the signing rule below | ✓ | ✓ | ✓ |  |  |  |
| `checklists.manage` | Edit product families and required documents | ✓ | ✓ |  |  |  |  |
| `rules.manage` | Edit business rules | ✓ |  |  |  |  |  |
| `audit.read` | Read the audit log | ✓ | ✓ |  |  |  |  |

The split of permissions between the non-owner roles is an assumption from job adverts, not something brokers confirmed. Keep it in data, not in code, so it can change without a release.

### Visibility of files and what it means for writes

- A user sees a file if they hold `files.read_all`, or the file is assigned to them, or they created it. Everything that belongs to a file (containers, documents, authorisations, notes, history) follows the visibility of that file.
- Every write needs visibility plus the specific permission from the matrix. A declarant can edit the files they are assigned to, and a documentation clerk, who holds `files.read_all`, can edit every file.
- Documents that belong to a client rather than a file (a trade register copy, a mandate) need `documents.read` and `clients.read` to read, and `documents.upload` and `clients.write` to add.

### Signing authority

Only the licence holder and the staff the licence holder has declared to customs may sign declarations (Decree 10-288, arts. 11 to 14). Declaring a person is something the firm does with customs. The app only keeps the record and enforces it.

- **The register.** The `delegates` table holds one record per person: whether they are the licence holder or a delegate, the tasks customs allowed them (sign declarations, present goods for inspection, other formalities), the reference and date of the customs authorisation, and cancellation details. Everyone in the firm can read it. Only `delegates.manage` can change it.
- **Can sign.** A person can sign when all three hold: an active membership, the `declarations.sign` permission, and an active register record that includes the task sign declarations. The SQL function `private.can_sign()` answers this and `mark_declaration_lodged` calls it. No screen or Server Action bypasses it. An owner is not exempt: an owner who signs must be in the register too.
- **Preparing.** `declarations.prepare` is enough while the business rule `undeclared_may_prepare` is on. The decree summary read for the research does not settle whether undeclared staff may prepare declarations, so the owner decides. When the rule is off, preparing needs the same can-sign test.
- **Changes.** When a record is cancelled, customs must be told within 8 days (art. 13). The register shows a reminder with a countdown until the owner records the date customs was notified. The number of days is the rule `delegate_notice_days`.
- **Empty register.** A new firm has an empty register, so nobody can mark a declaration as lodged yet. Until at least one person can sign, owners see the dashboard card "Declare who may sign" (section 11).

### How permissions reach the code

- `getContext()` runs on the server, is cached per request, and returns the context described in section 6. `can(ctx, key)` and `requirePermission(key)` build on it; the second renders the no-permission state.
- A `<Can permission="...">` component and a `useCan()` hook read the same context in the browser. They only show or hide things.
- Server Actions do not re-implement permission logic. They call tables and functions, and translate the database's `forbidden` error (SQLSTATE 42501) into the no-permission message.

## 8. Data model

The database is the source of truth, and the names below are fixed: the SQL files and the app code must use them exactly. If a screen needs a column that is not listed, add it and write one line about it in `docs/DECISIONS.md`.

### Conventions

- Tables, views and callable functions live in the `public` schema. Helper functions live in a `private` schema that is never exposed through the API.
- Names are snake\_case and tables are plural. Every table has `id uuid primary key default gen_random_uuid()` unless noted. Every tenant table has `firm_id uuid not null`, plus `created_at` and `updated_at` (`timestamptz not null default now()`, with a trigger that keeps `updated_at` current).
- Make `(firm_id, id)` unique on each tenant table and reference it with composite foreign keys such as `(firm_id, client_id)`, so a row can never point at another firm's data. Columns that point at people reference `profiles(id)`.
- A calendar day is a `date` and a moment is a `timestamptz`. "Today" in SQL is `private.today_dz()`, defined as `(now() at time zone 'Africa/Algiers')::date`, because the server runs in UTC.
- Use Postgres enum types for the fixed lists below, created in the order shown so that comparisons such as `stage < 'declaration'` work.
- Text search uses the extensions `pg_trgm` and `unaccent`, installed in the `extensions` schema. `private.norm(text)` returns lower-cased, unaccented text and is declared `immutable`. `search_text` columns hold normalised text and carry trigram GIN indexes.
- Index every foreign key and every column that a row-level security policy or a list filter uses.

### Enums

| Type | Values, in order |
| --- | --- |
| `stage_key` | `pre_domiciliation`, `shipment`, `arrival`, `delivery_order`, `declaration`, `inspection`, `duties`, `release`, `delivery_invoicing` |
| `file_status` | `open`, `closed`, `cancelled` |
| `declaration_status` | `not_started`, `in_preparation`, `ready_to_lodge`, `lodged` |
| `customs_channel` | `green`, `orange`, `red` |
| `document_status` | `pending`, `verified`, `rejected` |
| `document_scope` | `file`, `client` |
| `authorisation_status` | `to_request`, `requested`, `obtained`, `refused` |
| `membership_status` | `active`, `deactivated` |
| `invitation_status` | `pending`, `accepted`, `revoked` |
| `delegate_kind` | `licence_holder`, `delegate` |
| `delegate_task` | `sign_declarations`, `present_goods`, `other_formalities` |
| `notification_type` | `file_assigned`, `document_rejected`, `invitation_accepted`, `roles_changed` |

### Firms and people

- `firms`: `name` (required), `address`, `city`, `phone`, `email`, `licence_reference` (the customs approval reference of the licence holder).
- `profiles`: `id` equal to `auth.users.id`, `full_name` (required), `email` (mirrors the auth email through triggers), `phone`, `locale` (`fr` or `ar`, default `fr`). A trigger on `auth.users` creates the profile at sign-up from the `full_name` in the user metadata.
- `roles` (`key` primary key, `sort`), `permissions` (`key` primary key, `description`) and `role_permissions` (`role_key`, `permission_key`). Seed them with the matrix in section 7. Labels live in the message files, not in the database.
- `memberships`: `firm_id`, `user_id` (unique, so a person has one firm), `status`, `joined_at`, `deactivated_at`.
- `member_roles`: `(membership_id, role_key)`. Every active membership has at least one row.
- `delegates`: `firm_id`, `membership_id`, `kind`, `tasks` (`delegate_task[]`), `customs_reference`, `declared_on`, `cancelled_on`, `customs_notified_on`, `notes`. A partial unique index allows one active record (`cancelled_on is null`) per membership.
- `invitations`: `firm_id`, `email` (optional; when set, only that email may accept), `role_keys` (`text[]`, not empty), `token_hash` (unique; the random token itself is never stored), `status`, `expires_at` (default seven days ahead), `created_by`, `accepted_by`, `accepted_at`. A pending invitation past `expires_at` counts as expired.

### Clients and checklists

- `clients`: `name` (required), `legal_form`, `trade_register_no`, `nif`, `nis`, `tax_article`, `address`, `city`, `wilaya`, `phone`, `email`, `bank_name`, `notes`, `archived_at`, `search_text`. Unique `(firm_id, nif)` where `nif` is not null and the client is not archived. Identifier formats are not verified, so accept digits only and do not enforce lengths.
- `client_contacts`: `client_id`, `full_name`, `job_title`, `phone`, `email`, `is_primary`, `notes`.
- `product_families`: `name`, `description`, `archived_at`. A family groups goods that need the same documents, for example food products, electronics, vehicles and general goods.
- `document_types`: `name`, `scope`, `sort`, `archived_at`.
- `product_family_documents`: `(product_family_id, document_type_id)` and `required` (default true). A file's checklist is the required document types of its family.
- `create_firm` seeds each new firm with six families and the common document types (sections 9 and 15).

### Files

`shipping_files` is the table behind the `/files` routes.

- Identity: `number` (unique per firm, like `DT-2026-00042`), `client_id`, `product_family_id`, `goods_description` (required), `client_reference`, `assigned_to`, `created_by`.
- State: `status`, `stage`, `closed_at`, `cancelled_at`, `cancel_reason`.
- Shipment: `bill_of_lading_no`, `shipping_line`, `vessel_name`, `loading_port`, `discharge_port`, `origin_country`, `incoterm`, `expected_arrival_on`, `arrived_on`.
- Bank and invoice: `domiciliation_ref`, `domiciliation_bank`, `invoice_no`, `invoice_amount` (`numeric(18,2)`), `invoice_currency` (three letters).
- Delivery order: `delivery_order_no`, `delivery_order_received_on`.
- Declaration: `declaration_status`, `declaration_no` (the number registered in ALCES), `declaration_lodged_on`, `declaration_lodged_by`, `declaration_notes`.
- Customs and release: `customs_channel`, `channel_recorded_on`, `inspection_on`, `duties_settled_on`, `released_on`, `removed_on`, `delivered_on`.
- `search_text`: normalised number, goods description, bill of lading, invoice number, declaration number, client reference and container numbers, kept current by triggers on `shipping_files` and `file_containers`.
- **Guarded columns** are changed only by the functions in section 9, never by a plain update: `number`, `status`, `stage`, `assigned_to`, `created_by`, the two delivery-order fields, `declaration_status`, `declaration_no`, `declaration_lodged_on`, `declaration_lodged_by`, `customs_channel`, `channel_recorded_on`, `closed_at`, `cancelled_at` and `cancel_reason`. Every other column is editable by users who hold `files.update`.

Related tables:

- `file_containers`: `file_id`, `container_no`, `container_type` (for example 20 DV or 40 HC), `seal_no`, `weight_kg`, `notes`. Unique `(file_id, container_no)`. The form warns, without blocking, when a number is not four letters followed by seven digits.
- `file_stage_history`: `file_id`, `from_stage`, `to_stage`, `changed_by`, `changed_at`, `note`. Written only by functions.
- `file_notes`: `file_id`, `body`, `created_by`. Append-only: no edit and no delete.
- `file_counters`: `(firm_id, year)` and `last_number`.

### Documents and authorisations

- `documents`: `client_id`, `file_id` (null for a client-level document), `document_type_id`, `title`, `current_version_id`, `deleted_at`, `created_by`. Created only by functions.
- `document_versions`: `document_id`, `version_no`, `storage_path` (unique), `original_name`, `mime_type`, `size_bytes`, `status`, `verified_by`, `verified_at`, `rejected_reason`, `uploaded_by`, `uploaded_at`. Each upload is a new version with status `pending`, and the document's current version is the latest one.
- `authorisations`: `client_id`, `file_id` (optional), `kind` (free text with suggestions), `issuing_body`, `reference`, `status`, `requested_on`, `obtained_on`, `expires_on`, `single_window_entered_on`, `document_id` (optional scan), `notes`.

### Rules, notifications and audit

- `business_rules`: `(firm_id, key)`, `value` (`jsonb`), `updated_by`, `updated_at`. Seeded per firm with the defaults below. A trigger checks the value type for each key.
- `notifications`: `user_id` (the recipient), `type`, `file_id`, `payload` (`jsonb`), `read_at`. Created only by functions.
- `audit_log`: `id bigint generated always as identity`, `firm_id`, `actor_id`, `action` (such as `clients.update`), `entity_type`, `entity_id`, `file_id` (optional, so a file can show its own history), `changes` (`jsonb` of the changed columns with old and new values), `created_at`. It is append-only: nobody can update or delete rows. Row triggers write it for inserts, updates and deletes on `clients`, `client_contacts`, `shipping_files`, `file_containers`, `authorisations`, `delegates`, `memberships`, `member_roles`, `business_rules`, `invitations`, `documents` and `document_versions`. The `log_access` function adds document downloads.

### Views

All views use `security_invoker = true`, so row-level security applies to the caller.

- `file_list`: one row per visible file with what the Files screen shows: number, stage, status, client id and name, assignee id and name, goods description, `arrived_on`, declaration status, channel, the next deadline (`next_deadline_on`, `next_deadline_kind` and `next_deadline_severity`), the count of missing required documents (`missing_count`), `updated_at`, and a `search_text` that also contains the client's name.
- `file_deadlines`: one row per live deadline of an open file. `declaration_due` is `arrived_on` plus `declaration_window_days`, until the declaration is lodged. `storage_ends` is `arrived_on` plus `temporary_storage_days`, until release. `removal_due` is `released_on` plus `removal_after_release_days`, until removal. `authorisation_expires` is the `expires_on` of an obtained authorisation attached to the file. Columns: `firm_id`, `file_id`, `kind`, `authorisation_id`, `due_on`, `days_left` (against `private.today_dz()`) and `severity` (`overdue`, `soon` or `ok`, using `deadline_warning_days`, or `authorisation_warning_days` for authorisations).
- `file_checklist`: one row per file and required document type: `file_id`, `document_type_id`, `document_id` and `status` (`missing`, `pending`, `verified` or `rejected`), taken from the file's product family and the current version of the latest document of that type.
- `team_members`: a membership with the profile's name and email, role keys, status, and whether the person is an active delegate who can sign.

### Business rule defaults

| Key | Default | Meaning |
| --- | --- | --- |
| `declaration_window_days` | 21 | Days from arrival to lodge the detailed declaration |
| `temporary_storage_days` | 21 | Days of temporary storage from arrival |
| `removal_after_release_days` | 15 | Days to remove goods after release |
| `deadline_warning_days` | 3 | A deadline this close or closer is "soon" |
| `authorisation_warning_days` | 15 | An authorisation expiring this soon is "expiring soon" |
| `delegate_notice_days` | 8 | Days to notify customs of a cancelled delegate |
| `bad_required_before_declaration` | true | A declaration cannot be lodged before the delivery order is recorded |
| `bad_required_from` | 2026-09-21 | The rule applies to declarations lodged on or after this date |
| `undeclared_may_prepare` | true | Staff who are not declared delegates may prepare declarations |
| `file_number_prefix` | DT | Prefix of file numbers |

### Numbers and integrity

- `create_file` takes the next value from `file_counters` for the current year in Algiers and builds `prefix-year-00000` with five digits. The counter update and the insert run in one transaction, so a number is never reused. Gaps are acceptable.
- A file's client, product family and assignee must belong to its firm: composite foreign keys cover the first two, and `create_file` and `assign_files` check the assignee.
- Archiving a client hides it from pickers and keeps its files. Documents are soft-deleted with `deleted_at`. Containers, contacts and family document lists are hard-deleted, and the audit log records it.

## 9. The queries folder (SQL for the Supabase console)

The human runs your SQL by hand in the Supabase SQL editor, and you cannot run it yourself. That is the central constraint: the SQL has to be right the first time, easy to run, and safe to run again.

### Rules for the folder

- Create `queries/` at the project root. One concern per file, named `NNN_topic.sql`, and no file over about 400 lines (split with a suffix such as `013a_` and `013b_`). Files run in numeric order.
- Start every file with a comment block: what it does, which files must run before it, and "Safe to run more than once".
- Make every file idempotent: `create schema if not exists`, `create table if not exists`, `create or replace function`, `create index if not exists`, `drop policy if exists` followed by `create policy`, `drop trigger if exists` followed by `create trigger`, enum types created inside a `do` block that ignores `duplicate_object`, and seed rows inserted with `on conflict`.
- Each milestone adds to these files, and the first version of a file contains only the objects that milestone needs. When a later milestone changes a table that an earlier file created, edit that file: put the column in the `create table` statement and add `alter table ... add column if not exists` right after it, so a fresh database and an existing one both end up correct. Then tell the human to re-run that file.
- Numbered files never contain destructive statements (`drop table`, `truncate`, `delete` of real data). Those live only in `queries/dev/reset.sql`, which opens with a warning that it deletes all data and is for development only. Keep it in step with the other files.
- Add `queries/README.md` with the run order, what each file does and what the human should see afterwards. Also generate `queries/_all.sql` (all files in order, through a small script exposed as `pnpm sql:bundle`), so the human can paste one file instead of many.
- Use lower-case keywords, schema-qualify every object, and add a one-line `comment on table` for each table. Never put secrets, real data or project-specific ids in a file.

### The Supabase grants change

Supabase changed its defaults in 2026 (changelog 45329): tables, views and functions created in `public` are not reachable through the API until you grant access explicitly. A missing grant shows up in the app as error 42501 (permission denied), even when the row-level security policy is correct. So every table file does three things in this order: create the table, enable row level security, and grant only the operations the app performs directly. Policies come later, in `010_rls_policies.sql`, after the helper functions they call exist. A table with row-level security enabled and no policy denies everything, which is the safe default.

```sql
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms (id),
  name text not null
  -- ...the rest of the columns from section 8
);
alter table public.clients enable row level security;
grant select, insert, update on public.clients to authenticated;
grant all on public.clients to service_role;
-- policies: see 010_rls_policies.sql

-- functions: Postgres grants execute to everyone by default, so revoke first
revoke execute on function public.create_file(uuid, uuid, text, uuid, public.stage_key, text) from public, anon;
grant execute on function public.create_file(uuid, uuid, text, uuid, public.stage_key, text) to authenticated;

-- helpers that policies call, in the private schema
grant usage on schema private to authenticated;
grant execute on function private.has_permission(text) to authenticated;
```

- `anon` receives nothing on any table, view or function, except execute on `get_invitation_preview`.
- `authenticated` receives only what the app uses directly, as listed in the table at the end of this part. The app never uses the secret (service-role) key, and the grants to `service_role` are only there so Supabase's own tools keep working.
- Every helper that a policy calls needs usage on its schema and execute on the function, or the policy fails with 42501.

### Files and run order

| File | Contents |
| --- | --- |
| `000_extensions_schemas.sql` | Extensions `pg_trgm` and `unaccent` in the `extensions` schema; the `private` schema; its usage grant |
| `001_types_helpers.sql` | The enums from section 8, `private.today_dz()`, `private.norm()` and `private.set_updated_at()` |
| `002_firms_people.sql` | `firms`, `profiles`, `roles`, `permissions`, `role_permissions`, `memberships`, `member_roles`, `delegates`, `invitations` |
| `003_clients_checklists.sql` | `clients`, `client_contacts`, `product_families`, `document_types`, `product_family_documents` |
| `004_files.sql` | `shipping_files`, `file_containers`, `file_stage_history`, `file_notes`, `file_counters` |
| `005_documents_authorisations.sql` | `documents`, `document_versions`, `authorisations` |
| `006_rules_notifications_audit.sql` | `business_rules`, `notifications`, `audit_log` |
| `007_seed_reference.sql` | Roles, permissions and the matrix from section 7 |
| `008_helpers.sql` | `private.current_firm_id()`, `has_permission()`, `can_see_file()`, `can_sign()` and the rule accessors, with their grants |
| `009_triggers.sql` | `updated_at`, `search_text`, audit, client archive guard, business-rule type check, new-user profile |
| `010_rls_policies.sql` | Every policy |
| `011_views.sql` | `file_list`, `file_deadlines`, `file_checklist`, `team_members`, with grants |
| `012_functions_firm_team.sql` | Functions for context, firms, invitations, members and delegates |
| `013_functions_files.sql` | Functions for files, stages and declarations |
| `014_functions_documents_misc.sql` | Functions for documents, download logging, notifications and search |
| `015_storage.sql` | The `documents` bucket and its policies |
| `090_demo_seed.sql` | Optional demo data for the first firm |
| `098_verify.sql` | Read-only checks the human runs last |

### Helpers and policies

- Helper functions live in `private` and are `security definer`, `stable`, with `set search_path = ''` and every object schema-qualified. `current_firm_id()` returns the firm of the caller's active membership, or null when there is none or it is deactivated. `has_permission(key)`, `can_see_file(file_id)` and `can_sign()` follow section 7. `rule_int(key)`, `rule_bool(key)`, `rule_text(key)` and `rule_date(key)` read the caller's firm rules and fall back to the defaults in section 8.
- Every policy is `to authenticated`, scopes rows with `firm_id = (select private.current_firm_id())`, and wraps each helper call in `(select ...)` so Postgres evaluates it once per statement instead of once per row.
- Write one policy per operation (select, insert, update, delete) instead of `for all`, and name each one like `clients_select`. Update policies also carry a `with check` clause that repeats the scope, so a row cannot be moved to another firm.
- Column privileges implement the guarded columns: grant `update` on `shipping_files` only for the unguarded columns listed in section 8.

### Who can touch which table directly

Everything not listed under direct writes goes through a function (next part).

| Table | Read | Direct writes |
| --- | --- | --- |
| `firms` | Members of the firm | Update by `firm.manage`: name, address, city, phone, email, licence\_reference |
| `profiles` | Yourself and the people in your firm | Update your own `full_name`, `phone` and `locale` |
| `roles`, `permissions`, `role_permissions` | Any signed-in user | None |
| `memberships`, `member_roles` | Members of the firm (`members.read`) | None |
| `delegates` | Members of the firm (`delegates.read`) | None |
| `invitations` | `members.invite` | None |
| `clients`, `client_contacts` | `clients.read` | Insert and update with `clients.write`; archiving also needs `clients.archive`, enforced by a trigger. Contacts can be deleted with `clients.write` |
| `product_families`, `document_types`, `product_family_documents` | Any member | `checklists.manage` |
| `shipping_files` | `can_see_file(id)` | Update of unguarded columns with `files.update` and visibility. No insert and no delete |
| `file_containers` | Visible files | Insert, update and delete with `files.update` and visibility |
| `file_stage_history` | Visible files | None |
| `file_notes` | Visible files | Insert with `files.update`, visibility and `created_by = auth.uid()`. No update and no delete |
| `file_counters` | Nobody | Nobody; only functions use it |
| `documents`, `document_versions` | `documents.read` plus a visible file (or `clients.read` for a client-level document) | None |
| `authorisations` | `authorisations.read` plus a visible file (or `clients.read` when `file_id` is null) | Insert, update and delete with `authorisations.write` and visibility |
| `business_rules` | Any member | Update of `value` with `rules.manage` |
| `notifications` | Your own rows | None |
| `audit_log` | `audit.read` | None |

### Functions the app calls

These 28 functions live in `public`, and their names and arguments are fixed. Unless noted, each is `security definer` with `set search_path = ''`, starts by checking the caller's permission and the file's visibility, and raises the error codes listed after them. Arguments carry a `p_` prefix. `auth.uid()` still identifies the caller inside a definer function, so the audit triggers record the right person. Every function that changes `stage` also writes a `file_stage_history` row, with the caller's note or an automatic one such as "Delivery order received".

Firm and team:

- `get_my_context()` returns jsonb with the keys `user` (id, email), `profile` (full\_name, phone, locale), `firm` (id, name), `membership` (id, status), `roles` (keys), `permissions` (keys), `can_sign` and `delegate` (id, kind, tasks). `firm` and `membership` are null when the user has no active membership.
- `create_firm(p_name, p_phone, p_city)` is for a signed-in user without a membership. It creates the firm, the membership and the `owner` role, then calls `private.seed_firm_defaults(firm_id)`, which inserts the default business rules, product families, document types and family documents (section 15). It returns the firm id and refuses with `already_member`.
- `create_invitation(p_role_keys, p_email, p_expires_in_days)` needs `members.invite`. It builds a token from two random UUIDs with the dashes removed, stores only its SHA-256 hash (the built-in `sha256`, so no extra extension), and returns `{ id, token }` once. It refuses with `no_roles`.
- `revoke_invitation(p_invitation_id)` needs `members.invite`.
- `get_invitation_preview(p_token)` is callable by `anon`. It returns the firm name, the role keys, whether an email is required, the expiry, and a status of `pending`, `expired`, `used`, `revoked` or `invalid`. Nothing else.
- `accept_invitation(p_token)` creates the membership with the invited roles, marks the invitation accepted, and notifies whoever created it. It refuses with `invitation_invalid`, `invitation_email_mismatch` or `already_member`.
- `set_member_roles(p_membership_id, p_role_keys)` needs `members.manage_roles` and notifies the member. It refuses with `no_roles` or `last_owner`.
- `deactivate_member(p_membership_id)` and `reactivate_member(p_membership_id)` need `members.deactivate`. Deactivating can refuse with `last_owner`. Files assigned to the person stay assigned until someone reassigns them.
- `upsert_delegate(p_membership_id, p_kind, p_tasks, p_customs_reference, p_declared_on, p_notes, p_customs_notified_on, p_delegate_id)` needs `delegates.manage`.
- `cancel_delegate(p_delegate_id, p_cancelled_on)` needs `delegates.manage` and sets `cancelled_on`, by default to today.

Files, stages and declarations:

- `create_file(p_client_id, p_product_family_id, p_goods_description, p_assigned_to, p_stage, p_client_reference)` needs `files.create` and returns `{ id, number }`. The assignee defaults to the caller and must be an active member (`assignee_not_member`).
- `change_stage(p_file_id, p_to_stage, p_note)` needs `files.change_stage`. It refuses with `file_not_open`, `stage_backwards_needs_note` (a note is mandatory when moving back) and `declaration_not_lodged` (moving to `inspection` or later needs a lodged declaration).
- `assign_files(p_file_ids, p_assignee)` needs `files.assign`, takes at most 50 files, and notifies the assignee once per file (not when assigning to oneself).
- `record_delivery_order(p_file_id, p_number, p_received_on)` needs `files.update`. If the stage is before `declaration`, it moves the file to `declaration`.
- `start_declaration(p_file_id)` needs `declarations.prepare`, and `can_sign()` as well while `undeclared_may_prepare` is off. It moves `not_started` or `ready_to_lodge` to `in_preparation`.
- `mark_ready_to_lodge(p_file_id, p_confirm_incomplete, p_reason)` has the same permission rule. It refuses with `checklist_incomplete` when a required document is missing, pending or rejected, unless `p_confirm_incomplete` is true. Confirming requires `p_reason` (`reason_required`), which is saved as a file note.
- `mark_declaration_lodged(p_file_id, p_declaration_no, p_lodged_on)` needs `declarations.sign` and `private.can_sign()` (`cannot_sign`). The status must be `ready_to_lodge` (`declaration_not_ready`). While `bad_required_before_declaration` is on and the lodging date is on or after `bad_required_from`, the delivery order must be recorded (`bad_required`). It sets the status, number, date and person, and moves the stage to at least `declaration`.
- `record_channel_result(p_file_id, p_channel, p_inspection_on)` needs `files.change_stage` and a lodged declaration. Green moves the file to `duties`; orange and red move it to `inspection`.
- `close_file(p_file_id)` needs `files.close` and works only from `delivery_invoicing` (`file_not_closable`).
- `cancel_file(p_file_id, p_reason)` needs `files.cancel`, and the reason is required.

Documents and the rest:

- `register_document_version(p_client_id, p_file_id, p_document_type_id, p_title, p_storage_path, p_original_name, p_mime_type, p_size_bytes, p_document_id)` needs `documents.upload` and visibility (`clients.write` for a client-level document). The path must start with the caller's firm id (`invalid_storage_path`). It creates the document, or adds a version to `p_document_id`, with status `pending`, and sets it as current. It returns `{ document_id, version_id, version_no }`.
- `verify_document(p_version_id)` needs `documents.verify` and works only on the current version (`not_current_version`).
- `reject_document(p_version_id, p_reason)` needs `documents.verify`, requires a reason, and notifies the uploader.
- `delete_document(p_document_id)` needs `documents.delete` and soft-deletes.
- `log_access(p_entity_type, p_entity_id)` writes a document download to the audit log. The download route calls it after the user's own query has shown that the version is visible.
- `mark_notifications_read(p_ids)` marks the caller's notifications as read, all of them when `p_ids` is null.
- `search_global(p_q)` is `security invoker`, so row-level security limits the results. It returns `{ files: [{ id, number, client_name, goods_description }], clients: [{ id, name, nif }] }`, at most eight of each, matching `search_text` against `private.norm(p_q)`.

### Error codes

Raise domain errors with `raise exception using errcode = 'P0001', message = '<code>'`, permission failures with `errcode = '42501'` and message `forbidden`, and missing rows with `errcode = 'P0002'` and message `not_found`. The codes are: `forbidden`, `not_found`, `no_roles`, `last_owner`, `already_member`, `invitation_invalid`, `invitation_email_mismatch`, `assignee_not_member`, `file_not_open`, `stage_backwards_needs_note`, `declaration_not_lodged`, `declaration_not_ready`, `checklist_incomplete`, `reason_required`, `bad_required`, `cannot_sign`, `file_not_closable`, `invalid_storage_path` and `not_current_version`. `lib/errors.ts` maps each code to a translation key (`errors.rpc.<code>`) and falls back to a generic message for anything else. Add a code only when a screen needs to react to it.

### Storage

- `015_storage.sql` creates the private bucket `documents` (`insert into storage.buckets ... on conflict do nothing`): not public, a 20 MB limit, and the allowed types PDF, JPEG, PNG, DOCX and XLSX.
- Paths are `{firm_id}/{upload_uuid}/{safe_file_name}`. The browser uploads straight to the bucket with the user's session, then calls `register_document_version`.
- Policies on `storage.objects` for this bucket: insert when the first folder equals the caller's firm id and the caller holds `documents.upload`; select only when a visible `document_versions` row has that `storage_path`, so file-level visibility also protects the object. There are no update or delete policies.
- The download route reads the version through the user's own client, creates a 60-second signed URL that carries the original file name, calls `log_access`, and redirects to it.

### Seed, verify and local checks

- `007_seed_reference.sql` holds exactly the six roles (sorted owner, chef\_declarant, declarant, documentation\_clerk, port\_agent, accountant), the 28 permissions and the matrix from section 7.
- `090_demo_seed.sql` is optional and uses fake data only. It is a `do` block that attaches to the oldest firm (the human creates one through the app first) and stops with a clear message when there is none. It inserts about six clients with contacts, twelve files spread across all nine stages and the three channels, containers, a few authorisations (one expiring soon, one expired) and notes, with files spread over the existing members. Use clearly fictional names. It inserts directly, so `created_by` may be null.
- `098_verify.sql` holds read-only queries, each with a comment saying what it must return: tables in `public` without row-level security (none), tables with security enabled but no policy (only `file_counters`), tables that `authenticated` cannot read, the counts of roles, permissions and role-permission rows, functions in `public` that `anon` can execute (only `get_invitation_preview`), and whether the bucket exists.
- There are no cron jobs, Edge Functions or database webhooks in version 1. Deadlines come from views.
- Local check (recommended): if you can run PostgreSQL locally, for example with `@electric-sql/pglite` as a dev dependency, write `scripts/check-sql.mjs` and a stub `queries/dev/supabase_stub.sql` that creates the roles `anon`, `authenticated` and `service_role`, a minimal `auth` schema (a `users` table and an `uid()` function that reads a setting) and a minimal `storage` schema (`buckets`, `objects`, `foldername()`). The script loads the stub, then runs every numbered file twice, which shows that the files run from scratch and are idempotent. Expose it as `pnpm check:sql`. If PGlite cannot load an extension after a few attempts, skip the check, say so in `docs/DECISIONS.md`, and re-read your SQL line by line instead.

## 10. Features by module

Each module lists its screens, fields, actions and rules, and ends with a "Done when" check that the milestones in section 13 use. Names in code font are routes, columns or functions from the earlier sections. Text shown to users comes from the glossary and the message files, in French and Arabic.

### 10.1 Accounts and onboarding

- **Login** (`/login`): email and password, with links to register and to password reset. A wrong login says "Email or password is incorrect" and never says which one. Success goes to `next` or to `/dashboard`.
- **Register** (`/register`): full name, email and password (at least 8 characters, with a show and hide toggle). If Supabase returns a session, go to `/onboarding`; if email confirmation is on, show a "Check your email" screen.
- **Password reset**: request a link by email, then set a new password on `/reset-password` after the link passes through `/auth/confirm`.
- **Onboarding** (`/onboarding`): two cards. "Create your firm" (name required, phone, city) calls `create_firm` and lands on the dashboard. "Join with an invitation link" accepts a full link or just the code and goes to `/invite/[token]`. A deactivated member sees only an explanation and Sign out.
- **Invitation page** (`/invite/[token]`): calls `get_invitation_preview`. For an invalid, expired, used or revoked invitation, explain it and offer no action. Otherwise show the firm name and the roles on offer. Signed-out visitors get Sign in and Create an account buttons that return to this page afterwards. Signed-in users get a Join button that calls `accept_invitation`; an email mismatch shows "This invitation is for another email address".
- **Profile** (`/settings/profile`): full name, phone, language (applies at once) and password change.
- **Done when:** a new person can register, create a firm and reach the dashboard in under two minutes; a second person can join from an invitation link and receives exactly the invited roles; every screen works in French and in Arabic.

### 10.2 Team and signing authority

- **Members tab** (`/team`): the default tab. The three tabs are stored as `?tab=` with the values `members`, `invitations` and `signing`. Columns for the person (avatar and name), email, roles (badges), status, signing (a teal "Declared delegate" badge when the person can sign) and a row menu (Open, Edit roles, Deactivate or Reactivate). Filters: search, role, status.
- **Member page** (`/team/[memberId]`): a header with name, email and status; a Roles card with the six roles as checkboxes and a one-line description each (editable with `members.manage_roles`, read-only otherwise, at least one stays checked, saved through `set_member_roles`); a Signing authority card; an Assigned files card (open files assigned to this person, the first ten, and a link to Files filtered by that assignee); and Deactivate or Reactivate with a confirmation dialog (`deactivate_member` and `reactivate_member`; a `last_owner` refusal reads "A firm needs at least one active owner").
- **Invitations tab** (needs `members.invite`): a table with status (pending, expired, used, revoked), roles, optional email and expiry. The Invite dialog takes one or more roles, an optional email and an expiry of 1, 7 or 30 days (default 7). After `create_invitation`, show the link `{origin}/invite/{token}` once, with a Copy button and a Send by WhatsApp button that opens `https://wa.me/?text=` with a short translated message and the link. Say that the link is shown only once. A pending invitation has a Revoke action (`ConfirmDialog`, `revoke_invitation`). The app sends no email.
- **Signing authority tab:** the delegate register as a table (person, kind, tasks, customs reference, declared on, status, customs notified). A banner lists cancellations that customs has not yet been told about, with the days left from `delegate_notice_days`: `warning` inside the warning window and `destructive` once late. People with `delegates.manage` can add a record (dialog: member, kind, tasks, customs reference, declared on, notes) with `upsert_delegate`, edit it the same way, cancel it with `cancel_delegate` (confirmation with a date), and record the date customs was notified (`upsert_delegate` with `p_customs_notified_on`).
- **Done when:** an owner invites two people with different roles and both join; changing a role changes that person's navigation on their next request; the last owner cannot be demoted or deactivated; a deactivated person is locked out; and a delegate record with the task `sign_declarations` makes `can_sign` true in that person's context (the lodging check itself is tested in M6).

### 10.3 Clients

- **List** (`/clients`): columns for name, NIF, city, primary contact (name and phone) and open files; search over name, NIF, trade register number and phone; a Show archived switch; sorted by name. New client needs `clients.write`.
- **Form** (create and edit): Identity (name required, legal form as a select of SARL, EURL, SPA, SNC, sole proprietorship and other, trade register number, NIF, NIS, tax article), Address (address, city, wilaya), Contact (phone, email), Bank (bank name) and Notes. NIF and NIS accept digits only. A duplicate NIF shows "A client with this NIF already exists" with a link to it. Saving uses the same `updated_at` conflict check as files (section 10.4).
- **Client page** (`/clients/[clientId]`): a header with the name, the NIF and an Archived badge, and an Archive or Restore action (needs `clients.archive`, with confirmation). Tabs: Overview (identity, contacts summary, open and closed file counts); Contacts (a list with an add, edit and delete dialog and a primary flag); Documents (the document types with scope `client`, each showing its latest status with the same upload, verify and download controls as on a file); Files (this client's files, with New file prefilled with the client).
- **Done when:** a client can be created with two contacts, edited, archived and restored; a duplicate NIF is refused; and an archived client leaves the default list and comes back with Show archived. Three checks wait for later milestones: in M3, the client page's Files tab lists the client's files, a file can be created from it, and an archived client is missing from `ClientCombobox` while its files stay visible; in M4, the Documents tab takes the trade register upload.

### 10.4 Files

**Files list** (`/files`, reading `file_list`)

- Quick views as tabs, stored as `view=` in the URL: Open (default, `open`), Mine (`mine`), Needs attention (`attention`) and Closed (`closed`). Needs attention means a deadline that is overdue or soon, or a missing or rejected required document on a file that has reached the declaration stage, so a new file does not appear there only because its checklist is still empty. Until the documents arrive in M4, only the deadline part applies.
- Columns: number (in `mono`, the row link), client, goods description (truncated), stage (badge, with the channel dot underneath when set), next deadline (`DeadlineChip`, built from `next_deadline_on`, `next_deadline_kind` and `next_deadline_severity`), missing documents (`missing_count`, a count of required documents that are missing or rejected; the column arrives with the documents in M4), assigned to (avatar and name) and updated.
- Filters: search `q`, stage, status, assignee (me, unassigned, or a person), client, declaration status, channel (green, orange, red, or not recorded) and deadline (overdue, soon, none). The URL parameters are `q`, `view`, `stage`, `status`, `assignee` (`me`, `none` or a member id), `client`, `declaration`, `channel` (`green`, `orange`, `red` or `none`), `deadline` (`overdue`, `soon` or `none`), `sort`, `dir` (`asc` or `desc`), `page` and `size`, and section 11 links to them.
- Bulk: select rows, then Assign to (needs `files.assign`). New file needs `files.create`. Export for Excel is described in section 10.9.

**New file** (`/files/new`)

- Five required fields: client (`ClientCombobox`, which can create a client inline), product family, goods description, assigned to (default: the current user; shown only to people who hold `files.assign`) and initial stage (default `pre_domiciliation`). One optional field: client reference.
- It calls `create_file`, opens the new file and shows a toast. When the assignee is someone else, the assignee is notified (section 10.9). Everything else is filled in on the file page.

**File page** (`/files/[fileId]`)

- The header shows the number in `mono` as the `h1`, the status badge, the client as a link and the goods description, with the stage rail below it. The actions menu holds Edit details (`files.update`), Change stage (`files.change_stage`), Reassign (`files.assign`), Print summary, Close (`files.close`) and Cancel (`files.cancel`).
- The side column (from 1280px up, otherwise below the header) holds the Next step card, a Summary (client, assignee, creator and date, status) and Deadlines (this file's rows from `file_deadlines` as `DeadlineChip`s with the rule names).
- Tabs: Overview, Documents, Authorisations, Declaration and Timeline, stored as `?tab=` with the values `overview`, `documents`, `authorisations`, `declaration` and `timeline`.
- **Overview:** cards for Shipment, Bank and invoice, Delivery order, Customs and release, Containers and Notes. Containers can be added, edited and deleted in place with `files.update`. Notes are an append-only thread with a composer (needs `files.update`). In Customs and release, and for the arrival date, every empty date has a Set today shortcut. The Delivery order card shows its number and date, or a Record delivery order button that opens a dialog calling `record_delivery_order`.
- **Edit** (`/files/[fileId]/edit`): the unguarded fields in sections that mirror the Overview cards. Saving sends the `updated_at` the form loaded with it. If the row changed in the meantime, show "Someone else changed this file. Reload to see their changes" instead of overwriting. This is an app-level `conflict` result, not a database error.
- **Change stage dialog:** the target stage and a note, required when moving backwards. Show a refusal from `change_stage` in plain words.
- **Timeline:** one feed, newest first, built from the file's creation, `file_stage_history`, `file_notes`, document versions (uploaded, verified, rejected), the lodging of the declaration and the channel result. It does not read the audit log, because not every role may.

**Next step card.** A pure function `nextStep(file, checklist, context)` in `lib/domain/next-step.ts` returns the first applicable step below, and has one unit test per rule. A closed or cancelled file has no next step.

1. Stage `pre_domiciliation` or `shipment`: Move to the next stage.
2. A required document is missing or rejected, and the declaration is not lodged: Upload missing documents (opens the Documents tab).
3. A required document is pending, and the declaration is not lodged: Verify documents.
4. Stage `arrival` with no `arrived_on`: Record the arrival date.
5. No delivery order recorded: Record the delivery order.
6. Declaration `not_started`: Start the declaration. `in_preparation`: Mark ready to lodge. `ready_to_lodge`: Mark as lodged for someone who can sign, otherwise "Waiting for a delegate to lodge".
7. Declaration lodged and no channel: Record the customs channel.
8. Stage `inspection`: Move to duties and taxes once the checks are done.
9. Stage `duties`: Record that duties are settled, then Move to release and removal.
10. Stage `release`: Record the release date, then the removal date, then Move to delivery and invoicing.
11. Stage `delivery_invoicing`: Record the delivery date, then Close the file.

**Done when:** a file can be created in under a minute with five fields; the file page shows the stage rail, containers, notes and deadlines; stage changes follow the rules in section 9 and show plain-language refusals; the next step card follows the list above; and two people editing the same file get the conflict message instead of overwriting each other.

### 10.5 Documents

One `DocumentList` component serves the Documents tab of a file and of a client. A document is one thing that a person uploads (a bill of lading, a mandate). It keeps every version that was uploaded, and the newest one is the current version.

- **Checklist rows.** On a file, one row per row of `file_checklist`, in the order of the document types' `sort`. Each row shows the type name (with a "Client document" tag for client-level types), the status badge, the current version (file name, size, version number, who uploaded it and when) and the actions. On a client page, the same rows appear for every active client-level type.
- **Other documents.** Documents that are not on the checklist sit below it with the same actions, followed by an **Add a document** button (type, optional title, one or more files; the title defaults to the file name without its extension).
- **Row actions.** Missing: Upload. To verify: Open, Verify, Reject, Upload a new version. Verified: Open and Upload a new version (the dialog says the new version must be verified again). Rejected: the reason shows under the row in a `destructive` alert line, with Open and Upload a new version. The row menu holds Versions (a popover listing every version with its number, date, uploader, status and a download link) and Delete.
- **Permissions.** Upload needs `documents.upload`, and also `clients.write` for client-level rows. Verify and Reject need `documents.verify`. Delete needs `documents.delete` and a confirmation that calls `delete_document` ("The document and all its versions disappear from the file. The audit log keeps a record"). Open needs `documents.read`. Hide what the user cannot do.
- **Closed files.** A file that is closed or cancelled accepts no uploads, verifications or deletions (section 10.8). Client-level documents are not affected.

**Upload flow.** Run these steps for each file:

1. `FileDropzone` checks the type (PDF, JPG, PNG, DOCX, XLSX) and the size (20 MB) before anything is sent, and reports a problem next to the file name. Dropping on a checklist row accepts a single file. The Add a document dialog accepts several.
2. The browser makes an upload id with `crypto.randomUUID()`, builds the path `{firm_id}/{upload_id}/{safe_file_name}` and uploads to the `documents` bucket with the user's session. The safe name keeps letters, digits, dots, dashes and underscores, replaces everything else with `_`, and is at most 100 characters including its extension. The original name is stored separately in `original_name`.
3. A Server Action calls `register_document_version`, with the row's `document_id` when it adds a version, or with the type and title when it creates a document. On success it refreshes the page and shows a toast that names the result ("Bill of lading uploaded, version 2").
4. Each file passes through waiting, uploading, saving, done or failed (with Retry). The standard upload call reports no byte progress, so show an indeterminate bar, not a percentage.
5. If step 3 fails, the uploaded object stays in the bucket with no record, because the browser may not delete objects. Tell the user to try again. Do not build a cleanup job (section 14).

**Verification.** Verify calls `verify_document` and updates the badge in place. Reject opens a dialog with a required reason (at least five characters) and calls `reject_document`, which notifies the uploader. Only the current version can be verified or rejected, and a new upload becomes the current version with the status `pending`.

**Opening a document.** Open links to `/documents/[versionId]/download` in a new tab with `rel="noopener"`. PDFs and images show in the browser, and other types download under their original name.

**Documents queue** (`/documents`, needs `documents.read`). The tabs are stored as `?tab=` with the values `to_verify`, `rejected` and `missing`, and each tab label carries its count.

| Tab | Rows | Columns | Row actions | Sorted by |
| --- | --- | --- | --- | --- |
| To verify | Current versions with the status `pending` | File number (the client's name for a client-level document), client, document type, version, uploaded by, uploaded (relative, with the absolute date in the tooltip) | Open, Verify, Reject | Oldest upload first |
| Rejected | Current versions with the status `rejected` | File or client, document type, reason, rejected by and on | Open, Upload a new version | Oldest rejection first |
| Missing | `file_checklist` rows with the status `missing` on open files | File number, client, document type, the file's next deadline (`DeadlineChip`), assigned to | Upload | Next deadline first, files without one last |

Every tab has the filters search `q`, client, document type and assigned to. Read the first two tabs from `documents` with the current version embedded. Add a `security_invoker` view only if PostgREST cannot express the query, and note it in `docs/DECISIONS.md`.

**Extra view columns.** The Documents screens need more than section 8 lists, so add these at the end of `file_checklist` in `011_views.sql`: `file_number`, `file_status`, `client_id`, `client_name`, `assigned_to`, `document_type_name`, `document_type_scope` and `next_deadline_on`. In `file_list`, name the count of missing required documents `missing_count`, and count the checklist rows whose status is `missing` or `rejected`, because both need a new upload.

**Done when:** a document can be uploaded, opened, replaced by a new version, verified and rejected on a file and on a client; a rejection writes a `document_rejected` notification for the uploader (the bell shows it from M7); a port agent can upload to an assigned file but cannot verify; an accountant cannot see documents at all; and each queue tab lists the right rows.

### 10.6 Product families and checklists

`/settings/checklists` needs `checklists.manage` to open. Every member can read the same data through the pickers and checklists. It has two tabs, Product families and Document types.

- **Families tab.** A list at the inline start (name, "N required" and an Archived badge) with a New family button (dialog: name, optional description), and the selected family's editor beside it (stacked on phones). The editor holds the name and description, saved with a Save button, and a table of every active document type grouped by scope (File documents, Client documents). Each type has a three-state control: Not used (no row), Optional (`required` false) and Required (`required` true), applied as soon as it is clicked. A note says "Changes apply to every open file of this family straight away." Archive and Restore use `ConfirmDialog`. An archived family disappears from the new-file picker and keeps its files.
- **Document types tab.** A table with name, scope (File or Client), position and status. New type is a dialog with a name and a scope, and the scope is fixed after creation. Move up and Move down buttons change `sort`, so it works from the keyboard without drag and drop. Archive and Restore: an archived type vanishes from pickers and checklists, and stays on the documents that already use it.
- **No hard delete** of families or types. They are archived.
- **How a checklist is computed.** `file_checklist` has a row for each required type of the file's family. A file-level type is satisfied by the latest non-deleted document of that type on the file. A client-level type (the trade register copy, the mandate) is satisfied by the latest non-deleted document of that type on the file's client, so it is uploaded once per client and counts for all of that client's files. The status is `missing` when no document exists, and otherwise the status of its current version. Archived types are left out.
- **Unique names.** Make `(firm_id, name)` unique on `product_families` and on `document_types`, so that seeding can run twice without duplicating rows.

**Done when:** an owner can create a family, choose its required documents, change the order of the types and archive a family; and a user without `checklists.manage` can read the data but not change it. Two effects are checked later: in M3, an archived family is missing from the new-file picker while its files stay open; in M4, a change to a family shows on its open files at once and a client-level document uploaded for a client satisfies the checklist of that client's other files.

### 10.7 Authorisations

An authorisation is a ministry authorisation or certificate that a client's goods need (see the glossary). Customs now takes these through the single window, so the app records where each one stands and when it expires. It submits nothing.

- **Tracker** (`/authorisations`, needs `authorisations.read`). The tabs are stored as `?tab=` with the values `todo` (status `to_request` or `requested`), `expiring` (status `obtained` and expiring soon or expired) and `all`. Columns: kind, client, file (the number as a link, or a dash), issuing body, reference, status badge (plus Expiring soon or Expired, derived from `expires_on` and `authorisation_warning_days`), requested on, expires on (a `DeadlineChip` for obtained ones) and the single window (the date entered, or "Not entered"). Filters: search `q` (kind, reference, client), status and client. Sorting: To do by `requested_on` with the oldest first and rows without a date first, Expiring by `expires_on`, All by last update.
- **Create and edit** in a `Sheet` that opens from the inline-end edge, 480px wide, with `?authorisation=<id>` or `?authorisation=new` in the URL, so it can be linked and the back button closes it. Fields: client (required, prefilled from a file), file (optional, listing that client's open files), kind (required, a combobox with suggestions that also accepts free text), issuing body, reference, status (default `to_request`), requested on, obtained on, expires on, entered in the single window on, notes and a scan.
- **Fields by status.** `to_request`: no dates. `requested`: requested on, defaulting to today. `obtained`: obtained on (required, defaulting to today) and expires on (optional). `refused`: notes. The single-window date is available in every status. An obtained date before the requested date, or an expiry date before the obtained date, is a field error.
- **Kind suggestions** live in `lib/domain/authorisation-kinds.ts` with labels in both languages. They are a starting list to confirm with brokers: import licence, quality and conformity certificate, phytosanitary certificate, veterinary certificate, health authorisation and other.
- **Row menu.** Mark requested and Mark entered in the single window save at once with today's date and show a toast. Mark obtained and Mark refused open the sheet with the status set, because they need more information. Also Edit, Open file and Delete (`ConfirmDialog`; a hard delete that the audit log records).
- **Scan.** The sheet uses `FileDropzone` with the document type "Authorisation or certificate". After `register_document_version` returns, the action sets `authorisations.document_id` with a plain update.
- **On a file.** The Authorisations tab lists that file's authorisations, with an Add authorisation button prefilled with the file and its client. The expiry of an obtained authorisation also shows among the file's deadlines (section 10.9).
- **Permissions.** Reading needs `authorisations.read` and a visible file, or `clients.read` when no file is linked. Writing needs `authorisations.write` and the same visibility.

**Done when:** an authorisation can be created for a client with and without a file, moved through its statuses with the right date fields, shown as expiring soon and as expired, found by search and given a scan; and the port agent can read the tracker but not edit it.

### 10.8 Stages, declaration and customs channel

**Stage transitions.** The screens mirror these rules and the database enforces them (section 9).

| Move | Rule | Made by |
| --- | --- | --- |
| Forward to a later stage | The file is open. Reaching `inspection` or later needs a lodged declaration, so the dialog disables those targets with the hint "Lodge the declaration first". When stages are skipped, an `info` alert names them. | `change_stage` (`files.change_stage`) |
| Back to an earlier stage | A note is required, and it shows in the timeline. | `change_stage` |
| To `declaration` | Happens by itself when the delivery order is recorded or the declaration is lodged, if the file is at an earlier stage. | `record_delivery_order`, `mark_declaration_lodged` |
| To `duties` or `inspection` | Happens by itself when the customs channel is recorded. Green goes to `duties`, orange and red go to `inspection`. | `record_channel_result` |
| Closing | Only from `delivery_invoicing`. The stage stays and the status becomes `closed`. | `close_file` |

Automatic moves only go forward: a file that is already past the target keeps its stage. Every change of stage adds a row to `file_stage_history`.

**Delivery order.** The Delivery order card on the Overview shows the number and the date. Record delivery order opens a dialog (number required, received on required and defaulting to today) that calls `record_delivery_order`. Recording again replaces the values, and the audit log keeps the old ones.

**Declaration tab.**

- **Status header.** The `StatusBadge` and four steps (Not started, In preparation, Ready to lodge, Lodged). Once lodged, it shows the number, the date and the person.
- **Before lodging card.** Three rows, each with a check or cross icon, a short sentence and a link. (1) Delivery order recorded: shown while the rule `bad_required_before_declaration` is on, with "Required for declarations lodged from 21/09/2026" built from `bad_required_from`. (2) Required documents: "5 of 7 verified", linking to the Documents tab. This one only warns. (3) Signing: "You are a declared delegate and can mark this declaration as lodged", or "You are not a declared delegate. Someone who is must mark it as lodged", from `can_sign` in the context.
- **Details.** Declaration number, lodged on and lodged by (read-only, filled by `mark_declaration_lodged`), and Notes (`declaration_notes`, a textarea saved with a Save button for users who hold `files.update`).
- **Actions, one primary button per state.** Not started: Start the declaration (`start_declaration`). In preparation: Mark ready to lodge. Ready to lodge: Mark as lodged, with Back to preparation (`start_declaration`) as a secondary button. Lodged: none. While `undeclared_may_prepare` is off, Start and Mark ready to lodge are disabled for people who cannot sign, with the tooltip "Only declared delegates can prepare declarations".

**Mark ready to lodge.** Call `mark_ready_to_lodge` with `p_confirm_incomplete` false. When the checklist is complete, nothing else happens. If it refuses with `checklist_incomplete`, open a 720px `ConfirmDialog` titled "Some required documents are not verified". It lists every missing, pending or rejected item with its status badge, asks "Why do you want to continue?" in a required textarea (at least 10 characters), and has the button "Mark ready to lodge anyway". Resubmit with `p_confirm_incomplete` true and the reason, which becomes a file note and shows in the timeline.

**Mark as lodged.** Show the button to everyone who holds `declarations.prepare` or `declarations.sign`, and enable it only when `can_sign` is true. Otherwise it is disabled with the tooltip "Only declared delegates can sign". It opens a dialog with the declaration number (required, 3 to 30 characters after trimming, the number registered in ALCES) and the lodging date (required, defaulting to today, never in the future), and calls `mark_declaration_lodged`.

- While the delivery order is missing and the rule applies, show a `warning` alert on the tab ("Record the delivery order before lodging. A customs note of 21 September 2026 requires it") with a Record delivery order button, and an inline error under the date field in the dialog. The database stays the guard: it answers `bad_required`.
- `cannot_sign` shows the no-permission message. `declaration_not_ready` refreshes the page and says that the status changed.
- On success, show the toast "Declaration lodged. Record the customs channel when customs answers."
- A lodged declaration is final in version 1. If the number was mistyped, add a note to the file. A correction flow is out of scope (section 14).

**Customs channel.** The card appears once the declaration is lodged. Until the channel is known it says so and offers Record the customs channel (needs `files.change_stage`). The dialog has three radio cards, each with its dot and a line of text so that colour is never alone: Green (no check), Orange (documents check) and Red (documents and goods check). An optional Inspection date appears for orange and red. It calls `record_channel_result`. Afterwards the card shows the channel badge, the date it was recorded and the inspection date. A Change the channel button reopens the dialog, because customs sometimes escalates a file after a first check.

**After the channel.** Inspection, duties, release, removal and delivery are recorded as dates in the Customs and release card of the Overview, each with Set today. The user moves the stage with Change stage when ready, and the Next step card suggests it. The app never calculates duties: "Duties settled on" is only a date.

**Close, cancel and reassign.**

- **Close** (`files.close`) is enabled only at `delivery_invoicing`. Elsewhere it is disabled with the tooltip "Move the file to Delivery and invoicing first". Its `ConfirmDialog` says that a closed file can no longer be edited and that this version cannot reopen it.
- **Cancel** (`files.cancel`) uses a `ConfirmDialog` with a required reason, and its button reads "Cancel the file".
- **Reassign** (`files.assign`) opens a dialog with a select of active members, each with their count of open files, and calls `assign_files` with one id.

**Read-only files.** A closed or cancelled file shows an `info` banner ("This file was closed on 12/12/2026" or "This file was cancelled: \<reason>") and hides every edit action. The database agrees. Every function that changes a file or its documents refuses a file whose status is not `open` with `file_not_open`, including `close_file` and `cancel_file`. The policies for plain writes require `status = 'open'` on `shipping_files`, on `file_containers`, on `file_notes` and on `authorisations` linked to the file. Client-level documents and authorisations without a file are not affected.

**Done when:** the three declaration states and their buttons behave as described; marking a declaration as lodged is refused without a delivery order (while the rule is on), without a delegate record, and when the declaration is not ready; an incomplete checklist asks for a reason that lands in the timeline; the channel result moves the stage as the table says; and a closed file is read-only in the database as well as on screen.

### 10.9 Deadlines, notifications, search, export and printing

**Deadlines.** The view `file_deadlines` is the only source of deadlines on files. The browser never computes one: it formats what SQL returns. The one exception is an authorisation, which does not have to belong to a file: the Authorisations tracker and the dashboard work out Expiring soon and Expired on the server from `expires_on`, today in Algiers and `authorisation_warning_days`, with one helper in `lib/deadlines` that the same tests cover.

| Kind | Label | Counts from | Until |
| --- | --- | --- | --- |
| `declaration_due` | Declaration due | `arrived_on` plus `declaration_window_days` | The declaration is lodged |
| `storage_ends` | Temporary storage ends | `arrived_on` plus `temporary_storage_days` | Release |
| `removal_due` | Goods removal due | `released_on` plus `removal_after_release_days` | Removal |
| `authorisation_expires` | Authorisation expires | `expires_on` of an obtained authorisation linked to the file | It expires |

`DeadlineChip` shows them with relative text and a tooltip such as "Declaration due on 12/12/2026, 21 days after arrival". They appear in the Files list (the nearest one), in the side column of a file (all of them), on the dashboard, in the bell summary and in the Missing tab of the documents queue. Put the labels and tooltip logic in `lib/deadlines`, with unit tests for month ends, leap years and the midnight edge in Algiers (23:30 UTC is already the next day there).

**Notifications.** The bell and `/notifications` read the user's own rows. The page has All and Unread tabs, 25 rows per page and a Mark all as read button (`mark_notifications_read` with null). Opening one marks it read and goes to its target. Message keys are `notifications.<type>`, with ICU parameters taken from `payload`. The payload keys are fixed so that the SQL and the screens agree.

| Type | Written by | `file_id` | `payload` keys | English text | Opens |
| --- | --- | --- | --- | --- | --- |
| `file_assigned` | `assign_files`, and `create_file` when the assignee is someone else | The file | `number`, `assigned_by_name` | "{assigned\_by\_name} assigned you file {number}" | The file |
| `document_rejected` | `reject_document` | The file, or null for a client document | `scope`, then `number` for a file or `client_id` and `client_name` for a client, plus `document_type_name` and `reason` | "{document\_type\_name} was rejected on file {number}: {reason}", or "...for {client\_name}: {reason}" (ICU `select` on `scope`) | The Documents tab of the file or the client |
| `invitation_accepted` | `accept_invitation` | Null | `member_name`, `membership_id` | "{member\_name} joined the firm" | `/team/{membership_id}` |
| `roles_changed` | `set_member_roles` | Null | `role_keys` | "Your roles are now: {roles}", with the role labels joined by `Intl.ListFormat` | `/dashboard` |

There is no email, no push and no realtime. The bell refreshes on navigation and when the window regains focus (`visibilitychange` calls `router.refresh()`).

**Search.** Section 6 defines the data. The palette also lists the last five records the user opened under Recent, kept in `localStorage` under a per-user key with every access wrapped in try/catch, and shows quick actions only for permissions the user holds (New file needs `files.create`, New client needs `clients.write`).

**Export for Excel.** The Files list has an Export button for users who hold `files.read_all`. It exports every row that matches the current filters, up to 5,000, with a notice when it was cut short. The file is a CSV that Excel opens correctly: UTF-8 with a byte-order mark, `;` as the separator, CRLF line ends, dates as `dd/MM/yyyy`, amounts with a comma decimal and no thousands separator, and a header row in the user's language. A cell that starts with `=`, `+`, `-` or `@` gets a leading single quote, so that nobody's data runs as a formula. A Server Action builds the text with the user's session, so row-level security still applies, and the browser saves it as `files-YYYY-MM-DD.csv`. Columns: number, client, goods description, product family, stage, status, assigned to, bill of lading, arrived on, delivery order number and date, declaration status and number, channel, next deadline (kind and date), missing documents, created on and updated on. Put the builder in `lib/format/csv.ts` with unit tests for quotes, semicolons, line breaks and the formula guard.

**Printing.** Print summary in a file's actions menu calls `window.print()`. A print stylesheet hides the shell, adds a header with the firm name, the file number and today's date, and prints the Overview cards, the containers, the deadlines and the declaration block in black on white. A4 with 15 mm margins, and `break-inside: avoid` on cards.

**Done when:** a deadline shows the same date in the list, on the file and on the dashboard; each notification type appears with correct text in both languages and opens its target; the export opens in Excel with Arabic and accents intact; and the print preview fits on one or two A4 pages.

### 10.10 Settings: firm and rules

`/settings` redirects to `/settings/profile` (section 10.1). The secondary navigation lists only the pages the user may open.

- **Firm** (`/settings/firm`, needs `firm.manage`). Name (required), address, city, phone, email and licence reference (hint: "The customs approval reference of the licence holder"). Saving is a plain update with the same `updated_at` conflict check as files.
- **Rules** (`/settings/rules`, needs `rules.manage`). A `warning` alert at the top says "These time limits come from sources written before ALCES. Check them against the current texts before you rely on them." Below it, three groups. Each field has a label, a one-line hint, the control, a Reset to default link that shows only when the value differs, and "Changed by \<name> on dd/MM/yyyy" from `updated_by` and `updated_at`. One Save button covers the form.

| Group | Keys and controls |
| --- | --- |
| Deadlines | `declaration_window_days`, `temporary_storage_days` and `removal_after_release_days` (whole numbers from 1 to 365), `deadline_warning_days` (0 to 30) and `authorisation_warning_days` (0 to 90), as number inputs with a "days" suffix |
| Delivery order and signing | `bad_required_before_declaration` (switch), `bad_required_from` (`DateField`), `undeclared_may_prepare` (switch) and `delegate_notice_days` (1 to 60) |
| Numbering | `file_number_prefix` (2 to 5 capital letters A to Z). It affects new files only |

- Turning off `bad_required_before_declaration` opens a `ConfirmDialog`: "You are turning off a rule that customs enforces. Declarations can then be lodged without a delivery order. Continue?"
- The trigger that checks the type of each rule also enforces these ranges. Read the rules through `getRules()`, cached per request, with the defaults of section 8 as the fallback.
- Appearance and language live in the user menu of the top bar (section 5), not here.

**Done when:** an owner can change every rule and reset it to its default, out-of-range values are refused, and every change is written to `audit_log` with the old and the new value (the Audit page of 10.11 shows it from M7). The effects are checked later: from M3, a changed time limit moves the deadline chips straight away and a new prefix affects only new files; from M6, the lodging check follows the delivery-order switch and its date.

### 10.11 Audit log

`/audit` needs `audit.read`. It is a table of `audit_log` rows, newest first, 25 per page like every list, with the standard footer (sorted by `id`).

- **Columns.** When (`dd/MM/yyyy HH:mm` in Algiers), who (the name, or "System" when `actor_id` is null), action (translated, such as "Client updated", "File updated" or "Document downloaded"), the record (a link when it can be opened: the file number or the client name, otherwise the entity type) and a one-line summary.
- **Diff.** Expanding a row shows what changed, built from `changes`: the translated column label, the old value and the new value, with identifiers in `<bdi>` and long text clipped behind Show more. Leave out `updated_at` and `search_text`. A column with no translation falls back to its raw name.
- **Filters.** Date range, person, entity type, action and file number (which sets `file_id`). The actions menu of a file has View audit log for users who hold `audit.read`; it opens `/audit?file=<id>`.
- **Keys.** Translate actions with `audit.actions.<table>.<insert|update|delete>` plus `audit.actions.documents.download`, and columns with `audit.columns.<table>.<column>`.
- No export in version 1.

**Done when:** a change to a client, to a file's stage, to a member's roles and to a business rule each shows up with the right person, time and diff; a document download appears as "Document downloaded"; and a declarant cannot open the page.

## 11. Role-based dashboards

`/dashboard` is the home screen. It is assembled from widgets, and each widget is gated by permission keys, never by role names. A member's permissions are the union of their roles' permissions (section 7), so a person with two roles sees both sets of widgets with no special cases, and if the matrix in section 7 changes, the dashboards follow.

### How the page is built

- **Greeting.** A `display` greeting with the user's first name and today's date in Algiers ("Samedi 21 novembre 2026"). Quick actions sit at the inline end: New file (`files.create`) and New client (`clients.write`).
- **Registry.** `lib/domain/dashboard.ts` exports the ordered widget list as `{ id, needs, size }`, where `needs` is a permission key, a list that means "any of", or nothing. The page filters the list with `can()` and renders what is left, in order.
- **Loading.** Each widget is its own Server Component inside a `Suspense` boundary, with a skeleton of the same shape. It fetches its own data (five to eight rows, and `head: true` count queries for the figures) and fails alone: a broken widget shows a small `ErrorState` with Retry, and the rest of the page keeps working.
- **Cards.** Title (`h2`), a figure or a short list, and a View all link to the matching list with its filters in the URL. An empty widget says so in one sentence ("Nothing to do here"). The grid has one column on phones, two from 768px and three from 1280px, and a `wide` widget spans two columns from 768px.
- **Visibility.** Every widget over files shows only the files the user can see (section 7).
- **Chart.** Only `files_by_stage` draws a chart: horizontal bars from the shadcn `chart`, each labelled with its count, left-to-right in Arabic too (section 4), with a visually hidden table for screen readers. Clicking a bar opens Files filtered by that stage.

### Widgets, in display order

| Widget | Needs | Shows | View all opens |
| --- | --- | --- | --- |
| `signing_authority` | `delegates.manage` | While nobody can sign: a `warning` card "Declare who may sign. Until at least one person is declared, nobody can mark a declaration as lodged." with a button. Afterwards: how many people can sign, and the delegate cancellations that customs has not been told about, with the days left | `/team?tab=signing` |
| `my_files` (wide) | Any member | Up to eight open files assigned to the user: number, client, stage badge, the Next step label from `nextStep`, and a `DeadlineChip`. Read the rows from `shipping_files` with the columns `nextStep` needs, plus one query for their checklist rows. When the firm has no files at all and the user holds `files.create`, show the first-use empty state ("No files yet. Create your first file.") | Files, `view=mine` |
| `my_declarations` | `declarations.prepare` | Three counters over the user's own files: In preparation, Ready to lodge (with "Waiting for a delegate" when the user cannot sign) and Lodged with no channel recorded | Files with `assignee=me` and `declaration=in_preparation`, `declaration=ready_to_lodge`, or `declaration=lodged` with `channel=none` |
| `deadlines_at_risk` | Any of `files.update`, `files.read_all` | Up to eight rows of `file_deadlines` with the severity `overdue` or `soon` on visible open files, nearest first: file number, kind and `DeadlineChip` | Files, `view=attention` |
| `documents_queue` | `documents.read` | Counters for To verify, Rejected and Missing, plus the five oldest versions waiting for verification when the user holds `documents.verify` | The tabs of `/documents` |
| `authorisations` | `authorisations.read` | Counters for To do, Expiring soon and Expired, plus the next five authorisations by date | The tabs of `/authorisations` |
| `attention_files` | `files.assign` | Two short lists. No progress: open files not updated for `STUCK_AFTER_DAYS` days (7, a constant in `lib/domain/dashboard.ts`). Red channel: open files with the red channel that are not yet released | Files with `sort=updated_at` and `dir=asc`, and Files with `channel=red` |
| `team_workload` | `files.assign` | One bar per active member plus Unassigned: the number of open files, highest first | Files, filtered by that assignee |
| `files_by_stage` (wide) | `files.read_all` | The count of open files in each of the nine stages | Files, with `stage=` |
| `recently_closed` | `files.read_all` | The last eight closed files: number, client and closing date | Files, `view=closed` |

### What each role sees by default

These sets follow from the matrix in section 7. Use them as the acceptance test, and never code against them.

| Role | Widgets |
| --- | --- |
| Owner | All ten |
| Chef déclarant | All except `signing_authority` (nine) |
| Déclarant | `my_files`, `my_declarations`, `deadlines_at_risk`, `documents_queue`, `authorisations` (five) |
| Documentation clerk | `my_files`, `deadlines_at_risk`, `documents_queue`, `authorisations`, `files_by_stage`, `recently_closed` (six) |
| Port agent | `my_files`, `documents_queue`, `authorisations` (three) |
| Accountant | `my_files`, `deadlines_at_risk`, `files_by_stage`, `recently_closed` (four) |

**Done when:** the three-user test in section 12 shows the sets above for an owner, a declarant and a port agent; giving the declarant the documentation clerk role adds the clerk's widgets on the next page load; every widget has loading, empty and error states; a widget that fails on purpose leaves the others working; and a search of `app/(app)/dashboard` finds no role name.

## 12. Quality bar

A milestone is accepted only when everything here that applies to it holds. If you cannot check something, say so in the report instead of assuming that it passes.

### Every screen

1. The data comes from Supabase. No mock arrays.
2. Every string comes from `messages/fr.json` and `messages/ar.json` with ICU plurals, and numbers, money and dates go through `lib/format`.
3. The layout works left-to-right and right-to-left, with logical classes only (the guard test below enforces it).
4. It handles the loading, empty, error and no-permission states (section 5), and a successful action gives feedback.
5. It works from the keyboard alone, with a visible focus ring, a logical tab order, labelled controls, dialogs that trap and return focus, and toasts that screen readers announce.
6. It works at 390, 768, 1366, 1440 and 1920 px wide, and at 320 px or 200% zoom without horizontal page scrolling.
7. It looks right in light and in dark.
8. A user without the permission neither sees nor can perform the action, and the database refuses it when the screen is bypassed.
9. The browser console shows no errors or warnings, hydration and accessibility warnings included.

### Automated checks

`pnpm typecheck`, `pnpm lint` (no warnings), `pnpm test` and `pnpm build` pass before every commit, and so does `pnpm check:sql` once it exists. Write Vitest tests for the pure logic:

| Area | What to test |
| --- | --- |
| `lib/format` | Numbers and money in `fr-DZ` for both languages, "DA" and "د.ج", `dd/MM/yyyy`, 24-hour time in `Africa/Algiers`, file sizes |
| `lib/deadlines` | Day arithmetic, labels in both languages, month end, leap year, 23:30 UTC |
| `lib/domain/next-step.ts` | One test per rule in section 10.4, plus closed and cancelled files |
| Permissions | `can` and `requirePermission`, and the dashboard registry: each role's permission list gives the widget set in section 11 |
| `lib/errors.ts` | Every error code in section 9 maps to a translation key that exists in both message files |
| Validation | Each form's Zod schema: required fields, NIF digits only, phone to E.164, dates, the ranges of the business rules |
| `lib/format/csv.ts` | Quotes, semicolons, line breaks, the formula guard, the byte-order mark |
| Redirects | The `next` parameter accepts only same-site relative paths |
| Messages | `fr.json` and `ar.json` have the same keys, and Arabic plural messages have all six forms |

**Guard tests.** `tests/guards.test.ts` walks `app/`, `components/` and `lib/` (`.ts`, `.tsx`, `.css`) and fails on any line that matches one of these patterns, unless the line ends with `// guard-ok: <reason>`. Raw hex colours are allowed in `app/globals.css`, formatting calls in `lib/format`, and role names in `lib/domain/roles.ts`, `messages/` and the tests.

```ts
const forbidden: [string, RegExp][] = [
  ['physical direction', /\b(?:ml|mr|pl|pr)-(?:\d|\[|px|auto)/],
  ['physical direction', /\b(?:left|right)-(?:\d|\[|px|full|auto|1\/2)/],
  ['physical direction', /\btext-(?:left|right)\b/],
  ['physical direction', /\b(?:rounded|border)-(?:l|r|tl|tr|bl|br)(?:-|\b)/],
  ['physical direction', /\bslide-(?:in|out)-(?:from|to)-(?:left|right)/],
  ['raw colour', /#[0-9a-fA-F]{3,8}\b/],
  ['palette colour', /\b(?:bg|text|border|ring|fill|stroke|from|to|via)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/],
  ['black or white', /\b(?:bg|text|border)-(?:white|black)\b/],
  ['formatting outside lib/format', /toLocale(?:Date|Time)?String|new Intl\.(?:NumberFormat|DateTimeFormat)/],
  ['role name in code', /['"](?:owner|chef_declarant|declarant|documentation_clerk|port_agent|accountant)['"]/],
  ['service-role key or getSession', /service_role|SERVICE_ROLE|auth\.getSession\(/],
  ['select star', /\.select\(\s*['"]\*['"]/],
]
```

Use `guard-ok` rarely, and always with a reason. Fix generated shadcn components instead of excusing them.

### SQL checks

If `pnpm check:sql` runs (section 9), it also asserts the behaviour below by impersonating users through the stub's `auth.uid()` setting. If it does not, say so in `docs/DECISIONS.md` and rely on the three-user test.

- The numbered files run twice in a row without errors.
- A user of firm A cannot read or write any row of firm B on any tenant table.
- A port agent and a declarant see only the files assigned to them or created by them. An owner and a documentation clerk see every file.
- A direct `update` of a guarded column of `shipping_files` fails with 42501.
- `mark_declaration_lodged` refuses without a delivery order (`bad_required`, while the rule is on and the date is on or after `bad_required_from`), for someone who is not in the register (`cannot_sign`), and when the status is not `ready_to_lodge` (`declaration_not_ready`). It succeeds when all the conditions hold.
- `change_stage` refuses a backward move without a note, a move to `inspection` or later without a lodged declaration, and any move on a file that is not open.
- The last owner cannot be demoted or deactivated (`last_owner`). An invitation for another email address is refused. `anon` can execute only `get_invitation_preview`.
- `assign_files` and `reject_document` write notifications. File numbers follow the year and never repeat. Nobody can update or delete `audit_log` rows.

### The three-user permission test

Run it at the end of M3 (visibility), M6 (signing) and M8 (everything). Use a browser tool if you have one. Otherwise put the steps in your report for the human to run, with three browser profiles or private windows.

1. As the first user, register, create a firm and invite two people, one as declarant and one as port agent. Both register and join through their links.
2. As the owner, create three files: A assigned to the declarant, B assigned to the port agent and C assigned to the owner.
3. The declarant sees A only, the port agent sees B only, and the owner sees all three. Opening another person's file by its URL shows the not-found state, and the search palette does not find it.
4. The declarant cannot open `/settings/rules`, `/audit` or the Invitations tab, and sees the no-permission state. The port agent has no New file button.
5. The three dashboards match the sets in section 11.
6. The declarant takes file A to ready to lodge. Mark as lodged is disabled for them. The owner declares them as a delegate with the task sign declarations. Marking as lodged now shows the delivery-order message until a delivery order is recorded (while the rule is on), and then succeeds.
7. The owner gives the declarant a second role, documentation clerk. After a reload the declarant sees every file and the clerk's widgets.
8. The owner deactivates the port agent. Their next request shows the deactivated notice and nothing else.

### Security

- Row-level security is on for every table, and `098_verify.sql` proves it. The app never uses the service-role key.
- Validate every Server Action input with Zod. Return the translated message for a known error code, or a generic one. Never echo a raw database message or a stack trace.
- Accept a `next` redirect only when it is a relative path that starts with a single `/`.
- Invitation tokens are shown once and never logged. Do not log tokens, emails, document names or file contents. Log only error codes and digests.
- Uploaded files are never rendered as HTML. They open through the 60-second signed URL, and the type and size limits are enforced in the browser and by the bucket.
- Set these headers in `next.config.ts`: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` and `Permissions-Policy: camera=(), microphone=(), geolocation=()`. Skip a Content-Security-Policy unless you can add one without breaking Next.js, and note the decision in `docs/DECISIONS.md`.
- Run `pnpm audit` at the end and report anything high or critical. Do not upgrade a major version to fix it without asking.

### Performance

- Lists page on the server (25 rows) and never load more than the page. Read independent data in parallel with `Promise.all`, and never run a query inside a loop.
- Wrap slow regions, such as dashboard widgets, in `Suspense`.
- Use client components only on interactive leaves, import icons by name, and load the chart library only where a chart is drawn.
- Load fonts with `next/font`, self-hosted, with `display: swap` and only the weights in section 4. No images except the SVG logo, and no third-party scripts.
- Target: a list screen shows its first rows within about two seconds on a modest connection. If your browser tool can throttle the network, check this once at M8.

### Looking at the screens

If you have a browser tool, run the dev server and look at every new screen at 1440 × 900 and 390 × 844, in French and in Arabic, and in dark mode for the shell and one list. Do one keyboard-only run through the main tasks: sign in, create a file, upload a document, change a stage. Fix what looks wrong before you report. If you have no browser tool, say so in the report and describe what you checked in the code instead.

## 13. Milestones and reporting

Work through the nine milestones below, in order. Before M0, write `docs/PLAN.md` (two pages at most): the folder structure, the SQL files with the milestone that first creates each one, the milestone breakdown, the risks you see (for example overlays in right-to-left, the Supabase grants change, PGlite and extensions) and any questions for the human. Also create `docs/PROGRESS.md` (one checklist line per milestone) and `docs/DECISIONS.md`.

Each milestone builds only what its row says, and each SQL file holds only the objects that exist by then (section 9). "Re-run" means that a file you created earlier has changed.

| Milestone | Build | SQL files the human runs | Done when |
| --- | --- | --- | --- |
| M0 Foundation | Git, the scaffold (section 3), tokens, fonts, theme and direction (section 4), next-intl with the `locale` cookie, `lib/format` with tests, the shadcn components and the shared components of section 5 that the shell needs (the top bar's search button and bell wait for M7, when their data exists), the Supabase clients and `proxy.ts`, the `queries/` folder with its README and `pnpm sql:bundle`, the guard tests and `.env.example`. Add a temporary `/preview` route that renders the shell with a fixed fake context (the only mock allowed; return `notFound()` in production), so that you can look at it before a database exists. Delete it in M1 | None | `pnpm build` passes; the shell looks right in French and Arabic, in light and dark, at 1440 and 390 px; the format and guard tests pass |
| M1 Accounts, firm and team | Sections 10.1 and 10.2, the Firm page of 10.10, the `(app)` layout with `get_my_context`, and a dashboard with the greeting and the `signing_authority` widget only | `000`, `001`, `002`, `006`, `007`, `008`, `009`, `010`, `011` (`team_members` only), `012` | The done-when lines of 10.1 and 10.2; `/preview` is gone |
| M2 Clients, checklists and rules | Sections 10.3 (the client page's Files tab arrives in M3 and its Documents tab in M4) and 10.6, and the Rules page of 10.10 | `003`. Re-run `009`, `010` and `012` (the seed function now adds the families and document types of section 15) | The done-when lines of 10.3 and 10.6; the rules page validates and saves; every change reaches `audit_log` |
| M3 Files | Section 10.4 (list, new file, detail with Overview and Timeline, containers, notes, change stage, assign, close, cancel), the delivery order dialog, the stage rules and the read-only rule for closed files of 10.8, the three arrival-based deadlines of 10.9, and `nextStep` with its tests | `004`, `011` (`file_list`, `file_deadlines`), `013` (all file functions except the four declaration ones). Re-run `009` and `010` | The done-when line of 10.4; steps 1 to 4 of the three-user test (the palette check in step 3 waits for M7) |
| M4 Documents | Section 10.5, the client Documents tab and the documents queue | `005` (documents and versions), `014` (document functions and `log_access`), `015`. Re-run `009`, `010` and `011` (`file_checklist`, and `missing_count` in `file_list`) | The done-when line of 10.5; a signed URL cannot be obtained for a document of a file the user cannot see |
| M5 Authorisations | Section 10.7 and the `authorisation_expires` deadlines | Re-run `005` (the `authorisations` table), `009`, `010` and `011` | The done-when line of 10.7 |
| M6 Declaration and customs channel | The rest of section 10.8: the Declaration tab, the incomplete-checklist flow, mark as lodged with the signing and delivery-order rules, and the customs channel | Re-run `013` (the four declaration functions) and `010` | The done-when line of 10.8; step 6 of the three-user test |
| M7 Home, notifications, search and audit | Section 11, the top bar's search button and bell, the notifications and search parts of 10.9, and section 10.11 | Re-run `014` (`mark_notifications_read`, `search_global`) | The done-when lines of 11 and 10.11, and the deadline and notification parts of the done-when line of 10.9; steps 5 and 7 of the three-user test, and the palette check of step 3 |
| M8 Polish and handover | Print and export (10.9), `090_demo_seed.sql`, `098_verify.sql`, a pass over every screen in both languages and both themes, the README, the full three-user test and `pnpm audit` | `090` (optional) and `098` | The export and print parts of the done-when line of 10.9; everything in section 12 holds; the README sets the project up in ten steps or fewer; `docs/PROGRESS.md` is complete |

### Handing SQL to the human

- Write a milestone's SQL before the code that uses it. If `pnpm check:sql` works, run it first. In your report, list the files to run in order, flag the ones to re-run, and say what the human should see afterwards.
- Views hold no data, so a numbered file may `drop view if exists` and recreate a view. Otherwise add new view columns at the end, because `create or replace view` cannot reorder them.
- If the human reports an SQL error, fix the file at its source, then name the file to re-run and any later file that depends on it.
- **SQL gate.** The live checks of a milestone need its SQL to have run. Until it has, build everything that does not need the database (components, forms, validation, messages, unit tests), then stop, name the files to run in order, and wait for the human to confirm. Do not mock data to get around a missing table. A milestone counts as blocked until then, and section 1's "continue without waiting" does not apply to it.

### The report after each milestone

Keep it under one page, with no code dumps. Never write "works" for something you did not run: write "not run" and say why.

```text
Milestone M3: Files. Status: done | done with exceptions | blocked

Built: three to six bullets in user terms (what a person can now do)
SQL to run now: file names in order, "re-run" where a file changed, or "none"; what to look for afterwards
How to test: the steps for the human, each with the expected result
Checks: typecheck, lint, test and build (pass or fail); the screens you looked at (widths, languages, themes) or "no browser tool"
Decisions: the lines you added to docs/DECISIONS.md
Deviations and questions: anything not built as specified, with the reason, and any decision you need from the human
Next: the next milestone
```

## 14. Out of scope

Do not build these in version 1, and do not add placeholders, disabled buttons or "coming soon" screens for them. Most of them are later phases of the research report.

**Money and integrations**

- Costs, disbursements, invoicing and any accountant screen beyond read access to files and clients, and duty and tax calculation.
- Any connection to ALCES, the single window, banks, shipping lines or container tracking. No API for outside software was found, so staff keep using those systems and the app records what they did.
- OCR and automatic reading of documents.

**Platform**

- Email, SMS and WhatsApp sending (the invitation link is shared by hand, with a WhatsApp shortcut), push notifications, realtime updates, cron jobs, Edge Functions and webhooks.
- Custom roles and editing a role's permissions, more than one firm per person, a firm switcher, and the operator's own back office (plans, billing, a super-admin).
- Two-factor sign-in, single sign-on and social login.
- An English interface or any other language, offline mode and installable-app (PWA) support.
- The mobile app and the client portal.

**Files and flows**

- Anything but sea imports: air freight, land borders, bonded warehouses, exports and vehicle imports.
- Reopening a closed file, correcting a lodged declaration number, and merging or splitting files.
- Importing clients or files from spreadsheets, and exports other than the Files list.
- Customisable dashboards, saved views and custom reports.
- Comments, mentions and chat (the notes thread is the only conversation), and inline document preview or editing.
- A cleanup job for uploads that were never registered, retention rules, legal holds, and purging or archiving old data.

If a screen seems to need one of these, find the simplest way inside the scope, note it in `docs/DECISIONS.md`, and ask the human only when the scope really has to change.

## 15. Appendix

The data and the wording that the earlier sections point to.

### 15.1 Seed data for every new firm

`private.seed_firm_defaults(firm_id)` inserts the business rules of section 8, then the families and document types below. It must be safe to run again: unique `(firm_id, name)` and `on conflict do nothing`. Store the names in French, because they are data that the firm can rename, not interface text. The English names are for this brief only.

**Product families.** Marchandises générales (general goods), Produits alimentaires et agricoles (food and agricultural products), Équipements et machines industriels (industrial equipment and machinery), Électronique et matériel électrique (electronics and electrical goods), Véhicules et pièces détachées (vehicles and spare parts), Produits chimiques et cosmétiques (chemicals and cosmetics).

**Document types and checklists.** R means required and O means optional. The `sort` value follows the order of the rows. The five core documents, the trade register copy and the mandate come from the research report. The rest is an assumption, and owners change it in Settings.

| Document type | Scope | General | Food | Equipment | Electronics | Vehicles | Chemicals |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Connaissement (bill of lading) | File | R | R | R | R | R | R |
| Facture domiciliée (domiciled invoice) | File | R | R | R | R | R | R |
| Liste de colisage (packing list) | File | R | R | R | R | R | R |
| Certificat d'origine (certificate of origin) | File | R | R | R | R | R | R |
| Déclaration de valeur (valuation declaration) | File | R | R | R | R | R | R |
| Bon à délivrer (delivery order) | File | R | R | R | R | R | R |
| Autorisation ou certificat (authorisation or certificate) | File | O | R | O | O | O | R |
| Autre document (other document) | File | O | O | O | O | O | O |
| Copie du registre de commerce (trade register copy) | Client | R | R | R | R | R | R |
| Mandat (mandate) | Client | R | R | R | R | R | R |

### 15.2 Demo data (`090_demo_seed.sql`)

The rules of section 9 apply: a `do` block that attaches to the oldest firm and stops with a clear message when there is none, direct inserts, `created_by` left null, and clearly fictional data. Compute every date from `private.today_dz()`.

**Clients.** Each has one contact with a fictional name and an email at `example.com`, and no phone number. NIFs are made-up digit strings that start with 9999, such as 999900000000001.

| Client | Legal form | City (wilaya) | Product family |
| --- | --- | --- | --- |
| Atlas Démo Import | SARL | Alger | General goods |
| Djurdjura Démo Alimentaire | SPA | Tizi Ouzou | Food |
| Soummam Démo Équipements | EURL | Béjaïa | Industrial equipment |
| Hoggar Démo Électronique | SARL | Alger | Electronics |
| Aurès Démo Auto | SARL | Batna | Vehicles and spare parts |
| Titteri Démo Cosmétiques | SPA | Médéa | Chemicals and cosmetics |

**Files.** Number them `DT-<year>-00001` to `00012` with the firm's prefix, and set the counter to 12.

| # | Client | Goods and containers | Stage | Declaration | What it shows |
| --- | --- | --- | --- | --- | --- |
| 1 | Atlas | Plastic household goods, one 40 HC | `pre_domiciliation` | Not started | Domiciliation reference filled in, nothing else |
| 2 | Djurdjura | Powdered milk, two 20 DV | `shipment` | Not started | Bill of lading, vessel and an expected arrival in 6 days; an authorisation still to request |
| 3 | Soummam | Packaging machine, one 40 HC | `arrival` | Not started | Arrived 5 days ago, so every deadline is fine |
| 4 | Hoggar | LED lighting fittings, one 20 DV | `delivery_order` | Not started | Arrived 24 days ago with no delivery order: the declaration deadline passed 3 days ago |
| 5 | Aurès | Car brake pads, one 20 DV | `declaration` | In preparation | Delivery order recorded; one rejected document |
| 6 | Titteri | Shampoo and cosmetics, one 40 HC | `declaration` | Ready to lodge | Arrived 19 days ago, so the deadline is in 2 days; one document pending; an authorisation requested |
| 7 | Atlas | Kitchen appliances, one 40 HC | `inspection` | Lodged, orange | Inspection date in 2 days |
| 8 | Djurdjura | Frozen fish, one 40 RF | `inspection` | Lodged, red | An obtained authorisation that expires in 10 days |
| 9 | Soummam | Spare parts for machines, two 20 DV | `duties` | Lodged, green | Duties not yet settled |
| 10 | Hoggar | Solar panels, one 40 HC | `release` | Lodged, green | Released 14 days ago, so the removal deadline is tomorrow |
| 11 | Aurès | Tyres, two 40 HC | `delivery_invoicing` | Lodged, green | Delivered and ready to close |
| 12 | Titteri | Hair-care products, one 20 DV | `delivery_invoicing` | Lodged, green | Closed 5 days ago |

- Every file from the `declaration` stage onwards has a delivery order number and date. Every lodged file has a declaration number such as `DEMO-0007` and a lodging date.
- Container numbers use the owner code `DEMU` followed by seven digits, so they are visibly fake (for example `DEMU1234567`).
- Four authorisations: one to request (file 2), one requested (file 6), one obtained and expiring in 10 days (file 8), and one obtained for the client Atlas with no file that expired 5 days ago.
- Add one or two notes to six of the files, and one `file_stage_history` row per file for its current stage, so that no timeline is empty. Spread the files over the existing members, and leave files 1 and 2 unassigned.
- There are no documents, because storage objects cannot be created from SQL. Every checklist therefore shows as missing, and the human uploads a few by hand while testing.

### 15.3 French and Arabic terms

Use these labels for the domain terms, and write the rest of the interface in the same register (section 5). The Arabic is a starting point: have a broker or a native speaker review it before launch.

**Roles**

| English | French | Arabic |
| --- | --- | --- |
| Owner | Propriétaire | المالك |
| Chef déclarant | Chef déclarant | رئيس المصرّحين |
| Declarant | Déclarant | مصرّح |
| Documentation clerk | Agent de documentation | موظف الوثائق |
| Port agent | Agent de port | موظف الميناء |
| Accountant | Comptable | محاسب |

**Stages**

| English | French | Arabic |
| --- | --- | --- |
| Bank pre-domiciliation | Pré-domiciliation bancaire | التوطين البنكي المسبق |
| Shipment | Expédition | الشحن |
| Arrival | Arrivée | الوصول |
| Delivery order | Bon à délivrer | إذن التسليم |
| Detailed declaration | Déclaration en détail | التصريح المفصّل |
| Channel and checks | Circuit et contrôles | المسلك والمراقبة |
| Duties and taxes | Droits et taxes | الحقوق والرسوم |
| Release and removal | Mainlevée et enlèvement | رفع اليد وسحب البضاعة |
| Delivery and invoicing | Livraison et facturation | التسليم والفوترة |

**Statuses**

| English | French | Arabic |
| --- | --- | --- |
| File: open | Ouvert | مفتوح |
| File: closed | Clôturé | مغلق |
| File: cancelled | Annulé | ملغى |
| Declaration: not started | Non commencée | لم تبدأ |
| Declaration: in preparation | En préparation | قيد الإعداد |
| Declaration: ready to lodge | Prête à déposer | جاهزة للإيداع |
| Declaration: lodged | Déposée | مودَعة |
| Channel: green, orange, red | Vert, orange, rouge | أخضر، برتقالي، أحمر |
| Document: missing | Manquant | ناقص |
| Document: to verify | À vérifier | قيد التحقق |
| Document: verified | Vérifié | تم التحقق |
| Document: rejected | Rejeté | مرفوض |
| Authorisation: to request | À demander | للطلب |
| Authorisation: requested | Demandée | تم طلبها |
| Authorisation: obtained | Obtenue | تم الحصول عليها |
| Authorisation: refused | Refusée | مرفوضة |
| Authorisation: expiring soon | Expire bientôt | تنتهي قريبًا |
| Authorisation: expired | Expirée | منتهية الصلاحية |
| Member: active, invited, deactivated | Actif, invité, désactivé | نشط، مدعو، معطّل |
| Delegate: declared | Délégué déclaré | مفوَّض معتمد لدى الجمارك |
| Delegate: no longer declared | Plus déclaré | لم يعد معتمدًا |

**Deadlines**

| English | French | Arabic |
| --- | --- | --- |
| Declaration due | Déclaration à déposer avant le | موعد إيداع التصريح |
| Temporary storage ends | Fin du stockage temporaire | نهاية التخزين المؤقت |
| Goods removal due | Enlèvement à effectuer avant le | موعد سحب البضاعة |
| Authorisation expires | Expiration de l'autorisation | انتهاء صلاحية الترخيص |

**Navigation**

| English | French | Arabic |
| --- | --- | --- |
| Dashboard | Tableau de bord | لوحة القيادة |
| Files | Dossiers | الملفات |
| Clients | Clients | الزبائن |
| Documents | Documents | الوثائق |
| Authorisations | Autorisations | التراخيص |
| Team | Équipe | الفريق |
| Signing authority | Habilitation à signer | صلاحية التوقيع |
| Settings | Paramètres | الإعدادات |
| Audit log | Journal d'audit | سجل التدقيق |
| Notifications | Notifications | الإشعارات |

**Actions**

| English | French | Arabic |
| --- | --- | --- |
| Save | Enregistrer | حفظ |
| Cancel | Annuler | إلغاء |
| Create a file | Créer un dossier | إنشاء ملف |
| Create a client | Créer un client | إنشاء زبون |
| Edit | Modifier | تعديل |
| Delete | Supprimer | حذف |
| Archive | Archiver | أرشفة |
| Restore | Restaurer | استعادة |
| Upload | Téléverser | رفع |
| Download | Télécharger | تنزيل |
| Verify | Vérifier | تحقق |
| Reject | Rejeter | رفض |
| Invite | Inviter | دعوة |
| Copy the link | Copier le lien | نسخ الرابط |
| Search | Rechercher | بحث |
| Reset filters | Réinitialiser les filtres | إعادة ضبط المرشحات |
| Close (a dialog) | Fermer | إغلاق |
| Close the file | Clôturer le dossier | إغلاق الملف |
| Cancel the file | Annuler le dossier | إلغاء الملف |
| Record the delivery order | Enregistrer le bon à délivrer | تسجيل إذن التسليم |
| Mark ready to lodge | Marquer prête à déposer | تعيين كجاهزة للإيداع |
| Mark as lodged | Marquer comme déposée | تعيين كمودَعة |
| Record the customs channel | Enregistrer le circuit douanier | تسجيل المسلك الجمركي |
| Sign in | Se connecter | تسجيل الدخول |
| Sign out | Se déconnecter | تسجيل الخروج |
| Create an account | Créer un compte | إنشاء حساب |
| Retry | Réessayer | إعادة المحاولة |
| Back | Retour | رجوع |
| Confirm | Confirmer | تأكيد |
| Today | Aujourd'hui | اليوم |

**Start now.** Write `docs/PLAN.md` as section 13 describes, then begin with M0.
