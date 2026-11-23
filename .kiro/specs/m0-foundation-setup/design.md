# Design Document: M0 Foundation Setup

## Overview

The M0 Foundation Setup milestone establishes the core infrastructure layer for Transit DZ, a bilingual (French/Arabic) back-office web application for Algerian customs brokers. This milestone implements the foundational systems required before feature development can begin: design tokens, typography, internationalization, database client configuration, formatting utilities, testing infrastructure, and the application shell structure.

### Goals

1. **Visual System Foundation**: Implement a complete design token system with light/dark themes, ensuring WCAG AA compliance and RTL layout support
2. **Typography Excellence**: Configure professional trilingual font loading (Latin, Arabic, Monospace) with proper fallbacks and display optimization
3. **Internationalization Infrastructure**: Set up next-intl with locale cookie management (no URL routing) for seamless French/Arabic switching
4. **Database Connectivity**: Configure Supabase clients for browser, server, and proxy contexts with proper session management
5. **Data Formatting**: Create comprehensive formatting utilities for money, numbers, dates, phones, and file sizes with proper locale handling
6. **Application Shell**: Build a navigable, accessible AppShell (Sidebar + Topbar) that works before database integration
7. **Quality Foundations**: Establish testing infrastructure with Vitest, including guard tests to prevent forbidden coding patterns

### Non-Goals

- Database schema creation (begins in M1)
- Authentication flows (implemented in M1)
- Real data fetching (AppShell uses mock context only in preview route)
- Feature-specific components beyond the shell structure
- TanStack Table or other heavy data libraries

### Key Design Decisions

**Decision 1: CSS-First Design Tokens (Tailwind 4)**
All design tokens live as CSS variables in `app/globals.css` and are mapped to Tailwind classes via `@theme inline`. No `tailwind.config.js` file exists. This follows Tailwind 4's new architecture and ensures tokens are available to both Tailwind utilities and custom CSS.

