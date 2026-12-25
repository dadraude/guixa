# 006 — App navigation · Tasks

**Status: Accepted (2026-12-24, PR #610); T01 to T05 integrated (PRs #611 to #615). Feature accepted by the user (2026-12-25).** It covers R1 to R16 and S1 to S15 of the
[spec](spec.md), following the accepted [plan](plan.md) (D1 to D7).

IDs are local to 006. Paths were read on `origin/dev` at 0668bd77; files marked *(planned)* do not exist yet.

## Architecture and safe sequence

The server already sends each person's role areas, `useAppNavigation.ts` turns them into the menu and the route
middleware refuses what a role may not open. The first missing piece is one ordered section map (T01). The menu (T02)
and the search (T04) both read it. All changes are frontend; each task leaves a working menu, and reverting its change
is the way back. T02 and T04 both edit the sidebar files, and T01 and T03 both edit the map: that is shared-file
contention, not a dependency.

## Rules for every task

- One failing Vitest case per scenario first (plan, *Test plan*). No PHP, route, prop or permission changes (D7); the
  PHP access tests run unchanged.
- New copy gets a Catalan value in `lang/ca.json` in the task that introduces it;
  `resources/js/translation-coverage.spec.ts` passes.
- Visual evidence is measured, never captured (`AGENTS.md`, plan *Measured evidence*).
- Closing checks: focused Vitest, `vp check --fix`, type check, current CI.
- Demo seeder: no change, since no data or role changes. Say so in each handoff.

## Canonical task registry

| ID | Task | Acceptance owner | After |
| --- | --- | --- | --- |
| T01 | [Group the menu's sections by one section map](#t01-group-the-menus-sections-by-one-section-map) | R2, R6; R1 (groups and names); S2, S3, S5 | — |
| T02 | [Show open groups in the wide, narrow and mobile menus](#t02-show-open-groups-in-the-wide-narrow-and-mobile-menus) | R1 (titles), R3, R4, R5, R7, R16 (menu); S1, S4 (menu), S6, S7, S15 | T01 |
| T03 | [Call the member's stock page Estoc disponible](#t03-call-the-members-stock-page-estoc-disponible) | R8; S14 | — |
| T04 | [Open the section search and go to a section](#t04-open-the-section-search-and-go-to-a-section) | R9, R10, R14, R15; R13 (results), R16 (dialog); S8, S12, S13 | T01 |
| T05 | [Find sections by accent, synonym and group](#t05-find-sections-by-accent-synonym-and-group) | R11, R12, R13 (no match); S9, S10, S11 | T03, T04 |

## Coverage

Every requirement and scenario has an owner above. Shared ones are complete only when the last owner lands: R1 at
T02, R13 and R16 at T04 or T05 as listed, and S4 at T04, which reaches *Rols* from the search. The plan lists R13
under its part E; here T04 owns how a result looks, because S13 needs the current-section text.

## Task details

### T01 Group the menu's sections by one section map

- **Outcome.** Each person sees their sections under the same group names and in the same order, each once, with its
  own icon, and leading where it leads today.
- **Requirements/scenarios.** R1, R2, R6; S2, S3, S5. R1's title over a single-section group is T02's.
- **Plan sections.** Section map; D1, D7.
- **Files/surfaces reserved.** `resources/js/lib/sectionMap.ts`, `resources/js/lib/sectionMap.spec.ts`,
  `resources/js/composables/useAppNavigation.ts`, `resources/js/composables/useAppNavigation.spec.ts`,
  `resources/js/components/NavMain.vue`, `resources/js/components/NavMain.spec.ts`,
  `resources/js/layouts/app/AppSidebarLayout.spec.ts`, `lang/ca.json`.
- **Dependencies.** None.
- **Done when.**
  - Map specs per role set give the groups, order and destinations of the spec's table; an account with every role gets
    17 sections once each (S3), and *Recepcions* is under *Cooperativa* for Receiver, Finance and manager (S2).
  - *Estoc* and *Productors* lead to the manager's page when the person holds both roles; `alsoActiveOn` keeps today's
    values; a Finance-only account on a household's wallet marks nothing (S5).
  - No two sections of the map share an icon (the plan's table).
  - A group key stops being translated only if nothing else uses it; the dashboard's `Orders and wallet` and the
    shortcut names of 003 R15 are unchanged.
- **First checkpoint.** Failing `sectionMap.spec.ts` case "Recepcions is under Cooperativa for a Receiver".
- **Size.** Medium, ~250–350 authored lines (*estimate uncertain*).
- **Limits.** The menu keeps its current collapsible look; `NavMain.vue` changes only as far as the new group type
  needs (a group takes its first section's icon until T02).

### T02 Show open groups in the wide, narrow and mobile menus

- **Outcome.** Groups are titled and open in every menu, *Administració* opens and closes, the narrow menu shows one
  icon per section, and the current section is marked and in view.
- **Requirements/scenarios.** R1 (titles), R3, R4, R5, R7, R16 (menu part); S1, S4 (by navigating), S6, S7, S15.
- **Plan sections.** Menu; Checks to make first 3 and, for the narrow menu's tooltips, 4; D5.
- **Files/surfaces reserved.** `resources/js/components/NavMain.vue`, `resources/js/components/NavMain.spec.ts`,
  `resources/js/components/AppSidebar.vue`, `resources/js/composables/useAdministrationGroup.ts`,
  `resources/js/layouts/app/AppSidebarLayout.spec.ts`, `resources/js/layout-rules.spec.ts`, `resources/css/app.css`,
  `resources/js/fixtures/app-navigation.html`, `resources/js/fixtures/app-navigation-visual.ts`,
  `resources/js/fixtures/app-navigation-menu.visual.json`, `resources/js/fixtures/rest-c3-landing-visual.ts`,
  `resources/js/fixtures/reference-pilot.visual.json`, `docs/ux-discovery/2026-10-27-material-app-shell.md`.
- **Dependencies.** T01: the groups it draws, and which one collapses.
- **Done when.**
  - A manager with no household sees every group open and titled, *Administració* closed; groups other than
    *Administració* have no control on their title (S1).
  - *Administració* opens by itself on going to one of its sections, carries the mark when closed around the current
    section, keeps its state across a remount and starts closed after a reload elsewhere (S4).
  - Narrow menu: one icon per section, separators between groups, names on hover and keyboard focus, a press does not
    widen it (S6); in a low window the list scrolls.
  - Mobile menu at 375 px shows *Cicles* without opening anything and closes after the visit, with no tooltips (S7).
  - At 1024 px and 200% text the S3 account scrolls to the last section, with no cut name and no horizontal scroll
    (S15); the current section is in view after a load, and the page itself does not scroll.
  - Contrast, 44 × 44 px targets, visible focus and screen-reader names for group titles and the open state are
    measured in light and dark.
  - The shell decisions of 2026-10-27 carry a note pointing to 006 for the three decisions it replaces.
- **First checkpoint.** Run checks 3 and 4 of the plan in the fixture, then a failing `NavMain.spec.ts` case for S1.
- **Size.** Large, ~400–550 authored lines (*estimate uncertain*).
- **Limits.** No search control. No change to the mobile sheet's closing behaviour or to `ui/sidebar`.

### T03 Call the member's stock page Estoc disponible

- **Outcome.** The member's stock page is *Estoc disponible* in the menu and on the page.
- **Requirements/scenarios.** R8; S14.
- **Plan sections.** Renamed page.
- **Files/surfaces reserved.** `lang/ca.json`, `resources/js/pages/Stock/Index.vue`,
  `resources/js/pages/Stock/Index.spec.ts`, `resources/js/composables/useAppNavigation.ts`,
  `resources/js/composables/useAppNavigation.spec.ts`, `resources/js/lib/sectionMap.ts`,
  `resources/js/lib/sectionMap.spec.ts`, `resources/js/fixtures/rest-c3-landing-member.visual.json`,
  `resources/js/fixtures/rest-c3-landing-conditions.visual.json`,
  `resources/js/fixtures/rest-c3-landing-overlays.visual.json`,
  `resources/js/fixtures/rest-c3-landing-shell.visual.json`,
  `resources/js/fixtures/rest-c3-landing-shared.visual.json`.
- **Dependencies.** None.
- **Done when.**
  - The page's title, heading and list label and the menu entry read *Estoc disponible* (S14).
  - No `Stock catalogue` key or *Catàleg d’estoc* expectation is left in `resources/` or `lang/`.
  - Route, code names and the terms of 001 are unchanged.
- **First checkpoint.** Failing `Stock/Index.spec.ts` title case.
- **Size.** Small, under 80 authored lines plus fixture text.
- **Limits.** Only the visible name. The search gets it from the map (T05).

### T04 Open the section search and go to a section

- **Outcome.** A control and ⌘K or Ctrl+K open a dialog that lists the person's sections and account pages, narrows
  them by the start of their names and goes to the chosen one.
- **Requirements/scenarios.** R9, R10, R14, R15, R13 (icon, name, group, current section), R16 (dialog part); S8, S12,
  S13; S4 from the search. Synonyms, groups, accents and the no-match message are T05's.
- **Plan sections.** Section search; Checks to make first 1, 2 and 4; D2, D4, D6.
- **Files/surfaces reserved.** `resources/js/lib/sectionSearch.ts`, `resources/js/lib/sectionSearch.spec.ts`,
  `resources/js/composables/useSectionSearch.ts`, `resources/js/components/SectionSearch.vue`,
  `resources/js/components/SectionSearchTrigger.vue`, `resources/js/layouts/app/AppSectionSearch.vue`,
  `resources/js/layouts/app/AppSectionSearch.spec.ts`, `resources/js/layouts/app/AppSidebarLayout.vue`,
  `resources/js/layouts/app/AppSidebarLayout.spec.ts`, `resources/js/components/AppSidebar.vue`,
  `resources/css/app.css`, `lang/ca.json`, `resources/js/fixtures/app-navigation-search.html`,
  `resources/js/fixtures/app-navigation-search-visual.ts`,
  `resources/js/fixtures/app-navigation-search.visual.json`.
- **Dependencies.** T01: the map is the dialog's list.
- **Done when.**
  - The control sits above the first section (an icon in the narrow menu) and the wide one shows the device's shortcut.
  - The shortcut opens with an empty focused field, also from a form field, and closes when open; with another dialog
    open it does nothing, and from the mobile menu it acts like the menu's control.
  - The list is exactly the person's sections plus *El meu compte*; the first result is selected on every change,
    arrows move, Enter or a press goes there (S8), and the typed text is not stored or sent.
  - Choosing the open page closes without a visit; from a page below the section it goes to the section (S13, D6).
  - Escape, the close control and an outside press return focus to where it was, or to the mobile menu's control; after
    a visit that removed that element, focus is on `#main-content` (S12).
  - The number of results and the selection are announced; contrast, 44 × 44 px, focus, 375 px and 200% text are
    measured in light and dark.
- **First checkpoint.** Run checks 1 and 2 of the plan in the fixture before going wider; then failing
  `AppSectionSearch.spec.ts` case for S8.
- **Size.** Large, ~550–700 authored lines (*estimate uncertain*). One invariant: a dialog without its shortcut and
  focus return would break R9 and R15 after a partial merge.
- **Limits.** Matching is by the beginning of the name's words only. No data search. No change to `ui/dialog`.

### T05 Find sections by accent, synonym and group

- **Outcome.** The search ignores accents and capitals, knows the synonyms and group names, orders the results by what
  matched and says when nothing does.
- **Requirements/scenarios.** R11, R12, R13 (no match); S9, S10, S11.
- **Plan sections.** Section search, *Matching* and *Synonyms*; D3.
- **Files/surfaces reserved.** `resources/js/lib/sectionSearch.ts`, `resources/js/lib/sectionSearch.spec.ts`,
  `resources/js/layouts/app/AppSectionSearch.vue`, `resources/js/layouts/app/AppSectionSearch.spec.ts`,
  `resources/js/components/SectionSearch.vue`, `lang/ca.json`,
  `resources/js/fixtures/app-navigation-search-visual.ts`,
  `resources/js/fixtures/app-navigation-search.visual.json`.
- **Dependencies.** T03: S11 expects the name *Estoc disponible*. T04: the dialog and matching it extends.
- **Done when.**
  - With the real Catalan file, "FAMILIA" and "saldo" find for a manager only *Unitats de convivència*, and "saldo"
    finds *Moneder* for a member (S9).
  - "estoc" for a member and manager gives *Estoc disponible*, *Estoc*, *Productors*, *Envasos retornables* (S11).
  - A Catalogue-only account typing "rols" or "cicles" is told that no section matches, keeps its text, and Enter does
    nothing (S10).
  - Every section and account page has the synonyms of R12's table in Catalan; a test fails when one has none.
- **First checkpoint.** Failing `sectionSearch.spec.ts` case "FAMILIA finds Unitats de convivència".
- **Size.** Medium, ~200–300 authored lines (*estimate uncertain*).
- **Limits.** No fuzzy or mid-word matching.
