# Implementation Plan: M0 Foundation Setup

## Overview

This milestone establishes the foundational infrastructure layer for Transit DZ: design tokens, typography, internationalization, database client configuration, format utilities, testing infrastructure, and an application shell that can be previewed before database integration. The implementation follows a CSS-first approach with Tailwind 4, uses logical CSS properties exclusively for RTL support, and builds everything as Server Components by default with minimal client interactivity.

## Tasks

- [x] 1. Initialize project foundation and Git repository
  - Initialize Git repository with appropriate .gitignore rules
  - Create .env.example file with Supabase environment variable placeholders
  - Ensure node_modules, .next, and .env* (except .env.example) are ignored
  - Make initial commit
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [x] 2. Implement design token system
  - [x] 2.1 Create comprehensive app/globals.css with all design tokens
    - Define 60+ color tokens for light theme (:root) with exact hex values
    - Define 60+ color tokens for dark theme (.dark) with exact hex values
    - Include surface, brand, status, channel, chart, and sidebar token categories
    - Define typography scale tokens for both Latin and Arabic with size/line-height/weight
    - Define spacing, shadow, motion duration, and easing tokens as CSS variables
    - Add Tailwind @theme inline mappings for all CSS variable tokens
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [x] 2.2 Add Arabic typography overrides
    - Create [lang="ar"] selector with Arabic-first font stack
    - Override typography scale sizes and line-heights for Arabic
    - Ensure overline is not uppercase in Arabic (uppercase with letter-spacing only for French)
    - _Requirements: 2.6, 3.6, 3.8, 3.9_

- [x] 3. Configure fonts and root layout
  - [x] 3.1 Load IBM Plex fonts in app/layout.tsx
    - Load IBM Plex Sans with variable weight for Latin text using next/font
    - Load IBM Plex Sans Arabic with weights 400, 500, 600, 700 using next/font
    - Load IBM Plex Mono with weights 400, 500 for identifiers using next/font
    - Set display: swap on all font definitions
    - Create CSS variables --font-plex-sans, --font-plex-arabic, --font-plex-mono
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

  - [x] 3.2 Set up root layout with theme and direction providers
    - Wrap application in next-themes ThemeProvider with light default theme
    - Wrap application in shadcn DirectionProvider with lang and dir attributes
    - Apply font CSS variables to body element
    - Set HTML lang and dir attributes based on active locale from cookie
    - Add suppressHydrationWarning to html element for theme support
    - _Requirements: 4.3, 14.1, 14.2, 14.5, 14.6, 16.4, 17.1, 17.2, 17.3, 17.4_

- [x] 4. Set up internationalization infrastructure
  - [x] 4.1 Configure next-intl with locale cookie management
    - Create lib/i18n/request.ts with next-intl configuration
    - Configure French (fr) as default locale and Arabic (ar) as available locale
    - Read locale preference from 'locale' cookie
    - Configure ICU message format support with plural forms
    - Add error handling for missing translation keys
    - _Requirements: 4.1, 4.2, 4.5, 4.6_

  - [x] 4.2 Create translation message files
    - Create messages/fr.json with common, nav, theme, and language keys
    - Create messages/ar.json with common, nav, theme, and language keys
    - Include ICU plural forms for Arabic (all six: zero, one, two, few, many, other)
    - _Requirements: 4.4, 4.5_