**Decision 2: Logical CSS Properties Only**
All directional properties use logical equivalents (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`) never physical (`ml-`, `mr-`, `pl-`, `pr-`, `left-`, `right-`). Guard tests enforce this rule. This ensures RTL layout works correctly without mirroring logic.

**Decision 3: Dual Locale Formatting Strategy**
All numeric formatting (numbers, currency, file sizes) uses `fr-DZ` locale in both French and Arabic modes. Only month names, weekday names, and relative times use `ar-DZ` locale when Arabic is active. This prevents number display inconsistencies while respecting Arabic calendar terminology.

**Decision 4: Timezone Explicit Everywhere**
All date operations explicitly pass `Africa/Algiers` timezone. Never rely on server or browser defaults. The SQL layer will provide `private.today_dz()` function for database date calculations.

**Decision 5: Custom Sidebar (No shadcn Sidebar)**
The shadcn Sidebar component doesn't auto-convert for RTL. Build a custom sidebar using shadcn primitives (Button, Separator, ScrollArea) with explicit logical properties and drawer behavior below 1024px.

**Decision 6: Server Components by Default**
Use Server Components everywhere except interactive leaves. Mark files with `'use client'` only when they contain: form submissions, event handlers, React hooks (useState, useEffect), or browser-only APIs. The AppShell layout is a Server Component; only specific menu buttons and toggles are client components.

**Decision 7: Preview Route as Verification Surface**
The `/preview` route is the ONLY location in M0 where mock data is permitted. It demonstrates the complete AppShell with theme switching, language switching, and responsive behavior before the database exists. All other components must use real data paths (even if they error until M1).

## Architecture

### System Context

```
┌─────────────────────────────────────────────────────────────┐
│                     Transit DZ M0 Layer                      │
│                                                              │
│  ┌────────────────┐  ┌──────────────┐  ┌─────────────────┐ │
│  │  Design System │  │     i18n     │  │  Supabase      │ │
│  │   (globals.css)│  │  (next-intl) │  │  Clients       │ │
│  └────────────────┘  └──────────────┘  └─────────────────┘ │
│           │                 │                   │           │
│           └─────────────────┴───────────────────┘           │
│                           │                                 │
│                   ┌───────▼────────┐                        │
│                   │   AppShell     │                        │
│                   │ (Sidebar+Top)  │                        │
│                   └────────────────┘                        │
│                                                              │
│  ┌─────────────────────────────────────────────────────┐   │
│  │          Format Utilities (lib/format/*)             │   │
│  │  money • numbers • dates • phones • file-sizes       │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### Directory Structure

```
app/
  layout.tsx              # Root layout with DirectionProvider, fonts, theme
  globals.css             # All design tokens, type scale, Tailwind @theme
  preview/
    page.tsx              # AppShell preview with mock context
  
components/
  ui/                     # shadcn components (button, card, avatar, etc.)
  layout/
    app-shell.tsx         # Main layout wrapper (Server Component)
    sidebar.tsx           # Custom sidebar with collapse state
    topbar.tsx            # Topbar with breadcrumb, search, user menu
    sidebar-toggle.tsx    # Client component for collapse button
    theme-menu.tsx        # Client component for theme switching
    language-menu.tsx     # Client component for language switching

lib/
  supabase/
    client.ts             # Browser client (createBrowserClient)
    server.ts             # Server client (createServerClient)
    proxy.ts              # Session refresh helper
  format/
    money.ts              # Format DZD amounts with locale
    numbers.ts            # Format numbers with thousand separators
    dates.ts              # Format dates in dd/MM/yyyy and long formats
    phones.ts             # Format Algerian phone numbers
    file-sizes.ts         # Format bytes to KB/MB/GB
  i18n/
    request.ts            # next-intl configuration
  utils.ts                # cn() helper for class merging

messages/
  fr.json                 # French translations (grouped by module)
  ar.json                 # Arabic translations with 6 plural forms

queries/
  README.md               # SQL execution instructions (no files in M0)

types/
  database.ts             # Supabase type definitions (placeholder in M0)

tests/
  guards/
    forbidden-classes.test.ts  # Guard test for physical CSS classes
  format/
    money.test.ts         # Money formatting tests
    numbers.test.ts       # Number formatting tests
    dates.test.ts         # Date formatting tests (edge cases)
    phones.test.ts        # Phone formatting tests
    file-sizes.test.ts    # File size formatting tests

proxy.ts                  # Session refresh and redirect logic
vitest.config.ts          # Vitest configuration with path aliases
.env.example              # Environment variable template
```

### Technology Stack

| Layer | Technology | Version | Purpose |
|-------|-----------|---------|---------|
| Framework | Next.js | 16.4.6 | App Router, React 19, Server Components |
| Styling | Tailwind CSS | 4.3.3 | CSS-first configuration with design tokens |
| UI Components | shadcn/ui | Latest | Radix-based components with RTL support |
| Internationalization | next-intl | 4.15.3 | Locale management without URL routing |
| Backend | Supabase | 2.119.2 | Postgres, Auth, Storage via JS client |
| SSR Integration | @supabase/ssr | 0.12.7 | Server-side Supabase client creation |
| Forms | react-hook-form | 7.92.0 | Form state management (future milestones) |
| Validation | Zod | 4.6.7 | Schema validation (future milestones) |
| Theme | next-themes | 0.4.6 | Light/dark theme management |
| URL State | nuqs | 2.10.3 | Search params management (future milestones) |
| Dates | date-fns | 4.4.0 | Date arithmetic and manipulation |
| Phones | libphonenumber-js | 1.13.17 | Phone number parsing and formatting |
| Testing | Vitest | 5.1.1 | Unit testing with React plugin |
| Icons | lucide-react | 1.77.0 | Icon library |

### Key Architectural Principles

1. **Server-First Architecture**: Default to Server Components; use `'use client'` sparingly on interactive leaves only
2. **Type Safety**: Strict TypeScript mode; `next typegen` generates route types; manual database types in M0
3. **Separation of Concerns**: Clear boundaries between presentation (components), data formatting (lib/format), and internationalization (messages)
4. **Accessibility by Default**: Semantic HTML, ARIA labels, keyboard navigation, focus management from the start
5. **Progressive Enhancement**: Core functionality works without JavaScript; interactivity enhances the experience
6. **No Premature Abstraction**: Build concrete implementations; extract patterns only when repeated 3+ times
7. **CSS Architecture**: Design tokens → Tailwind utilities → Component styles (no raw values in components)

## Components and Interfaces

### Core Layout Components

#### AppShell

**Purpose**: Main layout wrapper that composes Sidebar and Topbar for authenticated application screens

**Type**: Server Component

**Props**:
```typescript
interface AppShellProps {
  children: React.ReactNode;
  // No other props - context derived from cookies/headers in Server Component
}
```

**Behavior**:
- Renders semantic HTML structure: `<div>` container with sidebar and main content area
- Applies CSS Grid layout: sidebar column (248px or 64px) + main content column (1fr)
- Passes through children as main content
- Below 1024px: sidebar becomes off-canvas drawer
- No client-side state - collapse state stored in cookie read by server

**File**: `components/layout/app-shell.tsx`

---

#### Sidebar

**Purpose**: Primary navigation with collapsible width, navigation groups, and user profile footer

**Type**: Server Component (wrapper) + Client Components (toggle button, drawer)

**Props**:
```typescript
interface SidebarProps {
  isCollapsed: boolean;  // Read from cookie
  currentPath: string;   // For active state highlighting
}
```

**Structure**:
```
┌─────────────────────────┐
│ [Logo] Firm Name        │  ← Header (hidden when collapsed)
├─────────────────────────┤
│ WORK                    │  ← Overline label (FR only uppercase)
│ ○ Dashboard             │
│ ○ Files                 │
│ ○ Clients               │
├─────────────────────────┤
│ CHECKS                  │
│ ○ Documents             │
│ ○ Authorisations        │
├─────────────────────────┤
│ TEAM                    │
│ ○ Members               │
│ ○ Notifications         │
├─────────────────────────┤
│ ADMIN                   │
│ ○ Settings              │
│ ○ Audit                 │
├─────────────────────────┤
│ [Avatar] User Name      │  ← Footer (icon only when collapsed)
└─────────────────────────┘
```

**Styling**:
- Background: `bg-sidebar` (navy #0B2239 in both themes)
- Width: 248px expanded, 64px collapsed
- Active item: `bg-sidebar-active` + 3px `border-s-teal` indicator
- Hover: `bg-sidebar-accent`
- Text: `text-sidebar-foreground` (default), `text-sidebar-muted` (inactive)
- Drawer trigger button at < 1024px viewport

**Interactions**:
- Collapse toggle button (top-right corner) stores state in `sidebar-collapsed` cookie
- Navigation items link to routes (href) with active state from currentPath
- Drawer opens/closes via client component below 1024px

**File**: `components/layout/sidebar.tsx`

---

#### Topbar

**Purpose**: Horizontal bar with breadcrumb navigation, search trigger, and user menu

**Type**: Server Component + Client Components (menus, buttons)

**Props**:
```typescript
interface TopbarProps {
  breadcrumbs: Array<{ label: string; href?: string }>;
  user: {
    name: string;
    email: string;
    avatar_url?: string;
  };
}
```

**Layout**:
```
┌────────────────────────────────────────────────────────────┐
│ [☰] Home > Files > #F-2024-001  [🔍]  [🌐 FR] [🌙] [@]    │
└────────────────────────────────────────────────────────────┘
     ↑                              ↑     ↑     ↑    ↑
  Drawer  Breadcrumb              Search Lang Theme User
  (mobile)                        Button Menu Menu Menu
```

**Styling**:
- Height: 56px fixed
- Background: `bg-card`
- Border: `border-b border-border`
- Padding: 16px horizontal
- Flexbox: space-between alignment

**Interactions**:
- Breadcrumb items are links (except last item is text only)
- Search button opens Command Palette (future milestone)
- Language menu toggles between FR/AR, sets `locale` cookie
- Theme menu switches light/dark/system, managed by next-themes
- User menu shows profile options (future milestone)

**File**: `components/layout/topbar.tsx`

---

### Client Interactive Components

#### SidebarToggle

**Purpose**: Button to collapse/expand sidebar, persists state in cookie

**Type**: Client Component

**Props**:
```typescript
interface SidebarToggleProps {
  isCollapsed: boolean;
}
```

**Behavior**:
- Icon changes: ChevronLeft (expanded) / ChevronRight (collapsed) in LTR
- Icon changes: ChevronRight (expanded) / ChevronLeft (collapsed) in RTL
- On click: sets `sidebar-collapsed` cookie, calls `router.refresh()`

**File**: `components/layout/sidebar-toggle.tsx`

---

#### LanguageMenu

**Purpose**: Dropdown menu to switch between French and Arabic

**Type**: Client Component

**Props**: None (reads from useLocale hook)

**Behavior**:
- Displays current locale flag/code
- Menu items: Français (FR), العربية (AR)
- On selection: sets `locale` cookie, calls `router.refresh()`
- Triggers DirectionProvider to update `dir` attribute

**File**: `components/layout/language-menu.tsx`

---

#### ThemeMenu

**Purpose**: Dropdown menu to switch between light, dark, and system theme

**Type**: Client Component

**Props**: None (uses next-themes `useTheme` hook)

**Behavior**:
- Displays current theme icon (Sun/Moon/Monitor)
- Menu items: Light, Dark, System
- On selection: calls `setTheme()` from next-themes
- Applies `.dark` class to HTML element when dark mode active

**File**: `components/layout/theme-menu.tsx`

---

### Utility Components (shadcn)

The following shadcn/ui components are installed and styled with design tokens:

| Component | Purpose | Installed Via |
|-----------|---------|---------------|
| Button | Interactive buttons with variants | `npx shadcn@latest add button` |
| Card | Content containers with header/body | `npx shadcn@latest add card` |
| Avatar | User profile images with fallback | `npx shadcn@latest add avatar` |
| DropdownMenu | Popover menus for actions | `npx shadcn@latest add dropdown-menu` |
| Separator | Visual dividers | `npx shadcn@latest add separator` |
| ScrollArea | Custom scrollbar styling | `npx shadcn@latest add scroll-area` |
| Direction | RTL/LTR direction management | `npx shadcn@latest add direction` |

All components configured with:
- RTL support enabled in `components.json` (`"rtl": true`)
- Design tokens from `globals.css` via CSS variable references
- Logical CSS properties for directional spacing/positioning
- Pointer cursor on interactive elements (`"pointer": true`)

## Data Models

### Environment Configuration

The application requires two environment variables for Supabase connectivity:

```typescript
interface EnvironmentVariables {
  NEXT_PUBLIC_SUPABASE_URL: string;      // Supabase project URL
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: string;  // Publishable (anon) key
}
```

**Storage**: `.env.local` (never committed)
**Template**: `.env.example` (committed with placeholder values)

**Example** (`.env.example`):
```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key-here
```

---

### Cookie State

Three cookies manage client-side state:

#### 1. Locale Cookie

```typescript
{
  name: 'locale',
  value: 'fr' | 'ar',
  default: 'fr',
  httpOnly: false,  // Accessible to client for next-intl
  sameSite: 'lax',
  path: '/'
}
```

**Purpose**: Stores user's language preference
**Set by**: LanguageMenu component on selection
**Read by**: next-intl middleware and DirectionProvider

---

#### 2. Sidebar Collapsed Cookie

```typescript
{
  name: 'sidebar-collapsed',
  value: 'true' | 'false',
  default: 'false',
  httpOnly: false,
  sameSite: 'lax',
  path: '/'
}
```

**Purpose**: Persists sidebar expanded/collapsed state
**Set by**: SidebarToggle component on click
**Read by**: Sidebar component on server render

---

#### 3. Theme Cookie

```typescript
{
  name: 'theme',
  value: 'light' | 'dark' | 'system',
  default: 'light',
  httpOnly: false,
  sameSite: 'lax',
  path: '/'
}
```

**Purpose**: Stores user's theme preference
**Set by**: next-themes library via ThemeMenu
**Read by**: next-themes provider

---

### Supabase Client Types

```typescript
// lib/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr';
import type { Database } from '@/types/database';

export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  );
}
```

```typescript
// lib/supabase/server.ts
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { Database } from '@/types/database';

export async function createClient() {
  const cookieStore = await cookies();
  
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Components cannot set cookies - ignore
          }
        },
      },
    }
  );
}
```

---

### Translation Message Structure

```typescript
// messages/fr.json
{
  "common": {
    "appName": "Transit DZ",
    "loading": "Chargement...",
    "error": "Erreur",
    "save": "Enregistrer",
    "cancel": "Annuler",
    "search": "Rechercher"
  },
  "nav": {
    "dashboard": "Tableau de bord",
    "files": "Dossiers",
    "clients": "Clients",
    "documents": "Documents",
    "authorisations": "Autorisations",
    "team": "Équipe",
    "notifications": "Notifications",
    "settings": "Paramètres",
    "audit": "Audit"
  },
  "theme": {
    "light": "Clair",
    "dark": "Sombre",
    "system": "Système"
  },
  "language": {
    "french": "Français",
    "arabic": "العربية"
  }
}
```

```typescript
// messages/ar.json
{
  "common": {
    "appName": "Transit DZ",
    "loading": "جاري التحميل...",
    "error": "خطأ",
    "save": "حفظ",
    "cancel": "إلغاء",
    "search": "بحث"
  },
  "nav": {
    "dashboard": "لوحة القيادة",
    "files": "الملفات",
    "clients": "العملاء",
    "documents": "الوثائق",
    "authorisations": "التراخيص",
    "team": "الفريق",
    "notifications": "الإشعارات",
    "settings": "الإعدادات",
    "audit": "سجل التدقيق"
  },
  "theme": {
    "light": "فاتح",
    "dark": "داكن",
    "system": "النظام"
  },
  "language": {
    "french": "Français",
    "arabic": "العربية"
  }
}
```

**ICU Plural Forms** (Arabic requires all 6):
```json
{
  "files": {
    "count": "{count, plural, =0 {لا توجد ملفات} one {ملف واحد} two {ملفان} few {# ملفات} many {# ملف} other {# ملف}}"
  }
}
```

---

### Format Utility Signatures

```typescript
// lib/format/money.ts
export function formatMoney(amount: number, locale: 'fr' | 'ar'): string;
// Example: formatMoney(123456.78, 'fr') → "123 456,78 DA"
// Example: formatMoney(123456.78, 'ar') → "123 456,78 د.ج"

// lib/format/numbers.ts
export function formatNumber(value: number, locale: 'fr' | 'ar'): string;
// Example: formatNumber(1234567, 'fr') → "1 234 567"

// lib/format/dates.ts
export function formatDate(
  date: Date | string,
  format: 'short' | 'long',
  locale: 'fr' | 'ar'
): string;
// Example: formatDate('2024-03-15', 'short', 'fr') → "15/03/2024"
// Example: formatDate('2024-03-15', 'long', 'ar') → "15 مارس 2024"

// lib/format/phones.ts
export function formatPhone(e164: string): string;
// Example: formatPhone('+213550123456') → "0550 12 34 56"

// lib/format/file-sizes.ts
export function formatFileSize(bytes: number, locale: 'fr' | 'ar'): string;
// Example: formatFileSize(1024000, 'fr') → "1,00 Mo"
```

---

### Preview Route Mock Context

```typescript
// app/preview/page.tsx mock data structure
interface MockContext {
  user: {
    name: string;
    email: string;
    avatar_url: string | null;
  };
  firm: {
    name: string;
    logo_url: string | null;
  };
  permissions: string[];  // Empty array in M0
  locale: 'fr' | 'ar';
  theme: 'light' | 'dark' | 'system';
}

// Example mock data
const mockContext: MockContext = {
  user: {
    name: 'Ahmed Benali',
    email: 'ahmed@example.dz',
    avatar_url: null,
  },
  firm: {
    name: 'Transit Express',
    logo_url: null,
  },
  permissions: [],
  locale: 'fr',
  theme: 'light',
};
```

## Error Handling

### Environment Variable Validation

**Strategy**: Fail fast at build time if required environment variables are missing

**Implementation**:
```typescript
// lib/supabase/client.ts
if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
  throw new Error('Missing environment variable: NEXT_PUBLIC_SUPABASE_URL');
}
if (!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
  throw new Error('Missing environment variable: NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
}
```

**Expected Errors**:
- Missing `.env.local` file → Clear error message directing to `.env.example`
- Malformed Supabase URL → Runtime error on first client creation
- Invalid publishable key → Supabase client creation fails with auth error

**Validation**: Requirements 5.6, 5.7, 5.8

---

### Cookie Operation Failures

**Strategy**: Graceful degradation - log errors but don't block rendering

**Implementation**:
```typescript
// lib/supabase/server.ts setAll wrapper
try {
  cookiesToSet.forEach(({ name, value, options }) =>
    cookieStore.set(name, value, options)
  );
} catch (error) {
  // Server Components can't set cookies - this is expected
  // Cookie will be set on next client-side navigation
}
```

**Expected Errors**:
- Server Component attempts cookie write → Silently caught, deferred to client
- Cookie quota exceeded → User warned, falls back to session storage (future)

**Validation**: Requirement 5.5

---

### Font Loading Failures

**Strategy**: System font fallback chain ensures text remains readable

**Implementation**:
```css
/* app/globals.css */
html {
  font-family: var(--font-plex-sans), system-ui, -apple-system, sans-serif;
}

html[lang="ar"] {
  font-family: var(--font-plex-arabic), var(--font-plex-sans), system-ui, sans-serif;
}
```

**Expected Errors**:
- Font file download fails → System fallback renders immediately (display: swap)
- Arabic font missing → Latin Plex Sans renders Arabic text (acceptable degradation)

**Validation**: Requirements 3.1, 3.2, 3.3, 3.5, 3.6

---

### Translation Missing Keys

**Strategy**: next-intl shows key path in development, falls back to key in production

**Implementation**:
```typescript
// lib/i18n/request.ts
export default getRequestConfig(async ({ locale }) => {
  return {
    messages: (await import(`@/messages/${locale}.json`)).default,
    onError: (error) => {
      if (process.env.NODE_ENV === 'development') {
        console.error('i18n error:', error);
      }
    },
    getMessageFallback: ({ key }) => key,
  };
});
```

**Expected Errors**:
- Missing translation key → Key path displayed (e.g., "nav.dashboard")
- Malformed ICU syntax → Error logged in development, raw string in production

**Validation**: Requirement 4.4

---

### Format Utility Input Validation

**Strategy**: Return safe fallback for invalid inputs, never throw

**Implementation**:
```typescript
// lib/format/money.ts
export function formatMoney(amount: number, locale: 'fr' | 'ar'): string {
  if (typeof amount !== 'number' || isNaN(amount)) {
    return locale === 'ar' ? '0,00 د.ج' : '0,00 DA';
  }
  // ... formatting logic
}

// lib/format/dates.ts
export function formatDate(
  date: Date | string,
  format: 'short' | 'long',
  locale: 'fr' | 'ar'
): string {
  const parsed = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(parsed.getTime())) {
    return '—';  // Em dash for invalid dates
  }
  // ... formatting logic
}
```

**Expected Errors**:
- Invalid date string → Returns `'—'` placeholder
- NaN or null amount → Returns `'0,00 DA'` or `'0,00 د.ج'`
- Invalid phone format → Returns original string unchanged

**Validation**: Requirements 6.1-6.5, 6.9, 6.10

---

### Responsive Layout Edge Cases

**Strategy**: Explicit breakpoint handling with mobile-first CSS

**Implementation**:
```css
/* Sidebar drawer trigger only visible < 1024px */
@media (max-width: 1023px) {
  .sidebar-drawer-trigger {
    display: block;
  }
  .sidebar-static {
    display: none;
  }
}

@media (min-width: 1024px) {
  .sidebar-drawer-trigger {
    display: none;
  }
  .sidebar-static {
    display: grid;
  }
}
```

**Expected Errors**:
- Viewport between 1023-1024px → Sidebar may flicker, resolved by using consistent breakpoint
- Zoom levels above 200% → Content may overflow, mitigated by fluid typography

**Validation**: Requirements 15.1-15.6

---

### Guard Test Failures

**Strategy**: Fail CI build if forbidden patterns detected

**Implementation**:
```typescript
// tests/guards/forbidden-classes.test.ts
describe('Forbidden CSS class guard', () => {
  it('should not contain physical direction classes', () => {
    const sourceFiles = globSync('**/*.{ts,tsx}', {
      cwd: process.cwd(),
      ignore: ['node_modules/**', '.next/**'],
    });
    
    const forbiddenPatterns = [
      /\bml-/g, /\bmr-/g, /\bpl-/g, /\bpr-/g,
      /\bleft-/g, /\bright-/g,
      /text-left\b/g, /text-right\b/g,
      /rounded-l\b/g, /rounded-r\b/g,
    ];
    
    sourceFiles.forEach((file) => {
      const content = readFileSync(file, 'utf-8');
      forbiddenPatterns.forEach((pattern) => {
        expect(content).not.toMatch(pattern);
      });
    });
  });
});
```

**Expected Errors**:
- Physical class detected → Test fails with file path and line number
- False positive (e.g., in comment or string) → Adjust pattern or add exception

**Validation**: Requirements 9.1-9.4

## Testing Strategy

### Test Types and Scope

M0 Foundation Setup uses **unit tests only** - no property-based testing, integration tests, or end-to-end tests. The foundation layer consists of:

1. **Configuration and infrastructure** (design tokens, fonts, Supabase clients) - not amenable to PBT
2. **Pure formatting functions** - suitable for unit tests with concrete examples
3. **Guard tests** - static analysis checks for code quality

**Why Property-Based Testing Does NOT Apply to M0**:

- **Design tokens**: CSS variable definitions have no input/output behavior to test
- **Font loading**: Side-effect only (loads fonts), no testable return value
- **Supabase clients**: Factory functions that create clients - configuration validation, not algorithmic logic
- **i18n setup**: Declarative configuration, tested by next-intl library itself
- **UI components**: React components require integration tests or visual regression tests, not PBT
- **Format utilities**: While these are pure functions, the input space is bounded and specific edge cases matter more than universal properties (e.g., month-end dates, negative amounts, edge phone formats)

**Testing Approach**:
- **Format utilities**: Example-based unit tests covering common cases and known edge cases
- **Guard tests**: Static code analysis to enforce architectural rules
- **Manual verification**: Visual inspection of preview route at specified viewports and locales

---

### Unit Tests: Format Utilities

**Framework**: Vitest 5.1.1 with React plugin

**Location**: `tests/format/*.test.ts`

**Coverage Requirements**:
- Each format utility module has a corresponding test file
- Test files cover: typical inputs, edge cases, locale-specific behavior
- Minimum 80% code coverage for `lib/format/*` directory

#### Money Formatting Tests

**File**: `tests/format/money.test.ts`

**Test Cases**:
```typescript
describe('formatMoney', () => {
  describe('French locale', () => {
    it('formats positive amounts with thousand separators', () => {
      expect(formatMoney(123456.78, 'fr')).toBe('123 456,78 DA');
    });
    
    it('formats zero amount', () => {
      expect(formatMoney(0, 'fr')).toBe('0,00 DA');
    });
    
    it('formats negative amounts', () => {
      expect(formatMoney(-1234.56, 'fr')).toBe('-1 234,56 DA');
    });
    
    it('rounds to two decimal places', () => {
      expect(formatMoney(123.456, 'fr')).toBe('123,46 DA');
    });
  });
  
  describe('Arabic locale', () => {
    it('formats amounts with Arabic currency symbol', () => {
      expect(formatMoney(123456.78, 'ar')).toBe('123 456,78 د.ج');
    });
    
    it('uses same number format as French', () => {
      expect(formatMoney(1234.56, 'ar')).toBe('1 234,56 د.ج');
    });
  });
  
  describe('Edge cases', () => {
    it('handles very large amounts', () => {
      expect(formatMoney(999999999.99, 'fr')).toBe('999 999 999,99 DA');
    });
    
    it('returns fallback for NaN', () => {
      expect(formatMoney(NaN, 'fr')).toBe('0,00 DA');
    });
    
    it('returns fallback for invalid input', () => {
      expect(formatMoney('invalid' as any, 'fr')).toBe('0,00 DA');
    });
  });
});
```

**Validates**: Requirements 6.1, 6.6, 6.8

---

#### Number Formatting Tests

**File**: `tests/format/numbers.test.ts`

**Test Cases**:
```typescript
describe('formatNumber', () => {
  it('formats integers with thousand separators (fr-DZ)', () => {
    expect(formatNumber(1234567, 'fr')).toBe('1 234 567');
  });
  
  it('formats decimals with comma separator', () => {
    expect(formatNumber(1234.56, 'fr')).toBe('1 234,56');
  });
  
  it('uses same format for Arabic locale', () => {
    expect(formatNumber(1234567, 'ar')).toBe('1 234 567');
  });
  
  it('handles negative numbers', () => {
    expect(formatNumber(-1234, 'fr')).toBe('-1 234');
  });
  
  it('handles zero', () => {
    expect(formatNumber(0, 'fr')).toBe('0');
  });
});
```

**Validates**: Requirements 6.2, 6.6

---

#### Date Formatting Tests

**File**: `tests/format/dates.test.ts`

**Test Cases**:
```typescript
describe('formatDate', () => {
  describe('Short format (dd/MM/yyyy)', () => {
    it('formats date strings correctly (French)', () => {
      expect(formatDate('2024-03-15', 'short', 'fr')).toBe('15/03/2024');
    });
    
    it('formats Date objects correctly (French)', () => {
      expect(formatDate(new Date('2024-03-15'), 'short', 'fr')).toBe('15/03/2024');
    });
    
    it('formats date strings correctly (Arabic)', () => {
      expect(formatDate('2024-03-15', 'short', 'ar')).toBe('15/03/2024');
    });
  });
  
  describe('Long format', () => {
    it('formats dates with month names (French)', () => {
      expect(formatDate('2024-03-15', 'long', 'fr')).toBe('15 mars 2024');
    });
    
    it('formats dates with Arabic month names', () => {
      expect(formatDate('2024-03-15', 'long', 'ar')).toBe('15 مارس 2024');
    });
  });
  
  describe('Edge cases', () => {
    it('handles month-end dates', () => {
      expect(formatDate('2024-02-29', 'short', 'fr')).toBe('29/02/2024'); // Leap year
      expect(formatDate('2024-04-30', 'short', 'fr')).toBe('30/04/2024');
    });
    
    it('handles year boundaries', () => {
      expect(formatDate('2024-01-01', 'short', 'fr')).toBe('01/01/2024');
      expect(formatDate('2024-12-31', 'short', 'fr')).toBe('31/12/2024');
    });
    
    it('handles midnight edge case', () => {
      const midnight = new Date('2024-03-15T00:00:00+01:00'); // Algiers timezone
      expect(formatDate(midnight, 'short', 'fr')).toBe('15/03/2024');
    });
    
    it('returns placeholder for invalid dates', () => {
      expect(formatDate('invalid', 'short', 'fr')).toBe('—');
      expect(formatDate('2024-13-45', 'short', 'fr')).toBe('—');
    });
  });
  
  describe('Timezone handling', () => {
    it('uses Africa/Algiers timezone explicitly', () => {
      // Test that dates are formatted in Algiers time, not UTC or browser local
      const utcDate = '2024-03-15T23:30:00Z'; // 11:30 PM UTC
      // Should display as 2024-03-16 in Algiers (UTC+1)
      expect(formatDate(utcDate, 'short', 'fr')).toBe('16/03/2024');
    });
  });
});
```

**Validates**: Requirements 6.3, 6.6, 6.7, 6.9, 7.3

---

#### Phone Formatting Tests

**File**: `tests/format/phones.test.ts`

**Test Cases**:
```typescript
describe('formatPhone', () => {
  it('formats Algerian mobile numbers from E.164', () => {
    expect(formatPhone('+213550123456')).toBe('0550 12 34 56');
  });
  
  it('formats Algerian landline numbers', () => {
    expect(formatPhone('+21321123456')).toBe('021 12 34 56');
  });
  
  it('handles numbers without country code', () => {
    expect(formatPhone('0550123456')).toBe('0550 12 34 56');
  });
  
  it('returns original for invalid formats', () => {
    expect(formatPhone('invalid')).toBe('invalid');
    expect(formatPhone('+1234')).toBe('+1234');
  });
});
```

**Validates**: Requirements 6.4, 6.10

---

#### File Size Formatting Tests

**File**: `tests/format/file-sizes.test.ts`

**Test Cases**:
```typescript
describe('formatFileSize', () => {
  describe('French locale', () => {
    it('formats bytes', () => {
      expect(formatFileSize(500, 'fr')).toBe('500 o');
    });
    
    it('formats kilobytes', () => {
      expect(formatFileSize(1024, 'fr')).toBe('1,00 Ko');
      expect(formatFileSize(1536, 'fr')).toBe('1,50 Ko');
    });
    
    it('formats megabytes', () => {
      expect(formatFileSize(1048576, 'fr')).toBe('1,00 Mo');
      expect(formatFileSize(5242880, 'fr')).toBe('5,00 Mo');
    });
    
    it('formats gigabytes', () => {
      expect(formatFileSize(1073741824, 'fr')).toBe('1,00 Go');
    });
  });
  
  describe('Arabic locale', () => {
    it('uses same number format with Arabic unit labels', () => {
      expect(formatFileSize(1024, 'ar')).toBe('1,00 كب');
      expect(formatFileSize(1048576, 'ar')).toBe('1,00 مب');
    });
  });
  
  it('handles zero bytes', () => {
    expect(formatFileSize(0, 'fr')).toBe('0 o');
  });
});
```

**Validates**: Requirements 6.5, 6.6

---

### Guard Tests: Code Quality

**Framework**: Vitest with file system scanning

**Location**: `tests/guards/forbidden-classes.test.ts`

**Purpose**: Enforce architectural rules by preventing forbidden CSS class patterns

**Implementation**:
```typescript
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { globSync } from 'glob';

describe('Code quality guards', () => {
  const sourceFiles = globSync('**/*.{ts,tsx}', {
    cwd: process.cwd(),
    ignore: ['node_modules/**', '.next/**', 'tests/**'],
  });

  describe('Forbidden physical CSS classes', () => {
    const forbiddenPatterns = [
      { pattern: /\bml-\d+/g, name: 'margin-left (use ms-* instead)' },
      { pattern: /\bmr-\d+/g, name: 'margin-right (use me-* instead)' },
      { pattern: /\bpl-\d+/g, name: 'padding-left (use ps-* instead)' },
      { pattern: /\bpr-\d+/g, name: 'padding-right (use pe-* instead)' },
      { pattern: /\bleft-\d+/g, name: 'left position (use start-* instead)' },
      { pattern: /\bright-\d+/g, name: 'right position (use end-* instead)' },
      { pattern: /text-left\b/g, name: 'text-left (use text-start instead)' },
      { pattern: /text-right\b/g, name: 'text-right (use text-end instead)' },
      { pattern: /rounded-l\b/g, name: 'rounded-left (use rounded-s instead)' },
      { pattern: /rounded-r\b/g, name: 'rounded-right (use rounded-e instead)' },
    ];

    forbiddenPatterns.forEach(({ pattern, name }) => {
      it(`should not contain ${name} in source files`, () => {
        const violations: Array<{ file: string; line: number }> = [];

        sourceFiles.forEach((file) => {
          const content = readFileSync(file, 'utf-8');
          const lines = content.split('\n');
          
          lines.forEach((line, index) => {
            if (pattern.test(line)) {
              violations.push({ file, line: index + 1 });
            }
          });
        });

        if (violations.length > 0) {
          const message = violations
            .map(({ file, line }) => `  ${file}:${line}`)
            .join('\n');
          throw new Error(
            `Found ${name} in:\n${message}\n\nUse logical properties for RTL support.`
          );
        }
      });
    });
  });
});
```

**Validates**: Requirements 9.1-9.4

---

### Manual Verification Tests

**Preview Route Visual Checklist** (`/preview`):

| Aspect | Test | Pass Criteria |
|--------|------|---------------|
| **Desktop Layout (1440px)** | Sidebar expanded | Sidebar 248px wide, all navigation visible |
| | Sidebar collapsed | Sidebar 64px wide, only icons visible |
| | Topbar layout | Breadcrumb, search, theme, language, user menu aligned |
| **Mobile Layout (390px)** | Sidebar drawer | Sidebar hidden, hamburger menu visible |
| | Drawer open | Sidebar slides in from start edge |
| | Topbar responsive | Search icon only, menus condensed |
| **French (LTR)** | Text direction | Sidebar on left, text flows left-to-right |
| | Navigation icons | Icons on left, text on right |
| | Active indicator | 3px teal border on left of active item |
| **Arabic (RTL)** | Text direction | Sidebar on right, text flows right-to-left |
| | Navigation icons | Icons on right, text on left |
| | Active indicator | 3px teal border on right of active item |
| **Light Theme** | Colors | Background #F5F7FA, card #FFFFFF, text #0E1A2B |
| | Sidebar | Navy #0B2239 background |
| **Dark Theme** | Colors | Background #0A1626, card #0F2036, text #E8EEF5 |
| | Sidebar | Navy #07111E background (darker) |
| **Accessibility** | Keyboard nav | Tab through all interactive elements |
| | Focus indicators | 2px blue outline on all focused elements |
| | Skip link | First tab stop goes to skip-to-content |
| | ARIA labels | Screen reader announces navigation items |

**Validates**: Requirements 11.1-11.12, 12.1-12.7, 14.1-14.6, 15.1-15.6, 16.1-16.7, 17.1-17.4

---

### Build-Time Checks

**TypeScript Strict Mode**:
```bash
pnpm typecheck
# Runs: next typegen && tsc --noEmit
```
- Generates route types from app directory structure
- Validates all TypeScript with strict: true
- Zero errors required for milestone completion

**ESLint**:
```bash
pnpm lint
# Runs: eslint .
```
- Next.js flat config with eslint-config-next
- Enforces React hooks rules, accessibility rules
- Zero errors required for milestone completion

**Vitest**:
```bash
pnpm test
# Runs: vitest run
```
- Executes all unit tests and guard tests
- All tests must pass for milestone completion
- Coverage report shows format utilities at >80%

**Production Build**:
```bash
pnpm build
# Runs: next build
```
- Builds optimized production bundle
- Validates all routes compile successfully
- No warnings or errors allowed

**Validates**: Requirements 13.1-13.8

---

### Test Execution Order

1. **Guard Tests** (fastest, fail-fast)
   - `tests/guards/forbidden-classes.test.ts`
   - Runs first to catch architectural violations early

2. **Format Utility Tests** (fast)
   - `tests/format/*.test.ts`
   - Unit tests with no external dependencies

3. **TypeScript Type Checking** (medium)
   - `next typegen && tsc --noEmit`
   - Validates all type definitions

4. **ESLint** (medium)
   - `eslint .`
   - Code quality and accessibility rules

5. **Production Build** (slow)
   - `next build`
   - Final compilation check

6. **Manual Preview Verification** (manual)
   - Visual inspection of `/preview` route
   - Performed by developer before milestone sign-off

---

### Continuous Integration Requirements

**Pre-commit** (future milestone):
- Run `pnpm lint` and `pnpm test` before allowing commits
- Prevents committing code that fails guard tests

**CI Pipeline** (future milestone):
- Run all checks in parallel where possible
- Fail build if any check fails
- Generate coverage report for format utilities

**Milestone M0 Completion Criteria**:
✅ All Vitest tests pass (`pnpm test`)
✅ No TypeScript errors (`pnpm typecheck`)
✅ No ESLint errors (`pnpm lint`)
✅ Production build succeeds (`pnpm build`)
✅ Manual verification checklist completed for `/preview` route
✅ All 18 requirements validated

---

## Implementation Guidance

### Phase 1: Project Foundation (1 hour)

**Step 1.1: Git Initialization**
```bash
git init
git add .
git commit -m "Initial commit: Next.js 16 with shadcn/ui"
```

**Step 1.2: Create .env.example**
```bash
# .env.example
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key-here
```

**Step 1.3: Update .gitignore**
Ensure these patterns exist:
```
node_modules/
.next/
.env*
!.env.example
```

**Validates**: Requirement 1

---

### Phase 2: Design System Implementation (1-1.5 hours)

**Step 2.1: Implement Design Tokens**

Create comprehensive `app/globals.css` with:
- Color tokens for light and dark themes (`:root` and `.dark`)
- Typography scale with Latin and Arabic overrides
- Spacing, shadow, motion tokens
- Tailwind `@theme inline` mappings

**Key CSS Structure**:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    /* Surface colors */
    --background: #F5F7FA;
    --foreground: #0E1A2B;
    /* ... all 60+ color tokens */
    
    /* Typography */
    --font-sans: var(--font-plex-sans), system-ui, sans-serif;
    
    /* Motion */
    --duration-fast: 120ms;
    --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
    /* ... */
  }
  
  .dark {
    /* Dark theme overrides */
    --background: #0A1626;
    --foreground: #E8EEF5;
    /* ... */
  }
  
  /* Arabic typography overrides */
  html[lang="ar"] {
    --font-sans: var(--font-plex-arabic), var(--font-plex-sans), system-ui, sans-serif;
  }
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  /* ... map all tokens to Tailwind */
}
```

**Step 2.2: Load Fonts in Root Layout**

```typescript
// app/layout.tsx
import { IBM_Plex_Sans, IBM_Plex_Sans_Arabic, IBM_Plex_Mono } from 'next/font/google';

const plexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  variable: '--font-plex-sans',
  display: 'swap',
  weight: ['400', '500', '600'],
});

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  variable: '--font-plex-arabic',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
});

const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  variable: '--font-plex-mono',
  display: 'swap',
  weight: ['400', '500'],
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html suppressHydrationWarning>
      <body className={`${plexSans.variable} ${plexArabic.variable} ${plexMono.variable}`}>
        {children}
      </body>
    </html>
  );
}
```

**Validates**: Requirements 2, 3

---

### Phase 3: Internationalization Setup (30 minutes)

**Step 3.1: Configure next-intl**

```typescript
// lib/i18n/request.ts
import { getRequestConfig } from 'next-intl/server';
import { cookies } from 'next/headers';

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const locale = cookieStore.get('locale')?.value || 'fr';

  return {
    locale,
    messages: (await import(`@/messages/${locale}.json`)).default,
  };
});
```

**Step 3.2: Create Message Files**

Create `messages/fr.json` and `messages/ar.json` with common, nav, theme, and language keys (see Data Models section for structure).

**Step 3.3: Wrap Root Layout with DirectionProvider**

```typescript
// app/layout.tsx
import { DirectionProvider } from '@/components/ui/direction';
import { getMessages } from 'next-intl/server';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = cookies().get('locale')?.value || 'fr';
  const messages = await getMessages();

  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} suppressHydrationWarning>
      <body className={`${plexSans.variable} ${plexArabic.variable} ${plexMono.variable}`}>
        <DirectionProvider>
          <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
            {children}
          </ThemeProvider>
        </DirectionProvider>
      </body>
    </html>
  );
}
```

**Validates**: Requirement 4

---

### Phase 4: Supabase Client Configuration (30 minutes)

**Step 4.1: Create Browser Client**

```typescript
// lib/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr';
import type { Database } from '@/types/database';

