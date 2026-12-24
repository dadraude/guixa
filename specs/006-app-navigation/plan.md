# 006 — App navigation · Plan

**Status: Proposed (2026-12-24).** Merging this plan accepts it, with decisions D1 to D7. It covers the whole
[spec](spec.md) (R1 to R16, S1 to S15), which is one delivery slice. It authorizes no tasks, tickets or implementation.

Paths are relative to the repository root and were read on `origin/dev` at 6ec9eff1; new files are marked *(planned)*.
No test, browser or measurement was run for this plan. What only a browser can settle is under
[Checks to make first](#checks-to-make-first).

## Readiness

| Concern | State | Evidence |
| --- | --- | --- |
| Behavior | Ready | Spec accepted with the merge of PR #604 (2026-12-23); no open questions. |
| Decisions | Ready once D1 to D7 are accepted | They are design choices. None changes a requirement. |
| Design | Ready | The shell, the landing tokens, the dialog and the listbox primitives exist. |
| External prerequisites | Not applicable | No service, package, migration or credential. |
| Paths | Ready | Listed per part below. |
| Verification | Ready | Vitest with jsdom, and the visual runner in measurement mode. |

## Overview

**What works today.** The server sends `roleAreas`, one entry per role (`app/Http/RoleAreas.php`). `useAppNavigation.ts`
turns the roles into groups and finds the current item from the URL; `NavMain.vue` draws them; `AppSidebar.vue` and
`AppSidebarLayout.vue` place them. `Sidebar.vue` draws the same content as a desktop sidebar or a mobile sheet.
Refusals live in the route middleware (`routes/web.php`).

**What changes.** Only the frontend. The groups stop being written once per role and become one ordered map. `NavMain`
draws open groups. A new dialog searches the same list. Controllers, routes, props and permissions stay as they are.

```
roleAreas ─► section map (roles → groups and sections) ─► NavMain            (wide, narrow, mobile)
                    │                                 └─► current section ─► breadcrumb, active mark
                    └─► + account pages ─► matching (typed text) ─► SectionSearch dialog ─► router.visit
```

## Section map (R1, R2, R6; S2, S3)

`resources/js/lib/sectionMap.ts` *(planned)* holds the map as data, in the order of the spec's table:

```ts
type Destination = { roles?: readonly string[]; href: NavItem['href']; alsoActiveOn?: string[] };
type SectionDefinition = { id: string; title: string; icon: LucideIcon; destinations: Destination[] };
type GroupDefinition = { id: string; title?: string; collapsible?: boolean; sections: SectionDefinition[] };
```

- A section takes its **first** destination whose roles the person holds; no `roles` means everyone. None: the section is
  left out. A group with no sections is left out. This gives R1's "once each" and R2's "manager's page wins" without
  conditions per role.
- Only two sections have more than one destination. `alsoActiveOn` keeps today's values:

| Section | Manager | Other role |
| --- | --- | --- |
| Productors | `/manage/producers`, also `/catalogue` | Catalogue: `/catalogue/producers`, also `/catalogue/stock` |
| Estoc | `/manage/stock`, also `/finance/stock` | Finance: `/finance/stock` |

- *Unitats de convivència* keeps `/finance/households` for the manager only, so a Finance-only account marks nothing
  there (S5).
- `useAppNavigation.ts` keeps `currentNavigationItem` and the composable, and builds from the map. The type
  `NavigationSection` becomes `NavigationGroup`, because in the spec a section is a page.
- Group titles are new or existing keys of `lang/ca.json`. *La meva unitat* gets its own key: the dashboard still uses
  `Orders and wallet` (`pages/Dashboard.vue:535`). Keys the menu stops using are deleted only if nothing else uses them;
  `Finance`, `Catalogue` and `Reception` stay (roles, dashboard shortcuts of 003 R15).

**Icons (D1).** `CalendarDays`, `ShoppingBasket` and `Package` repeat today. Changed ones in bold.

| Section | Icon | Section | Icon |
| --- | --- | --- | --- |
| Inici | LayoutGrid | Productors | Wheat |
| Comandes | **ClipboardList** | Estoc | **Boxes** |
| Les meves cistelles | ShoppingBasket | Envasos retornables | Undo2 |
| Estoc disponible | **Store** | Productes | Package |
| Moneder | Wallet | Hora de tancament habitual | Timer |
| Cicles | CalendarDays | Comptes | UserCog |
| Recepcions | PackageCheck | Rols | ShieldCheck |
| Cistelles | **ReceiptText** | Configuració | Settings |
| Unitats de convivència | Home | Perfil, Seguretat, Aparença (search only) | CircleUser, KeyRound, Palette |

## Menu (R3, R4, R5, R7, R16; S1, S4 to S7, S15)

`NavMain.vue` is rewritten; `AppSidebar.vue` passes it the groups.

- **Structure.** One `nav`. Each group is a title and a `ul` labelled by it (`aria-labelledby`). The title is text;
  only *Administració* has a `button` with `aria-expanded` and `aria-controls`. The untitled first group has no label.
- **Administració's state.** The mobile sheet mounts its content each time it opens, and `auth/ConfirmPassword`, which can
  appear before *Seguretat*, replaces the whole layout. State inside `NavMain` would be lost in both cases, against R3. It
  lives in `resources/js/composables/useAdministrationGroup.ts` *(planned)*, in a module variable written only in the
  browser, so a server render never shares it between people. A page reload clears it, as R3 asks.
- **Opening by itself.** It watches the id of the current section, not the URL: going from *Rols* to *Comptes* opens the
  group, and a filter or a form on the same page does not reopen a group the person closed.
- **Mark (R4).** `aria-current` keeps its rule (`page` or `true`, 005 R23). The group title gets the mark
  (`data-active`, `aria-current="true"`) only when it is closed and holds the current section.
- **Narrow menu.** Titles are visually hidden and every list shows, *Administració* included, whatever its state; its title
  button is not rendered. A `SidebarSeparator` divides groups. Each link keeps its name as screen-reader text and uses the
  `tooltip` of `SidebarMenuButton`, which shows on hover and focus. No link calls `setOpen`.
- **Mobile menu.** The same component. It closes on the visit's `success`, as today, and has no tooltips (005 R23).
- **Current section in view.** On mount, `NavMain` scrolls `[data-slot=sidebar-content]` by itself, never the page, when
  the current entry is outside its visible part.
- **CSS.** `.material-nav-submenu` and its indent go from `resources/css/app.css`; titles and separators use the landing
  sidebar tokens.

## Renamed page (R8; S14)

The key `Stock catalogue` becomes `Available stock` → *Estoc disponible* in `lang/ca.json`, the map and
`pages/Stock/Index.vue` (title, heading and list label). Code names, the route and the terms of 001 do not change.

## Section search (R9 to R15; S8 to S13)

| Part | File *(all planned)* | Responsibility |
| --- | --- | --- |
| Matching | `resources/js/lib/sectionSearch.ts` | Pure functions: words, match, order. No Vue. |
| Open state | `resources/js/composables/useSectionSearch.ts` | Provide/inject: open, close, the element to return focus to, the shortcut. |
| Control | `resources/js/components/SectionSearchTrigger.vue` | The button above the first section, or an icon in the narrow menu. |
| Dialog | `resources/js/components/SectionSearch.vue` | Draws field and results from props; emits `choose` and `update:open`. |
| Container | `resources/js/layouts/app/AppSectionSearch.vue` | Builds the list from the map and account pages; calls `router.visit`. |

The container sits in `layouts/` because rule A9 forbids components to navigate, and it needs no new lint exception.
`AppSidebarLayout.vue` mounts it once, inside `AppShell`, where the sidebar context exists.

**Matching (R11).** Text is lower-cased, stripped of accents (Unicode NFD) and split at spaces and apostrophes (`'` and `’`).
Every typed word must begin some word of the allowed texts. The first tier that holds decides the place, and map order
decides within a tier:

1. the name alone;
2. the name and the synonyms;
3. the name, the synonyms and the group title.

**Synonyms (R12, D3).** One key per section in `lang/ca.json`, `navigation.synonyms.<id>`, with the words separated by
commas. A test fails when a section of the map or an account page has no synonyms in Catalan, because a missing key would
make the key itself searchable.

**Dialog (R9, R13 to R15).** The existing `ui/dialog` with Reka's `Listbox` (`ListboxFilter`, `ListboxContent`,
`ListboxItem`), already installed (2.12.0). Reka gives arrows, Enter and `aria-activedescendant`. The plan adds what it lacks:

- `role="combobox"`, `aria-expanded`, `aria-controls` and `aria-autocomplete="list"` on the field, which Reka draws as a plain
  text input; `autocomplete="off"` and no `name`.
- A call to `highlightFirstItem` on opening. Reka does it by itself only after typing.
- A `role="status"` region inside the dialog with the number of results, or *Cap secció coincideix*.
- *Secció actual* as text on the current section.

**Shortcut.** One `keydown` listener on `window` while the shell is mounted. Apple devices use ⌘K only and the others Ctrl+K
only. The device is read after mounting, so server and browser render the same first markup. It always prevents the
browser's own Ctrl+K. When a dialog other than the search or the mobile menu is open
(`[role=dialog]`, `[role=alertdialog]`, `dialog[open]`), it does nothing else.

**Focus (R15).** Opening records the focused element; from the mobile menu it records the menu's control
(`[data-sidebar=trigger]`) and closes the menu first. Closing returns focus there through the dialog's `closeAutoFocus`. After
a visit that removed that element, focus goes to `#main-content`.

**Choosing (R14).** If the section's own address is the open one, the dialog closes with no visit. From a page below the
section, it goes to the section (D6).

## Decisions to confirm

| ID | Decision | Alternative and why not |
| --- | --- | --- |
| D1 | The icons of the table above. | Any distinct set meets R6; this one changes four. |
| D2 | ⌘K or Ctrl+K inside the mobile menu acts like the menu's search control. | Treating the menu as "another dialog" would disable the shortcut there, though the spec lets the search replace that menu. |
| D3 | Synonyms live in `lang/ca.json`. | A TypeScript list would not be translatable copy (R12, 003 R16). |
| D4 | Results are listbox options, not links. | Links would allow "open in a new tab", but break the single selection that R14 and screen readers need. The menu keeps its links. |
| D5 | *Administració*'s state is kept in memory only. | A cookie would survive a reload, against R3. |
| D6 | Choosing the current section from a page below it goes to the section. | R14 only exempts "the page already open". |
| D7 | No backend change. | Sending the map from PHP would duplicate titles and icons, and the middleware already decides access. |