- [x] 5. Configure Supabase clients for all contexts
  - [x] 5.1 Create browser Supabase client
    - Create lib/supabase/client.ts exporting createClient function
    - Use createBrowserClient from @supabase/ssr
    - Validate NEXT_PUBLIC_SUPABASE_URL environment variable with clear error message
    - Validate NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY environment variable with clear error message
    - Import Database type from types/database.ts for type safety
    - _Requirements: 5.1, 5.6, 5.7, 5.8_

  - [x] 5.2 Create server Supabase client
    - Create lib/supabase/server.ts exporting async createClient function
    - Use createServerClient from @supabase/ssr with cookies() store
    - Implement getAll and setAll cookie methods
    - Wrap setAll in try-catch block for Server Component compatibility
    - Import Database type from types/database.ts for type safety
    - _Requirements: 5.2, 5.5_

  - [x] 5.3 Create proxy session refresh logic
    - Create lib/supabase/proxy.ts with session refresh helper function
    - Create proxy.ts at project root that calls session helper
    - Export proxy function that refreshes session and handles redirects
    - _Requirements: 5.3, 5.4_

  - [x] 5.4 Create placeholder database types file
    - Create types/database.ts with empty Database type structure
    - Include placeholder for Tables, Views, Functions, and Enums
    - Add comment that this will be populated in M1
    - _Requirements: 5.6_

- [x] 6. Checkpoint - Verify foundation setup
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Implement format utility functions
  - [x] 7.1 Create money formatting utility
    - Create lib/format/money.ts with formatMoney function
    - Use fr-DZ locale for all numeric formatting in both French and Arabic
    - Format amounts with two decimals followed by space and "DA" (French) or "د.ج" (Arabic)
    - Return safe fallback for invalid inputs (NaN, non-numbers)
    - _Requirements: 6.1, 6.6, 6.8_

  - [x] 7.2 Create number formatting utility
    - Create lib/format/numbers.ts with formatNumber function
    - Use fr-DZ locale for thousand separators and decimal formatting
    - Use same format for both French and Arabic locales
    - _Requirements: 6.2, 6.6_

  - [x] 7.3 Create date formatting utility
    - Create lib/format/dates.ts with formatDate function
    - Support 'short' format (dd/MM/yyyy) and 'long' format with month names
    - Use fr-DZ locale for short format in both languages
    - Use ar-DZ locale only for month names in Arabic long format
    - Always use Africa/Algiers timezone explicitly for all date operations
    - Return em dash placeholder (—) for invalid dates
    - _Requirements: 6.3, 6.6, 6.7, 6.9_

  - [x] 7.4 Create phone formatting utility
    - Create lib/format/phones.ts with formatPhone function
    - Use libphonenumber-js to parse E.164 format phone numbers
    - Format to national display format (0550 12 34 56)
    - Return original string unchanged for invalid phone formats
    - _Requirements: 6.4, 6.10_

  - [x] 7.5 Create file size formatting utility
    - Create lib/format/file-sizes.ts with formatFileSize function
    - Calculate and format bytes into human-readable sizes (o, Ko, Mo, Go)
    - Use fr-DZ locale for number formatting
    - Use appropriate unit labels for French and Arabic locales
    - _Requirements: 6.5, 6.6_

- [ ] 8. Write comprehensive format utility tests
  - [ ]* 8.1 Write money formatting tests
    - Create tests/format/money.test.ts with Vitest test cases
    - Test positive amounts, zero, negative amounts, rounding to two decimals
    - Test French locale with "DA" suffix and Arabic locale with "د.ج" suffix
    - Test edge cases: very large amounts, NaN, invalid input types
    - Verify correct use of fr-DZ locale for numeric formatting
    - _Requirements: 6.1, 6.6, 6.8, 7.1_

  - [ ]* 8.2 Write number formatting tests
    - Create tests/format/numbers.test.ts with Vitest test cases
    - Test integers with thousand separators using fr-DZ format
    - Test decimals with comma separator
    - Test that Arabic locale uses same format as French
    - Test negative numbers and zero
    - _Requirements: 6.2, 6.6, 7.2_

  - [ ]* 8.3 Write date formatting tests
    - Create tests/format/dates.test.ts with Vitest test cases
    - Test short format (dd/MM/yyyy) for both French and Arabic
    - Test long format with French month names and Arabic month names
    - Test edge cases: month-end dates, leap year, year boundaries, midnight
    - Test timezone handling (Africa/Algiers) with UTC dates
    - Test invalid date strings return placeholder (—)
    - _Requirements: 6.3, 6.6, 6.7, 6.9, 7.3_

  - [ ]* 8.4 Write phone formatting tests
    - Create tests/format/phones.test.ts with Vitest test cases
    - Test Algerian mobile number formatting from E.164
    - Test Algerian landline number formatting
    - Test numbers without country code
    - Test invalid formats return original string
    - _Requirements: 6.4, 6.10, 7.4_

  - [ ]* 8.5 Write file size formatting tests
    - Create tests/format/file-sizes.test.ts with Vitest test cases
    - Test bytes, kilobytes, megabytes, gigabytes formatting
    - Test French locale with "o", "Ko", "Mo", "Go" labels
    - Test Arabic locale uses same number format with Arabic unit labels
    - Test zero bytes edge case
    - _Requirements: 6.5, 6.6, 7.5_