if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
  throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL environment variable');
}

if (!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
  throw new Error('Missing NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY environment variable');
}

export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
}
```

**Step 4.2: Create Server Client**

```typescript
// lib/supabase/server.ts
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { Database } from '@/types/database';

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Components cannot set cookies
          }
        },
      },
    }
  );
}
```

**Step 4.3: Create Proxy Session Helper**

```typescript
// lib/supabase/proxy.ts
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function refreshSession() {
  const cookieStore = await cookies();
  
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        },
      },
    }
  );

  await supabase.auth.getSession();
}
```

**Step 4.4: Create Root Proxy**

```typescript
// proxy.ts
import { refreshSession } from '@/lib/supabase/proxy';

export async function proxy() {
  await refreshSession();
  return Response.next();
}
```

**Step 4.5: Create Placeholder Database Types**

```typescript
// types/database.ts
export type Database = {
  public: {
    Tables: {};
    Views: {};
    Functions: {};
    Enums: {};
  };
};
```

**Validates**: Requirement 5

---

### Phase 5: Format Utilities and Tests (1.5 hours)

**Step 5.1: Implement Format Functions**

Create five format utility files in `lib/format/`:
- `money.ts`: Use `Intl.NumberFormat` with `fr-DZ` locale, append " DA" or " د.ج"
- `numbers.ts`: Use `Intl.NumberFormat` with `fr-DZ` locale
- `dates.ts`: Use `Intl.DateTimeFormat` with `Africa/Algiers` timezone; use `ar-DZ` for month names in Arabic
- `phones.ts`: Use `libphonenumber-js` to parse E.164 and format to national
- `file-sizes.ts`: Calculate KB/MB/GB with `Intl.NumberFormat`

**Example Implementation**:
```typescript
// lib/format/money.ts
export function formatMoney(amount: number, locale: 'fr' | 'ar'): string {
  if (typeof amount !== 'number' || isNaN(amount)) {
    return locale === 'ar' ? '0,00 د.ج' : '0,00 DA';
  }

  const formatted = new Intl.NumberFormat('fr-DZ', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

  return locale === 'ar' ? `${formatted} د.ج` : `${formatted} DA`;
}
```

**Step 5.2: Write Comprehensive Tests**

Create test files in `tests/format/` covering:
- Typical inputs
- Edge cases (month-end, leap year, midnight, negative amounts, zero, NaN)
- Locale-specific behavior
- Invalid input handling

**Validates**: Requirements 6, 7

---

### Phase 6: shadcn Component Installation (30 minutes)

**Step 6.1: Install Required Components**

```bash
npx shadcn@latest add button
npx shadcn@latest add card
npx shadcn@latest add avatar
npx shadcn@latest add dropdown-menu
npx shadcn@latest add separator
npx shadcn@latest add scroll-area
npx shadcn@latest add direction
```

**Step 6.2: Verify RTL Configuration**

Check `components.json`:
```json
{
  "rtl": true,
  "pointer": true,
  "style": "default",
  "tailwind": {
    "baseColor": "slate"
  }
}
```

**Step 6.3: Restyle Components with Design Tokens**

Update installed components to use CSS variables from `globals.css` instead of hardcoded Tailwind classes. Example:

```typescript
// components/ui/button.tsx
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 ...",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary-hover",
        destructive: "bg-destructive text-destructive-foreground",
        // ... use tokens, not bg-blue-500
      }
    }
  }
);
```

**Validates**: Requirement 10

---

### Phase 7: AppShell Components (1.5 hours)

**Step 7.1: Build Sidebar Component**

```typescript
// components/layout/sidebar.tsx
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Home, FileText, Users, FileCheck, Shield, Users2, Bell, Settings, FileSearch } from 'lucide-react';

