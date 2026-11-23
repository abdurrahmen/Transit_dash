# Requirements Document: M0 Foundation Setup

## Introduction

This document specifies the requirements for the M0 Foundation Setup milestone of the Transit DZ project. Transit DZ is a back-office web application for Algerian customs brokers (transitaires) to manage client files, documents, ministry authorisations, deadlines, and team permissions with full bilingual support (French/Arabic with RTL).

M0 establishes the foundational layer of the application including project structure, design system implementation, internationalization infrastructure, database client configuration, formatting utilities, testing infrastructure, and an application shell that can be previewed before the database exists.

## Glossary

- **Foundation_Layer**: The core infrastructure components required before feature development, including design tokens, fonts, theme configuration, internationalization setup, and utility functions
- **Design_System**: The comprehensive set of design tokens, typography scales, color palettes, spacing rules, and motion definitions that ensure visual consistency
- **RTL**: Right-to-left text direction support for Arabic language
- **next-intl**: Internationalization library for Next.js that manages translations and locale handling
- **Supabase_Client**: Browser, server, and proxy configurations for connecting to Supabase backend
- **Format_Utilities**: Helper functions for consistent formatting of money, numbers, dates, phones, and file sizes
- **Guard_Tests**: Automated tests that prevent forbidden patterns such as physical CSS classes
- **AppShell**: The main application layout structure including sidebar and topbar components
- **Preview_Route**: A temporary route that displays the application shell with mock context before database integration

## Requirements

### Requirement 1: Project Structure and Git Initialization

**User Story:** As a developer, I want a properly initialized Git repository with appropriate ignore rules, so that version control is set up correctly from the start

#### Acceptance Criteria

1. THE System SHALL initialize a Git repository in the project root
2. THE System SHALL create a `.gitignore` file that excludes `node_modules`, `.next`, and `.env*` files except `.env.example`
3. THE System SHALL commit `.env.example` to version control
4. THE System SHALL never commit `.env.local` or other environment files containing secrets

### Requirement 2: Design Token Implementation

**User Story:** As a designer, I want all design tokens defined in CSS variables, so that the visual system is consistent and maintainable

#### Acceptance Criteria

1. THE System SHALL define all color tokens in `app/globals.css` for both light (`:root`) and dark (`.dark`) themes with exact hex values as specified
2. THE System SHALL define typography scale tokens for both Latin and Arabic with size, line-height, and weight specifications
3. THE System SHALL define spacing, shadow, motion duration, and easing tokens as CSS variables
4. THE System SHALL map all CSS variable tokens to Tailwind classes using `@theme inline`
5. THE System SHALL ensure all color contrast ratios meet WCAG AA standards (text 4.5:1, UI elements 3:1)
6. WHERE typography tokens are used in Arabic, THE System SHALL apply language-specific overrides under `[lang="ar"]`

### Requirement 3: Typography and Font Loading

**User Story:** As a user, I want text to display in proper fonts for both French and Arabic, so that content is readable and professional

#### Acceptance Criteria

1. THE System SHALL load IBM Plex Sans with variable weight for Latin text using `next/font`
2. THE System SHALL load IBM Plex Sans Arabic with weights 400, 500, 600, and 700 for Arabic text using `next/font`
3. THE System SHALL load IBM Plex Mono with weights 400 and 500 for identifiers using `next/font`
4. THE System SHALL set `display: swap` on all font definitions
5. THE System SHALL define `--font-sans` with Latin family first, followed by `system-ui`
6. WHERE the HTML lang attribute is `ar`, THE System SHALL prioritize Arabic font family before Latin in font stack
7. THE System SHALL apply tabular figures (`font-variant-numeric: tabular-nums`) to numeric content
8. WHERE text is in French AND uses overline style, THE System SHALL apply uppercase transformation with letter-spacing
9. THE System SHALL never uppercase or letter-space Arabic text

### Requirement 4: Internationalization Infrastructure

**User Story:** As a user, I want to view the application in French or Arabic based on my preference, so that I can work in my preferred language

#### Acceptance Criteria

1. THE System SHALL configure next-intl with French (`fr`) as the default locale and Arabic (`ar`) as an available locale
2. THE System SHALL store the user's locale preference in a `locale` cookie
3. THE System SHALL set `lang` and `dir` attributes on the HTML element based on active locale
4. THE System SHALL create `messages/fr.json` and `messages/ar.json` files for translations
5. THE System SHALL support ICU message format with plural forms (all six forms for Arabic: zero, one, two, few, many, other)
6. THE System SHALL never include locale prefixes in URLs
7. THE System SHALL provide a language switcher that toggles between French and Arabic

### Requirement 5: Supabase Client Configuration

**User Story:** As a developer, I want Supabase clients configured for browser, server, and proxy contexts, so that authentication and data access work correctly

#### Acceptance Criteria

