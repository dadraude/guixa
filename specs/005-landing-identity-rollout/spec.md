# 005 — Landing identity rollout: Catalogue role complete

[Approved signed-in form guidelines](#signed-in-forms--approved-visual-guidelines) · R40–R46 and S39–S43.

**Status: Slice 1 accepted (2026-11-13, merge of PR #416); slice 2 accepted 2026-11-15 (merge of PR #435; no open questions).** Slice 3-7 (the rest of the application, five checkpoints)
accepted 2026-11-16 (PRs #447 and #448) as of that date; amended since (see history); its state is at its own status line. The [discovery](discovery.md) holds its
selection and boundary. Slice selection
and boundary are recorded in [history](history/) (Q&A 2026-11-13: slice 1 selected; T85 visual approval
granted; Manage stock and return-item pages moved into slice 1). Accepting this spec authorizes no plan,
tasks, tickets or implementation.

A person with the Catalogue role works through every page of its area in the same blue/cream/Nunito
identity as the public landing and the already migrated stock and orders screens, in light and dark
appearance. Nothing a person can do changes: this slice is a change of presentation only.

## Language

Terms from [001](../001-weekly-orders/spec.md#glossary) and [003](../003-role-management/spec.md#language)
keep their meaning. 001 items are cited as "001 R28a" (001 requirements live in its area files, for example R28a in `stock-wallet.md`); 003 items as "003 R4". The terms below describe this
feature only and create no domain entity.

| Term | Meaning |
| --- | --- |
| Landing identity | The visual language of the public landing (`resources/js/components/WelcomePage.vue`): blue and cream paper in light appearance, the dark counterpart in dark appearance, Nunito type, warm borders and focus. Values are fixed by the accepted 001 plan, section "Llenguatge visual de la portada a tota l'aplicació"; the landing is the source of truth if the two differ. |
| Landing page set | The pages that show the landing identity, one entry per page by exact name. Today: the public landing, `Manage/Stock/Index`, `Orders/Index`, `Orders/Edit`. Membership is explicit and per page; no role, prefix or area is migrated by implication. The older green pilot list does not mean migrated. |
| Catalogue pages | The pages listed under Scope. Every page a Catalogue account reaches in its area. |
| Shared invariants | The measurable conditions of R5 to R9 that every migrated page meets. |
| Visual approval | The explicit user decision that a slice's look is accepted (R12). Measurements and passing tests are evidence for it and never replace it. |

## Roles

- **Catalogue** (003 R3-R5, R14): the audience of this slice. Reaches the pages below through its *Catàleg* area.
- **Manager** (003 "Roles"): holds every Catalogue power and reaches the same pages. Theming is per page,
  not per role, so Manager sees the landing identity on these pages too. Manager's other pages stay as they
  are until their slice.
- **Producer's account holding Catalogue** (003 R3, S5): sees these pages through the Catalogue role only;
  its Producer area is not in this slice.
- **Everyone else** (members, producers, Finance, Receiver): cannot reach these pages (003 R14) and sees no
  change on any page.

## Scope

Catalogue pages, from routes under `role:manager,catalogue` (`routes/web.php`, prefix `catalogue`,
controllers in `app/Http/Controllers/Catalogue`). Re-verified against `main` at 876672a4.

| Page | Reached for |
| --- | --- |
| `Catalogue/Producers/Index` | producer list (003 R5) |
| `Catalogue/Producers/Products` | a producer's weekly and stock products (003 R3, R4) |
| `Catalogue/Producers/Availability` | marking a product unavailable or available in a cycle (003 R3, 001 R3c) |
| `Catalogue/Producers/WeeklyProduct/Create`, `Edit` | weekly product forms (001 R1, R1c) |
| `Catalogue/Stock/Movements` | read-only quantity and movement history (003 R4, 001 R28a) |
| `Manage/Stock/Create`, `Edit` | stock product forms, served to Catalogue by Catalogue's `StockProductController` (001 R25, R25a) |
| `Manage/ReturnItems/Index`, `Create`, `Edit` | return-item catalogue (003 R5, 001 R20a; 003 R14 lists only producers, weekly and stock products) |

Out of this list, though a Catalogue account passes through them: the shell (sidebar, header, breadcrumbs,
account and appearance menus, mobile sheet) and overlays opened from these pages. They are in scope
wherever they appear on a Catalogue page, so that a page is never half-themed. `Manage/Stock/Index` and
`Manage/Stock/Movements` are not Catalogue pages (a Catalogue account is refused `/manage/stock`, 003 R4).

## Requirements

### Identity

- **R1 — Every Catalogue page in the landing page set.** Each page in Scope shows the landing identity
  (surfaces, ink, primary action, links, focus, borders, type) in light and dark appearance, including the
  shell and any overlay it opens: native dialog and toast. Dropdown menus, sheets and tooltips that the shell
  shows on these pages inherit the same look. No page in Scope keeps the previous green look.
- **R2 — Page-scoped, no leakage.** The identity appears only on migrated pages. A page not yet migrated
  keeps its current look, including when reached from a Catalogue page and when returning; "current look" is checked by the page's computed colours and fonts matching its pre-slice values, not by eye; a migrated page
  keeps the identity after Inertia navigation, with the sidebar, account menu or mobile sheet open. The
  public landing and the earlier migrated pages look as before.
- **R3 — One identity within the area.** A Catalogue account moving between the pages in Scope sees no
  change of palette or type. Where a Catalogue page links to a page outside Scope (for example a Manager-only
  page) the change of look is expected until that page's slice.
- **R4 — Operational hierarchy, not landing composition.** Titles, subtitles, figures and labels stay
  compact and scannable. The landing's hero composition, basket illustration and texture do not appear on
  tables, forms, errors, destructive confirmations or any operating surface. Empty states may use only what
  the accepted 001 plan allows for them.

### Measurable conditions (every page in Scope)

- **R5 — Contrast.** At least 4.5:1 for normal text and 3:1 for large text, essential borders (fields,
  controls, dividers that carry meaning) and focus indicators, in both appearances. A field's
  boundary is measured at 3:1 or more; the decorative landing border (1.28:1 light, 2.31:1 dark) alone does not
  qualify. Primary action text on primary action background meets the ratio in each appearance. Where a control
  draws focus as an outline with a translucent halo of its colour beneath or inside it, or as a border in the focus
  colour with a line just inside it, the two form one focus indicator: its 3:1 is that of the outline or border
  against the colour on its outer side, and the halo or the inner line need not meet it.
- **R6 — Touch and keyboard.** Interactive targets are at least 44 x 44 px. Focus is visible on every
  control. Tab order follows reading order. Escape closes an overlay and focus returns to the control that
  opened it. Nothing depends on hover (constitution, UI).
- **R7 — Layout.** No clipping and no horizontal page scroll at 375 px and 1280 px, in light and dark; at
  1024 px with 200% text for each composition on these pages: list or table (`Producers/Index`, `Producers/Products`,
  `ReturnItems/Index`), form (weekly product, stock and return-item create and edit), movement history,
  availability and the dialog of `ProductAdministrationActions`. Quantities, amounts and dates keep their alignment and tabular figures.
  The same information is available at every width.
- **R8 — States.** Each page is legible and unclipped in its full, empty, long-content, invalid and
  disabled states, as the page has them: long product, producer or return-item names; no producers, products
  or movements; a validation error on every form field that can show one; a busy or disabled action; an
  inactive product, producer or return item marked as inactive.
- **R9 — Semantics kept.** Danger, success and warning keep their meaning and colour role; ochre (the landing accent) is not
  used for warning. State is conveyed by text or icon as well as colour (active and inactive, available and
  unavailable, errors).

### Behaviour preserved

- **R10 — Nothing but presentation changes.** Routes, URLs, Inertia props, validation and error messages,
  translated copy, domain data, calculations and authorization are unchanged. Catalogue and Manager have the
  same pages, actions and refusals as before: 003 R3-R5 and R14 (area shows only what the roles allow; a
  direct link to anything else is refused), 003 R16 (translatable copy, Catalan default, 375 px, light and
  dark, 200% text, keyboard, 44 px), 001 R28a (read-only quantities and movement history for Catalogue; no
  entry, adjustment or count). Strictly visual corrections that the work uncovers (for example an overflowing
  label) are allowed and recorded as a Deviation.
- **R11 — Existing tests stay green.** The existing PHP and Vitest tests of this family pass unchanged in
  meaning, including the Catalogue area feature tests, the role permission matrix and the page specs of
  `Catalogue/Producers/{Index,Products,Availability}` and `Manage/Stock/Edit`. A test may be edited only where
  it asserts a changed look, never to relax a behavioural assertion. Pages that have no page spec today
  (`WeeklyProduct/Create`, `WeeklyProduct/Edit`, `Catalogue/Stock/Movements`, `Manage/Stock/Create`,
  `Manage/ReturnItems/{Index,Create,Edit}`) get regression coverage for what S3-S6 observe before they are
  declared done.

### Evidence and approval

- **R12 — Evidence by measurement, approval by the user.** For each page in Scope the slice's acceptance
  record shows R5 to R9 as measured text (computed style, bounding boxes, contrast ratios, overflow, focus
  and tab-order checks), not as screenshots. Images are produced only for an unexplained failure, a new
  design direction or on request, and then once, cropped or scaled down. The slice is complete only when the
  user records visual approval of the Catalogue pages in light and dark; until then the next slice cannot
  start.
- **R13 — Demo data shows the states.** The demo seeder shows the states R8 needs on Catalogue pages
  (a deactivated producer, an inactive product, an unavailable product in a cycle, an inactive return item).
  If it already does, the handoff says so; if not, it is extended with its test (project rule "Demo seeder").

## Acceptance scenarios

Scenarios use the pages in Scope. "Measured" means by the evidence kinds in R12.

**S1 — Catalogue works one area in one identity (R1, R3, R4).** Given a Catalogue account, when it opens the
producer list, a producer's products, that producer's availability, a weekly product form, a stock product
form, a stock movement history and the return-item list in turn, in light and in dark, then every page shows
the landing identity in shell and content, the primary action is the landing blue (light) or its dark
counterpart, and no page shows the previous green or a hero, basket illustration or texture.

**S2 — Manager sees the same pages the same way (R1, R10).** Given an account holding Manager, when it opens
the pages in Scope, then they show the landing identity and offer the same actions as before; its other
pages (accounts, cycles, settings) still show their current look.

**S3 — Forms: fields, errors, disabled (R5, R6, R8, R10).** Given the weekly product create form, the weekly
product edit form, the stock create and edit forms and the return-item create and edit forms, when each is
opened empty, submitted invalid and submitted with a server error, then every field has a persistent label,
a border measured at 3:1 or more, an error message shown directly after its field and visible without clipping,
the busy or disabled state of the submit control is distinguishable by more than colour, and the submitted
values, messages and redirects are the same as before this slice. Opening a form by keyboard only, every
control is reachable in reading order and focus is visible.

**S4 — Lists and tables with long and empty content (R7, R8, R9).** Given the producer list, a producer's
product list and the return-item list, each once with no rows, once with several, once with a very long name,
and once with an inactive or deactivated row, when opened at 375 and 1280 px (1024 px at 200% text) in light
and dark, then there is no horizontal page scroll or clipped text, quantities and prices stay aligned,
inactive and deactivated rows are marked by text, and the empty state explains itself in both appearances.

**S5 — Availability, previously unthemed (R1, R2, R8, R9).** Given producer P's order is not sent and a
product is available in cycle C, when a Catalogue account opens P's availability page and marks the product
unavailable, then the page shows the landing identity before and after, the available and unavailable states
are distinguishable by text as well as colour, the request and result are the same as before, and the
previous page and the next page keep their own look (R2).

**S6 — Read-only movement history (R1, R10).** Given a stock product with movements, when a Catalogue
account opens its movement history, then it reads the same entries as before in the landing identity, with
no entry, adjustment or count action (001 R28a), and a direct link to a quantity-changing action is still
refused.

**S7 — Overlays keep behaviour (R1, R6).** Given a Catalogue page that opens a dialog (today the one in `ProductAdministrationActions`, used by `Products`, `WeeklyProduct/Edit` and
`Manage/Stock/Edit`; the plan verifies any others) or shows a toast after saving, when the dialog is opened with the
keyboard, then its surface, text, buttons and focus ring use the landing identity, Escape closes it with no
request sent, and focus returns to the control that opened it. A toast shown after an action is readable in
both appearances.

**S8 — No leakage across navigation (R2).** Given a Catalogue account with the mobile menu or account menu
open, when it navigates from a migrated Catalogue page to a page outside the landing page set (for example the dashboard) and back,
then the outside page keeps its current look, the Catalogue page recovers the landing identity, and the
appearance preference (light, dark, system) is preserved throughout.

**S9 — Access unchanged (R10).** Given a Receiver-only account and a producer account without Catalogue,
when each opens any page in Scope by URL, then access is refused as before. Given a Catalogue account, when
it opens `/manage/stock` or a cycle's settings by URL, then it is refused as before (003 R4 and R14; 003 S11 covers the Receiver-only account).

**S10 — Existing behaviour and tests (R10, R11).** Given the existing feature and page tests of the area,
when the slice is complete, then they pass. Given the pages that had no page spec, when the slice is
complete, then each has at least one test that renders it with representative props and checks the title,
one primary action and its error display.

**S11 — Contrast, targets and 200% text (R5, R6, R7).** Given each page in Scope, when measured at 375 and
1280 px in light and dark and at 1024 px with 200% text per composition, then all text, border and focus
pairs meet R5, all interactive targets are 44 x 44 px or larger, and no page has horizontal overflow.

**S12 — Visual approval gate (R12).** Given the measurement record for all pages in Scope, when the user has
not recorded visual approval, then the slice is not complete and no later slice is specified or built. When
the user approves, the approval is logged in history with the evidence it covered.

## Slice 2 — Producer role complete

**Status: Accepted 2026-11-15 (merge of PR #435).** Selected 2026-11-15 (see history, Q&A "Which slice is next"). It adds
to the slice 1 requirements above and keeps them: R1 to R13 apply unchanged to slice 1's pages. R5 to R9 (the
shared invariants) and R12 apply to the pages below with "Catalogue" read as "Producer". Accepting this
section authorizes no plan, tasks, tickets or implementation.

A producer works through every page of its own area in the landing identity, in light and dark, and nothing it
can do changes.

### Scope of slice 2

Producer pages, from routes under `role:producer` (`routes/web.php`, `producer.` group, controllers in
`app/Http/Controllers/Producer`). Checked against `main` at d824962a.

| Page | Reached for |
| --- | --- |
| `Producer/Cutoff` | the producer's default cutoff (001 producer ordering rules) |
| `Producer/CycleSummary` | what the producer must deliver in a cycle |
| `Producer/Products/Index` | the producer's own products, with active and inactive state |
| `Producer/Products/Create`, `Edit` | product forms, including the dialog of `ProductAdministrationActions` on Edit |
| `Producer/Stock/Movements` | read-only quantity and movement history of a stock product |

All six pages are in the older green opt-in list today and none is in the landing page set. Dashboard links to
these pages stay on the dashboard's own slice. Shared components that other pages also use (`MovementHistory`,
`WeeklyProductFields`, `ProductAdministrationActions`, `ActiveSwitch`) change only under the landing rules; the
pages that still use them outside the landing page set keep their current look (R2).

### Requirements

- **R14 — Every Producer page in the landing page set.** Each page in the table above meets R1 to R4 for the
  producer's shell and content, including the native dialog and toast it opens.
- **R15 — One identity within the area, consistent with slice 1.** A producer moving between its pages sees no
  change of palette or type, and the same page-title size as slice 1's pages (24 px at every width, OQ3 answered).
- **R16 — Measurable conditions.** R5 to R9 hold on every page in the table, as measured text. R7's
  compositions here are: product list, product form, cutoff form, cycle summary, movement history and the
  `ProductAdministrationActions` dialog. R8's states here include a producer with no products, an inactive
  product, a long product name, a cycle with nothing to deliver, a cycle not yet sent (availability toggle) and a cycle sent (read-only quantities), no stock products, an inactive and a sold-out stock product, a stock product with no movements and with a long movement list, a long unit, and a cutoff form with a validation error.
- **R17 — Producer privacy and behaviour unchanged.** Routes, props, validation, copy, calculations and
  authorization are unchanged (R10). A multi-role account sees these pages in the landing identity only through the producer role, and its other areas keep their own look (R2). A producer sees only its own products, cycles and stock; a direct link to
  another producer's data or to a page of another role is refused as before.
- **R18 — Existing tests stay green; gaps get coverage.** The existing Pest tests of these pages and the
  `Producer/Products/Index` page spec pass unchanged in meaning (R11). `Cutoff`, `CycleSummary`, `Products/Create`,
  `Products/Edit` and `Stock/Movements` have no page spec today and get regression coverage for what S13 to S16
  observe before they are declared done.
- **R19 — Evidence, approval, demo data.** The slice's acceptance record follows R12 for the six pages, and the
  slice is complete only when the user records visual approval of the Producer pages in light and dark. The demo
  seeder shows the states R16 needs, or the handoff says it already does (R13).

### Scenarios of slice 2

**S13 — A producer works one area in one identity (R14, R15).** Given a producer account, when it opens its
products, a product form, its default cutoff, a cycle summary and a stock movement history in turn, in light
and dark, then every page shows the landing identity in shell and content, with no green and no hero,
illustration or texture.

**S14 — Product list and forms (R16, R17).** Given a producer with no products, with several, with a very long
name and with an inactive product, when it opens the list and the create and edit forms at 375 and 1280 px
(1024 px at 200% text), submits them invalid and valid, and with no, an inactive and a sold-out stock product, then fields, errors, tables and the inactive marker meet
R5 to R9 and values, messages and redirects are the same as before.

**S15 — Cutoff and cycle summary (R16, R17).** Given a producer, when it opens its default cutoff and saves a
valid and an invalid value, and opens a cycle summary with and without lines, then both pages meet R5 to R9
and the saved value, message and summary figures are unchanged. Given a cycle not yet sent, when the producer
toggles a product's availability, then the result is unchanged and the available and unavailable states differ by text as well as colour.

**S16 — Movement history and dialog (R14, R17).** Given a stock product with movements, when the producer opens
its history, then it reads the same entries read-only. Given the product Edit page, when the dialog of
`ProductAdministrationActions` is opened by keyboard, then it uses the landing identity, Escape closes it with no
request, and focus returns to the opener. Given the product list, when the producer toggles Active, reactivates or deletes an unused product,
then results and redirects are unchanged and the busy and error states meet R8.

**S17 — No leakage and access unchanged (R2, R17).** Given a producer, when it navigates from a migrated page
to a page outside the landing page set and back with the menu open, then each page keeps its own look. Given
another producer's data, a Catalogue-only account and a member, when each opens a producer URL it should not
reach, then access is refused as before.

**S18 — Visual approval gate (R19).** Given the measurement record for the six pages, when the user has not
recorded visual approval, then the slice is not complete and no later slice is specified or built.

## Slice 3-7 — Rest of the application

**Status: Accepted 2026-11-16 (PRs #447 and #448) as of that date; amended since (see history); feature acceptance pending.** Checkpoints approved: C1 2026-11-19, C2
2026-11-22, C4 2026-12-10, C3 and C5 2026-12-13. These approvals predate PRs #535 to #538 and #540, which no approval
covers. T51 revalidated the evidence at `957d28ac` (45 manifests) and `f5dc2f1d` (`rest-c5-landing-welcome`); unmeasured
items are listed in Deviations `history/2026-12-13T23-12-19.614Z-DRA-359-8d7b5acc-2336-4efb-ae83-99cfd6516ebc.md` and
`history/2026-12-13T23-18-28.722Z-DRA-359-00379539-d649-4591-a42a-ddd0bc56e9b6.md`, and open user items in those and in
Change `history/2026-12-13T19-49-34.429Z-no-task-18903448-8250-40d9-9f78-1f3c291f3f02.md`. Selected 2026-11-16
(history, Q&A "Which slice of 005 do we select next"): the remaining
candidate slices 3 to 7 of the [discovery](discovery.md) are delivered as one slice in five checkpoints, C1 to C5, one PR per task. It adds
to the requirements above and keeps them: R1 to R19 apply unchanged to the pages of slices 1 and 2, and R5 to R9 (the shared
invariants) and R12 apply to every page below. "Catalogue" in those requirements reads as the audience of the checkpoint in question.
Accepting this section authorizes no plan, tasks, tickets or implementation.

After this slice every screen a person can reach, for every role and for visitors who are not signed in, shows the landing identity in light and
dark, behaves as before apart from the keyboard corrections R25 names, and the app reads as one cooperative product.

### Language of slice 3-7

| Term | Meaning |
| --- | --- |
| Checkpoint | One of C1 to C5: the pages of one audience, delivered by their own tasks and PRs, with their own acceptance record and visual approval (R20). |
| Old-theme page | A page that is not in the landing page set. Today every page of the tables below, until its checkpoint is approved. |

### Scope of slice 3-7

Pages from `resources/js/pages` not in `landingPages` (`resources/js/lib/pilotTheme.ts`) and routes in `routes/web.php`, `routes/settings.php` and the
Fortify provider. Verified against `main` at 1ea9af88: 56 page files, 20 already landing, 36 here (32 pages and 4 overlay components).

| Checkpoint | Audience | Pages |
| --- | --- | --- |
| C1 Finance and reception | Finance, Receiver, Manager | `Finance/Baskets/{Index,Create,Show}`, `Finance/Stock/{Index,Movements}`, `Receptions/{Index,Show}` (role `manager,finance` and `manager,finance,receiver`); overlay `ReceivedTotalForm` (reception total dialog) |
| C2 Manager administration | Manager | `Manage/Accounts/Index`, `Manage/Households/{Index,Show}`, `Manage/Producers/Index`, `Manage/Cycles/{Index,Show}`, `Manage/Roles/Index`, `Manage/Settings`, `Manage/Stock/Movements`; overlays `CycleCreateDialog`, `CycleManageDialog`, `StockEditDialog` (`SettlementDetails` is inline content of `Households/Index` and `Households/Show`, not an overlay) |
| C3 Member and stock | Household member | `Wallet/Statement` (also served to Manager and Finance for a household), `Stock/Index`, `Member/Baskets/{Index,Show}` |
| C4 Access and account settings | Visitors and every signed-in account | `auth/{Login,ForgotPassword,ResetPassword,VerifyEmail,ConfirmPassword,TwoFactorChallenge,AcceptInvitation}`, `settings/{Profile,Security,Appearance}` with the two-factor, passkey and delete-account dialogs |
| C5 Closure | Everyone | `Dashboard`, `Welcome` and its transition to sign-in and the app, `resources/views/errors/minimal.blade.php`, the first-paint background and the tab icons in `resources/views/app.blade.php`, the global theme, the removal of the older green opt-in and of the orphan layouts |

Shared components used by pages of several checkpoints (`ui/button`, `ui/input`, `ui/label`, `ui/badge`, `Heading`, `InputError`, `StatusIndicator`,
`ActiveSwitch`, `NativeDialog`, `MovementHistory`, `ui/dialog`, the toast, the shell menus, sheet and tooltips) change only under the landing rules, apart from the shell
corrections R23 names; the pages that still use them outside the landing page set keep their current look until their checkpoint (R2, R23).

### Requirements of slice 3-7

- **R20 — Checkpoints, order and gate.** The checkpoints run in the order C1, C2, C3, C4, C5. A checkpoint is complete only when its acceptance
  record shows R5 to R9 for its pages as measured text (R12) and the user records visual approval of those pages in light and dark. The next
  checkpoint starts once the previous checkpoint's acceptance record shows R5 to R9 met; it does not wait for that approval, which the user
  gives when convenient (user decision, 2026-12-06). The global promotion (R29) does not start before C1 to C4 are approved. Each approval is a
  Q&A that names the evidence it covered. The approval of one checkpoint is
  never inferred from another's. For C3 only (user decision, 2026-11-25): visual approval alone does not complete the checkpoint while these
  are unmeasured: 3:1 contrast on field borders and focus ring (R5), some target sizes and tab order (R6) and the danger, success and
  warning colour roles (R9). C3 stays open until a new C3 task measures them or the user records acceptance of that
  gap; that acceptance stands in for their measured text in this completion condition only.
- **R21 — Every page of a checkpoint in the landing page set.** Each page in the checkpoint's table meets R1 to R4 for its audience: shell and
  content, the dialogs, sheets, dropdowns, tooltips and toasts it opens, in light and dark. A page enters `landingPages` only in its checkpoint; no role, prefix
  or area is migrated by implication. After the checkpoint no page of that checkpoint keeps the previous green look.
- **R22 — Measurable conditions per composition.** R5 to R9 hold on every page, as measured text. R7's compositions are, per checkpoint: C1 baskets
  list and form, basket detail with amounts, finance stock and movement history, reception list and detail, reception total dialog; C2 account and household
  tables, household detail with settlement, producer table, cycle list and detail with its dialogs, role groups and holder-removal dialog, settings form, stock movement history;
  C3 wallet statement, stock list, basket list and detail; C4 sign-in and recovery cards, invitation form, profile, security (two-factor, passkey, password) and appearance
  forms, delete-account dialog; C5 dashboard, landing transition, error page. Amounts, balances, quantities and dates keep their alignment and tabular
  figures. R8 states include, as each page has them: empty, long names and amounts, invalid and server-error forms, busy and disabled actions, a sent and an unsent
  basket, an unpaid and a settled balance, a deactivated account or household, a role with no holder.
- **R23 — Shared components change page-scoped until C5.** A change to a component used by pages outside the checkpoint is made through the landing
  scope, so that those pages keep their computed colours and fonts (R2). The check compares computed styles on a page of another checkpoint before and after.
  Slice 1 and 2 pages keep their identity (regression, R30). The shared shell fix for the skip link, the account button and the account menu is made once for all landing pages through the landing scope, and it changes computed values on already approved C1 and C2 pages; under OQ6 that is a Deviation with a new measurement, listed in the checkpoint's approval request for information and covered by that approval. Three shell corrections that C3's R6 and R9 items require apply to every page in the
  signed-in app shell, outside the landing scope too (`resources/js/app.ts` gives that shell to every page except `Welcome` and `auth/*`, so
  `auth/VerifyEmail` and `auth/ConfirmPassword` get none): the sidebar precedes the app bar in the markup, with the shell layout rules that replace
  those this order removes, so where the desktop sidebar shows, Tab reads the skip link, the sidebar, the app bar and the content; the navigation's
  entries and section toggle buttons have no tooltip on a mobile sidebar, so one Escape closes it and focus returns to its trigger; and
  `aria-current` is `page` on the entry of the current page and `true` on the entry the sidebar marks active for another page, one below it or one
  attached to it (`alsoActiveOn`). Pages outside the checkpoint keep their computed colours and fonts; in that shell their unpainted boxes and the
  app bar's computed margin differ.
- **R24 — The select takes the identity.** The first checkpoint that uses a select (C1: `Finance/Baskets/Create`, `Receptions/Show`, `pickup/StockLines`, `pickup/ReturnLines` and `reception/AddAllocationForm`) owns
  theming `ui/select`, including its popup, which renders outside the page. Later checkpoints (C2, C3) reuse it. The popup shows the landing identity on a landing
  page and its current look on an old-theme page, in both appearances; keyboard selection, focus return and the options shown are unchanged.
- **R25 — Behaviour, access and money unchanged.** R10 holds for every page: routes, URLs, props, validation, messages, copy, data, calculations and authorization are unchanged. In particular: amounts, balances and
  totals (001 wallet and finance rules) are the same to the cent; validate, distribute and receive actions have the same effects; role assignment and removal (003) behave as before; a multi-role
  account sees a page in the landing identity only when that page is migrated, whichever role reached it (`Wallet/Statement` for a member, a manager or finance); sign-in,
  invitation, recovery, verification, password confirmation, two-factor and passkey flows, their destinations after success and the light, dark and system preference are unchanged.
  Visual corrections that the work uncovers are allowed and recorded as a Deviation. So are the three shell corrections R23 names, although they
  change keyboard and assistive-technology behaviour and not only presentation. They keep what R10 lists, keyboard access under 003 R16 included:
  the same controls stay reachable by keyboard, in a new Tab order. So is the sign-in keyboard correction that R6 requires (user decision,
  2026-12-06): `auth/Login` no longer forces a Tab order, so Tab follows its reading order, and the show or hide control of a password field is
  a keyboard stop on every page and dialog that has one. It keeps what R10 lists and changes no flow or destination; every control reachable by
  keyboard before stays reachable.
- **R26 — Tests stay green; gaps get coverage.** The existing PHP and Vitest tests of each checkpoint pass unchanged in meaning (R11). The pages without a page spec today
  (C1 `Finance/Baskets/Create`, `Finance/Stock/Movements`, `Receptions/Index`; C2 `Manage/Households/{Index,Show}`, `Manage/Producers/Index`, `Manage/Roles/Index` and `Manage/Settings`; C3 `Stock/Index`; every C4 page; C5 `Welcome`) get regression coverage for what the scenarios of their
  checkpoint observe (title, one primary action, error display) before they are declared done.
- **R27 — Evidence, approval, demo data.** Each checkpoint's acceptance record follows R12 for its pages. The demo seeder shows the states R22 needs for that checkpoint (or the handoff says it already does),
  extended with its test where it is not (R13).
- **R28 — Dashboard, welcome, errors and tab icons: presentation only.** In C5 the dashboard keeps the capability and behaviour owned by 004 and gets only the
  landing identity. The transition from the public landing to sign-in and to the app, and from error pages back, shows no flash of another palette (the first-paint background in light and dark follows the landing). The error page uses landing palette and type only,
  with no illustration (R4). The tab icons come from the Guixa logo, with one variant that serves light and dark.
- **R29 — Global promotion and removal of the older opt-in.** In C5, once every page is migrated and C1 to C4 are approved (R20), the landing values become the application's theme, the older green opt-in `pilotPages` and the
  page-by-page `landingPages` boundary are removed, and the orphan layouts and components with no importer (`layouts/app/AppHeaderLayout`, `layouts/auth/{AuthCardLayout,AuthSplitLayout}`, `components/AppHeader.vue`) are deleted. The way back is reverting C5's
  PR. An inventory shows no old-theme page; the rendered look of every page of C1 to C4 and of slices 1 and 2 is unchanged by the promotion (computed colours and fonts before and after).
- **R30 — Earlier scope kept.** R1 to R19 and S1 to S18 stay accepted and their pages keep their evidence; each checkpoint's record cites the shared-invariant regression on the integrated base (R5 to R9 re-measured on at least one page of slices 1 and 2 after any shared-component change).

### Scenarios of slice 3-7

"Measured" means by the evidence kinds in R12.

**S19 — Finance and Receiver work one area in one identity (R21, R22, R25).** Given a Finance account and a Receiver account, when each opens baskets, a basket, finance stock, its movements, the receptions list and a reception in turn, in light and dark, then every page shows the landing identity, amounts, totals and balances are the same to the cent, and validate, distribute and receive have the same effects as before.

**S20 — Select popups (R24).** Given a form with a select (new basket, reception allocation, `pickup/StockLines`), when it is opened by keyboard and by touch, in light and dark, then the popup uses the landing identity, an option is chosen with the same result as before, Escape closes it and focus returns to the select; on an old-theme page the popup keeps its current look.

**S21 — Manager administers in one identity (R21, R22, R25).** Given a Manager, when it opens accounts, households, a household's settlement, producers, cycles, a cycle's dialogs, roles, settings and stock movements, then every page shows the landing identity, an account holding another role keeps the pages of that role as they are in its own checkpoint, and role holders are added and removed with the same results and refusals (003).

**S22 — Dialogs and destructive actions (R6, R21).** Given the cycle create and manage dialogs, the stock edit dialog, the reception total dialog and the role-holder removal, when each is opened by keyboard, then surface, text, buttons and focus use the landing identity, Escape closes it with no request, focus returns to the opener, and destructive actions are not styled as primary actions. The settlement detail is inline: its open-basket links are native anchors, reachable by Tab and at least 44 px high, and the deactivation button next to it stays destructive, not primary.

**S23 — Member journey (R21, R22, R25).** Given a household member, when it goes from Orders to a basket, its detail, the wallet statement and stock in turn, then the whole journey shows one identity and the statement balance and lines are unchanged. Given a Manager or Finance account opening a household's wallet statement, then the page shows the same identity.

**S24 — Sign-in to app (R21, R25, R28).** Given a visitor, when it goes from the public landing to sign-in, recovery, an invitation, verification and, after signing in, to the app, then every page shows the landing identity with no flash of another palette, and the destination after sign-in is unchanged. Given an account with two-factor, when it signs in and confirms a password for a sensitive action, then the challenge and confirmation look the same as the rest and work as before, except that the show or hide control of a password field is also a keyboard stop (R25).

**S25 — Account settings and security overlays (R21, R22, R25).** Given a signed-in account, when it edits its profile, changes its appearance (light, dark, system), sets up two-factor, adds and removes a passkey and opens delete-account, then each page and dialog shows the landing identity, errors appear after their field, Escape closes dialogs with no request, and the saved values, messages and the chosen appearance are the same as before.

**S26 — No leakage between checkpoints (R2, R23).** Given a checkpoint in progress, when an account navigates from a migrated page to a page of a later checkpoint and back with the menu open, then each page keeps its own look, and a page of another checkpoint has the same computed colours and fonts as before any shared component changed.

**S27 — Measurable invariants (R5 to R9, R22).** Given each page in Scope, when measured at 375 and 1280 px in light and dark and at 1024 px with 200% text per composition, then every text, border and focus pair meets R5, every target is 44 x 44 px or larger, there is no clipping or horizontal overflow, and the states of R22 are legible.

**S28 — Dashboard, errors and tab icons (R28).** Given any account, when it opens the dashboard, an unknown URL, a forbidden page and a server-error page, then they show the landing identity with no illustration, the dashboard offers what 004 gives and no more, and the tab icon is the one taken from the Guixa logo, the same in light and dark.

**S29 — Closure and promotion (R29, R30).** Given every page migrated and C1 to C4 approved, when the global theme is promoted and the older opt-in removed, then an inventory lists no old-theme page, the computed colours and fonts of one page of each of C1 to C4 and of slices 1 and 2 are the same before and after, a page reached after Inertia navigation with the mobile menu open keeps the identity in both appearances, and the orphan layouts no longer exist. Reverting C5 restores the page-by-page boundary.

**S30 — Checkpoint approval gate (R20).** Given the measurement record of a checkpoint showing R5 to R9 met, when the user has not recorded visual approval of its pages, then the checkpoint is not complete, the next one may start, and the global promotion does not start while any of C1 to C4 lacks approval. When the user approves, the approval is logged in history with the evidence it covered. Given C5, when the user approves, then the feature acceptance review of the whole initiative may run.

## Slice 8 — Detail page pattern

**Status: Accepted 2026-12-21 (PR #578); technical plan accepted 2026-12-21 (PR #579); task breakdown T52–T60 accepted 2026-12-21; published to Linear as DRA-370 (parent) and DRA-371–DRA-379 (see linear-publication.md).** Requested 2026-12-21 (history, Request "Necessito que em
busqui un exemple de UI més pràctica…" and the Q&A entries that follow it). Reference drawing: the design canvas
<https://claude.ai/artifact/Sofn4b11Knyu6mPPdZzaqc> (household detail). Accepting this section authorizes no plan, tasks,
tickets or implementation.

A Manager, Finance or Receiver account opening a detail page tells at a glance what the page is about, its state, the
few figures that matter, the next step and where the risky actions are. Sections are visibly separate and each carries its
own action. Unlike slices 1 to 7, this slice changes some behaviour on purpose: actions move, destructive actions gain a
confirmation and the household and cycle pages gain an entry point. R32 lists every behaviour change; everything else
stays under R10 and R25.

### Language of slice 8

| Term | Meaning |
| --- | --- |
| Detail page pattern | The page structure R31 to R37 describe: page header, key figures, optional tabs, section cards, row actions and danger zone, in that order. |
| Page header | The top of a detail page: breadcrumb, one H1 with a status label, one line of context, at most one primary action and a «More» menu for the other page-level actions. |
| Key figures | A strip of at most three labelled values under the page header, taken from data the page already loads. |
| Section card | A visibly bounded section with its own heading, an optional count and at most one section action in its heading. |
| Row menu | The ⋯ button of a list row that opens the row's secondary and destructive actions. |
| Danger zone | The last block of a detail page, visibly separate, holding its page-level destructive actions. |

### Scope of slice 8

| Page | Audience | Notes |
| --- | --- | --- |
| `Manage/Households/Show` | Manager | Tabs Household · Wallet; `Wallet/Statement` (C3) gets the same tabs for an account holding Manager (R34). |
| `Manage/Cycles/Show` | Manager | Gains «Manage cycle» and per-producer «Manage», which open the existing `CycleManageDialog` (R32.4). |
| `Finance/Baskets/Show` | Manager, Finance | No tabs. |
| `Receptions/Show` | Manager, Finance, Receiver | Primary action follows the reception state. |

Out of scope: `Member/Baskets/Show`, every `Edit`/`Create` form, list pages, and any new page (no «Household orders»).
The other detail pages are the roadmap in [discovery](discovery.md#slice-8-detail-page-pattern).

### Requirements of slice 8

- **R31 — One page structure.** Each page in Scope shows, in order: page header, key figures, tabs (only on the
  household pages), section cards, danger zone (only while the page has a page-level destructive action). Each landmark
  has an accessible name; the H1 stays the only H1 (R7, Deviation T09). The header's status label and context line
  reuse existing copy and state, per page:

  | Page | Status label | Context line |
  | --- | --- | --- |
  | Household | Active or Inactive | today's description text |
  | Cycle | Open, Closed or Cancelled (from the cycle data R32.4 adds) | «Pickup :date» description |
  | Basket | today's status badge (draft, validated, collected, cancelled, reversed) | weekly, late or independent |
  | Reception | Validated and Distributed badges as today | today's description text |

  State notices that exist today (inactive household can be reactivated; basket collected, cancelled, reversed, nothing
  to collect; cycle cancelled or nobody ordered; reception nothing ordered) render directly under the page header, before
  the key figures, with today's copy.
- **R32 — Behaviour changes, exhaustive.** Only these change; R10 and R25 hold for everything else on these pages:
  1. Deactivate household and Cancel basket draft move to the danger zone; Unlink member and Remove stock or return
     line move to the row menu. Each asks for confirmation in a dialog that names the item and states its consequence;
     Cancel or Escape in the dialog sends no request and returns focus to the opener. While the confirmed request is
     running, the dialog cannot be dismissed (Cancel, Escape, overlay, ×); it closes when the request finishes, whether
     it succeeded or failed. Consequences, as the domain does today:
     - Deactivate household: «Deactivating unlinks every member. Orders, pickups and balance stay available to settle.»
       (today's copy); the danger zone keeps today's text, `SettlementDetails` and the button together (S22 holds).
     - Unlink member: the account stays active without a household; when it is the last member, the household is
       deactivated too (`UnlinkMember`, `DeactivateEmptyHousehold`). The dialog's text is fixed when it opens, so it
       does not change while the request runs and the member list refreshes.
     - Cancel basket draft: the basket becomes cancelled and can no longer be edited, validated or collected.
     - Remove stock or return line: the line leaves this basket's total; it stays in the basket history.
  2. Household member rows: Move (only when another active household exists) and Change email (only while the
     invitation is pending or expired) move into the row menu; each opens a dialog holding today's form and fields
     unchanged, with no extra confirmation. While the form's request runs, the dialog cannot be dismissed (Escape,
     overlay, ×); it closes when the request succeeds and stays open with the form's errors when it is refused. When it
     closes, focus returns to the row's menu button, or to the Members heading when the row has left the list (a moved
     member). Unlink moves into the row menu (R32.1). Resend invitation stays visible in the row only while the
     invitation is pending or expired (R36).
  3. Household rename becomes an inline edit on the title: a pencil button (accessible name «Rename :household») next to
     the H1 turns it into a labelled field with Save and Cancel, with today's validation and errors; after Save or
     Cancel/Escape focus returns to the pencil button.
  4. Cycle detail receives the cycle data the cycle list already sends for that cycle (the same query and row shape,
     including participants and the closed and cancelled state); this is the only new prop of the slice. While the cycle
     is neither closed nor cancelled, the header primary action «Manage cycle» opens the same `CycleManageDialog` at
     cycle level as the list does, and each producer card has a section action «Manage» that opens it for that producer,
     as the list's per-producer entry does. Actions, confirmations and refusals inside the dialog are unchanged.
  5. Reception detail: Reopen reception moves to «More»; Validate and Mark as distributed become the header primary
     action by state (R35).
  6. Household detail: the loose links «Wallet: balance, top-ups and corrections» and «Back to households» become the
     Wallet tab and the breadcrumb (R34). `Wallet/Statement`: its «Back to :household» link becomes the tabs for an
     account that holds Manager. Basket detail: «All baskets» becomes its breadcrumb and «View household wallet
     statement» becomes the link of its current-balance figure (R33). Cycle detail: the «Pending collections» link becomes
     the link of its pending-collections figure.
  7. Household detail: «Invite member» in the header moves focus to the name field of the «Add a member» card, which
     stays on the page for active and inactive households as today (adding a member to an inactive household reactivates
     it, as today).
  Routes, request payloads, validation, refusals, domain effects and authorization are unchanged; new copy (dialog
  texts, menu labels, figure labels) is translatable with Catalan as default (003 R16).
- **R33 — Key figures from loaded data.** At most three figures per page, each a label plus value, from props the page
  already receives (R32.4 aside, no new query or prop). A figure whose value is absent (null) is omitted, never shown as a dash; a count or amount of zero is a value and shows (0 open baskets, 0,00 €), except the invitations figure, omitted when both counts are zero.
  - Household: wallet balance and open baskets (from the settlement data loaded today), and invitations as «n pending,
    k expired» (omitted when both are zero).
  - Cycle: «Producers with orders», containers to collect, pending collections (links where today's button pointed; no
    link at zero). A cancelled cycle shows no figures, only its notice.
  - Basket: effective total, current balance (links to the household wallet statement), projected balance (omitted when
    null). The containers to return stay in the balance card as today.
  - Reception: «n of m products balanced», counting the products whose distribution gate is met
    (`balancedForDistribution`); omitted when the reception has no products.
  A figure that needs attention (expired invitations, products not balanced, negative projected balance) says so in
  text, not by colour alone (R9). Amounts keep tabular figures and are the same to the cent.
- **R34 — Tabs link existing pages.** Tabs are links (`aria-current="page"` on the current one), not a client-side tab
  panel. Household detail and its `Wallet/Statement` show Household · Wallet for any account that holds Manager (the
  condition under which the statement offers its household link today). A Finance-only account and household members see
  `Wallet/Statement` as today, without tabs. No other page in Scope has tabs.
- **R35 — One primary action, by state.** A page header shows at most one primary action; others are in «More», and
  «More» is not shown when it would be empty.
  - Household: Invite member (R32.7). Inactive: Reactivate household.
  - Cycle: Manage cycle while neither closed nor cancelled; none otherwise.
  - Basket: Validate basket when draft (disabled with «Add contents to validate» in text while it has no contents), Mark
    collected when validated, none otherwise.
  - Reception: Validate reception until validated, then Mark as distributed, then none. When the account's flags allow
    the step but it cannot run yet (a product not balanced), the button is disabled and the reason shows next to it in
    text, associated to the button (`aria-describedby`). When the flags allow neither validate nor distribute
    (Receiver), there is no primary action. Reopen reception shows in «More» only while `can.reopen` is true.
- **R36 — Rows: one visible action, the rest in the row menu.** A list row shows its data, its status label, at most one
  visible action and, only when it has at least one secondary or destructive action, a row menu with them. An inline
  quantity form (reception allocation, basket weekly actual) counts as the row's visible action. A row warning (expired
  invitation, a weekly line that differs from its allocation) renders inside that row, under its data; product-level
  warnings in a reception stay at product level. The row menu button's accessible name includes the row's item («More
  actions for Marta Puig»); it opens with Enter or Space, arrows move between items, Escape closes it and focus returns
  to its button.
- **R37 — Section cards and danger zone.** Each section card has a heading (H2) and, when it has one, its section action
  in the heading row; existing panels (basket amount corrections and collection history, reception per-product blocks,
  cycle producer blocks and containers) each become a section card with today's content. The danger zone is the last
  block, labelled «Danger zone», with destructive buttons styled as destructive and never as primary (S22, R9). An
  inactive household or a non-draft basket has no danger zone.
- **R38 — Shared invariants and evidence.** R5 to R9 and R12 apply to the four pages, the Manager view of
  `Wallet/Statement`, and the new dialogs and menus, in light and dark, at 375 and 1280 px and with 200% text. The
  pattern is built as shared components used by these pages; a change to a component used outside Scope keeps those
  pages' computed look (R23, R30). This slice reopens the C1, C2 and C3 approvals for these pages only (C3 for the
  Manager view of `Wallet/Statement`): it needs its own visual approval (R20), and those approvals stand for every other
  page.
- **R39 — Tests and demo data.** Existing tests stay green in meaning (R11, R26) except where they assert a moved
  action's place; those are rewritten to the new place without relaxing the behaviour asserted. New tests cover R32's
  confirmations (confirm runs the action, cancel sends nothing), the conditional row actions of R32.2, R32.4's new prop
  and entry points, R35's state-dependent primary action per role and R36's row menu keyboard behaviour. The demo seeder
  shows an expired invitation, an inactive household, a draft, a validated, a collected and a cancelled basket, an
  unbalanced and a distributed reception, and an open and a cancelled cycle with pending collections (R27), or the
  handoff says it already does.

### Scenarios of slice 8

**S31 — Read a detail page at a glance (R31, R33).** Given a Manager opening the active household «Can Puig» with
balance 42.50 €, one open basket and one expired invitation, then the header shows the name, «Active» and its context
line, the figures show 42,50 €, 1 and «0 pending, 1 expired» in text, and «Members» is a separate card with its count.

**S32 — Destructive action asks first (R32.1, R37).** Given an active household, when the Manager presses «Deactivate
household» in the danger zone and then Cancel, then no request is sent and focus returns to the button; when the
Manager confirms, the household is deactivated with the same effects as before and the danger zone disappears. Given
the last member of a household, the Unlink dialog says the household will be deactivated too. The same confirm and
cancel behaviour holds for Cancel basket draft and Remove stock or return line.

**S33 — Row menu by keyboard (R32.2, R36).** Given a member with an expired invitation, then its row shows «Resend
invitation» and the expiry warning inside the row, and its row menu offers Move (when another household exists),
Change email and Unlink. When the Manager tabs to the row menu, opens it with Enter, moves with arrows and presses
Escape, then the menu closes and focus returns to the menu button. An active member's row shows no visible button; its
menu offers Move and Unlink, not Change email.

**S34 — Rename inline (R32.3).** Given a household, when the Manager presses the pencil next to the title, edits the
name and saves, then the title shows the new name with the same validation and errors as the old form and focus returns
to the pencil; pressing Escape instead restores the title with no request.

**S35 — Cycle entry points (R32.4, R35).** Given an open cycle with unsent producer orders, when the Manager opens its
detail and presses «Manage cycle», then the same cycle-level dialog as on the cycle list opens (Cancel cycle as there);
when it presses «Manage» on a producer card, the dialog opens for that producer with Send order and Close now as on the
list. Escape closes it with no request and focus returns to the button that opened it. Given a closed or cancelled
cycle, then neither entry point shows.

**S36 — Next step by state (R35).** Given a reception not yet validated, then «Validate reception» is the primary
action; after validation, «Mark as distributed» is primary, and while a product is not balanced it is disabled with the
reason in text next to it. After distribution there is no primary action and «Reopen reception» is in «More» while
allowed. Given a Receiver, then no primary action shows and the per-product forms work as today. Given a draft basket,
«Validate basket» is primary and «Cancel draft» is only in the danger zone; given a collected or cancelled basket, there
is no primary action and no danger zone.

**S37 — Tabs and roles (R34).** Given a Manager on a household detail, when it follows the Wallet tab, then the wallet
statement shows the same tabs with Wallet current; given a Finance-only account or a member opening the same statement,
then it shows no tabs and is unchanged.

**S38 — Same money, same access (R32, R33, R25).** Given each page in Scope before and after the slice, then every
amount, balance and quantity is the same to the cent, every role reaches the same routes with the same refusals, and a
direct POST that worked before works the same.

## Signed-in forms — Approved visual guidelines

**Visual direction approved 2026-12-27** ([decision](history/2026-12-27T21-41-19.273Z-no-task-dd4afb03-962e-4b8c-8327-61fe5b363ac1.md),
[interactive guide](../../docs/visual-design/formularis.html) at `909db087`). The four examples below
define how to compose forms when a signed-in screen is in scope. Adoption on any screen requires a
separate implementation decision. The public landing page is excluded entirely.

The guide demonstrates structure, spacing and interaction. Its palette is provisional. Existing theme
values, product rules, permissions, field sets, validation, submitted values and calculations remain
in force (R10, R25). Existing page-specific placement and confirmation rules take precedence (R31–R37).
The guide's sample data, simulated failures, theme and size controls and «Obre en diàleg» comparison
button belong to the guide only. This approval leaves the evidence and release gates in R12, R20,
R30 and R38 intact.

### Choosing a composition

- **R40 — Full page, stock product creation.** For a new record with related fields, give the page
  one H1, a short producer context and a return path. Use `Heading`, `TextLink` and `StockProductFields`.
  Put the name across the available width, pair unit with unit price when they fit, then show optional
  containers per unit and the variable-quantity checkbox. Place Cancel and one primary Create action
  together after a divider at the end of the form. Keep the same reading and tab order when stacked.
- **R41 — Availability in context.** Use a direct switch per product and collection on the availability
  list. When editing from another context calls for an overlay, present the same controls in a
  `Dialog` with a `DialogTitle` identifying the collection and a short explanation of immediate saving.
  Keep focus inside while open. Close or Escape returns focus to the opener and preserves completed
  changes. No second Save or routine confirmation. Keep explicit confirmations for consequential
  actions under R32 and R43.
- **R42 — Inline household rename.** For one editable value, replace it in place with a labelled,
  focused field and adjacent Save and Cancel actions. Reuse `HouseholdRename`. On the household page
  the pencil stays next to the H1 under R32.3. The guide's separate name row illustrates the interaction
  only. Enter submits, rejection retains the draft and explains the error, and success updates the
  displayed name. Cancel or Escape restores the previous name without submitting. Return focus to the
  pencil on success or cancellation.
- **R43 — Operational reception.** Reuse `ReceivedTotalForm` for repeated entries. Keep product,
  expected quantity, unit, received total, saved state and action together per row. Align tabular
  quantities to the right. Allow about 110 px for the input at normal text size and grow it as needed.
  On narrow screens put the product above the controls. Save affects only that row. Preserve the
  warning before replacing manual allocations, identify the affected households and restore the
  stored total on dismissal. Only explicit confirmation may overwrite the allocations. Totals of
  ordered products and allocation saves are sent one after another. The total of a product nobody
  ordered is a separate form outside that queue. An ordered product's total Save shows progress and
  stays disabled until its own save ends, while other ordered products' totals can still be saved.
  Allocation actions are all disabled while any queued save is in progress, and an ordered product's total
  Save and overwrite confirmation are disabled while one of its allocations is saving. A refused or failed
  ordered total shows its error on its product. In-app navigation is not blocked: as in R46, unsent
  totals are dropped with the toast and the affected products show the error. An interrupted or
  unanswered allocation save shows no message of its own. An allocation refused by a domain rule shows
  its error at page level until a later queued save or a successful page form. Focus return applies
  only to ordered totals: it goes to the Save of the last total sent, or to the field of a refused or
  failed total, unless the receiver is elsewhere. A total sent with Enter keeps focus in its field, and
  an interrupted save moves no focus.

### Shared controls and states

- **R44 — Hierarchy and spacing.** Use a single bounded section for each related group, with an H2
  and at most one primary action per independent task. Avoid nested decorative panels. At default
  text size use 24 px section padding (16 px on mobile), 16 px between fields, 24 px before the
  action divider, 10 px between actions and 6 px from label to control. Use persistent 14 px labels,
  16 px field text, 8 px field radius, a 1 px resting border and controls at least 44 px high.
  Keep the R6 touch area even for small glyphs. Let labels, actions and columns wrap before they clip.
- **R45 — Choose by save behaviour.** Use `FormInput` for free entry and `FormSelect` with `Label`
  and `InputError` for a closed list (R24). Examples in placeholders supplement visible labels.
  Use a checkbox for a choice submitted with the form. For a reversible, immediate binary change
  adapt `ActiveSwitch` with the labels for that specific state and the per-row pending and error
  handling of `ProductStatusForm`. Product activation and availability for one collection are
  distinct operations. Pair a 44 × 24 px track with a written state, an accessible name identifying
  the target, an exposed checked state and Space support. Retain the existing action and permission
  checks. Use `Button` for primary, secondary and destructive actions according to R35–R37.
- **R46 — Focus and feedback.** Hover may strengthen the border. Focus on an input or selector
  reinforces its inner edge to 2 px without an outer halo or layout shift. Underline the focused
  button or toggle label for keyboard navigation. Preserve a visible system indicator in forced
  colours. Meet R5 and R6 in both themes. Distinguish invalid focus from resting error with an
  inner line. Associate corrective text below each invalid field, retain entered values and move
  focus to the first invalid field on a refused form. Keep form-level errors visible. Avoid errors
  on every keystroke. During saving, indicate progress in place and prevent duplicate submission
  only for the affected action. On failure retain the last confirmed switch state, show the error
  at that row and allow retry. Disabled controls stay legible and explain unavailable actions when
  the reason is not apparent. On the availability list, a producer's product
  list and the Catalogue and Manager producer lists, several changes are saved one after another: each
  changed switch stays pending until its own save ends and untouched ones stay usable. In-app navigation
  (following a link or submitting another form) is never blocked, unlike reloading or closing the tab,
  which this does not cover. Changes not yet sent are then dropped and a toast says that some changes
  were not saved. Rows still on screen keep their last confirmed state and show the error. A change
  already sent may still have been saved.

### Acceptance scenarios for forms

**S39 — Create and correct (R40, R44–R46).** Given a stock product draft, submitting a price with
three decimal places focuses its error and preserves the other fields. Correcting it and submitting
sends the existing payload once. Toggling variable quantity alone sends nothing.

**S40 — Toggle and recover (R41, R45–R46).** Given two products, change one by pointer or Space.
Only its switch waits. Simulate refusal and verify the original value, local error and retry.
In the dialog variant, save successfully and press Escape. The value persists and focus returns
to the opener. Activation of the product itself is unchanged.

**S41 — Rename without leaving the page (R42, R46).** Repeat S34 with an empty name, a corrected
name and a cancelled draft. Verify local errors, the committed title and focus after each outcome.

**S42 — Receive independently (R43, R46).** Given two rows with drafts, submit one with manual
allocations. Dismiss the warning and verify its saved total and the untouched second draft. Repeat
and confirm. Only the confirmed row submits the overwrite.

**S43 — Compare components (R44–R46).** In light and dark at 375 and 1280 px and at 1024 px with
200% text, check the normal, focused, invalid, saving and disabled states where applicable. Measure
spacing, contrast, target sizes and overflow under R5–R9. Tab through controls, choose an option
and dismiss the selector as in S20. Check that focus stays visible, errors remain readable, and
changing width or appearance preserves drafts. Prototype checks do not replace application evidence.

## Non-goals

Slice 8 lifts, for its four pages only, the slice 3-7 non-goals on new components and new copy, to the extent R31 to R37
need them. It keeps: new pages, new queries or props (R32.4 aside), new domain actions, list pages, `Edit`/`Create` forms and
`Member/Baskets/Show`.

Non-goals of slices 1 and 2 as written below keep their wording for those slices; slice 3-7 lifts only the exclusion of the pages in its Scope. For slice 3-7 the non-goals are: routes, roles,
permissions, props, validation, copy, data and calculations (R25); new pages, components, fields or actions where an existing pattern serves; hero composition, basket illustration or
texture on operating surfaces and error pages; a revival of the retired 002 dashboard or of the "Reference style refresh" green direction; new dashboard capability (004 owns it); mail
templates (Laravel defaults, decided 2026-11-13); new copy beyond what a visual correction needs.

- Any page outside Scope: producer, finance, reception, other Manager, member, access and settings pages,
  dashboard, `Manage/Stock/Index` and `Manage/Stock/Movements`, `Manage/Roles/Index`.
- Routes, roles, permissions, props, validation, copy, data, calculations (R10). No new page, component,
  field or action where an existing pattern serves.
- A select control, for slices 1 and 2: no page in their Scope uses one (verified 2026-11-13; C1 of slice 3-7 owns it, R24). The first slice that does owns theming
  `ui/select`.
- Promoting landing values to the global theme, removing the older green opt-in, deleting orphan layouts,
  error pages, mail templates, first-paint background and favicon: slice 7 and the 001 plan inventory.
- Mail templates stay on the Laravel defaults (decided 2026-11-13).
- New copy or translations beyond what a visual correction needs.

## Traceability

| Obligation kept | Source | Here |
| --- | --- | --- |
| Catalogue weekly products, availability while unsent | 003 R3, 001 R1, R1c, R3c | R10, S4, S5 |
| Catalogue stock administration, read-only history | 003 R4, 001 R25, R25a, R28a | R10, S3, S6 |
| Return-item catalogue; producer list without producer administration | 003 R5, 001 R20a | R10, S3, S4 |
| Area shows only what roles allow; refused links | 003 R14 | R10, S9 |
| Guixa visual system, 375 px, light/dark, 200% text, keyboard, 44 px | 003 R16, constitution UI | R5-R8 |
| Landing visual direction, invariants, containment | 001 plan "Llenguatge visual de la portada a tota l'aplicació", T83-T85 | Language, R1-R9, R12 |
| Slice boundary and selection | [discovery](discovery.md), Q&A 2026-11-13 | Scope |
| Visual approval before moving on | discovery decision 3; T84/T85 precedent | R12, S12 |
| Remaining slices as one slice, five checkpoints, one PR per task | Q&A 2026-11-16, [discovery](discovery.md) "Selected slice: 3–7" | Slice 3-7, R20 |
| Visual approval at each checkpoint | Q&A 2026-11-16 | R20, S30 |
| Approval does not block the next checkpoint; no separate re-approval | Q&A 2026-12-06 | R20, R23, R29, S29, S30, OQ5, OQ6 |
| Older green opt-in removed at C5, revert as the way back | Q&A 2026-11-16 | R29, S29 |
| Money, access and security flows unchanged | 001 wallet and finance rules, 003 R14, R16 | R25, S19, S23-S25 |
| Sign-in Tab order follows reading order; password show or hide reachable by keyboard | Q&A 2026-12-06 ([`3b150971`](history/2026-12-06T21-13-25.113Z-DRA-311-3b150971-877b-443f-847b-0a1cef836b34.md)) | R6, R25, S24 |
| Dashboard behaviour stays with 004 | 004 spec, discovery non-goals | R28, S28 |
| Signed-in form patterns and controls | [Visual approval](history/2026-12-27T21-41-19.273Z-no-task-dd4afb03-962e-4b8c-8327-61fe5b363ac1.md), [guide](../../docs/visual-design/formularis.html) | R40–R46, S39–S43 |

## Open questions

None open. Answered 2026-11-16, OQ5 and OQ6 amended 2026-12-06 (see history):

- **OQ5 — A checkpoint is rejected or the approval does not come (R20, S30).** The checkpoint stays open; its rework is tasks in the same checkpoint with the same evidence rules; later checkpoints continue (2026-12-06), the promotion waits for the approval, and a rework of a shared component re-measures the later checkpoints' pages under R30; a new approval Q&A names the new evidence. For C3 (2026-11-25), the unmeasured items R20 names keep it open until a new C3 task measures them or the user records acceptance of that gap, with the effect R20 gives it.
- **OQ6 — A later change touches an approved checkpoint's page (R20, R23, R30, S30).** The fix goes in the current checkpoint's PR with a Deviation and R30 re-measures the affected pages. The earlier approval stands. When a computed colour, font or size of the approved page changes, the change is listed for information in the current checkpoint's approval request and that approval covers it; there is no separate re-approval (2026-12-06; until then the user re-approved that page only).
- **OQ7 — Flash on first paint before C5 (R28, S24).** Accepted until C5, as in slices 1 and 2; S24 is measured at C4 for navigation after hydration and fully at C5.
- **OQ8 — Source of the "no old-theme page" inventory (R29, S29).** `resources/js/pages/**`, `resources/views/**` and the overlay components listed in Scope; a page added during the slice joins the checkpoint of its audience, and the plan re-verifies the list at each checkpoint start.
- **OQ4 — Tab icons in C5 (R28, S28).** Amended 2026-12-13 (see history): `favicon.ico`, `favicon.png` and `apple-touch-icon.png` are taken from the Guixa logo and linked in `app.blade.php`, with one variant for both modes; `favicon.svg` is removed.

Answered 2026-11-16: slice 3-7 delivered as one slice in checkpoints C1 to C5; visual approval at each checkpoint; the older green opt-in is removed at C5 (see history). The split of the C2 pages into tasks is a plan matter, not a spec question.

Answered 2026-11-15:

- **OQ3 — Page-title size on Producer pages.** One 24 px title at every width, as in slice 1 (Deviation T09); the six Producer pages follow it (R15). Confirmed by the user.

Answered 2026-11-13 (see history):

- **OQ1 — Mixed look inside a task.** Acceptable until each page's own slice; R3 stands.
- **OQ2 — Who approves and how is it recorded.** One approval in one sitting covers Catalogue and Manager use
  of these pages, in light and dark; it is logged as a Q&A with the evidence it covered (R12, S12).