interface SidebarProps {
  isCollapsed: boolean;
  currentPath: string;
}

export function Sidebar({ isCollapsed, currentPath }: SidebarProps) {
  const navGroups = [
    {
      label: 'WORK',
      items: [
        { icon: Home, label: 'Dashboard', href: '/dashboard' },
        { icon: FileText, label: 'Files', href: '/files' },
        { icon: Users, label: 'Clients', href: '/clients' },
      ],
    },
    {
      label: 'CHECKS',
      items: [
        { icon: FileCheck, label: 'Documents', href: '/documents' },
        { icon: Shield, label: 'Authorisations', href: '/authorisations' },
      ],
    },
    // ... TEAM and ADMIN groups
  ];

  return (
    <div
      className={cn(
        "flex h-full flex-col bg-sidebar border-e border-sidebar-border",
        isCollapsed ? "w-16" : "w-62"
      )}
    >
      {/* Header */}
      <div className="flex h-14 items-center gap-2 border-b border-sidebar-border px-4">
        {!isCollapsed && (
          <>
            <div className="size-8 rounded bg-sidebar-primary" />
            <span className="text-sm font-medium text-sidebar-foreground">Transit Express</span>
          </>
        )}
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1">
        <nav className="space-y-1 p-2">
          {navGroups.map((group) => (
            <div key={group.label} className="space-y-1">
              {!isCollapsed && (
                <span className="px-3 text-xs font-semibold uppercase tracking-wider text-sidebar-muted">
                  {group.label}
                </span>
              )}
              {group.items.map((item) => {
                const isActive = currentPath === item.href;
                return (
                  <Button
                    key={item.href}
                    variant="ghost"
                    className={cn(
                      "w-full justify-start gap-3",
                      isActive && "bg-sidebar-active border-s-2 border-teal"
                    )}
                    asChild
                  >
                    <a href={item.href}>
                      <item.icon className="size-5" />
                      {!isCollapsed && <span>{item.label}</span>}
                    </a>
                  </Button>
                );
              })}
              {!isCollapsed && <Separator className="my-2" />}
            </div>
          ))}
        </nav>
      </ScrollArea>

      {/* Footer - User Profile */}
      <div className="border-t border-sidebar-border p-4">
        {/* User avatar and name */}
      </div>
    </div>
  );
}
```

**Step 7.2: Build Topbar Component**

```typescript
// components/layout/topbar.tsx
import { Button } from '@/components/ui/button';
import { Search } from 'lucide-react';