## Test plan

Each scenario starts as a failing test. The search and menu have no use case in `src/`, so the constitution's
Application-layer rule does not apply: the lowest level is Vitest. The existing PHP access tests stay unchanged and keep
proving R2's refusals.

| Scope | Test | Level |
| --- | --- | --- |
| S2, S3, R6 | Map per role set: groups, order, destinations, distinct icons | `lib/sectionMap.spec.ts` *(planned)* |
| S5, R4 | Current section on pages below or attached | `composables/useAppNavigation.spec.ts` (cases kept; group expectations rewritten) |
| S1, S4, R3, R4 | Open groups; Administració's start, own opening, closing, mark, and survival of a remount | `components/NavMain.spec.ts` |
| S6, S7 | Narrow links and names; the mobile menu closes after a visit | `NavMain.spec.ts`, `layouts/app/AppSidebarLayout.spec.ts` |
| S9, S10, S11 | Matching, tiers and what each role finds, with the real Catalan file | `lib/sectionSearch.spec.ts` *(planned)* |
| S8, S12, S13 | Shortcut, first selection, Enter, Escape, focus, blocked by a dialog, no visit on the open page | `layouts/app/AppSectionSearch.spec.ts` *(planned)* |
| S14 | Title and heading | `pages/Stock/Index.spec.ts` |
| S15, R16 | Contrast, 44 px, focus, reflow, scroll | Visual runner, below |

**Measured evidence.** A new fixture and manifest, `resources/js/fixtures/app-navigation*` *(planned)*, with the accounts of
S1, S2 and S3. Cases: wide menu at 1280 px and at 1024 px with 200% text; narrow menu at 1280 px and in a low window;
mobile menu and dialog at 375 px with 100% and 200% text; dialog with results, with none and with the current section.
Light and dark where colour changes. Text measurements only, no captures.

**Existing fixtures.** They are not run by CI, but would be wrong for the next task that uses them.
`rest-c3-landing-visual.ts:837` and `reference-pilot.visual.json:77` look for group buttons that disappear.
Five `rest-c3-landing-*.visual.json` files expect *Catàleg d'estoc*. Each task updates the ones it breaks.

**Demo data.** `DemoSeeder` needs no change: no data changes, and roles stay the same.

**Documents.** The shell decisions of `docs/ux-discovery/2026-10-27-material-app-shell.md` get a note that points to this
feature for the three decisions it replaces.

## Checks to make first

Each belongs to the first checkpoint of the task that needs it. If one fails, the design changes before going wider.

1. **Sheet to dialog.** Closing the mobile sheet returns focus to its control. It must not take focus from the dialog that
   opens at the same time, nor leave the page locked for scroll or hidden to screen readers.
2. **Open account or appearance menu.** Pressing the shortcut there must close that menu and leave focus in the search field.
3. **Narrow menu height.** Seventeen icons of 44 px are taller than a laptop window: the list must scroll, although the
   component hides overflow in that mode (`SidebarContent.vue`).
4. **Tooltips and Escape.** In the narrow menu, an open tooltip must not take the Escape that closes the dialog.

## Risks

- **Muscle memory.** Finance and Receiver find *Recepcions* under another group. The spec accepts it.
- **Longer menu.** With groups open, an account with every role has 17 sections plus titles. R3 closes only
  *Administració*; scrolling and the current section in view cover the rest.
- **Ctrl+K** replaces a browser shortcut on Windows and Linux. The spec asks for it.

## Proposed slicing

Names and scope only; `tasks.md` comes after this plan is accepted.

| Order | Result a person can see | Scope | Needs |
| --- | --- | --- | --- |
| A | Every role finds each section in the same group, with its own icon | R1, R2, R6; S2, S3, S5 | None |
| B | Open groups in the wide, narrow and mobile menus | R3, R4, R5, R7, R16 (menu); S1, S4, S6, S7, S15 | A: the map's groups and `collapsible` |
| C | The member's page is called *Estoc disponible* | R8; S14 | None |
| D | Search opens by control or shortcut, lists the sections and goes to one | R9, R10, R14, R15, R16 (dialog); S8, S12, S13 | A: the map is its list |
| E | Search understands accents, synonyms and groups, and says when nothing matches | R11, R12, R13; S9, S10, S11 | D: the dialog; C: the name it finds |

D ships with matching by the beginning of the name's words, which is enough for S8. A and C can start at once. B and D both
edit `AppSidebar.vue`; that is shared-file contention, not a dependency.

## Limits

No data search, favourites, counters, bottom navigation, route changes or dashboard changes (discovery, *Non-goals*).