- [x] 9. Configure Vitest testing infrastructure
  - [x] 9.1 Create Vitest configuration file
    - Create vitest.config.ts with React plugin support
    - Configure path aliases to match TypeScript (@/ alias)
    - Set test environment to Node.js
    - Enable UI mode for interactive test running
    - _Requirements: 18.1, 18.2, 18.3, 18.4_

  - [ ]* 9.2 Write guard test for forbidden CSS classes
    - Create tests/guards/forbidden-classes.test.ts with Vitest
    - Scan source files in app/, components/, and lib/ directories
    - Fail on physical direction classes (ml-, mr-, pl-, pr-, left-, right-, text-left, text-right, rounded-l, rounded-r)
    - Use glob to find all TypeScript and TSX files
    - Report violations with file path and line number
    - _Requirements: 9.1, 9.2, 9.3, 9.4_

  - [ ]* 9.3 Run all tests and verify they pass
    - Execute pnpm test to run all Vitest tests
    - Verify all format utility tests pass
    - Verify guard test passes for all source files
    - _Requirements: 7.6, 18.5_

- [x] 10. Install and configure shadcn/ui components
  - [x] 10.1 Verify shadcn CLI project setup
    - Verify components.json has rtl: true and pointer: true settings
    - Verify Radix base is configured correctly
    - _Requirements: 10.8_

  - [x] 10.2 Install required shadcn components
    - Install button component (npx shadcn@latest add button)
    - Install card component (npx shadcn@latest add card)
    - Install avatar component (npx shadcn@latest add avatar)
    - Install dropdown-menu component (npx shadcn@latest add dropdown-menu)
    - Install separator component (npx shadcn@latest add separator)
    - Install scroll-area component (npx shadcn@latest add scroll-area)
    - Install direction component (npx shadcn@latest add direction)
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7_

  - [ ] 10.3 Restyle components with design tokens
    - Update all installed components to use CSS variables from globals.css
    - Replace hardcoded Tailwind colors with design token references
    - Ensure all components use logical CSS properties for RTL support
    - _Requirements: 10.9_

- [x] 11. Checkpoint - Verify components and tests
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 12. Build custom Sidebar component
  - [x] 12.1 Create Sidebar component structure
    - Create components/layout/sidebar.tsx as Server Component
    - Implement 248px width when expanded, 64px when collapsed
    - Apply navy background color using --sidebar tokens
    - Read collapse state from 'sidebar-collapsed' cookie
    - Create semantic nav element with ARIA landmarks
    - _Requirements: 11.2, 11.4, 11.5, 11.11_

  - [x] 12.2 Implement Sidebar navigation groups
    - Display placeholder logo and firm name in sidebar header
    - Create navigation groups: Work, Checks, Team, Admin with overline labels
    - Style navigation items with icons from lucide-react
    - Style active items with --sidebar-active background and 3px teal start border
    - Use ScrollArea for navigation content
    - _Requirements: 11.6, 11.7, 11.8_

  - [-] 12.3 Add Sidebar responsive behavior
    - Implement drawer behavior below 1024px viewport width
    - Create hamburger menu button for mobile that toggles drawer
    - Ensure drawer slides in from start edge (left in LTR, right in RTL)
    - _Requirements: 11.9_

  - [-] 12.4 Create SidebarToggle client component
    - Create components/layout/sidebar-toggle.tsx as 'use client' component
    - Implement collapse/expand button with ChevronLeft/ChevronRight icons
    - On click, set 'sidebar-collapsed' cookie and call router.refresh()
    - Icons should flip direction in RTL (ChevronRight when expanded in RTL)
    - _Requirements: 11.5_