interface TopbarProps {
  breadcrumbs: Array<{ label: string; href?: string }>;
}

export function Topbar({ breadcrumbs }: TopbarProps) {
  return (
    <header className="flex h-14 items-center gap-4 border-b border-border bg-card px-4">
      {/* Drawer toggle for mobile */}
      <Button variant="ghost" size="icon" className="lg:hidden">
        <Menu className="size-5" />
      </Button>

      {/* Breadcrumb */}
      <nav className="flex flex-1 items-center gap-2">
        {breadcrumbs.map((crumb, i) => (
          <Fragment key={i}>
            {i > 0 && <span className="text-muted-foreground">/</span>}
            {crumb.href ? (
              <a href={crumb.href} className="text-sm hover:underline">
                {crumb.label}
              </a>
            ) : (
              <span className="text-sm font-medium">{crumb.label}</span>
            )}
          </Fragment>
        ))}
      </nav>

      {/* Actions */}
      <Button variant="ghost" size="icon">
        <Search className="size-5" />
      </Button>
      <LanguageMenu />
      <ThemeMenu />
      <UserMenu />
    </header>
  );
}
```

**Step 7.3: Build Client Interactive Components**

Create `sidebar-toggle.tsx`, `language-menu.tsx`, `theme-menu.tsx` as 'use client' components that:
- Read state from cookies/hooks
- Update state on interaction
- Call `router.refresh()` to re-render server components with new state

**Step 7.4: Compose AppShell**

```typescript
// components/layout/app-shell.tsx
import { cookies } from 'next/headers';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';

