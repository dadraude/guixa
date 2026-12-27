# 005 — Landing identity rollout: Catalogue role complete · Plan

[Signed-in forms — Phase 3](#signed-in-forms--phase-3-draft) · R40–R46, S39–S43.

**Status: Accepted (2026-11-13, PR #417; D1–D5 confirmed by the merge).** Covers delivery slice 1 only ([spec](spec.md) R1–R13, S1–S12).
It authorizes no tasks, tickets or implementation. Slices 2–7 stay in [discovery](discovery.md). The visual direction
is the accepted 001 plan, "Llenguatge visual de la portada a tota l'aplicació" (`specs/001-weekly-orders/plan.md:1130`);
the landing (`resources/js/components/WelcomePage.vue`) wins if the two differ. Paths are relative to the repository
root unless marked *(planned)*. Everything marked *unverified* was not run or measured while drafting; no command, test
or browser check was executed for this document (code reading only, worktree `origin/main` at 667e3c03).

## Readiness for this plan

| Concern | State | Evidence and limit |
| --- | --- | --- |
| Behavior | Ready | Spec accepted 2026-11-13 (merge of PR #416); its status line, the README row and the two factual corrections below are applied in the same change as this plan. |
| Decisions | Ready, with 4 plan-level choices | OQ1/OQ2 closed (Q&A 2026-11-13T13:27). Choices D1–D4 below are design decisions this plan proposes; none changes a requirement. |
| Design | Ready once D1–D4 settle | Mechanism, tokens and overlays already exist (T84/T85). New work is admission, per-page measurement, small `.landing` CSS adjustments and fixtures. |
| External prerequisites | Ready | None. No service, package, credential or migration. T84/T85 integrated; T85 visual approval granted 2026-11-13 (Q&A 13:16). |
| Paths | Ready | All 11 pages, shared components and routes verified below. New files are marked *(planned)*. |
| Verification | Ready, planned | Visual runner (`skills/agent-workflow/scripts/visual/run.mjs`), Vitest, Pest exist. Nothing has been run yet. |

### Spec corrections (applied with this plan; Change entry in history)

1. **`StockEditDialog` is not on any Catalogue page.** S7 says "today `StockEditDialog` on a producer's products" and R7
   names `StockEditDialog` as a composition. `StockEditDialog` is imported only by `resources/js/pages/Manage/Stock/Index.vue:9,272`,
   which is out of Scope. The overlay a Catalogue account actually opens is the `NativeDialog` inside
   `resources/js/components/ProductAdministrationActions.vue:68`, rendered by `Catalogue/Producers/Products.vue:195`,
   `Catalogue/Producers/WeeklyProduct/Edit.vue:82` and `Manage/Stock/Edit.vue:105` (classify / delete-unused
   confirmation). The plan measures that dialog for S7 and R7. Applied to `spec.md` S7 and R7.
2. **`components/ReturnItemFields.vue`** (used by `ReturnItems/Create.vue:6`, `Edit.vue:6`) is a Scope component the spec
   does not name; the plan includes it. Clarification only.
3. **R9 versus existing tokens.** `.pilot-theme.landing` maps `--pilot-warning` to ochre (`resources/css/app.css:2217,2223`).
   No Scope page renders a `warning` tone (the only tones are `success`/`danger`: `Catalogue/Producers/Index.vue:51`,
   `Availability.vue:49`), so R9 is not violated by this slice, but the rule is latent for later slices. No action here;
   recorded as a risk.

## Architecture overview (source-backed)

**What already works.** A page joins the landing look only through exact name in `landingPages`
(`resources/js/lib/pilotTheme.ts:54-58`, today `Manage/Stock/Index`, `Orders/Index`, `Orders/Edit`); `pilotVariantFor`
(`:60-62`) returns `'landing'`. `AppLayout.vue:11-13` derives `pilotTheme = isPilotThemePage(page.component)` and
`pilotVariant = pilotVariantFor(page.component)` and passes both to `AppSidebarLayout.vue`, which provides them
(`:33-34`) and writes `pilot-theme … landing` on the shell element (`:60`). `usePilotVariantClass`
(`composables/usePilotTheme.ts:33-36`) gives the class to the portalled `DialogContent`, `SheetContent`,
`DropdownMenuContent`/`SubContent`, `TooltipContent` and `Sonner` (grep of `components/ui/*`). The `<dialog>` of
`components/manager/NativeDialog.vue` is not portalled: it renders inside the shell DOM and inherits the custom
properties from `.landing` (top layer keeps DOM-ancestor inheritance; *unverified in browser*; T84 measured it for
`StockEditDialog`). `.landing` / `.dark .landing` redefine the shadcn tokens (`--background`, `--primary`, `--input` =
3:1 field border, `--ring`, sidebar family, `resources/css/app.css:2124-2237`); `.pilot-theme.landing` restates the
status tokens to out-rank `public/theme-colors.css` (`:2214-2226`); `.landing .manager-dialog` adds border and shadow (`:2229`).
Components consume tokens through Tailwind classes: `ui/button/index.ts` (`bg-primary`, `border-input`, `ring-ring`),
`ui/input/Input.vue` (`border-input`, `focus-visible:ring-ring`, `aria-invalid:border-destructive`), `ui/label`,
`ui/badge/index.ts` (`bg-muted` for `outline`). None of the four reads theme context or hardcodes a hex, so they follow
`.landing` automatically; they need no code, only measurement. `.manager-button`/`.manager-dialog` also use tokens
(`:1737-1790`). Hardcoded values below line 2119 are only two `color-mix(... #000)` hover shades (`:1023,1440`).

**What is missing (the first behaviours to establish).**

- Ten of the 11 pages are in the legacy green list `pilotPages` (`pilotTheme.ts:23-26,33-38,18`) but not in `landingPages`.
  **`Catalogue/Producers/Availability` is in neither list**, and every `pilot-*` layout rule is scoped under `.pilot-theme`
  (`app.css:145,188,235,260,391-446`, `:678-725`), so Availability has none of its own layout styling today
  (`Availability.vue:37` uses `pilot-page pilot-layout-page pilot-manager-page`). Admitting it to `landingPages` alone would
  give it landing colours without the layout rules. It must also join `pilotPages` (D1).
- `managerTheme` (`AppLayout.vue:14-18`: prefix `Manage/` or `Finance/Baskets/`) adds `coop-manager-shell`, which carries
  padding, 44 px minimums and `max-width: 64rem` (`app.css:1697-1735`). So `Manage/Stock/{Create,Edit}` and
  `Manage/ReturnItems/*` get it and the `Catalogue/*` pages do not. Within one area (R3) the same composition renders with
  different spacing rules. Measure first (D3).
- The tracked T84 manifest uses `Catalogue/Producers/Index` as its **unmigrated control** (view `catalogue-unmigrated`,
  `fixtures/landing.visual.json:504-`; `data-s2-*` green expectations in every `stock-navigation` state, e.g. `:756-`;
  `fixtures/landing-visual.ts:114,126,185`). Vitest also asserts `Catalogue/Producers/Index` and `Manage/Stock/Create` have no
  variant (`lib/pilotTheme.spec.ts:184,199,213`; `composables/usePilotTheme.spec.ts:250-253`). Admitting those pages breaks
  these assertions by design (R11 allows editing assertions that describe the changed look).
- Seeder lacks every R8/R13 state (see *Seeder decision*).
- No page spec for 7 of the 11 pages (see *Test plan*).

**Shared consumers (leakage surface, R2).** A change that alters a shared component's markup or non-`.landing` CSS also
changes pages outside Scope: `MovementHistory` → `Producer/Stock/Movements`, `Manage/Stock/Movements`,
`Finance/Stock/Movements`; `WeeklyProductFields` → `Producer/Products/{Create,Edit}`; `ProductAdministrationActions` →
`Producer/Products/Edit`; `ActiveSwitch` → `Manage/Stock/Index` (landing), `Manage/Accounts/Index`, `Producer/Products/Index`;
`StatusIndicator` → seven other pages; `NativeDialog` → `Manage/Cycles/*`, `StockEditDialog`. **Rule: Scope styling lands only
under `.landing` selectors in `app.css`; no markup, class or prop change in a shared component unless a regression probe
shows the unmigrated consumers' computed values unchanged.**

## Contract for admitting a page to `landingPages`

A page name enters `landingPages` (`lib/pilotTheme.ts`) only when all hold; the task that admits it proves them:

1. **Exact name, no prefix, no role** (existing comment at `pilotTheme.ts:53`). One array entry per page.
2. **Also in `pilotPages`** so the `pilot-*` rules apply (D1); today only Availability is missing.
3. **Page-level measurement passed before the entry merges**: R5–R9 measured for the page's declared states (manifest below).
4. **Tests flipped in the same change**: the page's name moves from the negative lists in `lib/pilotTheme.spec.ts` and
   `composables/usePilotTheme.spec.ts` to the positive list; `pilotVariantFor` gets one positive row per page; the AppLayout
   spec loop covers the new page and still shows `''` for the near-miss names (`Catalogue/Producers/Index/Extra`,
   `Catalogue/Producers`, `Manage/Stock/Movements`).
5. **Control page re-pointed**: the unmigrated control in the T84 manifest moves to a page not planned for this slice (D4).
6. **Shared-consumer probe**: if the task touched CSS that a shared component's other consumers can match, an unmigrated
   consumer (`Producer/Products/Edit`, `Manage/Stock/Movements`, `Manage/Accounts/Index`) is measured and unchanged.
7. **Reversible**: removing the entry restores the exact previous computed values (variant-off fixture state, as T84).

## Per-requirement design

Files are `resources/js/...` unless stated. "Pattern" is the composition for R7. Page → class wrapper lines verified in source.

### R1 — Every Scope page in the landing set (S1, S2)

Add the 11 names to `landingPages` (`lib/pilotTheme.ts:54`) across the page tasks, and `Catalogue/Producers/Availability` to
`pilotPages` (`:1-49`). No change to `AppLayout.vue`, `AppSidebarLayout.vue` or `usePilotTheme.ts`: the shell and
portals already take the class. Overlays on Scope pages: shell dropdown/sheet/tooltip/toast (done by T84; re-measured on a
Catalogue page) and the `ProductAdministrationActions` `NativeDialog` (inherits `.landing`). Manager sees the same pages
(theming is per page, spec Roles): S2 re-measures one Manager page and one Manager-only unmigrated page.

| Page (route) | Source | Wrapper | Pattern |
| --- | --- | --- | --- |
| `Catalogue/Producers/Index` | `pages/Catalogue/Producers/Index.vue:24` | `pilot-page pilot-layout-page pilot-manager-page` | list |
| `Catalogue/Producers/Products` | `Products.vue:64` | same | list + overlay |
| `Catalogue/Producers/Availability` | `Availability.vue:37` | same | availability |
| `…/WeeklyProduct/Create` | `WeeklyProduct/Create.vue:24` | `pilot-layout-page pilot-t44-page max-w-3xl` | form |
| `…/WeeklyProduct/Edit` | `WeeklyProduct/Edit.vue:55` | same | form + overlay |
| `Catalogue/Stock/Movements` | `Catalogue/Stock/Movements.vue:29` | `pilot-layout-page pilot-t44-page` | movement history |
| `Manage/Stock/Create` | `Manage/Stock/Create.vue:22` | `pilot-page pilot-layout-page pilot-manager-page max-w-xl` | form |
| `Manage/Stock/Edit` | `Manage/Stock/Edit.vue:76` | same | form + overlay |
| `Manage/ReturnItems/Index` | `ReturnItems/Index.vue:27` | same (list/table) | table |
| `Manage/ReturnItems/Create`, `Edit` | `Create.vue:22`, `Edit.vue:26` | same | form |

Controllers: `app/Http/Controllers/Catalogue/{ProducerController:17,ProducerProductController:25,ProducerAvailabilityController:29,
WeeklyProductController:28,53,StockMovementController:22,StockProductController:30,53,ReturnItemController:22,29,44}.php`; routes
`routes/web.php:117-157` (`role:manager,catalogue`). None edited.

### R2 — Page-scoped, no leakage (S8)

Mechanism unchanged (class on shell and portals only on admitted pages). Evidence: extend the T84 navigation states to
Catalogue pages: (a) from a migrated Catalogue page to an unmigrated Manager page and back with the mobile sheet open and
with the account menu open, in light and dark, system preference preserved; (b) computed colours of the unmigrated page equal
the pre-slice constants (green `rgb(36, 107, 87)` / `rgb(248, 247, 244)` light, `rgb(167, 215, 193)` / `rgb(27, 30, 28)` dark,
as T84 already records). Welcome and the three earlier landing pages: their existing views stay in the suite and must pass.

### R3 — One identity within the area (S1)

Same tokens and shell for all 11 pages by construction. Residual risk is layout divergence from `coop-manager-shell`
(D3). Evidence: a cross-page probe of H1 font family/size/weight, page background, primary button colour, field border colour,
content max-width and padding on all 11 pages in the same manifest run.

### R4 — Operational hierarchy (S1)

No hero, texture or illustration: the landing CSS under `.landing` adds no background images; assertion `[class*="welcome"]`
count 0 and no `background-image` on `#main-content` descendants. Empty-state copy is existing text
(`Index.vue:29`, `Products.vue:46-49`, `Availability.vue:54-60`, `ReturnItems/Index.vue:47`), no new component.

### R5 — Contrast (S11)

Tokens are fixed by T84 (`--input` 3:1 field border; `--ring`; `--primary-foreground`). Per page, measure with the runner's
`contrast` assertion on: H1, muted paragraphs (`text-muted-foreground`, `--landing-muted-ink`), field borders (Input border
vs card/paper), error text (`text-destructive` = `--landing-danger`, `app.css:2141`; dark `#f0a199`), primary and outline
buttons (`bg-card text-foreground border-input`), `Badge outline`, `StatusIndicator` text, `ActiveSwitch` label and track,
sidebar text. Known unverified spots to probe first: Input in dark (`dark:bg-input/30`, `ui/input/Input.vue`, blends
`--input` #8b9698 at 30%); switch track/thumb vs background (`.pilot-theme .pilot-status-switch`, `app.css:678-725`);
disabled submit (`opacity-50` in `ui/button/index.ts`) — WCAG exempts disabled controls but R8 asks for more-than-colour
distinction, so assert `disabled` attribute plus the existing label change if any. Gradients/alpha backgrounds are
"unverified" by the runner (visual.md) and need a focused computed-colour check.

### R6 — Touch and keyboard (S3, S7, S11)

44 px is provided by `.pilot-t44-page` rules (WeeklyProduct, Movements; `app.css:188-231`, under `.pilot-theme`),
`.pilot-manager-page button/a` min-height rules (`:427-440`) and `.coop-manager-shell` (`:1724-1736`, Manage pages only),
and explicit `min-h-11` on dialog and availability buttons (`ProductAdministrationActions.vue`, `Availability.vue:112`).
`ui/input` is `h-9` (36 px) by default; the manager shell and t44 rules lift it. **Probe every `input`, `a`, `button`,
`label:has(checkbox)` and the `ActiveSwitch` hit area on each page** — the `Catalogue/*` pages with `pilot-manager-page`
but no `coop-manager-shell` are the likely failures (Index, Products, Availability). Fix in `.landing` scope only. Focus
order by `focus` lists in the manifest (real Tab); Escape/return for the `NativeDialog` is already implemented
(`NativeDialog.vue:12-37`, spec `NativeDialog.spec.ts:23`) and re-asserted on Scope pages.

### R7 — Layout (S4, S11)

Compositions and their one 1024 px/200 % case each: list (`Producers/Index`, `Products`, `ReturnItems/Index`), form
(WeeklyProduct, Stock, ReturnItem create/edit), movement history, availability, and the `ProductAdministrationActions`
dialog (replacing `StockEditDialog`, see corrections). Tabular figures: `Products.vue` quantity/price cells,
`MovementHistory.vue` quantity/balance columns, `ReturnItems/Index.vue` amount column — assert
`font-variant-numeric: tabular-nums` on them (class `pilot-amount` where used; *check which cells carry it*). Container-query
list/table reflow already exists (`pilot-list`, `pilot-data-table`, `pilot-cell-label`).

### R8 — States (S3, S4, S5)

Each state is a fixture state (below). Page behaviours confirmed in source: deactivated producer (`Index.vue:51` danger
indicator + muted row `:36`; `Availability.vue:46-52` danger indicator + notice), inactive product (`ActiveSwitch.vue`
label "Deactivated" + `Products.vue:163`), unavailable product (`Availability.vue:97-110` text "Unavailable" + toggle
"Mark available"), inactive return item (`ReturnItems/Index.vue:84-86` ActiveSwitch), busy/disabled (`Form` `processing` →
`Button :disabled`, `WeeklyProductFields.vue`; `ProductAdministrationActions` `processing`), validation error per field
(`InputError` under each input in `StockProductFields.vue` and `ReturnItemFields.vue`), long names (`wrap-anywhere`,
`break-words` classes present; truncation not used — *unverified at 200 % text*). StatusIndicator is `white-space: nowrap`
(`app.css:1574-1582`): a long label at 375 px/200 % can overflow — probe it.

### R9 — Semantics kept (S4, S5)

Success under landing is the dark blue (`--pilot-success` = `--welcome-blue-hover`, `app.css:2215`), so "Active" is not
distinguished from primary by colour alone; the text label does the work (`StatusIndicator` shows the label; `ActiveSwitch`
shows Active/Deactivated). Assertions: text present for every indicator state; danger still resolves to `--destructive`
(`.material-status[data-tone=danger]`, `:1600`); no ochre on any status element in Scope.

### R10 — Nothing but presentation (S6, S9)

No PHP, route, prop, validation or translation edit (`lang/` untouched; asserted by diff review). Existing guards re-run
unchanged: `tests/Feature/Catalogue/CatalogueAreaTest.php`, `ProducerAvailabilityTest.php`, `tests/Feature/Manage/ReturnItemsPageTest.php`,
`tests/Feature/Stock/StockMovementHistoryPagesTest.php`, `tests/Feature/Http/RolePermissionMatrixTest.php` (Catalogue rows at
`:55,91`). S9 (access unchanged) needs no new test if those cover refused Receiver/producer/Catalogue-on-`/manage/stock`
URLs (*to confirm when the closure task reads them; add one assertion only for a proven gap*). Any visual correction found
during work is recorded as a Deviation.

### R11 — Existing tests green; regression for specless pages (S10)

See *Test plan*. Edited assertions are limited to the lists named in the admission contract.

### R12 — Evidence by measurement, approval by the user (S11, S12)

See *Visual evidence plan*. Approval is a Q&A history entry recorded by the closure task after the user decides; no task
records it on the user's behalf.

### R13 — Demo data shows the states (S4, S5)

See *Seeder decision*: not covered today; extension required.

## Test plan (TDD per scenario)

Order inside every page task: write the failing check first, watch it fail for the right reason, then the minimum change.
The constitution places scenario tests at Application level; this slice adds no Application behaviour, so the executable
specs are Vitest (admission, regression), the Pest suites already named (behaviour unchanged) and the visual runner
(presentation). A test that only reads a CSS class is not accepted as evidence of look (as T84 first-checkpoint rule).

**Existing tests that must stay green unchanged in meaning (R11):** `pages/Catalogue/Producers/{Index,Products,Availability}.spec.ts`
(5 + 5 + 4 cases), `pages/Manage/Stock/Edit.spec.ts` (renders `StockProductFields`, 2 cases), `components/stock/MovementHistory.spec.ts`
(6), `components/manager/NativeDialog.spec.ts` (1), `layout-rules.spec.ts` (static grid check; lists all Scope files,
`:43-57` — new markup must keep the 8 px grid), `lib/pilotTheme.spec.ts`, `composables/usePilotTheme.spec.ts`; Pest suites in R10.

**Assertions edited because the look changes (only these):** `lib/pilotTheme.spec.ts` lines 184-185 (Stock Create/Edit), 199
(Catalogue Index), `:212-215` loop; `composables/usePilotTheme.spec.ts` `:250-253` loop; `fixtures/landing.visual.json`
`catalogue-unmigrated` and `data-s2-*` expectations (D4).

**New regression specs (S10: title, one primary action, error display where the page has a form).** Pattern to mirror:
`Manage/Stock/Edit.spec.ts` (SSR `renderToString` of the real component with `installTranslations`) and
`Availability.spec.ts` for page-level mounts.

| New spec *(planned)* | Scenario assertions (each failing first) |
| --- | --- |
| `pages/Catalogue/Producers/WeeklyProduct/Create.spec.ts` | title "New product"; submit button "Create" (`data-test="save-product"`); `errors.name` message rendered next to the Name input via `InputError`; submit `disabled` while `processing`. |
| `…/WeeklyProduct/Edit.spec.ts` | prefilled fields; delete/classify controls only when `canDelete`/`canClassify`; dialog opens from the trigger and Cancel sends nothing (reuses `NativeDialog` behaviour). |
| `pages/Catalogue/Stock/Movements.spec.ts` | H1 = product name, available quantity line, `MovementHistory` rendered, no entry/adjustment/count control (001 R28a, S6). |
| `pages/Manage/Stock/Create.spec.ts` | title, create action, field errors for name/unit/price/containers (`StockProductFields`). |
| `pages/Manage/ReturnItems/Index.spec.ts` | rows with `ActiveSwitch` text for active and inactive item; empty text; create link. |
| `…/ReturnItems/Create.spec.ts`, `Edit.spec.ts` | title, primary action, `errors.name`/`amount` shown via `InputError` (`ReturnItemFields.vue`). |

**Admission specs (per page task, contract item 4):** extend `lib/pilotTheme.spec.ts` (`pilotVariantFor` rows, `isPilotThemePage`
row for Availability) and `composables/usePilotTheme.spec.ts` (shell/dialog/sheet landing for the new name; absent after leaving).

**Pest:** no new Pest test is planned except the seeder (below). Handoffs state "no PHP behaviour changed".

## Visual evidence plan (measurement first)

Follows `skills/agent-workflow/references/visual.md` and `AGENTS.md` "Measure before screenshot": no screenshot unless an
unexplained failure, a new direction or the user's request (then one, cropped/scaled). Precedent sizes: T84 manifest 65
cases (`fixtures/landing.visual.json`), T85 111 cases (`landing-orders.visual.json`).

**Fixture** *(planned)*: `fixtures/catalogue-landing.html`, `fixtures/catalogue-landing-visual.ts`, modelled on
`landing-orders-visual.ts` (real `createInertiaApp`, real `AppLayout`, pages by `import.meta.glob`, `http.setClient` for
error/busy states, deterministic props, role `catalogue` with a Manager variant for S2). Fixtures prove presentation only,
never persistence or authorization (stated in the file header as T85 does). Duplication of the bootstrap already exists in the
two landing fixtures; a shared bootstrap module is a prefactor and is **not** scheduled unless the third copy proves painful
(D5). Manifests *(planned)* per family so each task verifies independently: `catalogue-landing-lists.visual.json`,
`-availability`, `-forms`, `-stock`, `-returns`, `-history`, plus `-shared` (negative controls and navigation) owned by T01 and
extended by later tasks. A run is bound to a fixed base SHA, in an ignored `.atl/<task>/visual` directory.

**Dimensions by risk (explicit `cases`, not the Cartesian default):**

- Baseline for every page, default state: 375 and 1280 px, light and dark, 100 % text = 4 cases per page (44 for 11 pages).
- 1024 px at 200 % text, light and dark: one page per composition (list: `Products`; form: `Manage/Stock/Edit` with locked
  unit; movement history; availability; table: `ReturnItems/Index`) = 10 cases. Add 375 px/200 % for the riskiest form
  (`Manage/Stock/Edit` with all errors) and the dialog = 4 cases.
- Risk states at 375 light plus 1280 dark (2 cases each): long name per list/table/form header (5), empty list (4:
  producers, products, return items, movements), validation errors per form (4 forms), busy submit (2), domain error banner
  (`errors.domain`, 2), deactivated producer (Index, Availability), inactive product (Products), unavailable product
  (Availability, `canChange` true and false), inactive return item, locked-unit stock edit, used product without classify
  actions, `can` flags off (Catalogue-only versus Manager). About 40 states, ≈ 80 cases.
- Overlays: classify dialog and delete dialog open on `Products`; Escape; focus return; account menu; mobile sheet; toast
  from `lib/flashToast.ts` (~ 10 cases).
- System appearance light/dark, reduced motion, fallback font (3 cases each as T84).
- Negative/leak: unmigrated control (re-pointed), Welcome, variant-off for one Catalogue page, navigation with sheet and
  menu open in both modes (≈ 14 cases).
- **Estimate ≈ 150–170 cases** in total across manifests (*uncertain; `run.mjs plan` decides*). If the coordinator finds this
  excessive, the first cut is the per-state 1280-dark twin, not the compositions.

**Assertions per case family** (runner vocabulary: `count`, `text`, `attributes`, `styles`, `fontSizeRem`, `minWidth/minHeight`,
`contrast`): `.reference-style.landing` count 1; `.pilot-theme:not(.landing)` count 0 (except sheet overlay, as T85);
`.welcome-page` count 0; H1/muted/error/button/badge/field-border `contrast` 4.5 or 3; interactive `minWidth/minHeight` 44;
tabular-nums on quantity/price/balance/amount cells; state texts (`Deactivated`, `Unavailable`, `Mark available`); no
`background-image` in `#main-content` (R4); `focus` lists with real Tab for every control; horizontal overflow via the
runner's layout measurements. Anything the runner marks unverified (gradients, alpha) gets a focused computed-colour probe
(`measureLayout`/`measureFocus` from `skills/agent-workflow/scripts/visual/measure.mjs`).

**First checkpoint (T01):** open `Catalogue/Producers/Index` at 375 px light with a deactivated producer; first measurement
must still show green (`rgb(36, 107, 87)`) on the primary element — record the failing value — then admit the page and
re-measure `rgb(40, 101, 133)` / `rgb(250, 241, 220)` (T84 constants), with Welcome and the re-pointed control unchanged.

## Seeder decision

Read in full: `database/seeders/DemoSeeder.php` (299 lines), `tests/Feature/Database/DemoSeederTest.php` (249 lines).
Current data: 3 producers all active (`PRODUCERS` `:66-79`), 6 weekly products all active (`:66-79`), 2 stock products
(`createStock :228`), Catalogue holder `biel@demo.guixa.test` (`STAFF_ROLES :61-64`), cycles `[0]`,`[1]` already sent,
cycle `[2]` unsent (producer 2 closed, `:144`), **no deactivated producer, no inactive product, no product marked unavailable
in a cycle, no return item at all** (`CreateReturnItem` is never called). All four R13 states are missing: **the seeder must
change** (and its handoff says what, per `AGENTS.md`).

Proposal, all through existing use cases, inside the existing transaction, after cycles are created so cycle/reception
assertions are untouched:

1. A 4th producer deactivated (`CreateProducer` then `DeactivateProducer`, `src/Catalog/Application`), not passed to `OpenCycle`.
2. An inactive weekly product on an active producer (`CreateProduct` then `DeactivateProduct`), no order lines.
3. One product of the first producer marked unavailable in the unsent cycle `[2]` (`SetProductAvailability`,
   `src/Ordering/Application`); the producer's order is not sent there, so Availability offers the toggle (S5).
4. Two return items, one deactivated (`CreateReturnItem` then `DeactivateReturnItem`, `src/Stock/Application`).

`DemoSeederTest.php` changes: counts at `:20-23` (`products` 8 →, `producers` 3 →, users if the producer gets an account) and
the idempotency table list (`:199`, add `return_items` and `producer_cycle_availability` — *table names to confirm in
migrations*); new test "seeds the Catalogue states" asserting one deactivated producer, one inactive product, one
unavailable product in an unsent cycle, one inactive return item, and that `biel` (Catalogue) opens `/catalogue/producers`,
its products, availability, `/catalogue/return-items` (extend the `'receiver'` path list). Risk: `ListDashboardTest`-style
assertions at `:50-64` (attention counts, "Catalogue maintenance") must not change — verify by running the whole file
(*unverified*).

## Risks

| Risk | Evidence | Mitigation |
| --- | --- | --- |
| Availability gets landing colours but no layout | `pilotPages` lacks it; `.pilot-*` under `.pilot-theme` | D1; admission contract item 2; measured in its own task |
| Same composition renders differently on `Catalogue/*` vs `Manage/*` | `AppLayout.vue:14-18`, `app.css:1697-1735` | D3; cross-page probe in R3 |
| Admission breaks T84 evidence and Vitest negatives | `landing.visual.json:504-`, `pilotTheme.spec.ts:199` | D4; edit only asserted-look lines, done in T01 |
| Leakage through shared components | consumer list above | `.landing`-only CSS; shared-consumer probe; no shared markup edits |
| Touch targets < 44 px on `Catalogue/*` pages without manager shell | `ui/input` `h-9`; only `.pilot-theme` button/anchor rules | probe first; fix in `.landing` scope |
| `white-space: nowrap` status label clips at 200 % | `app.css:1574-1582` | probe; allow wrap under `.landing` only if it fails |
| Dark input fill from `dark:bg-input/30` | `ui/input/Input.vue` | measure before touching |
| Ochre-as-warning token latent | `app.css:2217,2223` vs R9 | none in Scope; record for slice 2+ |
| Seeder additions shift dashboard fixtures | `DemoSeederTest.php:50-64` | add after cycles; run whole seeder test |
| Mixed look between merges | OQ1 accepted | order below minimizes the window; S1/R3 verified on integrated base only |
| Fixture bootstrap duplication (third copy) | `landing-visual.ts` 578 lines, `landing-orders-visual.ts` 348 | D5; defer extraction |
| Runner/browser not exercised while drafting | no command run | T01 first checkpoint proves the path |

## Decisions the plan proposes (to confirm)

- **D1 — Availability admission.** Add it to `pilotPages` and `landingPages` (as Orders were in T85). Alternative: derive
  `pilotTheme` from `landingPages` in `AppLayout.vue` (touches the shell for every page; rejected for this slice).
- **D2 — Spec corrections.** Applied: corrections 1 and 2 edited into `spec.md` and logged as a Change; correction 3 is a recorded risk only.
- **D3 — Manager shell divergence.** Do not extend `managerTheme` to `Catalogue/`; measure R3 first and equalize inside
  `.landing` only if a probe shows a gap. Extending `managerTheme` would restyle nothing outside Scope but changes a shell
  rule shared with Manage pages, so it needs its own justification.
- **D4 — Negative control.** Re-point T84's `catalogue-unmigrated` and `data-s2-*` to a page outside slices 1–2
  (proposal: `Manage/Accounts/Index`, no shared component with Scope except `ActiveSwitch`/`StatusIndicator`, which doubles as
  a leakage probe). Each later slice re-points again; a permanent synthetic control is out of scope.
- **D5 — Fixture shape.** One new fixture bootstrap plus per-family manifests; no shared-bootstrap prefactor now.

## Ordering and dependencies

Reason-bearing edges only; numbering is not sequencing. T01 first (admission contract, re-pointed controls, first fixture,
Index). T03–T08 each need T01's fixture and re-pointed control (they reuse the admission contract and the manifest
skeleton). T02 (seeder) has no code dependency and may run in parallel. T09 needs every admitted page.

```
T01 ──► T03 Products ──► (dialog reused by) T05, T06
   ├──► T04 Availability
   ├──► T05 WeeklyProduct forms
   ├──► T06 Stock forms
   ├──► T07 Return items
   └──► T08 Movements
T02 seeder (independent) ──► T09 (user review needs the states)
T03..T08 ──► T09 closure
```

T05/T06 share the field pattern (`StockProductFields`); T05 establishes the first form measurements, T06 reuses them. If
T05 changes `.landing` field CSS, T06's probe covers the regression instead of re-deciding the field look.

## Proposed task slicing (bounded outcomes; names and allocation only; task text is for `tasks.md` after approval)

| ID | Outcome (name) | Requirements / scenarios | Notes |
| --- | --- | --- | --- |
| T01 | Producer list in the landing identity, with admission contract and controls re-pointed | R1, R2, R3 (start), R4–R9 for `Producers/Index`; S4 (list: producers), S8; R10 guards | Tracer: first fixture + `catalogue-landing-shared` manifest, `landingPages` row, flipped specs, control re-pointing. Est. 250–400 authored lines (medium confidence). |
| T02 | Demo seeder shows Catalogue states | R13; supports S4, S5 | `DemoSeeder.php` + `DemoSeederTest.php`. Est. 80–150 lines. Independent of UI tasks. |
| T03 | Producer's products and classification dialog in the landing identity | R1, R6, R7, R8, R9 for `Products`; S4 (products), S7 (dialog, shell overlays, toast) | `ProductAdministrationActions` dialog, `ActiveSwitch`, inactive and long states, `can` flags off. Est. 200–350. |
| T04 | Availability page in the landing identity | R1, R2, R8, R9 for `Availability`; S5 | Adds `pilotPages` entry (D1); toggle round trip through the real router in a focused probe. Est. 150–250. |
| T05 | Weekly product create and edit forms | R1, R5, R6, R8 for forms; S3 (weekly), S10 (new specs `Create`, `Edit`) | First forms: fields, errors, disabled; delete/classify dialog on Edit. Est. 250–400. |
| T06 | Stock product create and edit forms | R1, R5–R8; S3 (stock), S7 (dialog on Edit), S10 (`Stock/Create` spec) | Locked-unit state, `coop-manager-shell` interplay (D3). Est. 150–300. |
| T07 | Return-item list and forms | R1, R5–R9; S3 (return items), S4 (table), S10 (3 specs) | Table composition + `ReturnItemFields`. Est. 250–400. |
| T08 | Stock movement history | R1, R7, R9; S6, S10 (`Movements` spec) | Shared `MovementHistory` with three unmigrated consumers: leakage probe mandatory. Est. 120–250. |
| T09 | Slice acceptance record and visual approval request | R3 (area-wide), R10, R11, R12; S1, S2, S8 (re-run), S9, S10, S11, S12 | Integrated-base run of all manifests; maps R→task→evidence→verdict→remainder; asks the user for visual approval and logs it as Q&A; no code unless a correction is needed. |

Every R and S has an owner: R1–R9 per page tasks plus T09 for the area-wide check; R10, R11 in each task and T09; R12 T01–T08
evidence and T09 approval; R13 T02. Scenario sharing is explicit: S1 and S12 are completed only by T09; S3, S4, S7, S10, S11
are split by page across tasks and complete only when their last page task merges. Nothing is deferred.

Each task is tests-first, ships its code, specs, manifest/fixture states and history entries together, and ends with
focused Vitest, `vp check --fix` (also formats Markdown), type check and candidate-bound CI. Each task's handoff states
"Demo seeder: see T02" or "no change" per `AGENTS.md`. A flag is not used: the admission entry is the reversible switch
(contract item 7).

## Rules for the implementation

- **Laravel-first.** Backend untouched. No controller, use case, DTO, route, translation or migration edit. The seeder uses
  existing Application use cases only (constitution A10: actors from `ActorResolver`, already the seeder's pattern).
- **UI reuse (no new components without gap evidence).** `component_plan` per task per `visual.md`: reuse `ui/button`,
  `ui/input`, `ui/label`, `ui/badge`, `NativeDialog`, `Heading`, `StatusIndicator`, `ActiveSwitch`, `InputError`,
  `MovementHistory`, existing `.pilot-*` classes. Expected change surface is `resources/css/app.css` `.landing` selectors and
  `lib/pilotTheme.ts`. A new component or a shared-markup change needs a measured gap recorded in the task and the review.
- **Scope CSS only under `.landing`** (and `.dark .landing`); never `:root`, `public/theme-colors.css`, or `.pilot-theme` base
  rules (leakage, contract item 6). Values reuse existing `--welcome-*`/`--landing-*` tokens; a new token needs a contrast figure.
- **No promotion** of landing values to global, no removal of `pilotPages`, no orphan layout deletion, no `ui/select` work
  (no Scope page imports `FormSelect`; verified by grep of Scope pages and components for `Select`: none).

## Limits

Covers accepted-to-be 005 R1–R13/S1–S12 only. Slices 2–7, mail, error pages, first-paint, favicon, global promotion and the
Dashboard restyle are outside. Plan acceptance, task breakdown, publication and implementation are separate user decisions;
the spec acceptance gate stands first.

# Slice 2 — Producer role complete · Plan

**Status: Accepted 2026-11-15.** Covers delivery slice 2 only ([spec](spec.md) "Slice 2", R14–R19, S13–S18, OQ3
answered) and inherits slice 1 (R1–R13, S1–S12), whose plan above stays as written. It authorizes no tasks, tickets or
implementation. Slices 3–7 stay in [discovery](discovery.md). Paths are relative to the repository root. The directory is
`resources/js/pages/` (lowercase); the spec and the slice 1 plan write `Pages/`. Everything marked *unverified* was not run
or measured while drafting: no test, build or browser check was executed for this section (code reading only, worktree
`origin/main` at 43368c27). Slice 1 outcomes it reuses: Deviations T03, T06 (D3 outcome), T07 and T09, and the visual
approval of 2026-11-15 (history, `node .agent-workflow/scripts/history.mjs read 005-landing-identity-rollout`).

## Readiness for this plan (slice 2)

| Concern             | State                          | Evidence and limit                                                                                                                                                                                                                                                                        |
| ------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Behavior            | Ready | Slice 2 spec accepted 2026-11-15 (`spec.md:196-200`); R14–R19, S13–S18 are specific and OQ3 is answered (`spec.md:306`).                                                                                                                      |
| Decisions           | Ready, with 6 plan-level choices | OQ3 closed. D6–D11 below are design decisions this plan proposes; none changes a requirement.                                                                                                                                                                                              |
| Design              | Ready                          | Admission, tokens, overlays and `.landing` CSS exist and were exercised by 11 pages (`lib/pilotTheme.ts:55-70`, `resources/css/app.css:2124-2237`). New work is admission, per-page measurement, small `.landing` adjustments, fixtures and a seeder extension.                          |
| External prerequisites | Ready                       | None: no service, package, credential or migration. Slice 1 integrated (PR #434) and approved (Q&A 2026-11-15).                                                                                                                                                                          |
| Paths               | Ready                          | The six pages, controllers and shared components verified below. New files are marked *(planned)*.                                                                                                                                                                                       |
| Verification        | Ready, planned                 | Visual runner (`skills/agent-workflow/scripts/visual/run.mjs`), Vitest and Pest exist; nothing run for this draft. The runner path was proven by slice 1 (454 cases, 0 failed, history 2026-11-15).                                                                                       |
| Seeder              | Not ready                      | `database/seeders/DemoSeeder.php` lacks six R16 states (see *Seeder decision, slice 2*); closed by the seeder task, not by a decision.                                                                                                                                                   |
| Page-spec coverage  | Not ready                      | Only `pages/Producer/Products/Index.spec.ts` exists; `Cutoff`, `CycleSummary`, `Products/Create`, `Products/Edit`, `Stock/Movements` have none (R18). Closed inside the page tasks, tests first.                                                                                         |

### Corrections (for the coordinator to log as a Change; this section does not edit `spec.md` or the slice 1 text)

1. **Path casing.** `Pages/` in the spec and slice 1 plan is `resources/js/pages/` in the repository.
2. **`landingPages` location.** The set is now `resources/js/lib/pilotTheme.ts:55-70` (14 names after slice 1), not the
   three names quoted at `plan.md:39` and `:56-70` (the "What is missing" list of slice 1 describes the state before T01–T09:
   Availability in neither list, pending admission, 7 specless pages). Read the current code, not those lines.
3. **Slice 1 plan status line** (`plan.md:3`) says "slice 1 only", which stays true; slice 2 carries its own status line above.
4. **The slice 1 probes for shared consumers named three Producer pages** (`Producer/Stock/Movements`, `Products/Create`,
   `Products/Edit`) as unmigrated (`plan.md:95-96`, T03/T05/T08 evidence). Slice 2 admits them, so those controls move
   (D7). Not a spec error; a consequence the spec's R2 implies.

## Architecture overview (slice 2, source-backed)

**What already works.** Admission is one exact-name entry in `landingPages` (`lib/pilotTheme.ts:55-70`); the page must also
be in `pilotPages` (`:1-53`) and all six Producer pages are (`:10-15`). `pilotVariantFor` (`:72-74`) returns `'landing'`;
`AppLayout.vue`, `AppSidebarLayout.vue` and `composables/usePilotTheme.ts` need no change (slice 1 plan, *Architecture
overview*; the shell, portals and `NativeDialog` already take the class). Landing CSS lives only under `.landing` /
`.dark .landing` in `resources/css/app.css:2124-2237` and `.pilot-theme.landing` (`:2214`), plus the slice 1 sub-blocks
(`/* 005 T09 */` at `:2400`, `.landing .pilot-title-compact h1.pilot-heading` at `:2406`).

| Page (route group `role:producer`) | Source                                  | Wrapper                                       | Composition (R16)                                                           |
| ---------------------------------- | --------------------------------------- | --------------------------------------------- | --------------------------------------------------------------------------- |
| `Producer/Products/Index`          | `pages/Producer/Products/Index.vue:27`  | `pilot-layout-page pilot-t44-page`            | product list with `ActiveSwitch`, stock table (`producer-stock-inactive`, `producer-stock-sold-out`, `:196-207`) |
| `Producer/Products/Create`         | `Products/Create.vue:21`                | `pilot-layout-page pilot-t44-page max-w-3xl`  | product form (`WeeklyProductFields`)                                        |
| `Producer/Products/Edit`           | `Products/Edit.vue:46`                  | same                                          | product form + `ProductAdministrationActions` dialog (delete unused, `:26-37`) |
| `Producer/Cutoff`                  | `pages/Producer/Cutoff.vue:27`          | `pilot-layout-page pilot-t44-page max-w-3xl`  | cutoff form (`data-test="save-cutoff"`, `InputError` on `days_before` and `time`/`domain`, `:55,66`) |
| `Producer/CycleSummary`            | `pages/Producer/CycleSummary.vue:21`    | `pilot-layout-page pilot-t44-page`            | cycle summary: sent (read-only quantities, `:29-43` "Nothing to deliver."), not sent (availability toggle, `data-test="availability"`, `:86-108`) |
| `Producer/Stock/Movements`         | `pages/Producer/Stock/Movements.vue:29` | `pilot-layout-page pilot-t44-page`            | movement history (`MovementHistory`, `:40`), read-only                      |

Controllers: `app/Http/Controllers/Producer/{CutoffController,CycleController,ProductAvailabilityController,ProductController,StockMovementController}.php`
(none edited). Cycle summary is rendered by `CycleController.php:23`.

**Title size (R15, OQ3).** All six roots carry `pilot-t44-page`, and `.pilot-theme .pilot-t44-page h1.pilot-heading` sets
`font-size: 1.5rem; line-height: 2rem` (`resources/css/app.css:192-195`). Slice 1 measured exactly that composition at 24 px
at every width (Deviation T09: WeeklyProduct and `Catalogue/Stock/Movements`), and used `.landing .pilot-title-compact`
(`:2406`) only for pages without `pilot-t44-page`. The plan therefore expects the six pages to be 24 px already; the first
task measures it (D6) before any class is added. *Unverified in browser.*

**Layout shell.** `Producer/` is not `Manage/` or `Finance/Baskets/`, so `managerTheme` (`AppLayout.vue:14-18`) does not
apply and `coop-manager-shell` is absent: the pages get `.pilot-t44-page` spacing and 44 px minimums (`app.css:188-231`)
and nothing from the manager shell, the same situation as `WeeklyProduct/*` in T05. Slice 1's T06 gap list (width,
header and form margins) therefore does not recur for the forms; lists and the table keep the width the composition
already has (D3 precedent: widths per composition, type and palette equal).

**Shared consumers (leakage surface, R2).** After slice 2, every consumer of `WeeklyProductFields` and
`ProductAdministrationActions` is migrated (`Catalogue/Producers/WeeklyProduct/*`, `Products`, `Manage/Stock/Edit`, the three
Producer pages). Still unmigrated:

| Shared component / rule                                            | Unmigrated consumers after slice 2                                  | Probe used instead                                    |
| ------------------------------------------------------------------ | ------------------------------------------------------------------- | ----------------------------------------------------- |
| `components/stock/MovementHistory.vue`                             | `Finance/Stock/Movements`, `Manage/Stock/Movements`                 | those two pages (already in the fixture)              |
| `components/ActiveSwitch.vue`, `.pilot-status-switch` (`:678-725`) | `Manage/Accounts/Index`                                             | the slice 1 control, kept                             |
| `NativeDialog` base (`components/manager/NativeDialog.vue`)        | `Manage/Cycles/*`                                                   | `Manage/Cycles/Index` (already routed in the fixture) |
| `.pilot-layout-panel` (`:235`), `.pilot-data-table` (`:594`), `.pilot-t44-page` (`:188-204`) | other `pilot-t44-page`/panel pages outside the landing set | `Manage/Accounts/Index` plus `Manage/Cycles/Index`    |

**Rule (unchanged from slice 1):** slice 2 styling lands only under `.landing` selectors; no markup, class or prop change
in a shared component unless a probe shows the unmigrated consumers' computed values unchanged.

## Contract for admitting a Producer page (reuse)

The seven-point admission contract of slice 1 (exact name; also in `pilotPages`; measured before merge; tests flipped in the
same change; control re-pointed; shared-consumer probe; reversible) applies unchanged. Slice 2 specifics:

- Point 2 holds already for all six names (`pilotTheme.ts:10-15`); no D1-style `pilotPages` edit is needed.
- Point 4: in `lib/pilotTheme.spec.ts` the negative rows `Producer/Stock/Movements`, `Products/Create`, `Products/Edit`
  (`:224-227`) become positive rows; add positive rows for `Producer/Products/Index`, `Producer/Cutoff`,
  `Producer/CycleSummary`; the near-miss loop (`:233-290`) keeps a Producer-prefixed near name returning `null`. In
  `composables/usePilotTheme.spec.ts` move the three names out of the negative lists (`:248-259`, `:376-379`) into the
  positive one (`:389-400`) and add the other three. `layout-rules.spec.ts:11-15` gains `pages/Producer/Stock/Movements.vue`
  (the only Producer page missing from the 8 px grid check).
- Point 5: the Producer probes in `fixtures/catalogue-landing-visual.ts` (`:447`, `:458`, `:460`, URL map `:506`, `:517`,
  `:525`) and their uses in `catalogue-landing-history.visual.json:709`, `catalogue-landing-stock.visual.json:1777`,
  `catalogue-landing-lists.visual.json:2616` are re-pointed once, before any Producer page is admitted (D7).
- Point 6: the shared-consumer probe uses the table above.

## Per-requirement design

### R14 — Every Producer page in the landing page set (S13, S16)

Add the six names to `landingPages` across the page tasks. No change to `AppLayout.vue`, `AppSidebarLayout.vue`,
`usePilotTheme.ts`. Overlays: shell dropdown/sheet/tooltip/toast (done by T84, re-measured on a Producer page) and the
`ProductAdministrationActions` `NativeDialog` on `Producer/Products/Edit` (inherits `.landing`; slice 1 T03/T05 measured
the same component). The products Edit page flashes no toast of its own: any toast evidence is the synthetic Sonner probe
already accepted in the T03 Deviation (2026-11-13T16:55), cited, not repeated. *Unverified for the producer role in the
fixture; the fixture adds role `producer`.*

### R15 — One identity within the area, consistent with slice 1 (S13)

Same tokens and shell by construction. Title: measure `h1.pilot-heading` font size on the six pages at 375 and 1280 px,
light and dark; expect 24 px (`fontSizeRem: 1.5`) from `.pilot-t44-page`. Add `pilot-title-compact` only to a page whose
measured size is not 24 px (D6). Cross-page probe as in slice 1 R3/T09: family, size, weight, page background, primary
button, field border, padding, content width, over the six pages **and** against one slice 1 page (`Catalogue/Producers/Products`)
so "consistent with slice 1" is a measured comparison, not an assertion.

### R16 — Measurable conditions (S14, S15, S16)

R5–R9 per page, as measured text, by the slice 1 method (contrast assertions, 44 px minimums, tabular figures, state texts,
ochre not used for status). Pattern-specific design:

- **Product list** (`Index.vue`): `ActiveSwitch` label and track (same component already measured on
  `Catalogue/Producers/Products`); inactive marker is text (`ActiveSwitch` "Deactivated", `Index.vue:70` muted row);
  stock table `Inactive` / `Sold out` are text badges (`:196-207`), so state differs by text as well as colour. Long name
  and long unit: `wrap-anywhere`/`break-words` present on the product list; the stock table cells are the likely overflow
  at 375 px/200 % (probe first, fix under `.landing` only).
- **Product form and dialog** (`Create`, `Edit`): the field pattern is `WeeklyProductFields`, already measured in T05; the new
  evidence is the producer role's page header and dialog opened by keyboard (Escape closes with no request, focus returns,
  `NativeDialog.vue:12-37`).
- **Cutoff form**: two fields with `InputError` (`Cutoff.vue:55,66`), disabled submit while `processing` (`:71`). Error state
  needs a text message (present) and the 3:1 field border from `--input`.
- **Cycle summary**: table of per-product quantities (tabular-nums on quantity cells: *check which cells carry
  `pilot-amount`*), `sent` state shows read-only quantities, not-sent shows `Available`/`Unavailable` text plus the
  `Mark available`/`Mark unavailable` button (`:86-108`), both states differ by text. Empty states "Nothing to deliver." and
  "You have no products to offer." (`:41-43`) are existing copy.
- **Movement history**: `MovementHistory` quantity and balance columns tabular; long list reflows through the existing
  container query (`pilot-data-table`, `pilot-cell-label`). Producers get no entry/adjustment control (read-only, spec R17).
- Hit areas: `.pilot-t44-page` gives 44 px to buttons, anchors and inputs (`app.css:188-231`); probe `ActiveSwitch`,
  the toggle in cycle summary and the pagination links in `MovementHistory` first.

### R17 — Producer privacy and behaviour unchanged (S14–S17)

Presentation only: no PHP, route, prop, validation, translation or calculation edit; the product actions (toggle,
reactivate, delete unused) are only restyled. Guards re-run unchanged (tests in the Test plan). S17 access: the existing
Pest suites already cover another producer's data and other roles' URLs (to confirm by reading when the closure task maps
them; add one assertion only for a proven gap). A multi-role account (producer + another area) uses the Producer page
in landing and its other area keeps its own look (R2): the variant derives from the page name, so it is by construction;
measured by one navigation case.

### R18 — Tests (S13–S16)

See *Test plan, slice 2*.

### R19 — Evidence, approval, demo data (S18)

See *Visual evidence plan* and *Seeder decision, slice 2*. Approval is a Q&A history entry recorded by the closure task after
the user decides; no task records it on the user's behalf.

## Test plan, slice 2 (TDD per scenario)

One failing check per rule or scenario before the minimum change. Application behaviour does not change, so the executable
specs are Vitest (admission, page regression), the Pest suites already named (behaviour unchanged) and the visual runner
(presentation). A test that only reads a CSS class is not evidence of look.

**Existing tests that stay green unchanged in meaning (R18/R11):** `pages/Producer/Products/Index.spec.ts`;
`components/stock/MovementHistory.spec.ts`; `components/manager/NativeDialog.spec.ts`; `layout-rules.spec.ts`;
`lib/pilotTheme.spec.ts` and `composables/usePilotTheme.spec.ts` (edited only as listed in the admission contract); Pest:
`tests/Feature/Catalog/ProducerPagesTest.php`, `tests/Feature/Ordering/ProducerCycleSummaryPageTest.php`,
`tests/Feature/Catalog/ProductPagesTest.php`, `tests/Feature/Manage/ProducerProductsPageTest.php`,
`tests/Feature/Stock/StockMovementHistoryPagesTest.php`, `tests/Feature/Http/RolePermissionMatrixTest.php`.

| Scenario / rule             | Failing check first                                                                                          | Where                                              |
| --------------------------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------- |
| R14/S13 admission (per page) | `pilotVariantFor('Producer/…') === 'landing'`; shell and dialog get `landing` and lose it on leaving         | `lib/pilotTheme.spec.ts`, `composables/usePilotTheme.spec.ts` |
| R18/S14 `Products/Create`   | title "New product"; submit "Create"; field error shown through `InputError`; submit disabled while processing | `pages/Producer/Products/Create.spec.ts` *(planned)* |
| R18/S14, S16 `Products/Edit` | prefilled fields; delete-unused control present; dialog opens and Cancel sends no request                   | `pages/Producer/Products/Edit.spec.ts` *(planned)* |
| R18/S15 `Cutoff`            | title "Default cutoff"; both fields prefilled; `errors.days_before` and `errors.time`/`errors.domain` rendered; `save-cutoff` disabled while processing | `pages/Producer/Cutoff.spec.ts` *(planned)*        |
| R18/S15 `CycleSummary`      | sent with lines: quantities, no toggle; sent without lines: "Nothing to deliver."; not sent: `Available`/`Unavailable` text and the matching button label; no products: "You have no products to offer." | `pages/Producer/CycleSummary.spec.ts` *(planned)*  |
| R18/S16 `Stock/Movements`   | title, available-quantity line, `MovementHistory` rendered, no entry/adjustment/count control               | `pages/Producer/Stock/Movements.spec.ts` *(planned)* |
| R18 layout grid             | `pages/Producer/Stock/Movements.vue` in the 8 px list                                                        | `layout-rules.spec.ts:11-15`                       |
| R17/S14–S16 guards          | no new test; Pest suites above re-run; handoff states "no PHP behaviour changed"                             | existing                                           |
| R19 seeder                  | new states asserted (see Seeder decision)                                                                    | `tests/Feature/Database/DemoSeederTest.php`        |

Spec pattern to mirror: `pages/Producer/Products/Index.spec.ts` and `pages/Manage/Stock/Edit.spec.ts` (SSR
`renderToString` of the real component with `installTranslations`).

## Visual evidence plan, slice 2 (measurement first)

Follows `skills/agent-workflow/references/visual.md` and `AGENTS.md` "Measure before screenshot": no screenshot unless an
unexplained failure, a new direction or the user asks (then one, cropped or at scale 0.3–0.5). Fixture *(planned)*:
`resources/js/fixtures/producer-landing.html` and `producer-landing-visual.ts`, modelled on `catalogue-landing-visual.ts`
(real `createInertiaApp`, real `AppLayout`, deterministic props, role `producer`, plus one multi-role variant for R17),
with manifests *(planned)* `producer-landing-lists`, `-forms`, `-cycle` (cutoff + summary), `-history`, `-shared`
(controls, navigation, title probe). It proves presentation only, never persistence or authorization (file header, as
slice 1). Runs are bound to a base SHA in an ignored `.atl/<task>/visual` directory.

**Dimensions by risk (explicit `cases`):**

- Baseline: six pages at 375 and 1280 px, light and dark, 100 % text = 24 cases.
- 1024 px at 200 % text, light and dark, one per composition: product list, product form, cutoff form, cycle summary,
  movement history = 10 cases; the dialog at 375 px/200 % = 2.
- Risk states at 375 light plus 1280 dark: no products (list), inactive product, long product name, no stock products, inactive
  and sold-out stock product, long unit, cutoff with validation errors, product form invalid, busy submit, cycle sent with
  lines, cycle sent with nothing to deliver, cycle not sent (available and unavailable), no products to offer, stock product
  with no movements, long movement list = about 16 states, ≈ 32 cases.
- Overlays: dialog by keyboard (open, Escape, focus return), account menu, mobile sheet, toast (Sonner probe) ≈ 8 cases.
- System appearance, reduced motion, fallback font ≈ 9 cases.
- Negative/leak: re-pointed controls (`Manage/Stock/Movements`, `Finance/Stock/Movements`, `Manage/Accounts/Index`,
  `Manage/Cycles/Index`), Welcome, variant-off for one Producer page, navigation Producer → unmigrated → Producer with the
  menu and the sheet open ≈ 12 cases.
- **Estimate ≈ 95–125 cases** (*uncertain; `run.mjs plan` decides*; slice 1 ran 454 for 11 pages). First cut if too large: the
  1280-dark twin of the risk states.

**Assertions:** `.reference-style.landing` count 1; `.pilot-theme:not(.landing)` count 0; `.welcome-page` count 0;
`#main-content h1:not(.sr-only)` `fontSizeRem: 1.5`; contrast on H1, muted, error, buttons, badges, field border; 44 px
`minWidth/minHeight` on every interactive element; tabular figures on quantity, balance and amount cells; state texts
(`Deactivated`, `Inactive`, `Sold out`, `Available`, `Unavailable`, `Nothing to deliver.`); no `background-image` in
`#main-content`; real-Tab `focus` lists; no horizontal overflow. Gradient/alpha cases get a focused computed-colour probe
(`skills/agent-workflow/scripts/visual/measure.mjs`). R9 colour-role use stays an accepted gap unless a task adds an
assertion (slice 1 remainder, history 2026-11-15).

**First checkpoint (T10):** open `Producer/Products/Index` at 375 px light with the producer role: the first measurement
must still show green (`rgb(36, 107, 87)`) on the primary element — record the failing value — then admit the page and
re-measure the landing blue (`rgb(40, 101, 133)`, T84 constants), with the re-pointed controls, Welcome and slice 1
pages unchanged.

## Seeder decision, slice 2

Read: `database/seeders/DemoSeeder.php` and `tests/Feature/Database/DemoSeederTest.php`. Today: three producers with accounts
(`hort@`, `forn@`, `formatgeria@demo.guixa.test`, `:70-84`), two stock products for the first producer only
(`createStock :256-262`, one entry movement each), cycles `[0]`,`[1]` sent, `[2]` unsent with `Tomàquets` unavailable, a
deactivated producer, one inactive weekly product (`Coca de recapte`, `:165`, the only inactive and unused one), and the
Catalogue states from slice 1 (`createCatalogueStates :160-172`). `DemoSeederTest.php` covers Catalogue states
(`:112-141`) and only `/dashboard` and `/producer/products` for the producer (`:187-218`). **The seeder must change** to
show these R16 states, none of which exists today: (a) a producer with no products, (b) an inactive and a sold-out stock
product, (c) a stock product with no movements, (d) a long movement list, (e) a long product name and a long unit, (f) a
producer with nothing to deliver. Proposal, through existing use cases, in a new `createProducerStates()` called after
`createCatalogueStates` so cycles, orders and receptions stay untouched:

1. A fourth producer **with an account and no products**, created after the cycles (`CreateProducer` + `Account::inviteProducer`
   as `createCatalog :243`), so it is in no cycle: (a) its product list is the empty state, and cutoff opens.
2. For the first producer (`hort@`, the only one with stock): a third stock product with a long name and a long unit and **no
   movements** (c, e), a fourth stock product set sold out with `SetStockAvailable` quantity `0` (b), and a fifth deactivated
   (b; the seeder calls `DeactivateStockProduct`, `src/Catalog/Application/DeactivateStockProduct.php:11`; the Producer list is read-only, `Producer/Products/Index.vue:164`). Stock edits go
   through `RecordStockEntry`/`SetStockAvailable` (`src/Stock/Application`).
3. Only one existing stock product (not the no-movements one of item 2) gets 51 or more further `RecordStockEntry`/
   `RecordStockAdjustment` calls so its history pages past one page (d; `ListStockMovements::PER_PAGE` is 50,
   `src/Stock/Application/ListStockMovements.php:20`). `DemoSeederTest.php` asserts the count; the other stock products keep
   one opening movement.
4. A second inactive weekly product on a different producer (`Coca de sucre`, `forn@`), so the product list can show a
   reactivate on one and a delete-unused on the other without the two actions competing for `Coca de recapte`
   (reactivate makes it active; delete removes it). Names are fixed, so repeated runs stay idempotent (the seeder is
   guarded by the demo transaction; confirm with the existing idempotency test).
5. (f) "A cycle with nothing to deliver" is **not seeded**: it needs a producer inside a sent cycle with no order lines,
   which requires the producer to exist before the cycles and shifts producer counts, receptions and the dashboard
   assertions at `DemoSeederTest.php:46-64`. It is covered by Vitest and the visual fixture (deterministic props). The
   handoff says so (D11).

`DemoSeederTest.php`: update counts (`:22` producers 4 → 5, products and users as applicable); extend the idempotency tables
only if a new table is read; add a test "seeds the Producer states" asserting a producer with no products, an inactive
stock product, a sold-out stock product, a stock product with no movements, a history longer than one page, two inactive
weekly products on different producers; extend the `'producer'` path list with `/producer/cutoff`, a cycle summary and a
stock movement history, and add the new account's `/producer/products` (empty). Risk: stock counts asserted elsewhere
in the file (*unverified; run the whole file*).

## Risks (slice 2)

| Risk                                                          | Evidence                                                                 | Mitigation                                                                     |
| ------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| Admitting the three probe pages breaks slice 1 evidence       | `catalogue-landing-visual.ts:447,458,460`; manifests cited above          | D7: re-point before any admission, in T10                                      |
| Unmigrated global `.pilot-theme` rules leak into other pages | `.pilot-layout-panel :235`, `.pilot-data-table :594`, `.pilot-t44-page :188-204` shared with unmigrated pages | `.landing` only; probes on `Manage/Accounts/Index` and `Manage/Cycles/Index` |
| `MovementHistory` restyle reaches Finance/Manage histories    | `components/stock/MovementHistory.vue` used by `Finance/Stock/Movements`, `Manage/Stock/Movements` | no markup change; probe both                                                   |
| `ActiveSwitch` restyle reaches `Manage/Accounts/Index`        | `components/ActiveSwitch.vue`                                            | probe retained                                                                 |
| No unmigrated consumer of the product dialog / fields remains | all `ProductAdministrationActions`, `WeeklyProductFields` consumers migrated | `NativeDialog` base probed through `Manage/Cycles/Index`; document the loss    |
| Title not 24 px on some Producer page                         | expectation from `app.css:192-195`, unmeasured here                       | D6: measure in T10 and per task                                                |
| Touch targets < 44 px in stock table and summary toggle       | `.pilot-t44-page` rules cover buttons and anchors, not every switch/label | probe first; fix under `.landing`                                              |
| Seeder additions change counts and dashboard assertions       | `DemoSeederTest.php:22,46-64`                                            | create after cycles; no nothing-to-deliver seed (D11); run whole file          |
| Pre-landing manifests still list the Producer pages          | `dra-198`, `dra-205`, `dra-208`, `dra-209`, `reference-all-pages`, `reference-gates` `.visual.json` | verified manual-only: no CI step or script runs them (`tests.yml` runs `vp test run`, which includes only `resources/js/**/*.spec.ts`). Leave them; they describe the pre-landing look. The CI guard that does change is `lib/pilotTheme.spec.ts` (T10) |
| Fixture bootstrap duplicated a fourth time                    | `catalogue-landing-visual.ts` 1653 lines                                 | D9: new fixture, extraction still deferred                                     |
| Producer privacy regression                                   | R17                                                                       | presentation-only diff review; existing Pest suites unchanged                  |

## Decisions the plan proposes, slice 2 (to confirm)

- **D6 — `pilot-title-compact` on Producer pages.** Recommendation: **do not add it**; the six roots carry `pilot-t44-page`,
  which already sets 24 px. T10 measures the six pages; add the class only to a page that measures otherwise (recorded as a
  Deviation if so).
- **D7 — Replacing the three probe pages.** Recommendation: re-point once, in T10, before admission: history probe to
  `Manage/Stock/Movements` and `Finance/Stock/Movements` (both unmigrated, already in the fixture); dialog probe to
  `Manage/Cycles/Index` (`NativeDialog` consumer); drop the `WeeklyProductFields` probe (no consumer left). Alternative
  (a permanent synthetic control page) rejected as in slice 1 D4.
- **D8 — Admission grouping.** Recommendation: one page task admits one page (or one family), each with its own reversible
  entry, as in slice 1; no single switch for all six, so a failed measurement blocks only its page.
- **D9 — Fixture shape.** Recommendation: new `producer-landing` fixture and manifests (role `producer`); no shared bootstrap
  extraction now (D5 stands), revisit if a fifth copy is needed.
- **D10 — Seeder reactivate/delete conflict.** Recommendation: add `Coca de sucre` as a second inactive unused weekly product
  on `forn@` (item 4) instead of changing `Coca de recapte`.
- **D11 — Nothing-to-deliver seed.** Recommendation: not seeded (fixture and Vitest only); the seeder handoff names the
  reason. Alternative: create a fifth producer before the cycles, which changes cycles, receptions and dashboard
  assertions; rejected for risk.

## Ordering and dependencies, slice 2

Numbering is not sequencing. T10 first: it creates the fixture, re-points the controls and proves the admission contract on
one page; every other page task needs the re-pointed controls (admitting a probe page earlier would fail slice 1
manifests). T15 (seeder) has no code dependency and may run in parallel. T16 needs every admitted page and the seeder (the
user reviews the states).

```
T10 ──► T11 product forms and dialog
   ├──► T12 cutoff
   ├──► T13 cycle summary
   └──► T14 movement history
T15 seeder (independent) ──► T16
T10..T14 ──► T16 acceptance
```

T11–T14 are independent of each other once T10 merges (different files; each adds its own manifest and spec). If two
of them change the same `.landing` block, the later one re-runs the earlier one's manifest as its probe.

## Proposed task slicing, slice 2 (names and allocation only; task text belongs to `tasks.md` after approval)

Last existing ID in `tasks.md` is T09 (`tasks.md:343`), so slice 2 continues at T10. Each task stays within the 400
authored-line review prompt (`skills/agent-workflow/references/planning.md:39`: a prompt, not a quota; estimates are
uncertain, medium confidence).

| ID  | Outcome (name)                                                                      | Requirements / scenarios                                                                  | Notes and dependency reason                                                                                                                      |
| --- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| T10 | Producer product list in the landing identity, with fixture and controls re-pointed | R14, R15 (title measurement), R16 and R17 for `Products/Index`; S13 (start), S14 (list), S16 (toggle, reactivate, delete busy and error), S17 (first states) | Tracer: producer fixture, `-shared` manifest, `landingPages` row, flipped specs, probes re-pointed (D7). First dependency of all page tasks. Est. 250–400 lines. |
| T11 | Producer product forms and classification dialog                                    | R14–R16 for `Create`, `Edit`; R18 (specs `Create`, `Edit`); S14 (forms), S16 (dialog)      | Needs T10's fixture and re-pointed dialog probe. Field pattern already measured (T05). Est. 200–350 lines.                                       |
| T12 | Producer default cutoff                                                             | R14–R16 for `Cutoff`; R18 (spec `Cutoff`); S15 (cutoff valid and invalid)                  | Needs T10 fixture. Smallest page. Est. 120–220 lines.                                                                                            |
| T13 | Producer cycle summary                                                              | R14–R16 for `CycleSummary`; R18 (spec `CycleSummary`); S15 (summary, availability toggle)  | Needs T10 fixture. Distinct states (sent, unsent, empty). Est. 180–300 lines.                                                                    |
| T14 | Producer stock movement history                                                     | R14, R16 for `Stock/Movements`; R17; R18 (spec, `layout-rules.spec.ts`); S16 (history)     | Needs T10's re-pointed history probe; `MovementHistory` has two unmigrated consumers, so the leakage probe is mandatory. Est. 120–250 lines.     |
| T15 | Demo seeder shows the Producer states                                               | R19 (demo data); supports S14–S16                                                          | `DemoSeeder.php` + `DemoSeederTest.php`; independent of the UI tasks, needed before T16. Est. 100–180 lines.                                      |
| T16 | Slice 2 acceptance record and visual approval request                               | R15 (area-wide, against slice 1), R17, R18, R19; S13, S17, S18                              | Needs T10–T15 merged: integrated-base run of all manifests, R→task→evidence→verdict map, asks the user for visual approval and logs it as Q&A; no code unless a correction is needed. |

Every R and S has an owner: R14–R16 per page task (T10–T14); R15 area-wide and S13 complete in T16; R17 in each page task
and T16; R18 in T11–T14 (T10 keeps `Index.spec.ts` green); R19 seeder in T15, approval in T16; S14 completes with T11,
S15 with T12/T13, S16 with T10/T11/T14, S17 with T10 and T16, S18 only in T16. Nothing is deferred. Each task is
tests-first, ships code, specs, manifest states and history entries together, and ends with focused Vitest,
`vp check --fix`, type check and candidate-bound CI; each handoff states "Demo seeder: see T15" or "no change" (`AGENTS.md`).

## Limits (slice 2)

Covers 005 slice 2, R14–R19/S13–S18, only. Slices 3–7, mail, error pages, the Dashboard links to these pages, first paint,
favicon and global promotion stay outside. Plan acceptance, the task breakdown, publication and implementation are separate
user decisions; the slice 2 spec acceptance gate stands first.

# Slice 3-7 — Rest of the application · Plan

**Status: Draft, awaiting acceptance.** Covers the [spec](spec.md) section "Slice 3-7" only (R20-R30, S19-S30; OQ4-OQ8
answered 2026-11-16) and inherits slices 1 and 2, whose plan parts above stay as written. It authorizes no tasks, tickets or
implementation; the spec acceptance gate stands first. Paths are relative to the repository root; the pages directory is
`resources/js/pages/`. Everything marked *unverified* was not run or measured while drafting: no test, build or browser check
was executed for this section (code reading only, worktree at `origin/main` c43a1f43).

## Readiness for this plan (slice 3-7)

| Concern                | State                       | Evidence and limit                                                                                                                                                                                                                                                |
| ---------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Behavior               | Ready                       | R20-R30 and S19-S30 are specific; OQ4-OQ8 answered (`spec.md:419-423`). The spec is Draft until the user accepts it (`spec.md:278`); planning proceeds on that draft and stops at acceptance.                                                                   |
| Decisions              | Ready, with 8 plan choices  | No open question. D12-D19 below are design choices the plan proposes; none changes a requirement. Corrections 1-4 need a Change entry before tasks.                                                                                                              |
| Design                 | Ready, with 2 new seams     | Admission, tokens and overlay carriers exist (slices 1 and 2). New work: the select popup (no `usePilotVariantClass` today), the auth shell (no variant plumbing today), the page-less first-paint and error page, the global promotion. All designed below.   |
| External prerequisites | Ready                       | None: no service, package, credential or migration. Slices 1 and 2 integrated and approved.                                                                                                                                                                       |
| Paths                  | Ready                       | The 36 pages/overlays, controllers' routes and shared components verified below; new files marked *(planned)*. OQ8 requires a re-verification at each checkpoint start (D19).                                                                                     |
| Verification           | Ready, planned              | Visual runner (`skills/agent-workflow/scripts/visual/run.mjs`), Vitest and Pest exist; fixtures `catalogue-landing-visual.ts` and `producer-landing-visual.ts` are the model. Nothing run for this draft.                                                        |
| Seeder                 | Not ready                   | `database/seeders/DemoSeeder.php` lacks four R22 states (deactivated household, deactivated member account, role with no holder, account with two-factor/passkey); settled-vs-unpaid balance unverified. Closed by seeder tasks, not by a decision (see *Seeder decision, slice 3-7*). |
| Page-spec coverage     | Not ready                   | 22 pages/overlays have no Vitest spec today (R26; list in *Test plan*). Closed inside the page tasks, tests first.                                                                                                                                                |
| Tracking               | Not ready                   | `tasks.md` has no slice 3-7 tasks; the 5-checkpoint gate (R20) needs one acceptance task per checkpoint. Closed by the task breakdown after plan acceptance.                                                                                                      |

### Corrections (for the coordinator to log as a Change; this section does not edit `spec.md`)

1. **Overlay count.** `spec.md:297` says "4 overlay components"; the C1 and C2 rows name five. Four are page-directory
   components (`pages/Manage/Cycles/CycleCreateDialog.vue`, `CycleManageDialog.vue`, `pages/Manage/Households/SettlementDetails.vue`,
   `pages/Manage/Stock/StockEditDialog.vue`); `ReceivedTotalForm` is `components/reception/ReceivedTotalForm.vue`. Proposed: "5 overlay components".
2. **`StockEditDialog` is already under a landing page.** Its only consumer is `Manage/Stock/Index`, admitted in slice 1.
   It is not an admission: C2 only measures it (S22) and adds the missing spec. Proposed wording: "overlay already rendered by a landing page".
3. **`WelcomePage` is not in Scope.** `pages/Welcome.vue` is a thin wrapper (`Welcome.vue:3,9`); the visible page is
   `components/WelcomePage.vue` (+ `WelcomePage.spec.ts`, `fixtures/welcome-visual.ts`). Proposed: C5 covers `Welcome` through
   `WelcomePage` (D18), as the landing source of truth, not a restyle.
4. **Overlays not named by path.** `components/DeleteUser.vue` (delete-account dialog, used by `settings/Profile.vue`),
   `components/TwoFactorSetupModal.vue`, `components/ManagePasskeys.vue`, `PasskeyRegister.vue` (C4 row says "dialogs") and
   `components/roles/RoleHolderRemove.vue` (used by `RoleGroup.vue`, C2 row says "holder-removal dialog") are the overlays; assigned to C4 and C2.
5. **OQ8 inventory scope.** `resources/views/**` also holds `mail/invitation.blade.php` and `mail/producer-order.blade.php`;
   mail is a non-goal (`spec.md:383`), so the inventory excludes `resources/views/mail/**`. The inventory covers pages, `app.blade.php`,
   `errors/minimal.blade.php` and the overlay components.
6. **`pilotPages` gaps.** `Manage/Roles/Index`, `Member/Baskets/Index` and `Member/Baskets/Show` are in neither set
   (`lib/pilotTheme.ts:1-53` verified by name), so they are not on the older green look but on the global look. Their admission
   adds the name to both sets (contract point 2); "previous look" in R21 means the global look for these three.
7. **Paths and counts.** Spec Scope counts 56 page files, 20 landing, 36 here; re-counted at each checkpoint start (D19).

## Architecture overview (slice 3-7, source-backed)

**What already works.** Admission is one exact-name entry in `landingPages` (`lib/pilotTheme.ts:55-76`, 20 names); a page
must also be in `pilotPages` (`:1-53`). `AppLayout.vue:12-13` derives `pilotTheme` (older green) and `pilotVariant` (`landing`)
from the Inertia page name and passes them to `AppSidebarLayout.vue`, which provides them (`:33-34`) and adds the classes
`pilot-theme ... landing` to the shell (`:60`). Portalled content takes the class through `usePilotVariantClass`
(`composables/usePilotTheme.ts`) in `ui/dialog/{DialogContent,DialogOverlay}`, `ui/dropdown-menu/{DropdownMenuContent,DropdownMenuSubContent}`,
`ui/sheet/{SheetContent,SheetOverlay}`, `ui/tooltip/TooltipContent`, `ui/sonner/Sonner`. Landing CSS sits only under `.landing` /
`.dark .landing` (`resources/css/app.css:2124-2237` and the sub-blocks of slices 1 and 2); tokens mirror `components/WelcomePage.vue`.

**First missing behaviors (the reason for the task order).**

| Gap | Source | Consequence |
| --- | --- | --- |
| `ui/select` popup has no variant class | `components/ui/select/SelectContent.vue` wraps `SelectPortal` (`:32`); no `usePilotVariantClass` in `ui/select/*` | the popup would render in the global look on a landing page; R24 owned by C1. `FormSelect.vue` wraps `ui/select` (`:2-10`), so one change reaches its 10 consumers (below) |
| Auth shell has no variant | `layouts/AuthLayout.vue:12` passes only `pilotTheme`; `layouts/auth/AuthSimpleLayout.vue:17` provides only the theme; no `landing` class on `.material-auth` | auth pages (C4) can only reach the older green today; C4's first task adds the variant plumbing |
| `settings/*` use `AppLayout` + `SettingsLayout` | `app.ts:13-22`; `layouts/settings/Layout.vue:27` (`pilot-settings`) | settings pages are admitted like app pages; the settings layout is a shared component (R23) |
| Error page is outside Vite | `resources/views/errors/minimal.blade.php` (inline Tailwind v1 CSS, white page, grey text, no `app.css`) | cannot use `.landing`; needs its own palette literals mirrored from the landing tokens (D16) |
| First paint | `resources/views/app.blade.php:19-26` (`html` background from `--background`, fallbacks `#fff`/`#1b1e1c`); `public/theme-colors.css` sets the global green palette on `:root` | until C5 the background before hydration is the global palette (OQ7); C5 changes `:root` |
| Tab icons | `app.blade.php:30` links only `/favicon.svg`; `public/{favicon.svg,favicon.ico,apple-touch-icon.png}` exist | OQ4: recolour the three files and link all three |

**Pages by checkpoint (verified against `main`).** All 36 exist. "Gate" is the current state in `lib/pilotTheme.ts`.

| Checkpoint | Pages and overlays | Gate today | Specs today | PHP coverage (verified) |
| --- | --- | --- | --- | --- |
| C1 | `Finance/Baskets/{Index,Create,Show}`, `Finance/Stock/{Index,Movements}`, `Receptions/{Index,Show}`; `ReceivedTotalForm` | all in `pilotPages` | `Baskets/Index`, `Baskets/Show`, `Stock/Index`, `Receptions/Show`, `ReceivedTotalForm`; **none** for `Baskets/Create`, `Stock/Movements`, `Receptions/Index` | `tests/Feature/Sales/BasketPagesTest.php:24-29` and `Finance/FinanceBasketAccessTest.php:49` (Create); `Ordering/ReceptionPageTest.php:254-255,304` (Index, OK + component); `Stock/StockMovementHistoryPagesTest.php` |
| C2 | `Manage/{Accounts/Index, Households/{Index,Show}, Producers/Index, Cycles/{Index,Show}, Roles/Index, Settings, Stock/Movements}`; `CycleCreateDialog`, `CycleManageDialog`, `SettlementDetails`, `StockEditDialog` (+ `RoleHolderRemove`) | all in `pilotPages` except `Manage/Roles/Index` (Correction 6) | `Accounts/Index`, `Cycles/{Index,Show}`, `CycleManageDialog`, `Stock/Movements`, `RoleHolderRemove`; **none** for `Households/{Index,Show}`, `Producers/Index`, `Roles/Index`, `Settings`, `CycleCreateDialog`, `SettlementDetails`, `StockEditDialog` | `Manage/RolesPageTest`, `Membership/{HouseholdPagesTest,AccountPagesTest}`, `Ordering/CyclesPagesTest` |
| C3 | `Wallet/Statement`, `Stock/Index`, `Member/Baskets/{Index,Show}` | `Wallet/Statement`, `Stock/Index` in `pilotPages`; `Member/*` in neither | `Statement`, `Member/Baskets/{Index,Show}`; **none** for `Stock/Index` | `Wallet/WalletPagesTest`, `Stock/StockDiscoveryTest`, `Sales/MemberBasketReadTest` |
| C4 | `auth/{Login,ForgotPassword,ResetPassword,VerifyEmail,ConfirmPassword,TwoFactorChallenge,AcceptInvitation}`, `settings/{Profile,Security,Appearance}`; `DeleteUser`, `TwoFactorSetupModal`, `ManagePasskeys`, `PasskeyRegister` | all in `pilotPages` | `PasskeyRegister`, `PasskeyVerify` only; **none** for the 10 pages | `Auth/*`, `Settings/{SecurityTest,ProfileUpdateTest}`; `Membership/InvitationFlowTest` exercises `invitations/{token}` (routes `web.php:111-112`) but no test asserts the `auth/AcceptInvitation` component name (*confirm in the C4 task*) |
| C5 | `Dashboard`, `Welcome` (+ `WelcomePage`), `errors/minimal.blade.php`, `app.blade.php`, tab icons, global theme, orphans | `Dashboard` in `pilotPages`; `Welcome` in neither | `Dashboard.spec.ts`, `WelcomePage.spec.ts`; **none** for `pages/Welcome.vue` | `DashboardTest` |

**Select users (R24, `FormSelect` or `ui/select`).** C1: `Finance/Baskets/Create`, `Receptions/Show`, `pickup/StockLines`, `pickup/ReturnLines`,
`reception/AddAllocationForm`. C2: `Manage/Accounts/Index`, `Manage/Households/Show`, `Manage/Settings`, `Manage/Stock/Movements`, `CycleCreateDialog`.
C3: `Wallet/Statement`. Fixtures only: `fixtures/{SelectVisual,ManagerFieldsVisual}.vue`, `select-visual.ts`, `selects.visual.json` (existing manifest: the
old-theme popup baseline, kept as the "current look" control, D13). `FormSelect.spec.ts` exists; `ui/select` has no spec.

**Orphans for C5 (re-verified).** `rg` over `resources` and `tests` finds no importer of `layouts/auth/AuthCardLayout.vue` or
`layouts/auth/AuthSplitLayout.vue`; `layouts/app/AppHeaderLayout.vue` is imported by nobody and itself imports `components/AppHeader.vue`
(`AppHeaderLayout.vue:3`), whose only importer is that layout. Delete the four together (R29). *Re-run the search in the task; a page added meanwhile may import them.*

**Shared-component leakage (R2, R23).** Landing styling lands only under `.landing`; no markup, class or prop change in a
shared component unless a probe shows unmigrated consumers' computed values unchanged. The unmigrated probe set shrinks per
checkpoint; the probe is always "a page of a later checkpoint", chosen from the table below, never a synthetic page.

| Checkpoint ending | Probe pages (still old-theme) for shared-component changes |
| --- | --- |
| C1 | `Manage/Accounts/Index` (select, `ActiveSwitch`), `Manage/Cycles/Index` (`NativeDialog`), `Manage/Stock/Movements` (`MovementHistory`), `Wallet/Statement` (select), `auth/Login` |
| C2 | `Wallet/Statement`, `Member/Baskets/Index`, `settings/Profile`, `auth/Login`, `Dashboard` |
| C3 | `settings/Profile`, `auth/Login`, `Dashboard` |
| C4 | `Dashboard`, `Welcome` (landing already; negative control for `.welcome-page`) |
| C5 | none: global promotion; the check is before/after on one page of each checkpoint (S29) |

## Contract for admitting a page (reuse)

The seven-point contract of slices 1 and 2 applies unchanged: exact name; also in `pilotPages` (Correction 6: add both for
`Manage/Roles/Index`, `Member/Baskets/{Index,Show}`); measured before merge; tests flipped in the same change
(`lib/pilotTheme.spec.ts`, `composables/usePilotTheme.spec.ts`, per-page specs that assert `pilotVariantFor`); controls re-pointed
if a probe page is admitted; shared-consumer probe from the table above; reversible (one name per entry, D8 precedent).
Specifics:

- Point 5: the existing probes in `catalogue-landing-visual.ts` and `producer-landing-visual.ts` (and their manifests) point to
  `Manage/Stock/Movements`, `Finance/Stock/Movements`, `Manage/Cycles/Index`, `Manage/Accounts/Index`. Admitting those pages
  removes the control: re-point **before** the admitting task, to the next-later page (table above), in the same PR (D14).
- Point 4 also covers `layout-rules.spec.ts`: it lists landing pages for the 8 px grid check (`:6-13`); each admitted page joins.
- Auth pages (C4) cannot be admitted by name alone: they need the shell variant first (D15).

## Per-requirement design

### R20 — Checkpoints, order and gate (S30)

One acceptance task per checkpoint (C1..C4 closure, C5 closure) records R5-R9 as measured text for its pages, then asks the user
for visual approval in light and dark and logs it as a Q&A naming the evidence. No task records the approval on the user's behalf.
Later checkpoints are blocked by that Q&A (OQ5: rework stays in the same checkpoint; OQ6: a fix to an approved page goes in the
current checkpoint's PR as a Deviation with R30 re-measurement). Task statuses show the block; no code mechanism.

### R21 — Every page of a checkpoint in the landing page set (S19, S21, S23-S25)

One `landingPages` entry per page, in the page's task (D8). Overlays inherit `.landing` from the shell (modal) or through
`usePilotVariantClass` (portalled); the cycle, settlement and reception dialogs use `NativeDialog`
(`components/manager/NativeDialog.vue`), already measured on slices 1 and 2. No change to `AppLayout.vue`, `AppSidebarLayout.vue`
or `usePilotTheme.ts` for app pages. For auth pages see R22/C4 design below.

### R22 — Measurable conditions per composition (S27)

Method of slices 1 and 2 per page, as measured text: contrast pairs, 44 px minimums, tabular figures on amounts/balances/quantities
(`pilot-amount`, `tabular-nums`; probe which cells carry them), text for states (`Deactivated`, `Sold out`, `Sent`, `Settled`...;
colour never the only signal), no overflow at 375 px and 1024 px/200 %. Composition-specific design:

| Checkpoint | Composition | Probe first (likely issue) |
| --- | --- | --- |
| C1 | basket list/form/detail with amounts | `Finance/Baskets/Create` select and amount fields; row layout in `components/baskets/*`, `financeBasketRow.ts` fixture; money columns right-aligned and tabular |
| C1 | finance stock and movement history | `MovementHistory` shared with `Manage/Stock/Movements` (still old-theme): leakage probe mandatory |
| C1 | reception list/detail, total dialog | `reception/AllocationRow.vue`, `pickup/*Lines` tables at 375 px; `ReceivedTotalForm` dialog by keyboard |
| C2 | account and household tables | `ActiveSwitch` and `.pilot-status-switch` already measured (slice 1); deactivated rows read as text |
| C2 | household detail with settlement | `SettlementDetails` (overlay); unpaid vs settled balance as text plus amount |
| C2 | producer table, settings form | tables at 375 px; `Manage/Settings` select and invalid/server-error states |
| C2 | cycle list/detail and dialogs | `CycleCreateDialog` (select + dialog), `CycleManageDialog`; busy/disabled actions |
| C2 | role groups, holder removal | `RoleGroup` empty group ("role with no holder"); destructive removal not styled primary (S22) |
| C3 | wallet statement | amounts to the cent, running balance, tabular; multi-role access (R25); rework: record dividers 3:1, dates and author lines tabular |
| C3 | stock list, member baskets | sent/unsent basket as text; empty and long names; rework: translated basket state, quantities and author lines tabular, sold-out quantity aligned, dividers 3:1 |
| C4 | sign-in/recovery cards, invitation | `AuthSimpleLayout` card on the landing paper background; server-error and invalid forms |
| C4 | profile, security, appearance, dialogs | two-factor setup modal (QR, codes), passkey add/remove, delete-account dialog by keyboard |
| C5 | dashboard, transition, error page | dashboard cards keep 004 capability; error page is static HTML, measured by fetching the rendered view |

### R23 — Shared components change page-scoped until C5 (S26)

Every CSS change is under `.landing`. A component whose template must change (the select popup, the auth shell) gets a class
added only when the variant is active (empty string otherwise, as `usePilotVariantClass` does), so old-theme output is byte-identical.
One exception is behaviour, not look: the sign-in keyboard correction (R25) makes the `PasswordInput` toggle a Tab stop also on pages and
dialogs that were not then in the landing look (`auth/ConfirmPassword`, `auth/AcceptInvitation`, `settings/Security`, the `DeleteUser` dialog).
The check for each task: computed colours and fonts of the probe page (table above) before and after on the integrated base.
The probe set shrinks to none at C5 (promotion); R30 re-measures one slice 1 and one slice 2 page after any shared-component change.

C3 rework (D25, D26): shell corrections reach earlier approved landing pages through the landing scope, handled as OQ6 states (Deviation, R30 re-measurement, user
re-approval of changed computed values). Pages not yet migrated keep computed colours and fonts; keyboard and semantic corrections reach them and are probed.
On 2026-12-01 the user decided that R23 names this case (Q&A `history/2026-12-01T12-52-58.521Z-DRA-336-d196331e-a47c-4d0a-9cdc-7bf7b5141424.md`); `spec.md` R23 takes that wording in the T49 spec-sync change (Change `history/2026-12-03T00-15-57.286Z-no-task-eb025a0c-710a-4f95-85f0-dee25f5651da.md`).

### R24 — The select takes the identity (S20)

**Design.** Add `usePilotVariantClass` to `ui/select/SelectContent.vue` (the popup root, inside `SelectPortal`), exactly as
`DialogContent.vue` and `DropdownMenuContent.vue` do (*read them in the task and copy the pattern*). The landing look is CSS
under `.landing` for the popup surface, items (highlight/selected), scroll buttons and the trigger focus ring; text and surface
pairs meet R5. Trigger styling inside a landing page already follows tokens (`--input`, `--ring`). `FormSelect.vue` needs no change
unless its `contentClass` overrides colours (*read first*). Keyboard selection, Escape and focus return are Reka UI behaviour
(unchanged); the task proves them with a keyboard case, not by assumption. **Owner: the first C1 task that reaches a select (D12).**
Evidence: popup open on a landing page (light/dark, keyboard and touch), the same on `Manage/Accounts/Index` (old-theme control) with
computed values equal to the baseline in `selects.visual.json`. Later checkpoints (C2, C3) add their pages to the existing
cases, they do not edit the select.

### R25 — Behaviour, access and money unchanged (S19, S21, S23-S25)

Presentation only, apart from the keyboard corrections R25 names: the three shell corrections (D25, D26) and the sign-in correction of
2026-12-06 (`auth/Login` forces no Tab order and the `PasswordInput` toggle is a Tab stop), proven by `PasswordInput.spec.ts`, `Login.spec.ts`
and the Tab walk of `rest-c4-landing-signin`. No PHP, route, Inertia prop, validation, translation or calculation edit (the unused `tabindex`
component prop of `TextLink` is removed). Guards: the Pest suites named above run
unchanged per task (their ordering names the assertions of money and access). Multi-role navigation (`Wallet/Statement` reached by
a member, a manager, finance): the variant derives from the page name, so by construction; one navigation case per checkpoint
measures it. For C4: no test change to sign-in/two-factor/passkey/destinations; the Pest `Auth/*` and `Settings/*` run unchanged; the
appearance preference (light, dark, system) is covered by an `Appearance` spec asserting the three options and the stored value are untouched.
Visual corrections found are recorded as a Deviation (R25 last sentence).

### R26 — Tests stay green; gaps get coverage (S27)

See *Test plan, slice 3-7*.

### R27 — Evidence, approval, demo data

See *Visual evidence plan* and *Seeder decision*. Each checkpoint's closure task builds the R12 map and asks for approval (S30).

### R28 — Dashboard, welcome, errors and tab icons (S28)

- **Dashboard.** `pages/Dashboard.vue` (already in `pilotPages`) enters `landingPages` with the same contract; `Dashboard.spec.ts` stays green. Capability stays 004 (no card added, removed or reordered).
- **Transition without flash.** Welcome renders no layout (`app.ts:13-14`) and uses its own CSS; the app shell paints `html` from
  `--background` (`app.blade.php:19-26`). After C5's promotion `--background` is the landing paper in light and dark, so both ends match; the fallbacks `#fff` / `#1b1e1c` in the inline
  style change to the landing values (`#faf1dc` / `#1c201f`) so a missing stylesheet does not flash either (D17). Measured: `getComputedStyle(html).backgroundColor`
  at first paint against the landing token, light and dark, on `/`, `/login` and `/dashboard`.
- **Error page.** `errors/minimal.blade.php` has no Vite assets; it is restyled with inline CSS using the landing palette literals (paper, ink, blue, border) and the
  font stack the app resolves, light and dark through `prefers-color-scheme`; no illustration. Copy, status codes and the `@yield` structure stay. Measured by rendering the view for 403, 404, 500 and reading computed styles (D16).
- **Tab icons.** Recolour `public/favicon.svg`, `public/favicon.ico`, `public/apple-touch-icon.png` to the landing palette (OQ4) and add the two missing `<link>` tags in `app.blade.php`. The `.svg` may carry a `prefers-color-scheme` variant for dark tabs; `.ico` and `.png` are static (the light-palette version). Evidence: file dimensions, dominant colours read from the files as text (no screenshot).

### R29 — Global promotion and removal of the older opt-in (S29)

Last task of C5 after every other checkpoint is approved. Design:

1. Move the landing values from `.landing` to the application theme: the `:root` palette in `public/theme-colors.css` and the token blocks in `resources/css/app.css`
   (`.landing` / `.dark .landing`, `:2124-2237`) become the global values; sidebar tokens included.
2. Remove `pilotPages` and `landingPages`, `pilotVariantFor`, `isPilotThemePage`; `AppLayout.vue`, `AuthLayout.vue`, `AppSidebarLayout.vue`, `AuthSimpleLayout.vue` and
   `composables/usePilotTheme.ts` keep the class on the shell only if a CSS rule still needs it (D15, D17); otherwise drop the props. Specs for the removed functions are deleted with them; the page specs lose their `pilotVariantFor` assertions.
3. Rename-or-keep: the `.pilot-*` classes and `.landing` rules stay as plain rules (renaming is out of scope; no refactor beyond the promotion).
4. Delete the four orphans (R29).
5. The way back is `git revert` of C5's promotion PR; the PR keeps the promotion in one commit-sized change so the revert is clean (D17).
6. "No old-theme page" inventory (OQ8): script over `resources/js/pages/**` and overlay components listed in Scope, plus `resources/views/{app,errors/minimal}.blade.php` and not `views/mail/**` (Correction 5), asserting each page resolves the landing identity; run again at each checkpoint start (D19).

Evidence: computed colours and fonts of one page per checkpoint before and after (S29), a navigation case with the mobile menu open (Inertia navigation, light and dark).

### R30 — Earlier scope kept (S29)

Slice 1 and 2 pages keep their evidence. Each checkpoint's closure re-runs the slice 1 and slice 2 manifests (`catalogue-landing-*`, `producer-landing-*`) on the integrated base after any shared-component change (select, auth shell, `ui/*`, `MovementHistory`), citing the result. The existing `reference-*`, `dra-*` manifests stay manual-only and unrun (precedent, slice 2 risks).

### C3 rework (OQ5)

T46 measured 81 C3 items: 61 met, 20 failed (Change `history/2026-11-26T02-49-40.600Z-DRA-333-a9236007-0145-4ff9-8e57-51337008ee01.md`). The user decided to
rework all 20 inside C3 (Q&A `history/2026-11-28T22-04-31.455Z-no-task-80354764-d414-4dfb-8b45-2fd8278c29da.md`). Three slices split by what they can disturb, then a closure:
page content (tracer, T47), keyboard order and navigation sheet (T48), shell controls and overlays (T49), closure (T50).

| Matter | Design |
| --- | --- |
| Record dividers | `var(--input)` through CSS scoped to the C3 page roots (D24) |
| Figures and stock alignment | Tabular figures by scoped CSS; from 40rem the stock badge sits before the quantity |
| Basket state text | Reuse the existing "Nothing to collect" translation; no new key |
| Reading order | Sidebar before app bar in the DOM, visible shell boxes unchanged; above 48rem on landing pages the trigger stays beside a tall breadcrumb trail (D25, D26; `history/2026-11-28T23-45-23.656Z-DRA-335-86fbb10e-7443-4adb-a091-b231356aa2e7.md`, `history/2026-11-29T00-41-22.758Z-DRA-335-22d7a16d-d1f7-46ca-8551-f5e8cf7bcef6.md`) |
| Navigation sheet | No tooltip wrapper on a mobile sidebar (cause confirmed by the T48 spec) |
| Current entry | `aria-current` `page` on the exact entry, `true` on the active entry of a child page (D28) |
| Skip link | Focus ring drawn inside the link's own fill, under `.landing` |
| Account button | Avatar only where the name does not fit (container queries on the account box, floor of 23.1rem on the app bar); accessible name set with the landing variant (D27; `history/2026-12-01T15-24-41.406Z-DRA-336-343e68a4-2dac-4f50-bf68-34b94a3f15df.md`, whose 21.5rem floor and widths are superseded by `history/2026-12-02T18-13-03.694Z-DRA-336-835b0ea3-cce5-4578-9243-aa7aca406bd8.md` and `history/2026-12-02T22-43-12.277Z-DRA-336-fbe4d1fd-797b-4668-8713-887ef7ca7c32.md`). App bar groups: the leading group is `flex: none` below 48rem and the trailing group keeps `min-width: 6.25rem` from 48rem, so the brand and the appearance button stay clear of the account box and the trail |
| Account menu and statement popup | Separators and long text under `.landing`; highlighted receipt option filled |
| Two `sheet-open` cases outside the 20 | T48 judges each entry scrolled into view; a Deviation, no product change |

## Test plan, slice 3-7 (TDD per scenario)

One failing check per rule or scenario before the minimum change. Behaviour does not change, so the executable specs are Vitest
(admission, page regression, select), Pest suites already named (unchanged) and the visual runner (presentation). A test that only reads a CSS class is not evidence of look.

**Existing tests that stay green unchanged in meaning (R26/R11):** every spec listed under "Specs today" above; `lib/pilotTheme.spec.ts`,
`composables/usePilotTheme.spec.ts`, `layout-rules.spec.ts` (edited only as the contract says); `FormSelect.spec.ts`; `components/manager/NativeDialog.spec.ts`;
the Pest suites listed under "PHP coverage" above, run once per task whose page they cover; slice 1 and slice 2 Vitest specs.

| Scenario / rule | Failing check first | Where |
| --- | --- | --- |
| R21/S19, S21, S23, S24 admission (per page) | `pilotVariantFor('<page>') === 'landing'`; shell and portalled content get `landing` and lose it on leaving | `lib/pilotTheme.spec.ts`, `composables/usePilotTheme.spec.ts` |
| R24/S20 select | `SelectContent` adds the variant class when a variant is provided and none otherwise (SSR render with `providePilotVariant`) | `components/ui/select/SelectContent.spec.ts` *(planned)* |
| R24/S20 keyboard | Escape closes, focus returns, same option chosen, on a landing and an old-theme page | visual runner interaction case (not unit testable in SSR) |
| R26/S19 C1 specless | `Baskets/Create`: title, one primary action, household select, error shown through `InputError`; `Stock/Movements`: title, `MovementHistory`, entry/adjust controls only for the permitted role; `Receptions/Index`: title, rows, empty state | `pages/Finance/Baskets/Create.spec.ts`, `pages/Finance/Stock/Movements.spec.ts`, `pages/Receptions/Index.spec.ts` *(planned)* |
| R26/S21 C2 specless | `Households/Index`, `Households/Show` (settlement shown, deactivated row text, `SettlementDetails`), `Producers/Index`, `Roles/Index` (role with no holder text, remove control), `Settings` (form, errors), `CycleCreateDialog`, `SettlementDetails`, `StockEditDialog` | one `*.spec.ts` beside each *(planned)* |
| R26/S23 C3 specless | `Stock/Index`: title, list, empty state, no write control | `pages/Stock/Index.spec.ts` *(planned)* |
| R26/S24, S25 C4 specless | each of the 7 `auth/*` and 3 `settings/*` pages: title, one primary action, `InputError` after its field, busy state disables submit; `Appearance`: three options present and unchanged | `pages/auth/*.spec.ts`, `pages/settings/*.spec.ts` *(planned)* |
| R26/S28 C5 specless | `pages/Welcome.vue` renders `WelcomePage` (title, sign-in link); `Dashboard.spec.ts` stays | `pages/Welcome.spec.ts` *(planned)* |
| R15/S24 auth shell variant | `AuthSimpleLayout` carries `landing` only when the variant is provided; unchanged otherwise | `layouts/auth/AuthSimpleLayout.spec.ts` *(planned)* |
| R29/S29 inventory | script: no page resolves old-theme; mail excluded; orphans absent | `resources/js/layout-rules.spec.ts` or a new inventory spec *(planned, D19)* |
| R28/S28 error page | the view renders for 403/404/500 with the landing literals and no `<img>`/`<svg>` illustration | `tests/Feature/ErrorPagesTest.php` *(planned; confirm none exists)* |
| C3 rework order and sheet | sidebar markup precedes the app bar; one Escape closes the mobile sheet; `aria-current` values | `layouts/app/AppSidebarLayout.spec.ts`, `components/NavMain.spec.ts`, `components/ui/sidebar/SidebarMenuButton.spec.ts` *(planned)* |
| C3 rework account button | accessible name kept when the visible name is hidden | `components/NavUser.spec.ts` *(planned)* |
| C3 rework basket state | a `nothing_to_collect` row reads its translation | `pages/Member/Baskets/Index.spec.ts` |
| R25 guards | no new test; Pest suites above re-run; handoff states "no PHP behaviour changed" | existing |
| R27 seeder | new states asserted | `tests/Feature/Database/DemoSeederTest.php` |

Spec pattern to mirror: `pages/Producer/Products/Index.spec.ts` and `pages/Manage/Stock/Edit.spec.ts` (SSR `renderToString` of the real component with `installTranslations`).

## Visual evidence plan (measurement first, per AGENTS.md "Measure before screenshot")

Follows `skills/agent-workflow/references/visual.md`: DOM, `getComputedStyle`, `getBoundingClientRect` and `measure.mjs` first;
no screenshot unless an unexplained failure, a new direction or the user asks (then one, cropped or scale 0.3-0.5). Fixtures
*(planned)*, modelled on `catalogue-landing-visual.ts` and `producer-landing-visual.ts` (real `createInertiaApp`, real layouts, deterministic props), one per checkpoint so a
failed measurement blocks one checkpoint: `rest-c1-landing`, `rest-c2-landing`, `rest-c3-landing`, `rest-c4-landing` (auth shell and settings), `rest-c5-landing` (dashboard, transition, error page by static render). No shared-bootstrap
extraction (D9 stands; revisit at the fifth copy, which this is: see D13). Runs are bound to a base SHA in an ignored `.atl/<task>/visual` directory. Fixtures prove presentation only, never persistence or authorization.

**Dimensions per checkpoint (explicit `cases`; estimates uncertain, `run.mjs plan` decides):**

| Checkpoint | Baseline (pages × 375/1280 × light/dark) | 200 % text at 1024 (per composition × 2 appearances) | Risk states (375 light + 1280 dark) | Overlays and select | Leak, regression, system | Estimate |
| --- | --- | --- | --- | --- | --- | --- |
| C1 | 7 pages = 28 | 5 compositions = 10 | basket empty, long name, big amount, sent/unsent, busy submit, reception states, validation errors ≈ 24 | select popup (keyboard, touch), total dialog, account menu, sheet, toast ≈ 14 | old-theme select control, probe pages, slice 1/2 re-measure ≈ 14 | ≈ 90-120 |
| C2 | 9 pages = 36 | 8 compositions = 16 | deactivated account/household, unpaid/settled balance, role with no holder, long names, cycle states, errors ≈ 30 | 5 overlays by keyboard, select ≈ 16 | probes, slice 1/2 re-measure, multi-role ≈ 14 | ≈ 110-140 |
| C3 | 4 pages = 16 | 3 compositions = 6 | wallet empty/negative, long lines, sent/unsent basket, empty stock ≈ 12 | select on statement ≈ 4 | multi-role navigation (member, manager, finance), probes ≈ 10 | ≈ 45-60 |
| C4 | 10 pages = 40 | 6 compositions = 12 | invalid/server-error forms, busy, 2FA setup, passkey list, delete dialog ≈ 24 | dialogs by keyboard ≈ 10 | system appearance, reduced motion, auth→app navigation ≈ 12 | ≈ 95-120 |
| C5 | dashboard 4 + 3 error statuses × 2 appearances = 10 | 2 = 4 | per role dashboard ≈ 8 | none | first paint on `/`, `/login`, `/dashboard`, before/after promotion on one page per checkpoint (8), mobile menu navigation, icons ≈ 24 | ≈ 50-70 |

C3 actual matrix: six manifests (106 earlier cases plus 146, 64 and 110 from T46), above the estimate in the C3 row. The rework adds probes to them, not a new family.

**Assertions (per page, as slices 1 and 2):** `.reference-style.landing` count 1 on app pages (auth shell: its `landing` carrier, D15); `.pilot-theme:not(.landing)` count 0 on migrated pages; `.welcome-page` count 0 off Welcome;
`#main-content h1:not(.sr-only)` size per composition (24 px under `pilot-t44-page`, else `pilot-title-compact`, D6 precedent); contrast on H1, muted, error, buttons, badges, field border, select popup item and highlight; 44 px
`minWidth/minHeight` on interactive elements; tabular figures on money cells; state texts; no `background-image` in `#main-content`; real-Tab `focus` list; no horizontal overflow; for portalled content, the carrier class on the popup root.

**First checkpoint per checkpoint (the tracer task):**

- C1: `Receptions/Show` at 375 px light still shows green on the select popup and primary action (record the failing value), then admit it and the select, and re-measure the landing blue (`rgb(40, 101, 133)`), with the old-theme control `Manage/Accounts/Index` unchanged.
- C4: `auth/Login` still green, then landing after the shell variant lands, with `settings/Profile` unchanged until its task.
- C5 promotion: record before values for one page per checkpoint, promote, re-measure equal (S29).

## Seeder decision, slice 3-7

Read: `database/seeders/DemoSeeder.php`, `tests/Feature/Database/DemoSeederTest.php`. Already seeded (from the brief and `DemoSeeder.php`): staff role holders, reception states, sold-out/retired stock, a long stock history, an unsent cycle with an unavailable
product, deactivated producer and product, an unlinked former member account, settlement drafts, opening balances (`:264-269`, top-ups through `RecordTopUp`). **Decision (per `AGENTS.md` "Demo seeder"): the seeder must change** for states that R22 needs and the demo does not show; the rest it already shows (no change).

| State needed (R22) | Pages | Seeded today | Proposal |
| --- | --- | --- | --- |
| Sent and unsent basket; reception states; sold-out stock; long history | C1, C3 | yes | none; the handoff says so (verify the member has both a sent and an unsent basket, *unverified*) |
| Unpaid and settled household balance | C2 `Households/Show`, C3 `Wallet/Statement` | opening balances only (*settled vs unpaid unverified*) | confirm by reading; if absent, add one settled and one unpaid household through existing use cases (D20 gives the placement) |
| Deactivated household | C2 `Households/*` | no | add through the existing deactivation use case (*find it in `src/Membership/Application`*) |
| Deactivated member account | C2 `Accounts/Index` | no (an *unlinked former* account exists, different state) | add through the existing account-deactivation use case |
| Role with no holder | C2 `Roles/Index` | no (all staff roles held) | one role left without a holder (e.g. a staff role that has none after seeding), asserted |
| Account with two-factor or passkey | C4 `settings/Security` | no | one account with two-factor enabled; a passkey record needs WebAuthn data, so seed only the two-factor secret and recovery codes through the Fortify action and measure passkeys from the fixture (D21) |
| Long names | all | partly | covered by the fixtures (deterministic props); not seeded |
| Server-error and invalid forms, busy | all | no | not seedable; covered by fixtures and Vitest |

Names are fixed so reruns stay idempotent (the seeder is guarded by the demo transaction; confirm with the existing idempotency test). New rows are created after the cycles, as in slice 2, so cycles, orders, receptions and dashboard assertions stay as they are. `DemoSeederTest.php`: update counts, add one test per seeded state, extend the role path lists with each new C1-C4 URL (run the whole file; unverified).

## Risks (slice 3-7)

| Risk | Evidence | Mitigation |
| --- | --- | --- |
| Select theming leaks to old-theme pages | `FormSelect.vue` has 10 consumers; `ui/select/SelectContent.vue` is portalled | class only when the variant is provided; control `Manage/Accounts/Index` before/after; keyboard case |
| Auth pages cannot reach `landing` without shell plumbing | `AuthLayout.vue:12`, `AuthSimpleLayout.vue:17` | C4 first task adds a variant prop and class carrier; `settings/*` use `AppLayout` and are unaffected |
| Probe pages are admitted and break earlier evidence | probes at `catalogue-landing-visual.ts`, `producer-landing-visual.ts` point to C1/C2 pages | D14: re-point first, in the admitting PR |
| Error page and `app.blade.php` are outside Vite/CSS tokens | `errors/minimal.blade.php` is standalone; first paint uses `--background` fallback | D16/D17; measure the rendered view; test with CSS unloaded for first paint |
| Global promotion changes pages that were not re-measured | `public/theme-colors.css` `:root` is the only source for old-theme pages | S29 before/after on one page per checkpoint plus the inventory; one reversible PR |
| `MovementHistory` and `NativeDialog` restyle reaches unmigrated pages | `Manage/Stock/Movements`, `Manage/Cycles/*` consumers | probes per checkpoint (table above); C2 consumes the last probe |
| 22 specless pages block definition of done | R26 | specs written first, inside the page task; no separate "coverage" task |
| Large C2 and C4 checkpoints are slow to approve | 9 pages + 5 overlays; 10 pages + 4 overlays | task slicing below; user approval is per checkpoint (R20), not per task |
| Fixture bootstrap duplicated a fifth time | `catalogue-landing-visual.ts` ~1650 lines | D13: one fixture per checkpoint now; extraction as a separate refactor task proposal, not in scope |
| Orphan list changes during the slice | OQ8 | D19: re-run `rg` at each checkpoint start and at C5 |
| Seeder additions change dashboard counts | `DemoSeederTest.php` (slice 2 note) | create after cycles; run the whole file |
| Behaviour regression on money/auth | R25 | presentation-only diff review; Pest suites unchanged and listed per task |
| The C3 shell reorder moves layout | header precedes sidebar in `AppSidebarLayout.vue` | bounding boxes compared at four widths, expanded and collapsed |
| Causes fixed only on C3 remain on C1 and C2 | shared dividers, figures, popup highlight | recorded as a latent remainder in T50 (D24) |
| C3 `verify` passes only after the whole rework | failed cases live in the new manifests | T50 runs the six manifests on the integrated base |
| Mail templates touched by the inventory | `views/mail/*.blade.php` | excluded (Correction 5); non-goal |

## Decisions the plan proposes (to confirm)

Numbering continues from slice 2 (D6-D11).

- **D12 — Select owner and shape.** Recommendation: the first C1 task that reaches a select adds `usePilotVariantClass` to
  `ui/select/SelectContent.vue` and the `.landing` select CSS (same pattern as `ui/dialog`); `FormSelect` unchanged. Alternative (a wrapper `LandingSelect`) rejected: a second component for one behaviour.
- **D13 — Fixtures.** Recommendation: one fixture per checkpoint (`rest-c1..c5-landing`), reuse the select baseline in `selects.visual.json` as the old-theme control; no bootstrap extraction now. Alternative: extract the shared bootstrap first as a prefactor task (a fifth copy is where D9 said to revisit).
- **D14 — Probe re-pointing.** Recommendation: the PR that admits a probe page re-points that probe in slice 1/2 fixtures and manifests to the next later page (table in *Architecture overview*), as in slice 2 D7. Alternative: a permanent synthetic control page (rejected, D4/D7).
- **D15 — Auth shell variant.** Recommendation: add `pilotVariant` to `AuthLayout.vue` and `AuthSimpleLayout.vue` (provide it, add the class to the `.material-auth` root and to portalled overlays via `usePilotVariantClass`), with `landing` CSS under `.landing`; no new layout. Alternative: a dedicated `AuthLandingLayout` (rejected: duplicates the shell).
- **D16 — Error page.** Recommendation: restyle `errors/minimal.blade.php` with inline CSS in landing palette literals, `prefers-color-scheme` for dark, no Vite assets; copy unchanged. Alternative: render the error as an Inertia page (rejected: new component, changes behaviour on failures).
- **D17 — Promotion shape.** Recommendation: one PR that (a) moves the tokens to `:root` and `theme-colors.css`, (b) removes both sets and the helper functions, (c) deletes the orphans; the `.landing` selectors and `.pilot-*` classes are kept as plain rules this slice (no renaming); fallback colours in `app.blade.php` move in the same PR. Alternative: orphans deleted in an earlier C5 task (acceptable, independent) and promotion split in two PRs; the revert story is then two reverts.
- **D18 — `Welcome` coverage.** Recommendation: C5 admits `Welcome` as already landing (no restyle), adds `pages/Welcome.spec.ts`, and measures the transition; `WelcomePage.vue` is edited only if the transition measurement fails (Deviation). Alternative: add `WelcomePage.vue` to Scope formally (a spec edit).
- **D19 — Inventory.** Recommendation: a script/spec listing `resources/js/pages/**` plus overlay components, run at each checkpoint start and fail on a page not in the checkpoint table nor in `landingPages`; mail excluded. Alternative: a manual `rg` list in each closure record (cheaper, drifts).
- **D20 — Seeder placement.** Recommendation: three seeder tasks, one per checkpoint with a gap (C2, C4, and C1 only if a read shows a missing state), each created after the cycles; no single big seeder task up front. Alternative: one seeder task in C1 (earlier demo for all checkpoints; but it ships states before their pages exist).
- **D21 — Passkey demo state.** Recommendation: seed two-factor only; passkey states are covered by the fixture and `PasskeyRegister.spec.ts`/`PasskeyVerify.spec.ts` (WebAuthn data is not realistic to seed). Alternative: seed a fake passkey record (rejected: wrong data in the demo).
- **D22 — Approval granularity.** Recommendation: closure task per checkpoint presents the per-page measurement as text and asks one approval for the whole checkpoint in light and dark (R20 text); a page the user rejects is reworked inside the checkpoint (OQ5).
- **D23 — `Member/Baskets/*` and `Manage/Roles/Index` admission.** Recommendation: add each name to both sets in its page task (Correction 6); no separate "bring to green first" step, since the intermediate look is the global look the page has today.

- **D24 — Reach of the C3 content and popup fixes.** Decided: C3 only; the same causes on C1 and C2 pages are a latent remainder. Rejected: all landing pages now.
- **D25 — Shell reading order.** Decided: sidebar, app bar, content in the DOM on every signed-in page. Rejected: keep the DOM and re-grade the order.
- **D26 — Shared shell fixes.** Decided: one fix on every landing page, with a listed re-approval request in T50 (OQ6), trimmed on 2026-12-06 to a list for information covered by the C3 approval. Rejected: scope by C3 page name.
- **D27 — Account button when space is short.** Decided: avatar only, name kept as accessible name. Rejected: wrap or abbreviate the name.
- **D28 — Current-entry semantics.** Decided: `page` on the exact entry, `true` on the active entry of a child page, no visible change. Rejected: `page` for both; a visible mark.

D24–D28 were decided by the user on 2026-11-28 (Q&A `history/2026-11-28T22-04-31.455Z-no-task-80354764-d414-4dfb-8b45-2fd8278c29da.md`).

## Ordering and dependencies

Strict checkpoint order C1 → C2 → C3 → C4 → C5; each closure task needs every task of its checkpoint merged and the previous checkpoint's approval (R20).
Inside a checkpoint, the first task is the tracer (fixture, shared change, first admission); the other page tasks need only that task.
Seeder tasks are independent of UI tasks and are needed before the closure task of their checkpoint.

```
C1:  C1-tracer ──► C1-list, C1-baskets-form, C1-finance-stock, C1-receptions-list ──► C1-closure
     C1-seeder (if needed) ───────────────────────────────────────────────────────────┘
C2:  C2-tracer ──► C2-households, C2-producers-settings, C2-cycles, C2-stock-history ──► C2-closure
     C2-seeder ─────────────────────────────────────────────────────────────────────────┘
C3:  C3-wallet ──► C3-member-pages ──► C3-closure ──► C3-measurement (T46)   (wallet first: multi-role, select reuse)
     T46 ──► {T47, T48 ──► T49} ──► T50 ──► (approval) ──► C4
C4:  C4-tracer (auth shell + sign-in) ──► C4-auth-flows, C4-profile, C4-security ──► C4-closure
     C4-seeder ───────────────────────────────────────────────────────────────────────┘
C5:  C5-dashboard, C5-orphans (independent) ──► C5-promotion ──► C5-closure
     C5-errors-icons-paint, C5-welcome (independent) ──────────┘
```

Page tasks inside a checkpoint are independent of each other once the tracer merges (different files; each adds its fixture cases and spec). If two touch the same `.landing` block, the later one re-runs the earlier one's cases as its probe.
`C5-promotion` needs all pages admitted and approved (C1-C4 closed), the error page, paint and icons done, and the orphans removed or untouched.

## Proposed task slicing (names, allocation of R#/S# only; no task text, no Tnn IDs)

Names are proposals. IDs continue after T16 in `tasks.md` only after plan acceptance. Each task is one PR, tests first, within the 400-line review prompt
(`skills/agent-workflow/references/planning.md`: a prompt, not a quota; estimates are uncertain). Tasks marked * are the likeliest to exceed it and may split once measured.

| Name | Checkpoint | Requirements / scenarios | Dependency reason |
| --- | --- | --- | --- |
| `c1-reception-detail-select-total-dialog`* | C1 | R21, R22, R23, R24, R25, R26; S19 (reception), S20, S22 (total dialog), S26 | Tracer: fixture `rest-c1`, select theming (D12), `Receptions/Show` admission, `ReceivedTotalForm`. First dependency of the rest |
| `c1-receptions-list` | C1 | R21, R22, R26 (`Index` spec); S19 | Needs the C1 fixture |
| `c1-finance-baskets-list-detail` | C1 | R21, R22, R25, R26; S19 (baskets, amounts to the cent) | Needs the fixture; `Baskets/Index`, `Baskets/Show` |
| `c1-finance-new-basket-form` | C1 | R21, R22, R24 (select reuse), R26 (`Create` spec); S19, S20 | Needs the select from the tracer |
| `c1-finance-stock-and-history` | C1 | R21, R22, R23, R26 (`Movements` spec); S19, S26 | Needs the fixture; `MovementHistory` leakage probe |
| `c1-demo-seeder-states` (only if a read shows a gap) | C1 | R27; supports S19 | Independent |
| `c1-acceptance-and-visual-approval` | C1 | R20, R27, R30; S19, S20, S26, S27, S30 | All C1 tasks merged |
| `c2-roles-and-accounts`* | C2 | R21, R22, R24, R25, R26 (`Roles/Index` spec), R23; S21, S22 (holder removal), S26 | Tracer: fixture `rest-c2`, `Accounts/Index` (select) and `Roles/Index` with `RoleHolderRemove`; admits `Roles/Index` to both sets |
| `c2-households-and-settlement`* | C2 | R21, R22, R24, R25, R26 (two specs, `SettlementDetails`); S21, S22 | Needs the fixture; `Households/{Index,Show}` |
| `c2-producers-and-settings` | C2 | R21, R22, R24, R26 (two specs); S21 | Needs the fixture; `Producers/Index`, `Settings` |
| `c2-cycles-and-dialogs` | C2 | R21, R22, R24, R26 (`CycleCreateDialog` spec); S21, S22 | Needs the fixture; `Cycles/{Index,Show}`, create and manage dialogs |
| `c2-stock-movements-and-edit-dialog` | C2 | R21, R22, R23, R24, R26 (`StockEditDialog` spec); S21, S22 | Needs the fixture; last consumer of `MovementHistory` probe |
| `c2-demo-seeder-states` | C2 | R27; supports S21 | Independent: deactivated household/account, role with no holder, settled/unpaid |
| `c2-acceptance-and-visual-approval` | C2 | R20, R27, R30; S21, S22, S26, S27, S30 | All C2 tasks merged |
| `c3-wallet-statement-all-audiences` | C3 | R21, R22, R24, R25 (multi-role, cents); S23 | Tracer: fixture `rest-c3`; multi-role navigation |
| `c3-member-baskets-and-stock-list` | C3 | R21, R22, R26 (`Stock/Index` spec); S23 | Needs the fixture; admits `Member/Baskets/*` to both sets (D23) |
| `c3-acceptance-and-visual-approval` | C3 | R20, R27, R30; S23, S26, S27, S30 | All C3 tasks merged; seeder: handoff states "no change" if verified |
| `c3-rework-page-content` (tracer) | C3 | R5, R7, R9, R22; S27 | After the C3 measurement |
| `c3-rework-keyboard-and-sheet` | C3 | R6, R9, R23, R25, R30; S26, S27 | After the C3 measurement |
| `c3-rework-shell-and-overlays` | C3 | R5, R7, R8, R23, R30; S26, S27 | Needs the shell order fixed |
| `c3-rework-closure` | C3 | R20, R27, R30; S23, S26, S27, S30 | All rework tasks merged |
| `c4-auth-shell-and-sign-in-cards`* | C4 | R21, R22, R23, R26 (`Login`, `ForgotPassword`, `ResetPassword` specs); S24, S26 | Tracer: variant plumbing for `AuthLayout` (D15), fixture `rest-c4`, three pages |
| `c4-verification-confirmation-invitation` | C4 | R21, R22, R25, R26 (four specs); S24 | Needs the auth shell; `VerifyEmail`, `ConfirmPassword`, `TwoFactorChallenge`, `AcceptInvitation` |
| `c4-profile-appearance-delete-account` | C4 | R21, R22, R25, R26 (`Profile`, `Appearance` specs); S25 | Needs the fixture; `DeleteUser` dialog |
| `c4-security-two-factor-passkeys`* | C4 | R21, R22, R25, R26 (`Security` spec); S24 (two-factor), S25 | Needs the fixture; `TwoFactorSetupModal`, `ManagePasskeys`, `PasskeyRegister` |
| `c4-demo-seeder-two-factor` | C4 | R27; supports S25 | Independent (D21) |
| `c4-acceptance-and-visual-approval` | C4 | R20, R27, R30; S24, S25, S26, S27, S30 | All C4 tasks merged; S24 measured after hydration (OQ7) |
| `c5-dashboard-landing` | C5 | R21, R28, R22; S28 | Needs C4 measured (T39 integrated); fixture `rest-c5` |
| `c5-error-page-first-paint-tab-icons` | C5 | R28; S28 | Independent of the dashboard; D16, D17, OQ4 |
| `c5-welcome-transition-coverage` | C5 | R26 (`Welcome` spec), R28; S24 (full), S28 | Independent; D18 |
| `c5-remove-orphan-layouts` | C5 | R29; S29 | Independent; re-verify with `rg` |
| `c5-global-theme-promotion` | C5 | R29, R30; S29 | All pages admitted and approved; error page, paint and icons done |
| `c5-closure-and-feature-acceptance` | C5 | R20, R27, R30; S27-S30 | All C5 tasks merged; user approval allows the feature acceptance review |

Allocation check: R20 and R30 in each closure task; R21-R22 in each page task; R23 in the tracer and shared-component tasks; R24 in `c1-reception-detail-select-total-dialog`
(owner) and the C2/C3 select pages (reuse); R25 per page task; R26 in the page task that adds the spec; R27 in the seeder and closure tasks;
R28 in the three C5 tasks; R29 in `c5-remove-orphan-layouts` and `c5-global-theme-promotion`. S19 in C1, S20 in the C1 tracer and `c1-finance-new-basket-form`, S21-S22 in C2, S23 in C3, S24-S25 in C4,
S26 in the tracer and closure of each checkpoint, S27 in each closure task, S28-S29 in C5, S30 in every closure task. Nothing is deferred.

## Limits (slice 3-7)

Covers 005 slice 3-7, R20-R30/S19-S30, only; slices 1 and 2 keep their plan parts. Mail templates, new dashboard capability (004), new pages, routes and copy stay outside. Estimates, line counts and measured
values marked *unverified* were not run. Plan acceptance, the Change entry for Corrections 1-7, the task breakdown, publication and implementation are separate user decisions; the spec acceptance gate stands first.

## Slice 8 — Detail page pattern

**Status: Accepted 2026-12-21 (PR #579).** Covers the [spec](spec.md) section "Slice 8 — Detail page pattern" only (R31–R39, S31–S38; accepted 2026-12-21, PR #578).
It authorizes no tasks, tickets or implementation, and slices 1–7 keep their plan parts. Paths are relative to the repository root unless marked *(planned)*.
Everything marked *unverified* was not run or measured: this draft is code reading only (worktree `005-page-pattern`, branch `docs/005-slice-8-plan`; no test, build or browser check was executed).
The design canvas the spec cites (<https://claude.ai/artifact/Sofn4b11Knyu6mPPdZzaqc>) was **not opened** while drafting; proportions, icons and exact paddings are decided from `resources/css/app.css` tokens and measured in the visual tasks, not read from the canvas.

### Readiness for this plan (slice 8)

| Concern                | State                     | Evidence and limit                                                                                                                                                                                                                                                                   |
| ---------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Behavior               | Ready | R31–R39 and S31–S38 are accepted; OQ-A amended R33 (zero figures) on 2026-12-21; the other questions below are resolved as recommended. |
| Decisions              | Ready, with 7 plan choices | D29–D35 below are design choices this plan proposes; the seven open technical questions are listed at the end with a recommendation each. No spec open question applies to this slice.                                                                                            |
| Design                 | Ready once D29–D35 settle | Mechanism exists: global landing look since T44 (`resources/js/lib/pilotTheme.ts` now exports only `landingVariant`), `ui/dropdown-menu` and `ui/dialog` already carry the variant class (`ui/dropdown-menu/DropdownMenuContent.vue:15,30`, `ui/dialog/DialogContent.vue:15,30`). New: eight shared components, one backend prop, one fixture family. |
| External prerequisites | Ready                     | None: no service, package, credential, route or migration. The wayfinder `actions/**` files are generated, not tracked (`resources/js/actions/.../HouseholdController.ts` is absent in the worktree), so frontend tasks run the generator first (*unverified how the task environment does it*).  |
| Paths                  | Ready                     | The four pages, `Wallet/Statement`, their components, controllers and tests were read; new files are marked *(planned)*.                                                                                                                                                            |
| Verification           | Ready, planned            | Vitest (`pages/**/*.spec.ts`, `translation-coverage.spec.ts`), Pest feature tests and the visual runner exist; fixture family `rest-c1..c5-landing-*` is the model. Nothing has been run.                                                                                          |
| Seeder                 | Not ready                 | `database/seeders/DemoSeeder.php` lacks four R39 states (expired invitation, cancelled basket, cancelled cycle, unbalanced reception; see *Seeder decision, slice 8*). Closed by a seeder task, not by a decision.                                                                   |
| Tracking               | Not ready                 | `tasks.md` ends at T51 and has no slice 8 task. Closed by the breakdown after plan acceptance.                                                                                                                                                                                       |

### Findings the plan rests on (source-backed)

1. **Spec R32.4 says "the same query and row shape" as the list. The only single-cycle read, `GetCycle`, is not that.** `src/Ordering/Application/GetCycle.php:19` builds `CycleData::of($cycle, $now, $timezone)` without the `manuallySendable` list, so every `ParticipantData::canSendManually` would be `false`; `ListCycles.php:29,37` passes it. `CycleManageDialog.vue` hides «Send order» unless `participant.canSendManually` (`CycleManageDialog.vue`, the `data-test="send-order"` section). Reusing `GetCycle` would silently remove Send order on the detail page. `GetCycle` has no other caller (`rg "GetCycle\b" app src tests` finds only its own file).
2. **There is no «Invite member» control today.** `pages/Manage/Households/Show.vue` has the «Add a member» form (`#member-name`, `#member-email`, button «Send invitation»). R32.7 adds a header button that focuses `#member-name`; nothing is removed.
3. **`MemberRow.invitationPending` is true for pending and expired invitations** (`GetHousehold.php`: `! $account->hasAcceptedInvitation()`), with `invitationExpired` set apart. R32.2's «pending or expired» is therefore exactly `invitationPending`, and R33's «n pending, k expired» splits it as `pending = invitationPending && !invitationExpired`, `expired = invitationPending && invitationExpired`.
4. **Reception's primary action maps onto `can.*` without new state.** `GetReception.php` sets `canValidate = canSettle && !distributed && !validated`, `canDistribute = canSettle && !distributed && validated`, `canReopen = canSettle && distributed && !cycle closed`. Today's page shows Validate and a disabled Distribute together while unvalidated (`Receptions/Show.vue`, the `settles` block); the pattern shows one primary at a time.
5. **Existing page CSS already turns a direct-child `<section>` of `.pilot-manager-page` into a card** (`app.css:246,395`, `.pilot-theme .pilot-manager-page > :is(form, section, ul)`, 64 `pilot-manager-page` rules in total). A `SectionCard` that renders a `<section>` as a direct child of the page container inherits that surface; one nested in a wrapper would not. Wallet uses `pilot-t44-page` with `pilot-layout-panel` instead (`Wallet/Statement.vue`).
6. **Shared line components are used outside Scope.** `StockLines`, `ReturnLines`, `WeeklyLines`, `AmountAdjustments` and `BasketCollectionHistory` are imported by `pages/Member/Baskets/Show.vue:9-13` (Out of scope, spec Scope) as well as `Finance/Baskets/Show.vue:15-20`. `Heading.vue` has 40+ importers. Both need containment (R38, R23).
7. **A destructive-confirmation precedent already exists on `ui/dialog`:** `components/roles/RoleHolderRemove.vue` (Cancel first, destructive `Button` second, `DialogDescription` states the consequence). `ReceivedTotalForm.vue`, `DeleteUser.vue` and `TwoFactorSetupModal.vue` also use it. `NativeDialog` (`components/manager/NativeDialog.vue`, a `<dialog>` with `showModal()`, `returnFocusTo` prop, a `×` close) carries the cycle and producer dialogs.
8. **The shell already renders breadcrumbs** (`layouts/app/AppSidebarLayout.vue`: `pageBreadcrumbs` in the app bar trail and a second `Breadcrumbs` in `.material-page-trail`); `ui/breadcrumb/Breadcrumb.vue` names its `nav` `trans('breadcrumb')`. Household and cycle pages pass only the parent (`defineOptions({ layout: { breadcrumbs: [...] } })`), so the current entry shown is the parent itself, and `Finance/Baskets/Show.vue` passes none.

## Architecture overview (slice 8, source-backed)

**What already works.** Landing identity is global (T44); overlays inherit it through `usePilotVariantClass`; the four pages already render all the data the pattern needs, the cycle and basket pages use plain Inertia props, and all actions already exist as routes with `.form()` / `.url()` helpers (`@/actions/...`). No route, request payload, validation or authorization changes.

**First missing behavior (reason for the task order).** Nothing renders a page header with status, a key-figure strip, a section card or a «More» menu. The thinnest end-to-end result that needs all of them and no destructive confirmation is `Receptions/Show` (primary action by state, «More» with Reopen, one figure, product section cards). It is the tracer; the destructive pieces come next on the basket page.

**New shared components** *(planned, `resources/js/components/detail/`, one folder so the family is one import path and one containment unit; each with a `.spec.ts`)*:

| Component | Responsibility | Built on | Notes |
| --- | --- | --- | --- |
| `DetailPageHeader.vue` | Breadcrumb, the page's only `<h1 class="pilot-heading">`, status label, one context line, `#primary` slot, `#more` items, `#title-action` slot | `ui/breadcrumb` via `Breadcrumbs.vue`, `StatusIndicator.vue`, `ui/dropdown-menu`, `ui/button` | Renders «More» only when `moreItems.length > 0` (R35). Does not touch `Heading.vue` (40+ importers) |
| `KeyFigures.vue` | `<dl>` strip, at most 3 `{ key, label, value, href?, attention? }`; figures whose `value` is `null`/`undefined` are filtered out | `Link` | `attention` is text rendered beside the value (R9), never colour alone; `tabular-nums` and `pilot-amount` on values |
| `PageTabs.vue` | `<nav aria-label>` of `Link`s, `aria-current="page"` on the current | `Link` | Links only, no panel (R34). Used by household (T55) and statement (T58) |
| `SectionCard.vue` | `<section aria-labelledby>`, H2, optional count, `#action` slot in the heading row, `#meta` slot for product badges | none | Root is a `<section>` that must stay a direct child of the page container (finding 5) |
| `RowActionsMenu.vue` | ⋯ button + menu; accessible name `trans('More actions for :name', { name })`; renders nothing when `items` is empty | `ui/dropdown-menu` (Reka UI: Enter/Space opens, arrows move, Escape closes and returns focus to the trigger) | Items `{ key, label, destructive?, onSelect }`; emits the chosen key and the trigger element so the caller can hand it to a dialog |
| `DangerZone.vue` | Last block, `<section aria-labelledby>` with H2 «Danger zone», slot | none | Destructive `Button variant="destructive"` supplied by the page, never primary (S22) |
| `ConfirmActionDialog.vue` | Names the item, states the consequence, Cancel (first, initial focus) and a destructive confirm; emits `confirm` only | `ui/dialog` (D29) | Cancel, Escape, overlay click and `×` emit nothing but `update:open(false)`; focus returns to `returnFocusTo` (D30) |
| `useConfirmedAction.ts` *(planned, `resources/js/composables/`)* | Holds `{ pending, opener }`, opens the dialog, runs the page's request on confirm | none | Keeps the "opener" element out of each page |

**D29 — Confirmation dialog on `ui/dialog`, not `NativeDialog`.** Precedent for a destructive confirmation is `RoleHolderRemove.vue` (finding 7). `ui/dialog` is portalled with the variant class already applied, supplies focus trap, Escape and `DialogDescription`, and works in the Vitest mocks used by `ReceivedTotalForm.spec.ts`. `NativeDialog` is the right carrier only for the existing cycle dialogs (`CycleManageDialog` is reused as is). The Move and Change-email dialogs (R32.2) also use `ui/dialog`: Move holds a `FormSelect` whose popup portals to `body`; inside a native `<dialog>` top layer that popup's stacking *(unverified; `CycleCreateDialog.vue` does mix `NativeDialog` and a select, so it may work)*. Rejected: new dialog primitive (a third carrier).

**Where the CSS lives and how R23 holds.** All new rules go in `resources/css/app.css` under the existing landing scope (`.landing`, `.dark .landing`), keyed on new classes `detail-page`, `detail-header`, `detail-figures`, `detail-tabs`, `detail-section`, `detail-danger`, `detail-row-menu` so nothing existing matches them. The four pages (and the Manager view of `Wallet/Statement`) add `detail-page` to their root container; no rule is added to `pilot-manager-page`, `pilot-layout-*` or `Heading`. The five shared line components get **opt-in** props (default `false`, so `Member/Baskets/Show` renders byte-identical markup): `StockLines`/`ReturnLines` take `rowMenu` and `embedded` (the page supplies the card and H2, so the component omits its own `<h3>`); `WeeklyLines` and the two panels take `embedded` only. Shared-component probe for every task: `Member/Baskets/Show` (the only out-of-Scope consumer of the line components), `Manage/Households/Index` or any `Heading` page (computed font size and spacing of `h1.pilot-heading`), and `Wallet/Statement` as Finance-only and as member (no tabs), before and after on the integrated base. R30 re-run of the slice 1/2 manifests only if `ui/*` or `app.css` shared rules change (they should not).

## Per-requirement design (slice 8)

### R31, R37 — Page structure, section cards and danger zone

Every page keeps its root classes and gains `detail-page`. Order in the template: `DetailPageHeader`, state notices (today's `data-test` paragraphs, same copy), `KeyFigures`, `PageTabs` (household only), `SectionCard`s, `DangerZone`. Landmarks: header `<header>`, figures `<dl>` in a `<section aria-label="Key figures">` *(new key)*, tabs `<nav aria-label>`, each card `aria-labelledby` its H2, danger zone `aria-labelledby` its H2. The H1 stays the only H1 (R7); `DetailPageHeader` renders it, cards use H2 only. `data-visual-page-focus-first` / `-last` markers stay on the first and last focusable controls (`Finance/Baskets/Show.vue` today puts them on the back link and the last action).

Breadcrumb (finding 8): `DetailPageHeader` renders `Breadcrumbs.vue` with `[parent link, current name]` (Households › Can Puig; Baskets › Basket: …; Cycles › Pickup …; Receptions › Reception: …). The shell trail is untouched (R23). Two `nav`s named «breadcrumb» already coexist in the shell, so a third adds no new naming failure, but see OQ-1.

### Household — `Manage/Households/Show.vue` (S31, S32, S33, S34, S37)

Props today: `household` (`id`, `name`, `active`, `members[]`), `otherHouseholds[]`, `deactivationWarning` (`balanceCents`, `openBaskets[]`).

| Part | Source (exact props) | Rule |
| --- | --- | --- |
| Status | `household.active` → «Active» / «Inactive» (existing keys) | R31 |
| Context line | `household.active ? trans('Active household') : trans('Inactive household: adding a member reactivates it')` | R31, today's text |
| Primary | active: «Invite member» *(new key)* → focus `#member-name` and scroll it into view; inactive: «Reactivate household», a `Form` bound to `HouseholdController.reactivate.form(household.id)` | R35, R32.7 |
| «More» | none (no other page-level action) → not shown | R35 |
| Figures | Balance: `deactivationWarning.balanceCents` (money, same formatter as `SettlementDetails.vue`); Open baskets: `deactivationWarning.openBaskets.length`; Invitations: `:pending pending, :expired expired` *(new key)* from `household.members` per finding 3, omitted when both are 0, `attention` text when `expired > 0` | R33 |
| Tabs | «Household» (current) · «Wallet» → `HouseholdWalletController.show(household.id)` | R34 |
| Cards | «Members» (count `household.members.length`; empty text kept), «Add a member» (stays for active and inactive) | R37 |
| Danger zone | `v-if="household.active"`: today's sentence, `<SettlementDetails :settlement="deactivationWarning">`, destructive «Deactivate household» that opens `ConfirmActionDialog` (title names `household.name`, consequence = today's sentence) and on confirm submits `HouseholdController.deactivate.form(household.id)` | R32.1, R37, S22 holds |
| Removed | the two loose links «Wallet: balance, top-ups and corrections», «Back to households»; the standalone Rename form (R32.3) | R32.6 |

Request on confirm: call `router.visit(form.action, { method: form.method, preserveScroll: true })` with the object `HouseholdController.deactivate.form(id)` returns (it is `{ action, method }`, already used with `<Form v-bind>`), so the verb and URL stay exactly today's without hard-coding POST (*unverified: confirm the generated `method` in the task*).

**Member rows.** Row: name, email, status (`StatusIndicator`, «Invitation pending» / «Active»), at most one visible action: «Resend invitation» (`InvitationController.resend.form`) only while `member.invitationPending`; the expiry text («Link expired on :date; resend it» / «Link valid until :date») renders inside the row under its data (R36). Row menu (`RowActionsMenu`, name `More actions for :name` with `member.name`): «Move» when `otherHouseholds.length > 0`; «Change email» when `member.invitationPending`; «Unlink» (destructive, always). Move and Change email open dialogs (*planned* `pages/Manage/Households/MemberMoveDialog.vue`, `MemberChangeEmailDialog.vue`, next to the page as `CycleManageDialog.vue` sits next to its page) holding today's `Form`, fields, labels and errors unchanged (`AccountHouseholdController.update.form`, `InvitationController.changeEmail.form`), closing on `@success`, with no extra confirmation. Unlink opens `ConfirmActionDialog`; the consequence text is the last-member variant when `household.members.length === 1` (`UnlinkMember.php` calls `DeactivateEmptyHousehold` after unlinking, so a one-member list is the last-member case at render time; OQ-6 on a stale list), then submits `AccountHouseholdController.destroy.form(member.accountId)`.

**Inline rename (R32.3).** *(planned)* `pages/Manage/Households/HouseholdRename.vue` receives `household` and renders in the header's `#title-action` slot a pencil `Button` (`aria-label` `trans('Rename :household', { household: name })`, new key). Editing state is local: the H1 stays in the DOM (visually hidden with `sr-only`, so the only-H1 rule and the page title hold) and a `Form` bound to `HouseholdController.update.form(household.id)` shows today's `FormInput name="name"` with its label «Name», `errors.name` and `errors.domain`, Save («Rename», the existing key) and Cancel. `@success` leaves edit mode; Cancel and `Escape` (`@keydown.esc`) leave without a request; after each, `nextTick` focuses the pencil via a template ref. Validation errors keep edit mode. Reuses the controller and form untouched (S34).

### Cycle — `Manage/Cycles/Show.vue` (S35)

Backend (R32.4): `CycleController::show` (`app/Http/Controllers/Manage/CycleController.php:83`) gains `ListCycles $listCycles`, builds the row exactly as `index` does (`CycleRow::from($cycle, $names)` with `$names` from `ListProducers`, the same array the method already builds for `CycleSummaryRow`), selects the entry whose `id` equals `$cycle`, and passes it as the new prop `cycle` (`App.Http.CycleRow`). If the id is missing it aborts 404 (the summary call already did for an unknown id; this covers the race). Authorization is unchanged: `ListCycles` and `GetCycleSummary` both authorize `manage`. D31 explains why not `GetCycle` (finding 1). No new PHP class, no TypeScript type change (`CycleRow` is already generated).

| Part | Source | Rule |
| --- | --- | --- |
| Status | `cycle.cancelled` → «Cancelled», else `cycle.closed` → «Closed», else «Open» (same strings and tones as `Index.vue`) | R31 |
| Context line | `trans('What was ordered, per producer and product')` (today's description) | R31 |
| Primary | `!cycle.cancelled && !cycle.closed` → «Manage cycle» opening `CycleManageDialog` with `participant = null`; otherwise none | R35, R32.4 |
| Notices | `summary.cancelled` → `cancelled-notice`; `summary.producers.length === 0` → `no-orders`; same copy and `data-test` | R31 |
| Figures | none when `summary.cancelled`. «Producers with orders» *(new key)* = `summary.producers.length`; «Containers to collect» = `containers.total` (existing key); «Pending collections» = `pendingCollections.count`, link `pendingCollections.href` (null at zero → no link) | R33, R32.6 |
| Cards | «Containers to collect» (households list, `container-household-*` hooks kept); one card per `summary.producers[]` (title `producerName`, today's product list). Section action «Manage» *(new key; accessible name reuses `Manage :producer · :date`)* when the matching `cycle.participants` entry has `participating` and the cycle is neither closed nor cancelled | R37, R32.4 |

Dialog wiring: `Show.vue` owns `manageOpen`, `selectedParticipant`, `dialogTrigger` (the clicked button, same three refs as `Index.vue`'s `openManage`, lines 51-56 and 118-127) and mounts `<CycleManageDialog :open :cycle :participant :return-focus-to @close>` from `./CycleManageDialog.vue`, which lives in the same directory, so **no extraction** is needed. `Index.vue` is not edited (D33). Mapping: `cycle.participants.find(p => p.producerId === producer.producerId)`. A producer with orders that no longer participates gets a card but no «Manage» (same rule as the list's `participant.participating`). A participating producer with no orders has no card in `summary.producers` (today's behaviour), so it has no per-producer entry here; the cycle-level dialog still reaches cutoff only per producer through the list (noted as a limit; OQ-5).

Closed or cancelled: neither entry point renders (`!cycle.cancelled && !cycle.closed`), the header shows «Closed» or «Cancelled», and the notices and figures follow the rules above. After «Cancel cycle» or «Close now» the controllers `back()` (`CycleCancellationController.php:16`, `CycleCutoffController.php:21-35`) and Inertia reloads the same page. After «Cancel cycle» `cycle.cancelled` flips and the opener button disappears; `NativeDialog.vue` guards `returnFocus?.isConnected`, so focus would fall to the document. Task T54 sets a fallback (focus `#main-content`'s H1). «Close now» keeps the cycle open and the producer participating, so the producer's «Manage» stays and takes focus back.

### Basket — `Finance/Baskets/Show.vue` (S32, S36)

| Part | Source | Rule |
| --- | --- | --- |
| Status | `statusLabels[basket.status]`, keeps `data-test="basket-status-${basket.status}"` | R31 |
| Context | `!basket.weekly` → «Independent basket»; `basket.late` → «Late basket»; else «Weekly basket» | R31 |
| Breadcrumb | Baskets › `trans('Basket: :name')`; replaces «All baskets» (`BasketController.index.url()`) | R32.6 |
| Notices | `notices[basket.status]` for collected, cancelled, reversed, nothing_to_collect, under the header, same `data-test` | R31 |
| Primary | `basket.can.validate` → «Validate basket», `disabled` when `processing \|\| !hasContents`, with «Add contents to validate» *(new key)* in text next to it and `aria-describedby`; else `basket.can.markCollected` → «Mark collected»; else none. The validated-pending sentence «Validated and pending physical collection.» stays beside the button | R35 |
| «More» | none | R35 |
| Figures | Effective total: `basket.effectiveTotalCents`; Current balance: `basket.balanceCents`, link `HouseholdWalletController.show.url({ household: basket.householdId })` (keeps `data-test="wallet-link"`); Projected balance: `basket.projectedBalanceCents`, omitted when null, `attention` text when negative (new key «Below zero») | R33, R32.6 |
| Cards | «Weekly order» (if `basket.weekly`), «Stock», «Returns» (H2 from the page, components `embedded`), «Balance» (keeps «Containers to return» `containerBalance`; see OQ-B), «Basket amount corrections» and «Collection history» (when `basket.settled`, already H2 panels, restyled as cards) | R37 |
| Rows | Weekly line: row body unchanged, `DeliveredForm` is the visible action, «Differs from the allocation» stays inside the row. Stock and return line: `rowMenu` prop renders `RowActionsMenu` (`More actions for :name`) with one destructive item «Remove» when `editable` | R36 |
| Danger zone | `basket.can.validate && basket.can.cancel` (today's nesting): destructive «Cancel draft» → `ConfirmActionDialog` → `router.post(BasketController.cancel.url(...))` through the existing `cancel()` | R32.1, R37 |

Remove line: the row menu item opens `ConfirmActionDialog` (title «Remove :name?», consequence «The line leaves this basket's total; it stays in the basket history.» as a new key) and on confirm calls the page's existing `removeStock` / `removeReturn`. `StockLines.vue`/`ReturnLines.vue` keep emitting `remove` and add `rowMenu`; with `rowMenu` they emit `remove` only after the page's dialog confirms, i.e. the page owns the dialog (one dialog per page, not per row). Cancel basket draft stays disabled with `processing`.

### Reception — `Receptions/Show.vue` (S36)

| Part | Source | Rule |
| --- | --- | --- |
| Status | `distribution.distributed` → «Distributed: this reception is read-only» badge, else `distribution.validated` → «Validated»; same `data-test` | R31 |
| Context | `trans('Pickup :date. Check what arrived and share it among the households.')` | R31 |
| Primary | `can.validate` → «Validate reception» (`Form` `ReceptionValidationController.store.form`); else `can.distribute` → «Mark as distributed», `disabled` unless `readyToDistribute`, with the existing hint text (`data-test="distribute-hint"`) when not ready, `aria-describedby` on the button; else none (Receiver has both flags false) | R35, R32.5 |
| «More» | `can.reopen` → «Reopen reception» (`ReceptionDistributionController.destroy.form`), no confirmation (R32.1 lists none) | R35 |
| Notices | `reception.products.length === 0` → «Nothing was ordered from this producer.» | R31 |
| Figures | one: «:balanced of :total products balanced» *(new key)* = count of `reception.products` with `balancedForDistribution` / `reception.products.length`; omitted when no products; `attention` text when balanced < total | R33 |
| Cards | one `SectionCard` per `reception.products[]` (title `product.name`, `#meta` keeps the Balanced / Unbalanced / adjusted badges, product-level warnings stay at product level); «Add a product nobody ordered» becomes a card; today's forms and `AllocationRow`s are the content, untouched | R37, R36 |
| Rows | `AllocationRow` inline quantity form is the visible action; it has no secondary action, so no row menu | R36 |

Today's `v-else-if="can.reopen"` is equivalent to `can.reopen` because `settles` is false whenever `canReopen` is true (finding 4), so the reopen condition is unchanged.

### Wallet statement tabs — `Wallet/Statement.vue` (S37)

`PageTabs` renders when `household && householdReturnHref` (the exact condition that renders «Back to :household» today, `Statement.vue:347-351`; the controller sets `householdReturnHref` only when `Gate::allows('manage')`, `HouseholdWalletController.php:36`). Items: «Household» → `householdReturnHref`; «Wallet» (current, `aria-current="page"`) → `HouseholdWalletController.show(household.id)`. The «Back to :household» link is removed. A Finance-only account or a member gets no `householdReturnHref`, hence no tabs and the page is unchanged. The statement keeps its own `Heading` (it is not in the four-page header scope); only the tabs are added under it.

### R32 — Behaviour changes, list-checked

| R32 item | Owner |
| --- | --- |
| 1 Deactivate (household), Cancel draft, Remove stock/return line, Unlink | T55, T53, T53, T56 |
| 2 Move, Change email, Unlink in row menu; Resend stays | T56 |
| 3 Inline rename | T57 |
| 4 Cycle prop, Manage cycle, per-producer Manage | T54 |
| 5 Reopen to «More», primary by state | T52 |
| 6 Links to tabs, breadcrumb, figure links | T55 (household, tabs), T58 (statement), T53 (basket), T54 (cycle) |
| 7 Invite member focuses name field | T55 |

### R35 — Primary action by state, and the confirm contract

The primary slot receives one control or nothing; the header test is "at most one element in `#primary`". A disabled primary keeps its reason in text associated with `aria-describedby` (Validate basket, Distribute). The confirmation contract (`ConfirmActionDialog`): (a) the destructive button is second in DOM order and the dialog opens with focus on Cancel (D30); (b) `confirm` fires once (the button disables while the page's `processing` is true); (c) closing by Cancel, Escape, overlay or `×` emits only `update:open(false)`; (d) on close focus goes to `returnFocusTo` through `@close-auto-focus` with `preventDefault` and a manual `.focus()`, falling back to the nearest `SectionCard` heading when the opener is gone.

**D30 — Opener and focus fallback.** Opener is the element that was activated: the danger-zone button, or the row's ⋯ trigger when the dialog came from a menu item (the item itself unmounts on close). When the confirmed action removes the opener (a deleted line, an unlinked member), focus goes to the enclosing card's heading (`tabindex="-1"`), not to `body`. The spec fixes Cancel/Escape only; this fallback for the confirm path is a plan choice (OQ-3).

**D32 — Menu to dialog hand-off.** Reka `DropdownMenu` is modal by default (sets `pointer-events: none` on `body` while open) and restores focus to its trigger on close. Opening a dialog from an item handler in the same tick can leave `body` locked or lose focus. `RowActionsMenu` emits the item key after the menu closes (`nextTick`), and its spec asserts `document.body.style.pointerEvents !== 'none'` and focus after Cancel. *(unverified against the installed `reka-ui` version.)*

### R33 — Figures

Amounts: `formatMoney((cents / 100).toFixed(2))` as in `SettlementDetails.vue` or `euros()` from `components/pickup/euros` as in basket (same cents, no recompute); quantities `formatQuantity`. Values render with `tabular-nums`. Zero is a value (balance 0,00 €, 0 open baskets, 0 containers); only `null`/absent figures and the invitations figure at 0/0 are omitted (OQ-A).

### R34, R36

Covered in the per-page sections. Row menu keyboard behaviour is Reka's; the spec proves it with `keydown` events (Enter, Space, ArrowDown, Escape) and focus assertions, not by assuming (R36).

### R38 — Shared invariants and evidence

See *Visual evidence plan, slice 8*. Approval is the user's, asked in the closure task (R20); the plan records no approval.

### R39 — Tests and demo data

See *Test plan, slice 8* and *Seeder decision, slice 8*.

## Test plan, slice 8 (TDD per scenario)

One failing check per rule or scenario before the minimum change.

**Vitest (new and rewritten).** Existing page specs mock `@inertiajs/vue3` (`Head`, `Form`, `Link`) and `laravel-vue-i18n` (`pages/Manage/Households/Show.spec.ts:1-30`); the new components must mount under the same mocks. Specs that assert a moved action's place and are rewritten, behaviour kept (R39):

| Spec | Today asserts | Change |
| --- | --- | --- |
| `pages/Manage/Households/Show.spec.ts` | `:76` active: move select per member, settlement above deactivation; `:93` inactive: reactivation | move select goes into the dialog; deactivation sits in the danger zone behind the confirm; reactivation is the header primary |
| `pages/Finance/Baskets/Show.spec.ts` | `:258` totals and correction form; `:320` empty draft keeps validation disabled and cancellation available; `:461` container balance, `data-test="basket-balance"` | disabled Validate with «Add contents to validate»; Cancel draft in the danger zone behind the confirm; figures replace the `basket-balance` dl (OQ-B) |
| `pages/Receptions/Show.spec.ts` | `:168` validate offered, distribute disabled while unbalanced; `:184` distributed shows reopen; `:218` Receiver has no actions | primary by state; reopen in «More»; Receiver has no primary and per-product forms still work |
| `pages/Manage/Cycles/Show.spec.ts` | `:19` container balance to return | adds the new `cycle` prop to every mount and keeps the assertion |
| `pages/Wallet/Statement.spec.ts` | `:200` Manager household return link, Finance has none | Manager gets the tabs with Wallet current; Finance and members get none |
| `components/pickup/StockLines.spec.ts`, `ReturnLines.spec.ts` | Remove button emits `remove` | default unchanged; new cases for `rowMenu` (item opens nothing itself; the page dialog confirms) |

New: `components/detail/*.spec.ts` (header: one H1, «More» absent when empty, primary slot at most one; figures: null omitted, text attention, links; tabs: `aria-current`; section card: H2 and action slot; row menu: name «More actions for X», Enter/Space/ArrowDown/Escape, focus return, no body lock; danger zone; confirm dialog: confirm emits once, Cancel/Escape/overlay emit nothing and focus returns, initial focus on Cancel, consequence text present); `pages/Manage/Households/{MemberMoveDialog,MemberChangeEmailDialog,HouseholdRename}.spec.ts` (Escape sends no request; focus on pencil after Save/Cancel; errors shown); S32 per action (confirm runs the action once, cancel sends nothing) on household deactivate, unlink (last-member text), cancel draft, remove line; `translation-coverage.spec.ts` stays green only if every new literal key has a Catalan value in `lang/ca.json` (it enforces it, `translation-coverage.spec.ts:150`).

**Pest feature tests.** `tests/Feature/Ordering/CycleSummaryPageTest.php`: the `show` page carries `cycle` with the same row shape `Index` sends for that cycle (assert equality with the `cycles.N` entry of the index response for an open, a closed and a cancelled cycle, and `participants.*.canSendManually` true for a manually sendable producer, the case `GetCycle` would fail); unknown cycle still 404; a non-manager still 403 (existing authorization assertions unchanged). `tests/Feature/Membership/HouseholdPagesTest.php`, `tests/Feature/Wallet/WalletPagesTest.php:68,143` (`householdReturnHref` present for Manager, missing for Finance-only) and `tests/Feature/Sales/BasketPagesTest.php`, `Ordering/ReceptionPageTest.php` run unchanged (S38: no route, prop, payload or refusal changes; direct POSTs still work: add one POST assertion per moved action only if a gap is found, *unverified*).

## Visual evidence plan, slice 8 (measurement first, per AGENTS.md "Measure before screenshot")

Follows `skills/agent-workflow/references/visual.md` and `.agent-workflow/profile.md`: DOM, `getComputedStyle`, `getBoundingClientRect` and `measure.mjs` first; no screenshot unless an unexplained failure or the user asks (then one, cropped or scale 0.3-0.5).

**Fixtures** *(planned, `resources/js/fixtures/`)*: `detail-pattern-landing.html`, `detail-pattern-landing-visual.ts` (real `createInertiaApp` and layouts, deterministic props, modelled on `rest-c2-landing-visual.ts`; D13/D9 stand, no bootstrap extraction) and manifests `detail-pattern-landing-{reception,basket,cycle,household,statement,shared}.visual.json` (one per page so a failure blocks one task). Existing manifests that name these pages (`rest-c1-landing-baskets|receptions.visual.json`, `rest-c2-landing-cycles|households.visual.json`, `rest-c3-landing-wallet|conditions|overlays|shell.visual.json`) assert the old structure (for example H2 counts) and will fail or lose meaning; each task re-points or retires only the cases that name its page, citing `run.mjs plan` output *(unverified which cases break)*. Runs are bound to a base SHA in an ignored `.atl/<task>/visual`.

**States** (explicit `cases`, by risk): Reception: unvalidated with an unbalanced product (Validate primary), validated unbalanced (Distribute disabled with reason), validated balanced, distributed with Reopen in «More», Receiver (no primary), nothing ordered. Basket: draft empty (Validate disabled with reason), draft with contents, validated, collected, cancelled, reversed, late weekly, long household name, negative projected balance. Cycle: open with participants, closed, cancelled (no figures), nobody ordered, zero pending collections. Household: active with expired invitation (S31), active with active members only, inactive, one member (last-member Unlink), no other household (no Move), long names, rename editing, validation error. Statement: Manager (tabs), Finance-only (none), member (none). Overlays by keyboard: confirm dialog (household deactivate, cancel draft, remove line, unlink), Move and Change-email dialogs, the row menu open, «More» open, `CycleManageDialog` from both entry points.

**Dimensions** (explicit, estimate uncertain; `run.mjs plan` decides): baseline 5 pages populated × 375/1280 × light/dark = 20; 1024 px and 200 % text per composition (header+figures, row menu list, danger zone, tabs) × 2 appearances = 8; risk states above at 375 light and 1280 dark ≈ 30; overlays ≈ 14; leak controls (`Member/Baskets/Show`, a `Heading` page, `Wallet/Statement` Finance-only) ≈ 6. Total ≈ 80 cases, uncertain.

**Assertions** (as slices 1 to 7): `.reference-style.landing` count 1; one `h1:not(.sr-only)` (rename editing keeps one `h1`); contrast on H1, status, context, figure values and attention text, buttons, destructive button, menu items and dialog text (R5); 44 px `minWidth/minHeight` on every control including the pencil, ⋯ and «More» (R6); tabular figures on figure values and amounts; text for every state and attention (R9); no `background-image` in `#main-content`; no horizontal overflow at 375 px and 200 % text; real-Tab focus order (header, figures links, tabs, cards, danger zone last) and focus ring; for the portalled menu and dialog, the carrier class on the popup root.

**First checkpoint per task:** T52: `Receptions/Show` at 375 px with an unbalanced product shows, before the change, two buttons in `[data-test=distribution]` (record the count), after it one primary plus the reason text in `aria-describedby` and «Reopen reception» only in «More» for the distributed state.

## Seeder decision, slice 8

Read: `database/seeders/DemoSeeder.php` and `tests/Feature/Database/DemoSeederTest.php` (names only; not run). **Decision (AGENTS.md "Demo seeder"): the seeder must change** for four of the nine R39 states.

| R39 state | Seeded today | Evidence | Proposal |
| --- | --- | --- | --- |
| Inactive household | yes | `createManagerStates` deactivates `FORMER_HOUSEHOLD_NAME` (`DemoSeeder.php:218`) | none |
| Draft basket | yes | third and fourth households' open drafts (`:214`) | none |
| Validated basket | yes | `validateBasketAwaitingCollection` (`:315`) | none |
| Collected basket | yes | `collectFirstBasket` (`:307`) | none |
| Open cycle with pending collections | yes | the validated basket of the first cycle (`:172`) | none (*the cycle it falls in is unverified*) |
| Distributed reception | yes | cycle 0, `MarkProducerDistributed` (`:169`) | none |
| Expired invitation | **no** | every account goes through `createAccount()` which calls `acceptInvitation` (`:325`) | one member with a pending invitation sent in the past: create through `Account::inviteMember` + `AccountRepository::save` without accepting, then move `invitationSentAt` back past the TTL (the way `enableTwoFactor` adjusts `users` at `:204`). Column name and TTL unverified (`Invitation::isExpiredAt`, `Invitation.php:48`) |
| Cancelled basket | **no** | no `CancelDraftBasket` call | cancel one extra draft through `CancelDraftBasket` (class `app/Http/Controllers/Finance/BasketController.php:76` uses it); needs a household whose basket is not a count-bearing one (unverified which) |
| Cancelled cycle | **no** | no `CancelCycle` call | add one extra cycle after the others and cancel it with `CancelCycle` (`src/Ordering/Application/CancelCycle.php`), created after the existing cycles so the dashboard counts do not move |
| Unbalanced reception | **no** (unverified) | `:177-179` receives all products of cycle 1 first producer and the cycle-1 third producer with default totals; whether any is unbalanced is not established | set one received total off by one unit for a producer of the cycle that stays unvalidated, through `SetReceivedTotal` |

Names fixed so reruns stay idempotent; new rows are created after the cycles (as in slices 2-7) and the whole `DemoSeederTest.php` is run (counts, role path lists, one new test per state; unverified). If the unbalanced reception or the pending-collection cycle turns out already seeded, the handoff says so.

## Risks (slice 8)

| Risk | Evidence | Mitigation |
| --- | --- | --- |
| A confirmation bug sends the destructive request without the click, or twice | five destructive actions move behind a dialog (R32.1) | `ConfirmActionDialog` emits `confirm` only from its button, disabled while `processing`; every action has a spec "cancel sends nothing, confirm sends once" asserting on the router mock call count; initial focus on Cancel |
| Dialog opened from a menu loses focus or leaves `body` locked | Reka modal menu (D32) | open after the menu closes; focus and `pointer-events` assertions; keyboard run in the visual manifest |
| Focus lost when the opener disappears (deleted line, unlinked member, cancelled cycle) | `NativeDialog.vue` guards `isConnected` but then drops focus | fallback to the card heading (D30), per-page spec |
| Shared components change `Member/Baskets/Show` or other `Heading` pages | finding 6 | opt-in props default off, new `.detail-*` classes only, probe before/after in every task |
| `SectionCard` nested away from the page container loses the card surface | finding 5 | keep it a direct child; computed `background-color` and `padding` asserted in the visual manifest |
| `GetCycle` reused by mistake hides «Send order» | finding 1 | Pest parity test (row equality with `index`, `canSendManually` true) |
| Existing visual manifests and Vitest names for moved actions fail | R39 | rewritten in the page task, not relaxed; failing cases listed by `run.mjs plan` |
| Translation gaps: new keys (Danger zone, Invite member, Add contents to validate, Producers with orders, Manage, More actions for :name, Rename :household, four consequence texts, figure texts, Key figures) without a Catalan value | `translation-coverage.spec.ts:150` enforces a value per literal key; `Danger zone`, `Invite member`, `Add contents to validate`, `Producers with orders`, `Manage`, `More actions for` are absent from `lang/ca.json` today (checked with `rg -F`) | add each key with its Catalan text in the task that introduces it; the coverage spec is the gate |
| Zero and omission ambiguity changes the figures | R33 | OQ-A decided before T52 |
| The inline rename hides the H1 and breaks the page title or heading counts | R7 | H1 stays in DOM with `sr-only`; `Head` title unchanged; assertion on a single `h1` |
| The design canvas was not read | note at the top | visual approval is the user's (R38); proportions measured, not copied |
| Two rename entry points (header pencil and inactive-household flow) diverge | R32.3 | one `HouseholdRename` component, one form binding |

## Decisions the plan proposes, slice 8 (to confirm)

Numbering continues from D28.

- **D29 — Confirmation and form dialogs on `ui/dialog`.** Recommendation as above. Alternative: `NativeDialog` for all (consistent with the cycle dialogs, `returnFocusTo` already built in) but a select popup inside a native dialog is unverified and the destructive precedent is `RoleHolderRemove`.
- **D30 — Opener and fallback focus.** Recommendation: opener is the activated control (the ⋯ trigger for menu items); fallback is the card heading. Alternative: always the page's H1 (simpler, loses position).
- **D31 — Cycle row source.** Recommendation: `ListCycles` and select by id, the literal "same query and row shape" (R32.4), covered by a parity test. Cost: it computes `SendableTotals` for every cycle, as the list already does. Alternative: make `GetCycle` compute `manuallySendable` with `SendableTotals` (one cycle, cheaper) and share the private helper with `ListCycles`; a domain-code change and a second place to keep in step. Pick the alternative only if the cycles page becomes slow (unverified).
- **D32 — Menu to dialog hand-off.** As above.
- **D33 — `Cycles/Index.vue` is not refactored.** Recommendation: `Show.vue` repeats the three refs and an `openManage` of about ten lines; no shared composable. Alternative: extract `useCycleManageDialog()` used by both (removes the repeat, edits a page outside Scope).
- **D34 — Opt-in props on the shared line components.** Recommendation: `rowMenu` and `embedded` default `false`. Alternative: duplicate Finance-only copies of `StockLines`/`ReturnLines` (zero leakage risk, two files to keep in step).
- **D35 — One component family folder** `resources/js/components/detail/`. Alternative: spread across `components/ui` (rejected: `ui/*` is the generated primitive layer).

## Ordering and dependencies, slice 8

```
T52 reception (header, figures, section card, More; fixture family) ──► T53 basket (+ confirm dialog, row menu, danger zone)
T52 ──► T54 cycle (backend prop, entry points)
T52, T53 ──► T55 household (header, figures, tabs, cards, deactivate danger zone)
T55, T53 ──► T56 household member rows (row menu, dialogs, unlink confirm)
T55 ──► T57 inline rename
T55 ──► T58 wallet statement tabs
T59 demo seeder states (independent)
T52–T58, T59 ──► T60 closure and visual approval request
```

Each page task needs only the shared components it uses; T54 depends on T52 for the header and cards only, not on the destructive pieces. T59 is independent of UI tasks and needed before T60.

## Proposed task slicing, slice 8 (names and allocation only; no task text, IDs proposed)

`tasks.md` ends at T51; these continue it only after plan acceptance. Tasks marked * may exceed the 400-line review prompt and may split once measured (estimates uncertain).

| Task | Title | R / S allocation | Depends on (reason) |
| --- | --- | --- | --- |
| T52* | Show the reception detail with the page header, figure and section cards | R31, R33, R35, R36, R37, R39 (reception part), R38 (containment of the new components), R32.5; S36 (reception, Receiver); S38 start. Creates `DetailPageHeader`, `KeyFigures`, `SectionCard`, the «More» menu, the fixture family and `Receptions/Show` | none (tracer) |
| T53* | Confirm cancelling a draft and removing a line on the basket detail | R31, R33, R35, R36, R37, R39 (basket part), R32.1 (Cancel draft, Remove line), R32.6 (basket links); S32 (cancel draft, remove line), S36 (draft, collected, cancelled basket). Creates `RowActionsMenu`, `DangerZone`, `ConfirmActionDialog`, `useConfirmedAction`; opt-in props on the line components | T52 (header, figures, cards) |
| T54 | Open the cycle dialogs from the cycle detail | R31, R32.4, R32.6 (pending-collections figure), R33, R35, R37, R39 (cycle prop and entry points); S35; S38 | T52 (header, figures, cards) |
| T55* | Show the household detail with figures, tabs and a confirmed deactivation | R31, R32.1 (Deactivate), R32.6 (tab and breadcrumb), R32.7, R33, R34 (household side), R35, R37, R39 (household part); S31, S32 (deactivate), S37 (household to wallet); S38. Creates `PageTabs` | T52 (header, figures), T53 (danger zone, confirm dialog) |
| T56 | Move the household member actions into the row menu | R32.1 (Unlink), R32.2, R36, R39 (row actions, row menu keyboard); S32 (unlink, last member), S33 | T55 (page structure), T53 (`RowActionsMenu`) |
| T57 | Rename a household inline on its title | R32.3, R39; S34 | T55 (header `#title-action` slot) |
| T58 | Show the wallet statement tabs to a Manager | R32.6 (statement), R34 (statement side); S37 | T55 (`PageTabs`) |
| T59 | Show the slice 8 states in the demo seeder | R39 (demo data); supports S31, S35, S36 | none |
| T60 | Record slice 8 acceptance and request visual approval | R38 (evidence, approval request), R39 (closure), R31–R37 verified as measured text, R30 re-run if shared CSS changed; S31–S38 confirmed | T52–T59 |

Allocation check: R31 and R37 per page in T52, T53, T54, T55 (complete at T55); R32.1 T53 (Cancel draft, Remove line), T55 (Deactivate), T56 (Unlink); R32.2 T56; R32.3 T57; R32.4 T54; R32.5 T52; R32.6 T53, T54, T55, T58; R32.7 T55; R33 T52, T53, T54, T55; R34 T55 and T58; R35 T52–T55; R36 T53 and T56 (reception has no row menu); R38 T52 (containment) and every page task (measurement) and T60 (approval request, never recorded as given); R39 tests in every page task, demo data in T59. Scenarios: S31 T55; S32 T53, T55, T56; S33 T56; S34 T57; S35 T54; S36 T52, T53; S37 T55 and T58; S38 every page task and T60. Nothing is deferred. The first checkpoint per task is the one stated in *Visual evidence plan* (T52) and the failing spec of its first scenario.

## Open technical questions, slice 8

1. **OQ-1 Breadcrumb duplication.** Header breadcrumb plus the shell's two trails. *Recommendation:* keep the shell untouched; header breadcrumb is `[parent, current]` through `Breadcrumbs.vue`; confirm in the visual review that three trails are acceptable, else the shell trail could drop the duplicate entry (a shell change, out of this slice).
2. **OQ-A Zero figures.** *Resolved 2026-12-21 by the user: zero shows; R33 amended.* R33 says "no value is omitted, never zero", but S31 shows `1` and R33 lists «no link at zero». *Recommendation:* zero of a countable value renders (0 open baskets, 0 containers, balance 0,00 €); omission applies to null and to the invitations figure when both are 0.
3. **OQ-B Basket balance card.** The figure strip now carries effective total, current and projected balance. *Recommendation:* the «Balance» card keeps «Containers to return» and the original «Basket total»; «Current balance» and «Projected balance» live only in the strip (the wallet link on the current-balance figure); the `basket-balance` Vitest assertions are rewritten.
4. **OQ-C Inactive household sentence.** «Members can be linked to this household again after reactivation.» has no slot in R31's context line. *Recommendation:* keep it as a notice under the header for an inactive household (copy unchanged, R10).
5. **OQ-D (D31) Cycle row source.** `ListCycles` and find, or fix `GetCycle`. *Recommendation:* `ListCycles` and find.
6. **OQ-6 Last-member Unlink text from a stale list.** Derived client-side from `household.members.length === 1`. *Recommendation:* accept; the server effect is `DeactivateEmptyHousehold` regardless, and the dialog text is advisory; add a backend flag only if review wants it.
7. **OQ-5 Producers with no orders have no card on the cycle detail.** *Resolved 2026-12-21 by the user: keep.* They keep their per-producer «Manage» on the list only. *Recommendation:* keep (matches "each producer card"); say so in the T54 handoff.

## Limits (slice 8)

Covers 005 slice 8, R31–R39 and S31–S38, only. `Member/Baskets/Show`, every `Edit`/`Create` form, list pages and any new page («Household orders») stay out. Estimates, line counts and every item marked *unverified* were not run or measured; no test, build, generator or browser check was executed for this draft. The design canvas was not opened. Plan acceptance, the task breakdown, publication and implementation are separate user decisions; the formatter (`vp check --fix`) was not run on this file.

<a id="signed-in-forms--phase-3-draft"></a>

## Signed-in forms — Phase 3

**Accepted 2026-12-27** ([decision](history/2026-12-27T21-49-16.953Z-no-task-d18fedd9-4f49-4e19-b235-b55ddd981abe.md)). This section covers [R40–R46 and S39–S43](spec.md#signed-in-forms--approved-visual-guidelines)
at `5c0d55c1`. The [visual approval](history/2026-12-27T21-41-19.273Z-no-task-dd4afb03-962e-4b8c-8327-61fe5b363ac1.md) covers the
[interactive guide](../../docs/visual-design/formularis.html) at `909db087`. Implementation, publication
and expansion beyond the four pilots are separate decisions. The public landing page is outside the work.

### Shared controls first (R44–R46, S43)

1. Record baseline measurements and interactions for the four real Vue surfaces below. Include stock
   **edit** as a regression case because it shares `StockProductFields` with creation. Record the locked
   unit and variable flag after stock use. Keep the existing theme tokens in both appearances. The
   prototype's palette, sample data, simulated requests and toolbar are confined to the guide.
2. Start with a component fixture using the real `FormInput`, `FormSelect`, `InputError`, `Button`,
   `ActiveSwitch` and labelled checkbox. Cover normal, hover, keyboard focus, invalid, invalid with
   focus, pending and disabled states. Write failing assertions for measured gaps before changing styles.
   Exercise a long select option in this fixture instead of adding a selector to a product form.
3. Reuse the field rules in `resources/css/app.css`. The existing `.pilot-theme` field selectors already
   draw an inset focus line and a broader focus rule covers other controls. Check the computed result
   at both breakpoints before adding overrides. Keep the shared theme and primitive defaults intact.
   Apply a proposed `.signed-in-form` class at each pilot's local form or section. Scope new rules to it
   and existing `data-slot` hooks. Share layout classes only where two pilots use the same structure.
   Use the same class on the portalled `DialogContent` and, where needed, via `FormSelect.contentClass`
   on `SelectContent`. Ancestor selectors alone cannot reach these portals.
4. Measure the R44 spacing and type scale, 44 px minimum targets, 2 px inner field focus and distinct
   invalid focus. Underline visible button and switch text on keyboard focus. Retain a visible indicator
   on icon-only controls such as the rename pencil and in forced colours. Preserve error and help IDs
   together in `aria-describedby`. Keep errors associated with the relevant control and announce form
   refusals. An inactive or pending control must explain its state without relying on colour.

### Pilot order and boundaries

Each pilot starts from the shared controls and can be reviewed and reverted independently. Paths below
are relative to `resources/js/`. Keep controller contracts, authorization, translations of existing
messages, domain validation, decimal handling and redirects intact.

| Order and coverage | Proposed change | Evidence before expanding |
| --- | --- | --- |
| 1 · Stock creation · R40, S39 | In `pages/Manage/Stock/Create.vue`, scope the layout around `StockProductFields`. Keep the producer, return link, five fields and existing form action. Use one column on narrow screens and pair unit with price when they fit. Keep the variable-quantity choice pending until Create. Cancel uses the existing return destination without submitting. | Test invalid price and refusal, focus, preserved draft, one valid submission and cancellation. Compare create and edit payloads to baseline, including hidden checkbox values and locked edit fields. |
| 2 · Availability · R41, S40 | In `pages/Catalogue/Producers/Availability.vue`, retain `cycle.canChange` and the existing `ProducerAvailabilityController.update.form` per row. Extend `ActiveSwitch` with optional translated state and accessible labels, preserving activation defaults. Keep the hidden `available` value as the inverse of confirmed availability. Scope pending, error and focus to producer, cycle and product together. | Extend `Availability.spec.ts` with two cycles containing the same product. Check Space, pointer, one request, refusal, retry, out-of-order results, sent cycle, inactive producer and empty list. Verify existing product activation still uses its own action. |
| 3 · Household rename · R42, S41 | Style `pages/Manage/Households/HouseholdRename.vue` in the H1 slot specified by R32.3. Keep the pencil's accessible name and its focus return. Use the existing form's success and error callbacks. | Extend `HouseholdRename.spec.ts` for blank, long and corrected names, domain refusal, Enter, Escape and Cancel. Check no request on cancellation and no duplicate name editor. |
| 4 · Reception · R43, S42 | In `components/reception/ReceivedTotalForm.vue` and its product row, align the quantity with its unit and Save action. Preserve the existing manual allocation warning, stored-total restoration and overwrite flag. Keep the page-level reception actions under R35. | Extend `ReceivedTotalForm.spec.ts` and exercise two products together. Check localized decimals, independent drafts, refusal, named households, cancellation, Escape, focus return and one explicit overwrite. |

**Availability dialog boundary.** Use the direct switch on the current list. Exercise the same row
in a scoped dialog fixture with its collection title, immediate-save explanation and Close action.
Verify focus containment and return, including a completed toggle followed by Escape. A late response
must update the owning row even if the overlay has closed. Introduce no comparison button or extra
production entry point. The reception warning exercises the distinct confirmation flow on a real page.

### Verification and rollout decision

- Run the affected Vue suites per pilot, then the repository's `test`, `types:check` and `check`
  scripts and the corresponding HTTP feature tests. Compare submitted requests and refusals with
  the baseline. Use deterministic delayed and rejected responses for transient states.
- Extend the existing visual fixtures and manifests under `resources/js/fixtures/` for the relevant
  pages. Use the visual runner in measurement mode. Record dimensions, contrast, overflow, focus
  order, active element, accessible names and error associations in both themes at 375 and 1280 px
  and at 1024 px with 200% text. Include long translations and a live theme or width change with an
  unsaved draft. Measure the popup and dialog in their rendered portal. Check R5–R9 and S43 against
  the application. Retain existing R12, R20, R30 and R38 evidence obligations.
- Use the existing `DemoSeeder` catalogue, households and reception data for manual review. Check
  that an editable collection and manual allocation can be reached with the intended roles before
  relying on them. If a persistent demo case is missing, add it with a `DemoSeederTest` assertion.
  No seeder change is needed for this planning document.
- Present each pilot's measurements, interaction results and any differences from the guide for
  visual review. Stop expansion on a failing check. A local layout can be withdrawn by removing its
  opt-in and reverting that pilot's markup. For availability, revert its switch binding together
  with its row tests. Keep shared changes only while covered by unaffected consumers.
  Inventory remaining signed-in forms after pilot review and propose their migration separately.