1. THE System SHALL create `lib/supabase/client.ts` exporting a browser client using `createBrowserClient`
2. THE System SHALL create `lib/supabase/server.ts` exporting an async `createClient()` function using `createServerClient` with cookie store
3. THE System SHALL create `lib/supabase/proxy.ts` with session refresh logic
4. THE System SHALL create `proxy.ts` at project root that calls the session helper and handles redirects
5. THE System SHALL wrap cookie `setAll` operations in try-catch blocks for Server Components
6. THE System SHALL require environment variables `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
7. THE System SHALL create `.env.example` file with placeholder values for required environment variables
8. THE System SHALL never use or store the Supabase service-role secret key

### Requirement 6: Format Utility Functions

**User Story:** As a developer, I want utility functions for formatting data consistently, so that money, numbers, dates, phones, and file sizes display correctly across the application

#### Acceptance Criteria

1. THE System SHALL create `lib/format/money.ts` with functions to format currency amounts
2. THE System SHALL create `lib/format/numbers.ts` with functions to format numbers with proper thousand separators
3. THE System SHALL create `lib/format/dates.ts` with functions to format dates in `dd/MM/yyyy` and long formats
4. THE System SHALL create `lib/format/phones.ts` with functions to format phone numbers in national format
5. THE System SHALL create `lib/format/file-sizes.ts` with functions to format byte values into human-readable sizes
6. THE System SHALL use `fr-DZ` locale for all numeric formatting in both French and Arabic
7. THE System SHALL use `ar-DZ` locale only for month names, weekday names, and relative times in Arabic
8. THE System SHALL format Algerian Dinar amounts with two decimals followed by space and "DA" (French) or "د.ج" (Arabic)
9. THE System SHALL always use `Africa/Algiers` timezone for date operations
10. THE System SHALL format phone numbers from E.164 storage format to national display format (`0550 12 34 56`)

### Requirement 7: Format Utility Tests

**User Story:** As a developer, I want comprehensive tests for format utilities, so that data formatting is reliable and correct

#### Acceptance Criteria

1. THE System SHALL create Vitest tests for money formatting functions
2. THE System SHALL create Vitest tests for number formatting functions
3. THE System SHALL create Vitest tests for date formatting functions covering edge cases (month end, leap year, midnight)
4. THE System SHALL create Vitest tests for phone formatting functions
5. THE System SHALL create Vitest tests for file size formatting functions
6. WHERE tests run, THE System SHALL verify correct locale usage (`fr-DZ` for numbers, `ar-DZ` for month names in Arabic)
7. THE System SHALL ensure all format utility tests pass before build completion

### Requirement 8: queries/ Folder Structure

**User Story:** As a developer, I want a structured location for SQL files, so that database schema management is organized

#### Acceptance Criteria

1. THE System SHALL create a `queries/` directory at project root
2. THE System SHALL create `queries/README.md` explaining SQL file execution order and conventions
3. WHERE a `sql:bundle` script is available, THE System SHALL configure it to combine SQL files into `queries/_all.sql`
4. THE System SHALL document that M0 contains no SQL files (database setup begins in M1)

### Requirement 9: Guard Tests for Code Quality

**User Story:** As a developer, I want automated tests that prevent forbidden coding patterns, so that code quality standards are maintained

#### Acceptance Criteria

1. THE System SHALL create Vitest guard tests that scan source files for forbidden CSS class patterns
2. WHERE guard tests scan code, THE System SHALL fail on physical direction classes (`ml-`, `mr-`, `pl-`, `pr-`, `left-`, `right-`, `text-left`, `text-right`, `rounded-l`, `rounded-r`)
3. THE System SHALL ensure guard tests pass for all files in `app/`, `components/`, and `lib/` directories
4. THE System SHALL allow logical direction classes (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `text-end`, `rounded-s`, `rounded-e`)

### Requirement 10: shadcn/ui Component Installation

**User Story:** As a developer, I want required shadcn components installed, so that the application shell can be built

#### Acceptance Criteria

1. THE System SHALL install shadcn `button` component
2. THE System SHALL install shadcn `card` component
3. THE System SHALL install shadcn `avatar` component
4. THE System SHALL install shadcn `dropdown-menu` component
5. THE System SHALL install shadcn `separator` component
6. THE System SHALL install shadcn `scroll-area` component
7. THE System SHALL install shadcn `direction` component
8. THE System SHALL configure all components to use RTL-compatible logical CSS properties
9. THE System SHALL restyle all installed components using design tokens from `app/globals.css`

### Requirement 11: AppShell Layout Structure

**User Story:** As a user, I want a consistent application shell with sidebar and topbar, so that navigation is predictable and accessible

#### Acceptance Criteria

1. THE System SHALL create `components/layout/app-shell.tsx` as the main layout wrapper
2. THE System SHALL create `components/layout/sidebar.tsx` with 248px width (64px when collapsed)
3. THE System SHALL create `components/layout/topbar.tsx` with 56px height
4. THE System SHALL implement sidebar with navy background color using `--sidebar` tokens
5. THE System SHALL implement sidebar collapse functionality saving state in a cookie
6. THE System SHALL display placeholder logo and firm name in sidebar header
7. THE System SHALL create navigation groups with overline labels (Work, Checks, Team, Admin)
8. THE System SHALL style active navigation items with `--sidebar-active` background and 3px teal start border
9. WHERE viewport width is less than 1024px, THE System SHALL convert sidebar to a drawer
10. THE System SHALL implement topbar with breadcrumb at start, search button in center, and user menu at end
11. THE System SHALL use semantic HTML landmarks (`header`, `nav`, `main`)
12. THE System SHALL include a skip-to-content link as first focusable element

### Requirement 12: Preview Route for Shell Testing

**User Story:** As a developer, I want to preview the application shell before database integration, so that layout and styling can be verified independently

#### Acceptance Criteria

1. THE System SHALL create a `/preview` route that renders the AppShell
2. THE System SHALL provide mock context data for the preview route (user name, firm name, permissions)
3. THE System SHALL display navigation items with placeholder content in the preview
4. THE System SHALL allow theme switching (light/dark) in the preview
5. THE System SHALL allow language switching (French/Arabic) in the preview
6. THE System SHALL render correctly at 1440px and 390px viewport widths
7. THE System SHALL be the ONLY location in M0 where mock data is permitted

### Requirement 13: Build and Quality Scripts

**User Story:** As a developer, I want npm scripts configured for development workflow, so that quality checks are automated

#### Acceptance Criteria

1. THE System SHALL configure `dev` script to run Next.js development server
2. THE System SHALL configure `build` script to run Next.js production build
3. THE System SHALL configure `lint` script to run ESLint on all source files
4. THE System SHALL configure `typecheck` script to run `next typegen` followed by `tsc --noEmit`
5. THE System SHALL configure `test` script to run Vitest tests
6. THE System SHALL configure `format` script to run Prettier
7. WHERE the build command runs, THE System SHALL ensure no TypeScript errors exist
8. WHERE the build command runs, THE System SHALL ensure no ESLint errors exist

### Requirement 14: Theme Support

**User Story:** As a user, I want to switch between light and dark themes, so that I can customize the visual appearance to my preference

#### Acceptance Criteria

1. THE System SHALL integrate `next-themes` for theme management
2. THE System SHALL set light theme as the default
3. THE System SHALL create a theme menu component in the topbar
4. THE System SHALL allow users to select light, dark, or system theme preference
5. THE System SHALL apply the `.dark` class to HTML element when dark theme is active
6. THE System SHALL persist theme preference using next-themes storage

### Requirement 15: Responsive Design

**User Story:** As a user, I want the application shell to work on different screen sizes, so that I can access it from desktop or mobile devices

#### Acceptance Criteria

1. THE System SHALL render correctly at 1440px desktop width
2. THE System SHALL render correctly at 390px mobile width
3. WHERE viewport width is below 1024px, THE System SHALL show menu button to open sidebar drawer
4. WHERE viewport width is below 1024px, THE System SHALL collapse search button to icon-only
5. THE System SHALL maintain 24px gutters on desktop and 16px gutters on mobile
6. THE System SHALL ensure no horizontal scrolling occurs at any supported viewport width

### Requirement 16: Accessibility Foundations

**User Story:** As a user with accessibility needs, I want the shell to be keyboard navigable and screen reader friendly, so that I can use the application effectively

#### Acceptance Criteria

1. THE System SHALL ensure all interactive elements have minimum 24x24px touch targets
2. THE System SHALL show 2px focus outline with 2px offset on all focusable elements
3. THE System SHALL never remove focus indicators without providing visible alternatives
4. THE System SHALL set proper `lang` and `dir` attributes on HTML element
5. THE System SHALL use semantic HTML landmarks for shell structure
6. THE System SHALL ensure skip-to-content link is first in tab order
7. WHERE sidebar receives focus, THE System SHALL allow keyboard navigation between items

### Requirement 17: Directory Provider Integration

**User Story:** As a developer, I want RTL direction managed automatically based on locale, so that layout direction switches correctly

#### Acceptance Criteria

1. THE System SHALL wrap the application in shadcn `DirectionProvider`
2. THE System SHALL pass `lang` attribute derived from active locale to DirectionProvider
3. THE System SHALL pass `dir` attribute (`ltr` for French, `rtl` for Arabic) to DirectionProvider
4. THE System SHALL apply direction changes to all layout components automatically

### Requirement 18: Vitest Configuration

**User Story:** As a developer, I want Vitest configured for unit testing, so that test infrastructure is ready for format utilities and guard tests

#### Acceptance Criteria

1. THE System SHALL create `vitest.config.ts` with React plugin support
2. THE System SHALL configure path aliases to match TypeScript configuration (`@/` alias)
3. THE System SHALL configure test environment for Node.js
4. THE System SHALL enable UI mode for interactive test running
5. WHERE Vitest runs, THE System SHALL execute all test files matching `*.test.ts` and `*.spec.ts` patterns