interface AppShellProps {
  children: React.ReactNode;
}

export async function AppShell({ children }: AppShellProps) {
  const cookieStore = await cookies();
  const isCollapsed = cookieStore.get('sidebar-collapsed')?.value === 'true';

  return (
    <div className="flex h-screen">
      <Sidebar isCollapsed={isCollapsed} currentPath="/dashboard" />
      <div className="flex flex-1 flex-col">
        <Topbar breadcrumbs={[{ label: 'Dashboard' }]} />
        <main className="flex-1 overflow-auto p-6">{children}</main>
      </div>
    </div>
  );
}
```

**Validates**: Requirements 11, 17

---

### Phase 8: Preview Route (30 minutes)

**Step 8.1: Create Preview Page**

```typescript
// app/preview/page.tsx
import { AppShell } from '@/components/layout/app-shell';

export default function PreviewPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-h1 font-semibold">AppShell Preview</h1>
        <p className="text-body text-muted-foreground">
          This page demonstrates the application shell before database integration.
        </p>
        
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Light Theme</CardTitle>
            </CardHeader>
            <CardContent>
              <p>Toggle the theme menu to switch between light and dark modes.</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>RTL Support</CardTitle>
            </CardHeader>
            <CardContent>
              <p>Toggle the language menu to switch between French and Arabic.</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Responsive Design</CardTitle>
            </CardHeader>
            <CardContent>
              <p>Resize the browser to see responsive behavior at different breakpoints.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