- [ ] 13. Build Topbar component
  - [x] 13.1 Create Topbar structure
    - Create components/layout/topbar.tsx as Server Component
    - Implement 56px fixed height with bg-card background
    - Add border-b with border-border color
    - Use flexbox layout with space-between alignment
    - Add 16px horizontal padding
    - Use semantic header element
    - _Requirements: 11.3, 11.11_

  - [-] 13.2 Implement Topbar breadcrumb navigation
    - Create breadcrumb component at start of topbar
    - Render breadcrumb items as links (except last item as text)
    - Separate items with "/" separator
    - _Requirements: 11.10_

  - [ ] 13.3 Add Topbar action buttons
    - Add search button in center of topbar
    - Create placeholder for user menu at end of topbar
    - Ensure proper spacing between all topbar elements
    - _Requirements: 11.10_

  - [~] 13.4 Create LanguageMenu client component
    - Create components/layout/language-menu.tsx as 'use client' component
    - Display current locale flag/code in button
    - Create dropdown menu with Français (FR) and العربية (AR) options
    - On selection, set 'locale' cookie and call router.refresh()
    - _Requirements: 4.7_

  - [~] 13.5 Create ThemeMenu client component
    - Create components/layout/theme-menu.tsx as 'use client' component
    - Use next-themes useTheme hook to access theme state
    - Display current theme icon (Sun/Moon/Monitor) in button
    - Create dropdown menu with Light, Dark, and System options
    - On selection, call setTheme() from next-themes
    - _Requirements: 14.3, 14.4_

- [ ] 14. Compose AppShell layout wrapper
  - [~] 14.1 Create AppShell component
    - Create components/layout/app-shell.tsx as Server Component
    - Read sidebar-collapsed state from cookie
    - Use CSS Grid layout with sidebar column and main content column
    - Compose Sidebar and Topbar components
    - Pass children as main content area
    - Wrap main content in semantic main element
    - _Requirements: 11.1_

  - [~] 14.2 Add skip-to-content link for accessibility
    - Create skip link as first focusable element in AppShell
    - Position skip link off-screen by default, visible on focus
    - Link should jump to main content area
    - Show 2px focus outline with 2px offset on focus
    - _Requirements: 11.12, 16.2, 16.3, 16.6_

  - [~] 14.3 Ensure AppShell accessibility foundations
    - Verify all interactive elements have minimum 24x24px touch targets
    - Ensure keyboard navigation works between sidebar items
    - Verify semantic HTML landmarks are properly used
    - _Requirements: 16.1, 16.5, 16.7_

- [ ] 15. Create preview route for shell testing
  - [~] 15.1 Create /preview route with AppShell
    - Create app/preview/page.tsx that renders AppShell
    - Provide mock context data (user name, firm name, permissions array)
    - Display preview content explaining shell functionality
    - Create placeholder cards demonstrating theme switching and language switching
    - _Requirements: 12.1, 12.2, 12.3, 12.7_

  - [~] 15.2 Verify preview route renders correctly
    - Test preview route at 1440px viewport width (desktop)
    - Test preview route at 390px viewport width (mobile)
    - Verify sidebar collapse and drawer behavior work correctly
    - _Requirements: 12.4, 12.5, 12.6, 15.1, 15.2, 15.3, 15.4, 15.5, 15.6_

