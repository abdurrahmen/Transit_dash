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

- [ ] M1: Accounts, Firm & Team
  - [ ] SQL: 000, 001, 002, 006, 007, 008, 009, 010, 011 (team_members), 012
  - [ ] Auth pages (login, register, password reset, invite)
  - [ ] Onboarding (create firm, join)
  - [ ] Team management (members, invitations, delegates)
  - [ ] Firm settings
  - [ ] get_my_context and permissions
  - [ ] Dashboard with greeting widget
  - [ ] Quality: register → create firm → invite → join in <2min; roles enforce access

- [ ] M2: Clients, Checklists & Rules
  - [ ] SQL: 003, re-run 009/010/012
  - [ ] Client list and CRUD
  - [ ] Client detail (overview, contacts)
  - [ ] Product families management
  - [ ] Document types and checklists
  - [ ] Business rules settings
  - [ ] Quality: client CRUD works; duplicate NIF refused; audit records changes

- [ ] M3: Files
  - [ ] SQL: 004, 011 (file_list, file_deadlines), 013 (file functions), re-run 009/010
  - [ ] File list with views and filters
  - [ ] Create file (<1 minute)
  - [ ] File detail (overview, timeline)
  - [ ] Stage rail and transitions
  - [ ] Containers, notes, deadlines
  - [ ] Change stage, assign, close, cancel
  - [ ] Next step card
  - [ ] Quality: file creation fast; stage rules enforced; conflict detection; three-user test steps 1-4

- [ ] M4: Documents
  - [ ] SQL: 005, 014, 015, re-run 009/010/011
  - [ ] Document checklist
  - [ ] Upload flow with FileDropzone
  - [ ] Verify/reject documents
  - [ ] Document versions
  - [ ] Documents queue (3 tabs)
  - [ ] Download with signed URLs
  - [ ] Quality: upload→verify→reject workflow; permissions work; URLs secured

- [ ] M5: Authorisations
  - [ ] SQL: re-run 005, 009, 010, 011
  - [ ] Authorisation tracker
  - [ ] Create/edit with status workflow
  - [ ] Expiry tracking
  - [ ] Scan attachment
  - [ ] File authorisation views
  - [ ] Quality: CRUD works; expiry warnings accurate; file deadlines include auths

- [ ] M6: Declaration & Customs Channel
  - [ ] SQL: re-run 013, 010
  - [ ] Declaration tab (3 states)
  - [ ] Incomplete checklist flow
  - [ ] Mark as lodged (signing + delivery order rules)
  - [ ] Customs channel recording
  - [ ] Customs dates
  - [ ] Close/cancel workflows
  - [ ] Read-only closed files
  - [ ] Quality: declaration workflow complete; signing enforced; three-user test step 6

- [ ] M7: Home, Notifications, Search & Audit
  - [ ] SQL: re-run 014
  - [ ] 10 dashboard widgets by permission
  - [ ] Command palette search
  - [ ] Notifications (bell + page)
  - [ ] Audit log with filters
  - [ ] Export to Excel
  - [ ] Print summary
  - [ ] Quality: widgets assemble correctly; search works; three-user test steps 5, 7, palette check

- [ ] M8: Polish & Handover
  - [ ] SQL: 090 (demo), 098 (verify)
  - [ ] Demo seed data
  - [ ] Full three-user test
  - [ ] Language/theme review
  - [ ] README with setup
  - [ ] Quality checks (section 12)
  - [ ] pnpm audit
  - [ ] Quality: all checks pass; setup ≤10 steps; ready for production

## Current Status
**Working on:** M0 complete; starting M1 (Accounts, Firm & Team)
**Next step:** Prepare SQL files (000, 001, 002, 006, 007, 008, 009, 010, 011, 012) for Supabase console execution

## Blockers
None

## Notes
- SQL gate: Each milestone waits for SQL confirmation before proceeding with code that depends on database
- Guard tests run continuously to catch forbidden patterns
- Three-user permission test runs at M3, M6, M8