```

**Validates**: Requirement 12

---

### Phase 9: Testing Infrastructure (1 hour)

**Step 9.1: Configure Vitest**

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',
    globals: true,
    setupFiles: [],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
});
```

**Step 9.2: Write Format Utility Tests**

Create all test files in `tests/format/` as specified in Testing Strategy section.

**Step 9.3: Write Guard Tests**

Create `tests/guards/forbidden-classes.test.ts` as specified in Testing Strategy section.

**Step 9.4: Run Tests and Verify**

```bash
pnpm test
# All tests should pass
```

**Validates**: Requirements 7, 9, 18

---

### Phase 10: Quality Checks and Documentation (30 minutes)

**Step 10.1: Create queries/README.md**

```markdown
# SQL Files

This directory contains SQL files to be run in the Supabase SQL editor.

## M0 Foundation Setup

No SQL files in this milestone. Database schema begins in M1.

## Execution Order

SQL files should be run in numeric order: 000, 001, 002, etc.

## Conventions

- Enum types defined in 001_types_helpers.sql
- Helper functions prefixed with `private.`
- RLS policies in 010_rls_policies.sql
```

**Step 10.2: Run All Quality Checks**

```bash
pnpm typecheck  # Next typegen + TypeScript strict mode
pnpm lint       # ESLint with Next.js config
pnpm test       # Vitest unit and guard tests
pnpm build      # Production build
```

All must pass with zero errors.

**Step 10.3: Manual Preview Verification**

1. Start dev server: `pnpm dev`
2. Navigate to `http://localhost:3000/preview`
3. Complete manual verification checklist (see Testing Strategy section)
4. Test at 1440px and 390px viewports
5. Test in French and Arabic
6. Test light and dark themes
7. Test keyboard navigation

**Validates**: Requirements 8, 13, 14, 15, 16

---

### Phase 11: Git Commit

```bash
git add .
git commit -m "Complete M0 Foundation Setup

- Implement design token system with light/dark themes
- Load IBM Plex fonts (Sans, Arabic, Mono)
- Configure next-intl with locale cookie
- Set up Supabase clients (browser, server, proxy)
- Create format utilities with comprehensive tests
- Install shadcn components with RTL support
- Build AppShell with Sidebar and Topbar
- Create preview route for shell verification
- Configure Vitest with guard tests
- All quality checks passing"
```

---

## Milestone Completion Checklist

Before considering M0 complete, verify:

- [ ] All 18 requirements have acceptance criteria validated
- [ ] `pnpm test` passes (format utilities + guard tests)
- [ ] `pnpm typecheck` passes (zero TypeScript errors)
- [ ] `pnpm lint` passes (zero ESLint errors)
- [ ] `pnpm build` succeeds (production build)
- [ ] `/preview` route renders correctly at 1440px and 390px
- [ ] French and Arabic display correctly with proper direction
- [ ] Light and dark themes apply correctly
- [ ] Sidebar collapses/expands and persists state
- [ ] All navigation items render with proper icons
- [ ] Keyboard navigation works (tab through interactive elements)
- [ ] Focus indicators visible on all focusable elements
- [ ] No console errors in browser
- [ ] `.env.example` committed, `.env.local` not committed
- [ ] Git repository initialized with proper `.gitignore`
- [ ] `queries/README.md` exists
- [ ] All design tokens in `globals.css` match specification
- [ ] No physical CSS classes (guard test passes)

---

## Dependencies on Future Milestones

M0 provides foundational infrastructure for all subsequent milestones:

**M1 (Accounts, Firm & Team)** depends on:
- Supabase clients for authentication
- Format utilities for displaying user data
- AppShell for authenticated layout
- i18n infrastructure for auth pages
- Design tokens for consistent styling

**M2-M8** depend on:
- All M0 infrastructure as base layer
- AppShell provides navigation to all feature routes
- Format utilities used throughout application
- Guard tests ensure code quality in future modules

**No blockers**: M0 has no dependencies on other milestones and can be completed independently.