- [x] 16. Create queries folder structure
  - [x] 16.1 Create queries directory and README
    - Create queries/ directory at project root
    - Create queries/README.md explaining SQL file execution order and conventions
    - Document that M0 contains no SQL files (database setup begins in M1)
    - Explain sql:bundle script convention for combining SQL files
    - _Requirements: 8.1, 8.2, 8.3, 8.4_

- [ ] 17. Configure build and quality scripts
  - [~] 17.1 Verify npm scripts in package.json
    - Verify dev script runs Next.js development server
    - Verify build script runs Next.js production build
    - Verify lint script runs ESLint on all source files
    - Verify typecheck script runs next typegen followed by tsc --noEmit
    - Verify test script runs Vitest tests
    - Verify format script runs Prettier
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6_

  - [~] 17.2 Run all quality checks and ensure they pass
    - Run pnpm typecheck and ensure no TypeScript errors
    - Run pnpm lint and ensure no ESLint errors
    - Run pnpm test and ensure all tests pass
    - Run pnpm build and ensure production build succeeds
    - _Requirements: 13.7, 13.8_

- [ ] 18. Final verification and Git commit
  - [~] 18.1 Perform manual preview verification
    - Start dev server and navigate to /preview route
    - Test French (LTR) layout and Arabic (RTL) layout
    - Test light theme and dark theme appearance
    - Test responsive behavior at 1440px and 390px viewports
    - Test sidebar collapse/expand functionality
    - Test language menu switches between French and Arabic
    - Test theme menu switches between light, dark, and system
    - Test keyboard navigation through interactive elements
    - Verify skip-to-content link appears on first tab
    - Verify 24px gutters on desktop and 16px gutters on mobile
    - _Requirements: 15.1-15.6, 16.1-16.7_

  - [~] 18.2 Verify all 18 requirements are satisfied
    - Review requirements document and confirm all acceptance criteria met
    - Ensure no horizontal scrolling at any supported viewport width
    - Confirm all WCAG AA contrast ratios are met
    - Verify all color contrast ratios meet WCAG AA standards
    - _Requirements: 2.5, 15.6_

  - [~] 18.3 Commit M0 Foundation Setup milestone
    - Stage all files with git add
    - Create commit with descriptive message covering all implemented features
    - Update docs/PROGRESS.md with M0 completion status
    - _Requirements: 1.1_

## Notes

- Tasks marked with `*` are optional test-related sub-tasks and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at logical breaks
- Property-based tests are NOT applicable to M0 (foundation layer is configuration and infrastructure, not algorithmic logic)
- Unit tests validate format utilities with concrete examples and edge cases
- Guard tests enforce architectural rules (logical CSS properties only)
- Manual verification required for preview route at specified viewports and locales
- All quality checks (typecheck, lint, test, build) must pass before milestone completion

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "3.1", "4.1", "5.1"] },
    { "id": 2, "tasks": ["2.2", "3.2", "4.2", "5.2", "7.1", "9.1", "10.1", "16.1"] },
    { "id": 3, "tasks": ["5.3", "5.4", "7.2", "7.3", "7.4", "7.5", "8.1", "10.2"] },
    { "id": 4, "tasks": ["8.2", "8.3", "8.4", "8.5", "9.2", "10.3"] },
    { "id": 5, "tasks": ["9.3", "12.1"] },
    { "id": 6, "tasks": ["12.2", "13.1"] },
    { "id": 7, "tasks": ["12.3", "12.4", "13.2", "13.3"] },
    { "id": 8, "tasks": ["13.4", "13.5", "14.1"] },
    { "id": 9, "tasks": ["14.2", "14.3"] },
    { "id": 10, "tasks": ["15.1"] },
    { "id": 11, "tasks": ["15.2", "17.1"] },
    { "id": 12, "tasks": ["17.2"] },
    { "id": 13, "tasks": ["18.1", "18.2"] },
    { "id": 14, "tasks": ["18.3"] }
  ]
}
```
