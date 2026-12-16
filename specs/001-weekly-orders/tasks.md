# 001 — Weekly orders · Tasks

Status: T01–T51 retain their historical approvals. **2026-10-28 amendment: accepted**
(T52–T63 and updated T33). The user accepted the document structure and task breakdown. Application
implementation and Linear publication remain separate scopes.

**2026-10-31 reslicing: accepted and published to Linear.** T56–T63/T33
are reconciled below and T64–T68 are accepted additions; existing issue identities are retained.
T64–T68 map to DRA-224–DRA-228. The [review and publication delta](tasks/reslicing-review.md) separates the current tracker snapshot
from the accepted graph. Product requirements and plan decisions are unchanged. Implementation status belongs to Linear, not this table.

**2026-11-11 — Identitat de la landing:** pla acceptat per l’usuari; **T84 acceptada (2026-11-11)**.
Només es detalla el pilot d’Estoc de gestió. La resta del desplegament conserva el full de ruta del pla
fins a la revisió del pilot. No hi ha autorització d’implementació ni de publicació de tiquets.

**2026-11-13 — Fase 2, comandes del membre:** T85 acceptada per l’usuari i implementada i integrada (PR #413); decisió B (tres captures d’`Orders/Edit`) aprovada visualment per l’usuari el 2026-11-13.

**2026-12-14 — Step-by-step cycle opening:** task breakdown for the step-by-step opening (T87–T93)
accepted 2026-12-14 by merging PR #547, from the plan subsection accepted by merging PR #546 (R4a,
S94–S99). T86 stays delivered and is reused as the single-confirmation command. Published to Linear the
same day: DRA-361 parent, DRA-362–DRA-368 children ([mapping](#linear-mapping--2026-12-14-step-by-step-cycle-opening)).
The stepper layout needs explicit visual approval before T89.

Source: [spec](spec.md) and areas · [plan](plan.md) · [coverage allocation](tasks/coverage.md).

## File map

| File | Responsibility |
| --- | --- |
| `tasks.md` | Canonical Tnn registry and prerequisite graph; one row per executable task |
| [tasks/catalog.md](tasks/catalog.md) | T52–T54: unified producer catalogue, safe history and stock visibility |
| [tasks/sales.md](tasks/sales.md) | T55–T58 and T64–T66/T68: independent basket, Finance, returns, receipts, member reads and corrections |
| [tasks/weekly-and-collection.md](tasks/weekly-and-collection.md) | T59–T63/T67: weekly cutover, supplements, collection, indicators, lifecycle and cleanup; T33 closure |
| [tasks/coverage.md](tasks/coverage.md) | All 66 requirements and 92 scenarios (S1–S93, S90 retired): retained responsibility and amendment responsibility |
| [tasks/traceability.md](tasks/traceability.md) | T33 audit: assertion-level evidence and verdict for every requirement and scenario, closure prerequisites and gaps filled |
| [tasks/audit-2026-11-05.md](tasks/audit-2026-11-05.md) | T69–T76: follow-up tasks from the 2026-11-05 SDD↔code audit (documents, bugfixes, refactors, tests, send button, movement history) |
| [tasks/recorder-names.md](tasks/recorder-names.md) | T82: recorder names instead of account ids in the wallet statement and basket histories |
| [tasks/landing.md](tasks/landing.md) | T83: approved light cooperative public landing |
| [tasks/landing-style-pilot.md](tasks/landing-style-pilot.md) | T84: pilot d’Estoc de gestió amb la identitat de la landing; acceptada, preparació i cobertura parcial |
| [tasks/landing-orders.md](tasks/landing-orders.md) | T85: fase 2, comandes del membre amb la identitat de la landing; implementada i integrada (PR #413); decisió B aprovada (2026-11-13) |
| [tasks/baseline.md](tasks/baseline.md) | Historical T01–T51 scopes, approval gates and dated evidence; superseded behavior is explicitly historical |

IDs are feature-global. Detail files do not start separate numbering or redefine dependencies.
The spec owns behavior, the plan owns design; task details describe a reviewable delivery and checks.
The index remains at `specs/001-weekly-orders/tasks.md`, matching the workflow's Tnn lookup.

## Execution contract

- Authorization refactor (2026-11-01, direct user request, no new task ID): existing and future slices
  use the plan's Laravel gates and policies inside use cases. Preserve each operation's role/ownership
  permissions and HTTP 403 behavior; domain invariants remain in Domain. This supersedes the historical
  T04 implementation detail about Actor assertions and `NotAllowed`, without changing its requirements.
- Each new task owns its domain/application/adapters/persistence/HTTP/UI changes, tests and affected
  documentation together. Start with failing public Application tests; use shared repository contracts
  and focused HTTP/role tests. T63 is a justified contract-stage refactor, not a schema-only feature.
- T52 is a catalogue tracer; T55 opens the independent purchase path end to end. Later slices widen
  those working paths. T59 is the coupled weekly writer cutover; T63 removes superseded ownership.
  Expand/migrate/contract here means code sequencing, never production data migration or backfill.
- Use a fresh schema in isolated task databases. No production import, remapping, reset operation or
  permanent compatibility route/dual writer is part of these tasks. Earlier slices keep the still-owned
  weekly path working until T59 switches it atomically; new Sales never charges a source through both paths.
- Preserve allocation math, cutoffs, invitations, translations and accepted visual work. Reuse the plan's
  existing forms/components and shared UI library. All new copy is translated immediately, even while
  T36 remains open. Follow the profile's measure-first visual workflow for changed UI and risk states.
- `After` lists technical prerequisites. Original human/visual approval gates still apply in the
  historical scopes. Dependency-ready does not mean authorized or safe to edit in parallel: catalogue,
  routes, navigation, migrations and settlement files are shared surfaces handled by scheduling.
- Each revised slice names a first behavioral/persisted/rendered checkpoint before broad implementation.
  The implementer reports the assertion and actual result to the coordinator; this is not a new user
  approval or independent-review round. Extend changed shared contracts in both adapters and assert
  exact fixture amounts/status/identity before expanding the visual matrix.
- Done means the slice's meaningful assertions, repository/transaction/authorization checks, focused
  regressions, applicable architecture/static checks and required UI evidence pass; use candidate-bound
  CI for the full suite. Naming an R#/S# in a test alone is insufficient. Log deviations before its PR.
- When a slice changes module interfaces or persistence, update `architecture/modules.php`,
  the [module-contract documentation](../../docs/architecture/modules.md) and relevant rejection tests;
  run the complete `tests/Architecture` suite. Declare only delivered exports, permitted callers,
  dependencies and table ownership. Add a rejection case for any new checker syntax or exception;
  keep exceptions narrow and do not register future behavior early. A11/A12 apply to each slice.

Retained T36 clarification from integrated DRA-205: all applicable static user-facing text,
including original Catalan literals, titles, breadcrumbs, placeholders, accessible labels, mail and
framework messages, must be translatable and display Catalan. Coverage includes source translation
calls and whole-message placeholders; machine identifiers, proper names and user data stay intact.
See [current translation contracts](plan.md#translations); the linked T36 baseline remains historical.

## Canonical task registry

For T01–T51 except T33, linked scopes are historical: keep delivered behavior that the amendment
preserves; implement changed behavior through T52–T68; T69–T76 are the 2026-11-05 audit follow-ups. Existing issue IDs keep their lineage; explicit scope narrowing below is accepted, never a silent repurposing.

| ID | Task | Covers | After |
| --- | --- | --- | --- |
| T01 | <a id="t01"></a>[Application bootstrap and CI](tasks/baseline.md#t01) | [Retained scope](tasks/baseline.md#t01) | — |
| T02 | <a id="t02"></a>[Architecture tests](tasks/baseline.md#t02) | [Retained scope](tasks/baseline.md#t02) | T01 |
| T03 | <a id="t03"></a>[Shared value objects and transactions](tasks/baseline.md#t03) | [Retained scope](tasks/baseline.md#t03) | T01 |
| T04 | <a id="t04"></a>[Actor roles and shared layout](tasks/baseline.md#t04) | [Retained scope](tasks/baseline.md#t04) | T01 |
| T05 | <a id="t05"></a>[Repository contract-test support](tasks/baseline.md#t05) | [Retained scope](tasks/baseline.md#t05) | T03 |
| T06 | <a id="t06"></a>[Households and invitations](tasks/baseline.md#t06) | [Retained scope](tasks/baseline.md#t06) | T04, T05 |
| T07 | <a id="t07"></a>[Account and membership administration](tasks/baseline.md#t07) | [Retained scope](tasks/baseline.md#t07) | T06 |
| T08 | <a id="t08"></a>[Producers and cutoff rules](tasks/baseline.md#t08) | [Retained scope](tasks/baseline.md#t08) | T06 |
| T09 | <a id="t09"></a>[Producer product administration](tasks/baseline.md#t09) | [Retained scope](tasks/baseline.md#t09) | T08 |
| T10 | <a id="t10"></a>[Orderable catalogue queries](tasks/baseline.md#t10) | [Retained scope](tasks/baseline.md#t10) | T09 |
| T11 | <a id="t11"></a>[Cycles, participation and pickup weekday](tasks/baseline.md#t11) | [Retained scope](tasks/baseline.md#t11) | T10 |
| T12 | <a id="t12"></a>[Producer cutoff administration](tasks/baseline.md#t12) | [Retained scope](tasks/baseline.md#t12) | T11 |
| T13 | <a id="t13"></a>[Household weekly ordering](tasks/baseline.md#t13) | [Retained scope](tasks/baseline.md#t13) | T12, T07 |
| T14 | <a id="t14"></a>[Member cycle list](tasks/baseline.md#t14) | [Retained scope](tasks/baseline.md#t14) | T13 |
| T15 | <a id="t15"></a>[Product availability and snapshots](tasks/baseline.md#t15) | [Retained scope](tasks/baseline.md#t15) | T13 |
| T16 | <a id="t16"></a>[Producer participation and activation](tasks/baseline.md#t16) | [Retained scope](tasks/baseline.md#t16) | T15 |
| T17 | <a id="t17"></a>[Cycle cancellation](tasks/baseline.md#t17) | [Retained scope](tasks/baseline.md#t17) | T13 |
| T18 | <a id="t18"></a>[Send producer orders and scheduler](tasks/baseline.md#t18) | [Retained scope](tasks/baseline.md#t18) | T16 |
| T19 | <a id="t19"></a>[Producer cycle summary](tasks/baseline.md#t19) | [Retained scope](tasks/baseline.md#t19) | T18 |
| T20 | <a id="t20"></a>[Manager cycle summary](tasks/baseline.md#t20) | [Retained scope](tasks/baseline.md#t20) | T13 |
| T21 | <a id="t21"></a>[Proportional allocation](tasks/baseline.md#t21) | [Retained scope](tasks/baseline.md#t21) | T03 |
| T22 | <a id="t22"></a>[Reception and allocation editing](tasks/baseline.md#t22) | [Retained scope](tasks/baseline.md#t22) | T18, T20, T21 |
| T23 | <a id="t23"></a>[Reception validation and settlement](tasks/baseline.md#t23) | [Retained scope](tasks/baseline.md#t23) | T22 |
| T24 | <a id="t24"></a>[Stock and return-item administration](tasks/baseline.md#t24) | [Retained scope](tasks/baseline.md#t24) | T04, T05 |
| T25 | <a id="t25"></a>[Stock ledger](tasks/baseline.md#t25) | [Retained scope](tasks/baseline.md#t25) | T24 |
| T26 | <a id="t26"></a>[Household wallet](tasks/baseline.md#t26) | [Retained scope](tasks/baseline.md#t26) | T06 |
| T27 | <a id="t27"></a>[Cycle pickup view and actual quantities](tasks/baseline.md#t27) | [Retained scope](tasks/baseline.md#t27) | T23, T26 |
| T28 | <a id="t28"></a>[Pickup stock and returns](tasks/baseline.md#t28) | [Retained scope](tasks/baseline.md#t28) | T27, T25 |
| T29 | <a id="t29"></a>[Combined pickup completion](tasks/baseline.md#t29) | [Retained scope](tasks/baseline.md#t29) | T28 |
| T30 | <a id="t30"></a>[Pickup resolution and redistribution](tasks/baseline.md#t30) | [Retained scope](tasks/baseline.md#t30) | T29 |
| T31 | <a id="t31"></a>[Container counts](tasks/baseline.md#t31) | [Retained scope](tasks/baseline.md#t31) | T29, T20 |
| T32 | <a id="t32"></a>[Household deactivation and to-settle list](tasks/baseline.md#t32) | [Retained scope](tasks/baseline.md#t32) | T07, T30 |
| T33 | <a id="t33"></a>[Current traceability audit and feature closure](tasks/weekly-and-collection.md#t33) | All 65 R# and S1–S92 (S90 retired); semantic test audit | T02, T14, T17, T19, T31, T32, T34, T35, T36, T37, T38, T42, T44, T46, T48, T50, T51, T63 |
| T34 | <a id="t34"></a>[First manager installation command](tasks/baseline.md#t34) | [Retained scope](tasks/baseline.md#t34) | T06 |
| T35 | <a id="t35"></a>[Cancelled cycle summary](tasks/baseline.md#t35) | [Retained scope](tasks/baseline.md#t35) | T17, T20 |
| T36 | <a id="t36"></a>[Remaining app-wide Catalan translations](tasks/baseline.md#t36) | [Retained scope](tasks/baseline.md#t36) | T38 |
| T37 | <a id="t37"></a>[Member ordering presentation](tasks/baseline.md#t37) | [Retained scope](tasks/baseline.md#t37) | T14, T15, T17, T38 |
| T38 | <a id="t38"></a>[Shared Catalan translation foundation](tasks/baseline.md#t38) | [Retained scope](tasks/baseline.md#t38) | T04 |
| T39 | <a id="t39"></a>[Visual theme and ordering pilot](tasks/baseline.md#t39) | [Retained scope](tasks/baseline.md#t39) | T37, T38 |
| T40 | <a id="t40"></a>[Dashboard, wallet and producer theme](tasks/baseline.md#t40) | [Retained scope](tasks/baseline.md#t40) | T39 |
| T41 | <a id="t41"></a>[Manager screen theme](tasks/baseline.md#t41) | [Retained scope](tasks/baseline.md#t41) | T40 |
| T42 | <a id="t42"></a>[Settings/authentication theme and cross-role review](tasks/baseline.md#t42) | [Retained scope](tasks/baseline.md#t42) | T41 |
| T43 | <a id="t43"></a>[Layout tracer and ordering pilot](tasks/baseline.md#t43) | [Retained scope](tasks/baseline.md#t43) | T42 |
| T44 | <a id="t44"></a>[Dashboard, wallet and producer layout](tasks/baseline.md#t44) | [Retained scope](tasks/baseline.md#t44) | T43 |
| T45 | <a id="t45"></a>[Manager layout](tasks/baseline.md#t45) | [Retained scope](tasks/baseline.md#t45) | T43 |
| T46 | <a id="t46"></a>[Settings/authentication layout](tasks/baseline.md#t46) | [Retained scope](tasks/baseline.md#t46) | T43 |
| T47 | <a id="t47"></a>[Reference style manager pilot](tasks/baseline.md#t47) | [Retained scope](tasks/baseline.md#t47) | T45 |
| T48 | <a id="t48"></a>[Reference style member and producer rollout](tasks/baseline.md#t48) | [Retained scope](tasks/baseline.md#t48) | T47 |
| T49 | <a id="t49"></a>[Reference style manager directories](tasks/baseline.md#t49) | [Retained scope](tasks/baseline.md#t49) | T47 |
| T50 | <a id="t50"></a>[Reference style manager details and overlays](tasks/baseline.md#t50) | [Retained scope](tasks/baseline.md#t50) | T49 |
| T51 | <a id="t51"></a>[Reference style settings and authentication](tasks/baseline.md#t51) | [Retained scope](tasks/baseline.md#t51) | T47 |
| T52 | <a id="t52"></a>[Unified producer catalogue tracer](tasks/catalog.md#t52) | R1a, R2, R3, R14, R25, R26, R27; S65, S66 (identity/weekly), S71, S76 (inventory), S77 | T10, T22, T24, T25 |
| T53 | <a id="t53"></a>[Retained history and protected catalogue edits](tasks/catalog.md#t53) | R1, R1b, R1c, R4b, R9, R19b, R25a; S67–S70, S72, S87 (order history) | T52, T13, T17, T28 |
| T54 | <a id="t54"></a>[Read-only stock discovery](tasks/catalog.md#t54) | R2, R25b, R25c, R28; S66 (visibility), S73, S74 | T52 |
| T55 | <a id="t55"></a>[Independent stock purchase tracer](tasks/sales.md#t55) | R19, R19a, R19b, R20, R21, R22, R23b, R28, R30, R31; S18, S21, S22, S45, S72 (basket history), S79, S81, S87 (basket history) | T53, T25, T26 |
| T56 | <a id="t56"></a>[Grant Finance access to existing basket operations](tasks/sales.md#t56) | R19a, R21, R31, R36a, R36b, R36c; S78/S79 (Finance), S84 (basket access) | T55, T07, T38 |
| T57 | <a id="t57"></a>[Validate return-only and mixed stock-return baskets](tasks/sales.md#t57) | R19b, R20a, R21, R22, R24a; S41, S53 (returns), S88 (real contents) | T56 |
| T58 | <a id="t58"></a>[Append amount-only basket corrections](tasks/sales.md#t58) | R23, R31, R32; amount-only correction invariants; S85 regression | T64, T65 |
| T59 | <a id="t59"></a>[Weekly basket cutover and redistribution](tasks/weekly-and-collection.md#t59) | R4, R12a, R18, R19, R19a, R22–R24b; S9, S14–S16 (weekly), S19 (validation), S20, S27–S30, S39, S40, S42, S46, S47, S53, S54, S61, S63, S64, S78, S83 (closure), S88 (no contents), S89, S91 | T68, T66, T23, T30 |
| T60 | <a id="t60"></a>[Household container balance](tasks/weekly-and-collection.md#t60) | R18a, R19, R24b; S60, S80, S92 | T59, T31 |
| T61 | <a id="t61"></a>[Collect an own-household validated basket](tasks/weekly-and-collection.md#t61) | R19a, R23a, R23b, R35; S26 (action), S82 | T66 |
| T62 | <a id="t62"></a>[Household obligations across lifecycle changes](tasks/weekly-and-collection.md#t62) | R35, R35a, R36b; S43, S58, S59 | T59, T32 |
| T63 | <a id="t63"></a>[Remove superseded pickup ownership and schema](tasks/weekly-and-collection.md#t63) | Plan: final context/schema/route contracts; S1–S92 regression boundary (S90 retired) | T54, T67, T62 |
| T64 | <a id="t64"></a>[Record and correct confirmed global receipts](tasks/sales.md#t64) | R21, R29–R32, R36c; S19 (receipt), S24, S84 (receipts), S85 | T56 |
| T65 | <a id="t65"></a>[Read own-household basket contents and status](tasks/sales.md#t65) | R19a, R21, R23a, R24a, R31, R35; own-household read and privacy invariants | T55, T38 |
| T66 | <a id="t66"></a>[Correct collection marks without financial effects](tasks/sales.md#t66) | R23b, R24a; collection correction, history and replay invariants | T56, T65 |
| T67 | <a id="t67"></a>[Keep pending collection visible across pages and cycle closure](tasks/weekly-and-collection.md#t67) | R23a, R24, R24b, R35; S26/S42/S54/S83 (indicators; one shared `pendingCollections` query) | T60, T61 |
| T68 | <a id="t68"></a>[Correct physical goods and effective basket quantities](tasks/sales.md#t68) | R23, R24a, R27, R28, R32; S86; full-reversal and signed-quantity invariants | T58, T57 |
| T69 | <a id="t69"></a>[Align 001 documents with the delivered code](tasks/audit-2026-11-05.md#t69) | Documents only: plan; R4b, R12a, R14, R17, R18, R23b, R27, R31 wording; dashboard interim description | T68 |
| T70 | <a id="t70"></a>[Refuse adding a producer to a settled cycle](tasks/audit-2026-11-05.md#t70) | R4a; S51 (settled boundary) | T69 |
| T71 | <a id="t71"></a>[Inventory count inside the stock lock](tasks/audit-2026-11-05.md#t71) | R27, R28; S23 | T69 |
| T72 | <a id="t72"></a>[Remove the duplicate manager wallet and cycle pickups index](tasks/audit-2026-11-05.md#t72) | R31; household wallet and cycle pickups routes | T69 |
| T73 | <a id="t73"></a>[Delete dead cycle code and fix stale docblocks](tasks/audit-2026-11-05.md#t73) | R4b; code hygiene, no behaviour change | T69 |
| T74 | <a id="t74"></a>[Fill the audited test gaps](tasks/audit-2026-11-05.md#t74) | S27, S61, S69, S87 | T69 |
| T75 | <a id="t75"></a>[Manager send button for producer orders](tasks/audit-2026-11-05.md#t75) | R12a; S36 | T69 |
| T76 | <a id="t76"></a>[Stock movement history](tasks/audit-2026-11-05.md#t76) | R25b, R28a, R36c; S93 | T69 |
| T82 | <a id="t82"></a>[Show recorder names instead of account ids](tasks/recorder-names.md#t82) | R23a, R31 (recorder names) | T76 |
| T83 | <a id="t83"></a>[Implement approved light cooperative landing](tasks/landing.md#t83) | Plan: Public Welcome landing direction | — |
| T84 | <a id="t84"></a>[Aplicar la identitat de la landing al pilot d’Estoc de gestió](tasks/landing-style-pilot.md#t84) | Pla: llenguatge visual de la portada; regressió parcial 001 R25/R27/R28/R28a, S23/S71/S93; permisos 003 R4 | — (base integrada; sense autorització d’execució) |
| T85 | <a id="t85"></a>[Aplicar la identitat de la landing a les comandes del membre](tasks/landing-orders.md#t85) | Pla: llenguatge visual de la portada, fase 2; regressió parcial 001 R3b, R4b, R7–R10, R23a, R35; S2/S4/S32/S33/S37/S48/S49 | T84 (integrada). Estat: integrada (PR #413); decisió B aprovada (2026-11-13) |
| T86 | <a id="t86"></a>[Open a cycle with its weekly offer](ordering.md#cycles-and-visibility) in one confirmation. Verify stock exclusion, cycle-local inclusions, ordering and delivery. *(2026-12-14: "in one confirmation" is superseded in part by the step-by-step flow of T87–T93; T86 remains the delivered `OpenCycle` command and its validation, which those tasks reuse unchanged.)* | R3, R3b, R3c, R4, R4a, R4c, S94–S95 | T11, T15, T19 |
| T87 | <a id="t87"></a>[Record the products chosen for each participant](#t87) | R3c, R4a (record); S94, S95 (regression) | T86 |
| T88 | <a id="t88"></a>[Prepare the opening from the reference cycle](#t88) | R4a (reference, preselection, order); S94 (start state), S96 | T87 |
| T89 | <a id="t89"></a>[Open a cycle step by step](#t89) | R4a (steps, summary, state, confirmation), R4c; S94, S96 (screens), S98 | T88 |
| T90 | <a id="t90"></a>[Search a producer's products and select all or none](#t90) | R4a (search, select all/none); S97 | T89 |
| T91 | <a id="t91"></a>[Add a producer to an open cycle with its preselection](#t91) | R4a (later participants); S51 (regression), S96 (screen) | T87, T88, T89 |
| T92 | <a id="t92"></a>[Open a cycle on a phone](#t92) | R4a (phone-sized steps); S99 | T89, T90 |
| T93 | <a id="t93"></a>[Demo the reference cycle choices](#t93) | R4a (demo data); S96 | T87, T88 |
| T94 | <a id="t94"></a>[Use the add-producer dialog on a phone](#t94) | R4a (phone-sized steps, add-producer); S99 (add-producer) | T91, T92 |

## Step-by-step cycle opening — task details (accepted 2026-12-14)

Source: [R4a](ordering.md#cycles-and-visibility) and S94–S99 in `ordering.md`; design in the plan subsection
[2026-12-14 Step-by-step cycle opening](plan.md#2026-12-14-step-by-step-cycle-opening), accepted by merging
PR #546. Accepted by merging PR #547. Dependencies live in the registry above; each `Dependencies.` field
below gives the reason. Linear issues are in the mapping below.

**Overview.** T86 already delivers the `OpenCycle` command (stock exclusion, cycle-local exclusions and
inclusions, S95 validation) and a dialog with a global product picker. Missing, in order: the fact "chosen
for this producer at opening" (it cannot be derived today), the reference-cycle read model that preselects
from it, the stepped UI, search and select all/none, adding a later producer through the same step, the
phone layout and the demo data. The first observable result is T87's recorded choice read back through the
real repository; the first user-visible one is T89.

**Changes against the plan's cuts.** T87 is stated large (Tier L: its migration writes rows for existing
cycles) and keeps the table and the backfill in one migration, since a table merged without its backfill
would make old reference cycles read as "chose nothing". T89 is split: search and select all/none (S97) move
to T90, because they are an additive filter over the producer step and the confirm path does not need them.
The plan's T90 is split into T91 (add producer, an HTTP and form outcome) and T92 (phone layout and S99
measurement). The plan's T91 (demo) is now T93 and also depends on T88, because its test asserts
`PrepareCycleOpening`.

**Gates.** The stepper layout (date step, producer step, summary, sheet and sticky footer) needs explicit
visual approval before T89 is implemented; T90–T92 inherit it. Generate one small preview only for that
review (measurement mode otherwise). T89–T92 share `CycleCreateDialog.vue`, `CycleProductPicker.vue`,
`lang/ca.json`, `Index.vue` and the 005 T27 probe `rest-c2-landing-cycles.visual.json`, so the selector
serializes them; coordinate with 005 T27's owner (T27 is already on main).

### T87

- **Identity and outcome.** Record the products chosen for each participant. When a cycle opens, or a
  producer is added, the products selected for that participant are stored as `cycle_producer_offers`
  `(cycle_id, product_id)` through a `CycleOfferRepository` port. A participant with no rows and a
  `cycle_producers` row chose nothing. Cycles that already exist are backfilled. No screen changes. Parent: none.
- **Requirements and scenarios.** R3c and R4a (the record the preselection reads). S94: the chosen set is
  stored (start state is T88, screens T89). S95 is a regression: `OpenCycle` and its validation are
  unchanged. Remainder: preselection and badges T88, UI T89, add-producer HTTP and form T91, demo data T93.
- **Dependencies.** T86: the `OpenCycle` command and `AddParticipant` this task extends, with their
  exclusion and inclusion validation.
- **Files/surfaces reserved.** `database/migrations/2026_12_14_000001_create_cycle_producer_offers_table.php`,
  `src/Ordering/Domain/CycleOfferRepository.php`,
  `src/Ordering/Infrastructure/Persistence/EloquentCycleOfferRepository.php`,
  `tests/Support/InMemory/InMemoryCycleOfferRepository.php`,
  `tests/Support/Contracts/CycleOfferRepositoryContract.php`,
  `tests/Integration/Ordering/EloquentCycleOfferRepositoryTest.php`,
  `tests/Unit/Ordering/InMemoryCycleOfferRepositoryTest.php`, `src/Ordering/Application/OpenCycle.php`,
  `src/Ordering/Application/AddParticipant.php`, `app/Providers/AppServiceProvider.php`,
  `architecture/modules.php`, `docs/architecture/modules.md`, `tests/Application/Ordering/CycleOpeningTest.php`,
  `tests/Application/Ordering/ParticipationTest.php`, `src/Ordering/Domain/CycleProductSelection.php`,
  `tests/Support/Ordering/OrderingWorld.php`, `tests/Integration/Ordering/CycleOfferBackfillTest.php`.
- **Scope and path.** `OpenCycle` and `AddParticipant` call the port in the same transaction as
  `addParticipant`; `AddParticipant` gains optional `$includedProductIds` and `$excludedProductIds` with the
  same validation as `OpenCycle`, and without them records every active weekly product. The migration backfills,
  for each existing participant, the active weekly products not in `product_unavailabilities` plus its
  `cycle_product_inclusions` (accepted approximation in the plan: a later R3c mark reads as an opening
  exclusion). Out of scope: the `CycleParticipantController` request fields (T91), reading the record (T88).
- **Done when.**
  - Given the baker with two active weekly breads, when `OpenCycle` selects the baker excluding one bread, then the repository returns the other bread only (in-memory and Eloquent, one contract).
  - Given a participant opened with no products, then the record is empty and `cycle_producers` still holds the row.
  - Given an open cycle, when `AddParticipant` runs with and without choices, then the record is the validated choice or every active weekly product, and an invalid product (stock, unknown, other producer) fails with nothing saved (S95 stays green).
  - Given cycles created before the migration, with a product excluded and one included for one cycle, when the migration runs on a copy of that data, then each participant's record equals the active weekly products not excluded plus its inclusions, existing rows are unchanged and the migration is repeatable on rollback and re-run.
  - Given the module contract, then `cycle_producer_offers` is owned by Ordering and the full `tests/Architecture` suite passes.
- **First checkpoint.** The contract test for `CycleOfferRepository` writing and reading the baker's chosen set
  fails, then passes in both adapters; inspect the stored rows before wiring the use cases.
- **Size and rollout.** Large (Tier L: the migration writes rows for existing cycles). Estimate 350–550
  authored lines, medium confidence, one new table, two changed commands. Not split: a table without its backfill
  makes old reference cycles read as "chose nothing". Safe without a flag: nothing reads the record until T88.
- **Limits and allocation.** No read use case, props, HTTP field or UI. Backfill approximation as in the plan;
  no marker column. Demo data: T93.

### T88

- **Identity and outcome.** Prepare the opening from the reference cycle. A manager opening the cycles page
  receives a lazy `opening` prop with the reference cycle, suggested pickup date and weekday, and, per active
  producer, `preselected` and its weekly products with `selected` and `new`. Non-managers get 403. Parent: none.
- **Requirements and scenarios.** R4a (reference cycle, preselection rules, stopped producers, later reference
  date, chosen-but-no-longer-weekly products dropped, ordering by name then id, snapshot read once). S96 (all of
  it at Application level) and the start state of S94. Remainder: screens T89, add-producer reuse T91.
- **Dependencies.** T87: `CycleOfferRepository::chosenFor` is the only source of "chosen at opening".
- **Files/surfaces reserved.** `src/Ordering/Application/PrepareCycleOpening.php`,
  `src/Ordering/Application/PrepareParticipant.php`, `src/Ordering/Application/CycleOpeningData.php`,
  `src/Ordering/Application/ProductPreselection.php`, `src/Ordering/Domain/CycleRepository.php`,
  `src/Ordering/Infrastructure/Persistence/EloquentCycleRepository.php`,
  `tests/Support/InMemory/InMemoryCycleRepository.php`, `tests/Support/Contracts/CycleRepositoryContract.php`,
  `app/Http/Controllers/Manage/CycleController.php`, `resources/js/generated/generated.d.ts`,
  `tests/Application/Ordering/CycleOpeningPreselectionTest.php`, `tests/Feature/Ordering/CyclesPagesTest.php`,
  `architecture/modules.php`, `docs/architecture/modules.md`.
- **Scope and path.** `PrepareCycleOpening` (gate `manage`) returns `CycleOpeningData`; `PrepareParticipant(cycleId,
  producerId)` is the sibling for T91, both through one `ProductPreselection` class;
  `CycleRepository::latestNotCancelled()` and `excludeCycleId` select the reference. The controller loads
  `opening` lazily when the dialog opens. `CycleController@store` and `OpenCycle` are unchanged.
- **Done when.**
  - Given a reference cycle where the baker offered bread A while marked unavailable and the grower took part with no products, and since then the baker added bread B and deactivated bread A and the dairy never took part, then the baker and grower are `preselected`, the dairy is not, in the baker bread A is unselected and inactive, bread B is unselected and `new`, and every grower product is unselected and `new` (S96).
  - Given a stopped participant, a later-dated reference cycle, a cancelled latest cycle and a chosen product no longer weekly, then the stopped producer is preselected, the later reference is used, the cancelled cycle is skipped and the dropped product is absent.
  - Given no reference cycle, then nothing is preselected and every active weekly product is selected.
  - Given a manager, then `opening` has this shape once per page load and is absent on the list's other loads; given a non-manager, then 403.
  - Given `PrepareParticipant` for a cycle, then the cycle itself is never the reference.
- **First checkpoint.** The S96 Application test with in-memory ports fails, then passes; inspect the returned
  `CycleOpeningData` for the baker before the controller prop.
- **Size and rollout.** Medium. Estimate 300–450 authored lines, medium confidence; changes the repository
  interface and adds a page prop (generated types consumed by one page). Non-UI exception: it is a read model whose
  observable check is the Application assertion and the Inertia prop, with the screen in T89.
- **Limits and allocation.** No date-step or product UI, no HTTP field for add-producer choices. The `manage` gate
  and 403 are unchanged; no new permission.

### T89

- **Identity and outcome.** Open a cycle step by step. In the existing create dialog a manager sets the date
  and picks producers (preselected from T88), steps through each selected producer's products with next and
  previous (inactive and *new* identified, preselection applied), reviews a summary and confirms, which opens
  the cycle exactly as summarised through the unchanged command. Parent: none.
- **Requirements and scenarios.** R4a: steps, first step with date and producers (weekday suggestion or
  weekday as in R4c), producer step with its list and badges, summary including the empty cycle, return to any
  step, remove or restore, include inactive for this cycle, changes keep other producers' choices, removed
  then reselected producer reseeds, cancelling opens nothing, confirm payload. R4c (weekday). S94 and S96 on
  screen; S98; S95 as a regression. Remainder: search and select all/none T90, add-producer form T91, phone
  layout and S99 T92, demo T93.
- **Dependencies.** T88: the `opening` prop is the snapshot the stepper renders and reseeds from. T86 is
  already required through T87 and T88 (`OpenCycle` and `CycleController@store` are reused unchanged).
- **Files/surfaces reserved.** `resources/js/pages/Manage/Cycles/CycleCreateDialog.vue`,
  `resources/js/pages/Manage/Cycles/CycleCreateDialog.spec.ts`,
  `resources/js/pages/Manage/Cycles/CycleOpeningDateStep.vue`,
  `resources/js/pages/Manage/Cycles/CycleOpeningProducerStep.vue`,
  `resources/js/pages/Manage/Cycles/CycleOpeningSummary.vue`,
  `resources/js/composables/useCycleOpening.ts`, `resources/js/composables/useCycleOpening.spec.ts`,
  `resources/js/components/manager/CycleProductPicker.vue`, `resources/js/pages/Manage/Cycles/Index.vue`,
  `resources/js/pages/Manage/Cycles/Index.spec.ts`, `resources/js/fixtures/rest-c2-landing-cycles.visual.json`,
  `lang/ca.json`, `tests/Feature/Ordering/CyclesPagesTest.php`.
- **Scope and path.** A stepper inside `CycleCreateDialog` (Dialog on wide screens; the sheet below `sm` is
  T92), plain components `CycleOpeningDateStep`, `CycleOpeningProducerStep`, `CycleOpeningSummary`, one
  composable `useCycleOpening` (step, selected producers, choices per producer). `CycleProductPicker` becomes
  the presentational per-producer list. The client derives `excludedProductIds` and `includedProductIds` per
  producer and posts to the existing store route; the server revalidates. Step titles and labels go in
  `lang/ca.json` (Catalan only); the translation architecture test covers them.
- **Done when.**
  - Given the S94 setup with no earlier cycle, when the manager selects the baker, then the baker's step lists both breads selected and the cake unchecked and inactive, flour is absent, and after removing one bread, adding the cake and confirming, the posted payload excludes that bread and includes the cake (S94, S96 screens).
  - Given the baker and grower selected and the summary reached, when the manager goes back, changes the date and drops the grower, then the summary shows only the baker with its earlier choices; confirming posts exactly the summary and cancelling at any step posts nothing (S98).
  - Given a producer removed and selected again, then it starts from its preselection; given a producer with no weekly products, then it still has a step.
  - Given no producer selected, then the summary shows an empty cycle and confirming is allowed (R12a).
  - Given an invalid payload rejected by the server (S95), then the dialog shows the error and the cycle is not opened.
  - Given the 005 T27 probe, then `rest-c2-landing-cycles.visual.json` is rerun for the new steps in measurement mode with no failing measurement, and the existing `CycleCreateDialog.spec.ts` assertions that still apply stay green.
- **First checkpoint.** Visual approval of the stepper layout first (see Gates). Then one Vitest case, "baker
  step starts from the preselection, confirm posts the derived exclusions", fails and passes before the other steps.
- **Size and rollout.** Large (Tier L signals: a shared dialog and a generated type consumed by the page).
  Estimate 500–750 authored lines, low confidence. Not split further: date step, producer steps and summary
  share one state machine, and without the summary there is no confirmation path (R4a requires it). Search and
  select all/none are deferred to T90, which leaves the producer list scrollable but unfiltered until then.
- **Limits and allocation.** No search, select all, select none (T90), no sheet or sticky footer or 375 px
  matrix (T92), no add-producer reuse (T91). `OpenCycle`, its validation and `store` do not change.

### T90

- **Identity and outcome.** Search a producer's products and select all or none. On a producer's step the
  manager filters the list by name or id without losing any selection, and selects all active weekly products or none.
  Parent: none.
- **Requirements and scenarios.** R4a: search that only filters and keeps every selection; *select all* and
  *select none* ignore the search; inactive products stay unchecked. S97. Remainder: usability on a phone
  T92.
- **Dependencies.** T89: the producer step, its `choices` state and its list.
- **Files/surfaces reserved.** `resources/js/pages/Manage/Cycles/CycleOpeningProducerStep.vue`,
  `resources/js/composables/useCycleOpening.ts`, `resources/js/composables/useCycleOpening.spec.ts`,
  `resources/js/pages/Manage/Cycles/CycleCreateDialog.spec.ts`, `resources/js/components/manager/CycleProductPicker.vue`,
  `lang/ca.json`.
- **Scope and path.** Client-only search per step in `useCycleOpening`; two controls on
  `CycleOpeningProducerStep`; translations for the placeholder and the two buttons.
- **Done when.**
  - Given the baker with 30 active weekly products and an inactive cake, when the manager searches "sègol" and unchecks the one rye loaf, then clearing the search shows that loaf unchecked and the other 29 selected.
  - Given a search with results, when the manager chooses *select none* then *select all*, then all 30 active products are selected and the cake is unchecked, whatever the search was.
  - Given next then previous between two producers, then every choice is kept and the search never changes the posted payload.
- **First checkpoint.** The S97 Vitest case (search keeps selections, select none and all ignore it) fails and passes.
- **Size and rollout.** Small. Estimate 100–200 authored lines, high confidence.
- **Limits and allocation.** Layout at 375 px is T92. No server change.

### T91

- **Identity and outcome.** Add a producer to an open cycle with its preselection. From the cycles page the
  manager adds a producer that is not yet participating through the same producer step, preselected from the
  latest other cycle, and confirming records its choices. Parent: none.
- **Requirements and scenarios.** R4a (a later participant goes through the same producer step and preselection,
  with a reference cycle other than this one; the date and summary steps are omitted). S51 as a regression
  (participation per cycle; the settled boundary of T70 stays). S96 on screen for a later participant. Remainder:
  phone layout T92.
- **Dependencies.** T87: `AddParticipant` records the chosen set. T88: `PrepareParticipant` supplies the
  preselection with `excludeCycleId`. T89: `CycleOpeningProducerStep` is the component reused.
- **Files/surfaces reserved.** `app/Http/Controllers/Manage/CycleParticipantController.php`,
  `app/Http/Controllers/Manage/CycleController.php`, `resources/js/pages/Manage/Cycles/Index.vue`,
  `resources/js/pages/Manage/Cycles/Index.spec.ts`, `resources/js/pages/Manage/Cycles/CycleOpeningProducerStep.vue`,
  `resources/js/composables/useCycleOpening.ts`, `lang/ca.json`, `tests/Feature/Ordering/CyclesPagesTest.php`,
  `tests/Application/Ordering/ParticipationTest.php`, `routes/web.php`.
- **Scope and path.** Replace the one-click add button in the `<details>` of `Index.vue` with the producer step in
  a dialog for one producer; `CycleParticipantController@store` accepts and validates optional product ids and
  passes them to `AddParticipant`; a lazy `participant` prop for the dialog.
- **Done when.**
  - Given an open cycle and a producer that took part in the latest other cycle with one bread left out, when the manager starts adding it, then the step shows that bread unchecked, the other bread selected and any later product marked *new*.
  - Given the manager confirms, then the participant's record equals the checked products and the member can order them (S51); given an invalid product, then the request fails and nothing is saved.
  - Given a settled cycle, then adding is still refused (T70 boundary), and given a non-manager, then 403.
  - Given the cycle being added to is the only cycle, then no producer product is preselected.
- **First checkpoint.** The Feature test posting a participant with an exclusion and reading the recorded set fails,
  then passes through the real adapter.
- **Size and rollout.** Medium. Estimate 250–400 authored lines, medium confidence. Changes the participant
  route's request contract (additive optional fields). Whether to keep the `routes/web.php` reservation depends on
  whether a prop or route name is added; verify before starting.
- **Limits and allocation.** No new permission. Producer removal and `ParticipateAgain` do not change.

### T92

- **Identity and outcome.** Open a cycle on a phone. Below the `sm` breakpoint the stepper is a full-height
  bottom sheet whose steps, search, select all/none, next and previous and summary work with no horizontal scroll,
  and the producer's name and the navigation stay visible. Parent: none.
- **Requirements and scenarios.** R4a (each step usable on a phone-sized screen). S99. Remainder: none for
  R4a once T87–T94 are done.
- **Dependencies.** T89: the steps and summary to lay out. T90: search and select all/none, also covered by S99.
- **Files/surfaces reserved.** `resources/js/pages/Manage/Cycles/CycleCreateDialog.vue`,
  `resources/js/pages/Manage/Cycles/CycleCreateDialog.spec.ts`,
  `resources/js/pages/Manage/Cycles/CycleOpeningProducerStep.vue`,
  `resources/js/pages/Manage/Cycles/CycleOpeningSummary.vue`,
  `resources/js/pages/Manage/Cycles/CycleOpeningDateStep.vue`, `resources/css/app.css`,
  `resources/js/fixtures/rest-c2-landing-cycles.visual.json`, `lang/ca.json`.
- **Scope and path.** The `Sheet` primitive below `sm`, a sticky footer, 44 px controls, scrollable list inside the
  sheet, labels that wrap; extend `rest-c2-landing-cycles.visual.json` for the date step, a 30-product producer
  step and the summary; measurement mode first, no screenshots unless a measurement fails. Reuse 005 T27 rules in `app.css`.
- **Done when.**
  - Given 375 px wide, when the manager opens a cycle with several producers, then the date step, a 30-product producer step and the summary have no horizontal overflow (scrollWidth equals clientWidth), controls are at least 44 px, and the footer with next and previous is reachable (S99, measured).
  - Given a width of at least `sm`, then the dialog is unchanged from T89.
  - Given the T27 probe, then it passes with no failing measurement and, if a screenshot is needed, one at scale 0.3–0.5 as final confirmation.
- **First checkpoint.** The 375 px overflow measurement on the producer step fails, then passes.
- **Size and rollout.** Small. Estimate 100–250 authored lines, medium confidence. Visual approval from the
  Gates paragraph applies; no new approval round unless a measurement forces a layout change.
- **Limits and allocation.** No behaviour change to choices or payload. Add-producer on a phone is a use of the
  same step; its layout is covered here by the shared producer step, not a separate matrix.

### T93

- **Identity and outcome.** Demo the reference cycle choices. The demo's latest cycle records a varied choice so
  the next opening shows a preselected baker with one unchecked bread, a *new* product and an inactive cake.
  Parent: none.
- **Requirements and scenarios.** R4a (demo data); S96 as demonstrated data. Remainder: none.
- **Dependencies.** T87: the choices are recorded through `OpenCycle`. T88: `DemoSeederTest` asserts what
  `PrepareCycleOpening` returns.
- **Files/surfaces reserved.** `database/seeders/DemoSeeder.php`, `tests/Feature/Database/DemoSeederTest.php`.
- **Scope and path.** `DemoSeeder` keeps opening the three cycles through `OpenCycle` (no direct inserts); the
  latest cycle's baker leaves one bread out, includes the inactive cake, one grocer has no products, and one active
  product is added to the catalogue afterwards; the existing single unavailability stays.
- **Done when.**
  - Given the seeded demo, then the recorded choices for the latest cycle match the description above.
  - Given `PrepareCycleOpening` on the demo, then the baker is preselected with one unchecked bread, one *new* product and the cake inactive, and the grocer is preselected with no products.
  - Given the seeder is run twice or on a fresh database, then it completes without direct table inserts for the record.
- **First checkpoint.** The `DemoSeederTest` assertion on the baker's recorded set fails, then passes.
- **Size and rollout.** Small. Estimate 60–120 authored lines, high confidence.
- **Limits and allocation.** No production data. Existing demo assertions stay.

### T94

- **Identity and outcome.** Use the add-producer dialog on a phone. Below `sm`, tabbing forward or backward never
  leaves the focused control under the dialog's footer or heading, and the producer's name and the navigation stay
  visible, as T92 does for the opening dialog. Parent: none.
- **Requirements and scenarios.** R4a (each step usable on a phone-sized screen) for the add-producer dialog; S99
  applied to it. Remainder: none for R4a once T87–T94 are done.
- **Dependencies.** T91: the dialog. T92: the phone rules and focus checks to reuse.
- **Files/surfaces reserved.** `resources/js/pages/Manage/Cycles/CycleAddProducerDialog.vue`,
  `resources/js/pages/Manage/Cycles/CycleAddProducerDialog.spec.ts`, `resources/css/app.css`,
  `resources/js/fixtures/rest-c2-landing-cycles.visual.json`, `resources/js/fixtures/rest-c2-landing-visual.ts`.
- **Scope and path.** Reuse T92's rules below `sm`: scroll padding sized to the wrapped footer, plus a sticky
  producer heading if the list scrolls past it. Extend the `add-dialog` visual state with T92's focus sweep at
  375 px, 100% and 200% text, light and dark. Measurement mode only.
- **Done when.**
  - Given 375 px wide at 100% and 200% text, light and dark, when the manager tabs forward and backward through a long product list in the add-producer dialog, then no focused control is under the footer or the heading (measured; fails on the current base).
  - Given 375 px wide, then the dialog has no horizontal overflow, controls are at least 44 px and the footer is reachable.
  - Given a width of at least `sm`, then the dialog is unchanged from T91.
- **First checkpoint.** The focus sweep on `add-dialog` at 375 px with 200% text fails, then passes.
- **Size and rollout.** Small. Estimate 40–120 authored lines, medium confidence. No new visual approval unless a
  measurement forces a layout change.
- **Limits and allocation.** No change to choices or the request payload. `CycleOpeningProducerStep` and
  `NativeDialog` stay unchanged. Found in T92's final review (PR #564).

### Coverage check — R4a and S94–S99

| Source | Owner |
| --- | --- |
| R4a steps usable on a phone | T89 (flow), T92 (phone, create, S99), T94 (phone, add-producer) |
| R4a first step: date, weekday suggestion or request (R4c), producer selection | T88 (suggested date, weekday), T89 |
| R4a reference producers preselected, stopped included, still active; none without reference; later-dated reference; snapshot read once | T88 (rules, snapshot), T89 (screen) |
| R4a one step per selected producer, even with none; next, previous; name then id | T88 (order), T89 |
| R4a search only filters; select all/none ignore it | T90 |
| R4a inactive identified and unchecked; chosen set selected, others *new*; otherwise all selected; dropped products | T87 (record), T88 (rules), T89 (badges) |
| R4a summary, empty cycle, return to steps, remove/restore, inactive inclusion, keeps choices, reseed, stock never offered, producer with no products | T88 (stock excluded), T89 |
| R4a confirmation, cancel, validation, exceptions local, live catalogue | T86 (unchanged), T87 (S95 regression), T89 (payload) |
| R4a later participants through the same step | T87 (record), T88 (`PrepareParticipant`), T91 |
| S94 | T87 (record), T88 (start state), T89 (screens) |
| S95 | T86 and T87, T89 (regression) |
| S96 | T88 (Application), T89 and T91 (screens), T93 (demo) |
| S97 | T90 |
| S98 | T89 |
| S99 | T92 (create), T94 (add-producer) |
| S51 | T91 (regression) |

## Linear mapping — 2026-12-14 step-by-step cycle opening

All seven are children of the non-executable parent
[DRA-361](https://linear.app/draude/issue/DRA-361) (no Tnn, no ready label). Blockers are native Linear
relations; `ready-for-agent` waits for the stepper's visual approval on T89–T92.

| Task | Linear issue | After | `ready-for-agent` |
| --- | --- | --- | --- |
| [T87](#t87) | [DRA-362](https://linear.app/draude/issue/DRA-362) | T86 (delivered) | yes |
| [T88](#t88) | [DRA-363](https://linear.app/draude/issue/DRA-363) | T87 | yes |
| [T89](#t89) | [DRA-364](https://linear.app/draude/issue/DRA-364) | T88 | no: visual approval |
| [T90](#t90) | [DRA-365](https://linear.app/draude/issue/DRA-365) | T89 | no: visual approval |
| [T91](#t91) | [DRA-366](https://linear.app/draude/issue/DRA-366) | T87, T88, T89 | no: visual approval |
| [T92](#t92) | [DRA-367](https://linear.app/draude/issue/DRA-367) | T89, T90 | no: visual approval |
| [T93](#t93) | [DRA-368](https://linear.app/draude/issue/DRA-368) | T87, T88 | yes |
| [T94](#t94) | [DRA-369](https://linear.app/draude/issue/DRA-369) | T91, T92 | yes |

## Linear mapping — 2026-11-05 audit tasks

All eight are children of the non-executable parent
[DRA-239](https://linear.app/draude/issue/DRA-239) (no Tnn, no ready label), like DRA-206 for T52–T63.

| Task | Linear issue | After |
| --- | --- | --- |
| [T69](#t69) | [DRA-231](https://linear.app/draude/issue/DRA-231) | T68 |
| [T70](#t70) | [DRA-232](https://linear.app/draude/issue/DRA-232) | T69 |
| [T71](#t71) | [DRA-233](https://linear.app/draude/issue/DRA-233) | T69 |
| [T72](#t72) | [DRA-234](https://linear.app/draude/issue/DRA-234) | T69 |
| [T73](#t73) | [DRA-235](https://linear.app/draude/issue/DRA-235) | T69 |
| [T74](#t74) | [DRA-236](https://linear.app/draude/issue/DRA-236) | T69 |
| [T75](#t75) | [DRA-237](https://linear.app/draude/issue/DRA-237) | T69 |
| [T76](#t76) | [DRA-238](https://linear.app/draude/issue/DRA-238) | T69 |

## Linear publication and current gates

The section below is the **2026-10-28 publication snapshot**, retained for provenance. It is not
the proposed graph above or a current status claim. See the 2026-10-31 readback and proposed exact
relation changes in [reslicing review](tasks/reslicing-review.md). No tracker changes have been made.


Published with the user’s explicit authorization on 2026-10-28 to workspace `draude`, team `DRA`,
project [Coop](https://linear.app/draude/project/coop-f80f57e1496d). Connector readback verified the
project/team identities, the existing `ready-for-agent` label and all 72 project issues, including
archived issues. T36 / DRA-205 is now Done; T33 / DRA-183 remains Todo. This is tracker status,
not a claim that the amendment is implemented or semantically covered.

Grouping parent: [Products, Sales baskets and Finance / DRA-206](https://linear.app/draude/issue/DRA-206/products-sales-baskets-and-finance).
It is Backlog, has no executable Tnn ID or ready label, and has only T52–T63 as children. All 12
children are Backlog, labelled `ready-for-agent`, and have no assignee or delegate. The parent
does not block any child. Existing issues keep their original parents.

| Task | Linear issue | Native blocked by | Native related to |
| --- | --- | --- | --- |
| [T52](#t52) | [DRA-207](https://linear.app/draude/issue/DRA-207/t52-unified-producer-catalogue-tracer) | DRA-162, DRA-157, DRA-164, DRA-175 | — |
| [T53](#t53) | [DRA-208](https://linear.app/draude/issue/DRA-208/t53-retained-history-and-protected-catalogue-edits) | DRA-170, DRA-178, DRA-167, DRA-207 | — |
| [T54](#t54) | [DRA-209](https://linear.app/draude/issue/DRA-209/t54-read-only-stock-discovery) | DRA-207 | — |
| [T55](#t55) | [DRA-210](https://linear.app/draude/issue/DRA-210/t55-independent-stock-purchase-tracer) | DRA-208, DRA-161, DRA-162 | — |
| [T56](#t56) | [DRA-211](https://linear.app/draude/issue/DRA-211/t56-finance-role-and-global-manual-receipts) | DRA-159, DRA-194, DRA-210 | — |
| [T57](#t57) | [DRA-212](https://linear.app/draude/issue/DRA-212/t57-basket-contents-returns-and-member-view) | DRA-211 | — |
| [T58](#t58) | [DRA-213](https://linear.app/draude/issue/DRA-213/t58-append-only-basket-corrections) | DRA-212 | — |
| [T59](#t59) | [DRA-214](https://linear.app/draude/issue/DRA-214/t59-weekly-basket-cutover-and-redistribution) | DRA-180, DRA-176, DRA-213 | — |
| [T60](#t60) | [DRA-215](https://linear.app/draude/issue/DRA-215/t60-household-container-balance) | DRA-214, DRA-181 | — |
| [T61](#t61) | [DRA-216](https://linear.app/draude/issue/DRA-216/t61-collect-an-own-household-validated-basket) | DRA-215 | DRA-202, DRA-203 (context only) |
| [T62](#t62) | [DRA-217](https://linear.app/draude/issue/DRA-217/t62-household-obligations-across-lifecycle-changes) | DRA-214, DRA-182 | — |
| [T63](#t63) | [DRA-218](https://linear.app/draude/issue/DRA-218/t63-remove-superseded-pickup-ownership-and-schema) | DRA-209, DRA-216, DRA-217 | — |

The 28 native child prerequisite edges match the canonical `After` column. T61’s two related
links to feature-002 dashboard data tasks DRA-202/DRA-203 supply context; they are not blockers
and this publication implements no feature-002 work.

[T33 / DRA-183](https://linear.app/draude/issue/DRA-183/t33-traceability-check-and-close-feature-001) now describes the semantic audit of all 65 requirements
and S1–S92 (S90 retired). Its 11 existing native blockers remain: T38/DRA-194, T37/DRA-195, T36/DRA-205,
T42/DRA-193, T35/DRA-187, T32/DRA-182, T19/DRA-174, T31/DRA-181, T14/DRA-168,
T17/DRA-170 and T34/DRA-158. Added blockers: T02/DRA-151, T44/DRA-198, T46/DRA-200
and T63/DRA-218, giving 15 native blockers. Identity, title, project, Todo status, milestone,
assignment/delegation, labels and all other existing fields/relations were preserved.

**Visual-scope reconciliation:** with explicit follow-up authorization, T47–T51 were published
as standalone Coop tasks, all Backlog, `ready-for-agent`, unassigned and without a delegate.
They are outside DRA-206, whose only children remain T52–T63. Native prerequisites follow the
canonical registry; T48/T51 have contextual links to the already integrated T44/T46 layout work.

| Task | Linear issue | Native blocked by | Native related to |
| --- | --- | --- | --- |
| [T47](#t47) | [DRA-219](https://linear.app/draude/issue/DRA-219/t47-reference-style-manager-pilot) | DRA-199 | — |
| [T48](#t48) | [DRA-220](https://linear.app/draude/issue/DRA-220/t48-reference-style-member-and-producer-rollout) | DRA-219 | DRA-198 |
| [T49](#t49) | [DRA-221](https://linear.app/draude/issue/DRA-221/t49-reference-style-manager-directories) | DRA-219 | — |
| [T50](#t50) | [DRA-222](https://linear.app/draude/issue/DRA-222/t50-reference-style-manager-details-and-overlays) | DRA-221 | — |
| [T51](#t51) | [DRA-223](https://linear.app/draude/issue/DRA-223/t51-reference-style-settings-and-authentication) | DRA-219 | DRA-200 |

T33 now also has native blockers T48/DRA-220, T50/DRA-222 and T51/DRA-223, giving all 18
canonical closure prerequisites. Its description no longer lists unresolved tracker mappings.
All prior fields, Todo status and relations were preserved. No closure relation remains pending.

Final readback confirmed one parent and exactly 12 mapped children, the requested project/status/
label/parent fields, both contextual links, no duplicate task issues, no dependency/parent cycles
or self-blocking, and preservation of existing parents and relations. No remote operation failed
or remains of unknown outcome. No task or feature was marked Done by this publication.

**Source publication:** the user authorized publishing this documentation branch and opening a PR.
Repository source links target `docs/product-producer-stock`; review that branch/PR until it is merged.
They do not imply that `main` already contains the amendment. No merge or application implementation
is authorized here. The historical baseline remains byte-identical. The dashboard compatibility
alignment is recorded in [feature 002](../002-actionable-dashboard/tasks.md).


## Reference-style delivery reconciliation — 2026-10-29

The [verified integration/evidence record](../../docs/visual-checks/2026-10-29-t47-t51-reconciliation.md)
reconciles T47–T51 against `origin/main` at `1a9a41a`. PRs #239/#240 already deliver the pilot
and combined rollout. T44/#243 and T46/#242 are integrated; their approvals and layout work
remain valid. PR #248 is merged, and #249 is now also merged with main CI passing. Earlier
publication notes above describe their publication-time state.

| Task | Implementation and integration | Reconciled tracker state | Remaining closure gate |
| --- | --- | --- | --- |
| T47 / DRA-219 | Pilot #239; breadcrumb regression #240; continuation approved | Done | None for the accepted pilot delivery |
| T48 / DRA-220 | Combined #240; T44/#243 and T36/#245 retained | Backlog; integrated implementation | Final producer-role shell/state coverage; preserve valid member/dashboard/wallet evidence |
| T49 / DRA-221 | Combined #240 on T45/#230; T36/#245 retained | Backlog; integrated implementation | Explicit manager-role coverage for eight directory/form routes and owning states |
| T50 / DRA-222 | Combined #240; T36/#245 owning overlays retained | Backlog; integrated implementation | Explicit manager-role coverage for seven workflow routes and affected overlays |
| T51 / DRA-223 | Combined #240; T46/#242 and T36/#245 retained | Backlog; integrated implementation | Authenticated Welcome state; explicit retained settings-role evidence in final handoff |

The 19/164/85/192/514-case retained reports passed historical artifact-integrity and declared
coverage checks. They are not relabelled as current-HEAD browser verification. T36's manager
and producer views omit the role query and default to member navigation; Welcome is guest-only.
See the linked record for exact routes, candidates/bases, tests, approvals and bounded follow-up.
These evidence gaps do not authorize repeating the redesign.

## Linear mapping — T83 landing

T83 is a standalone Coop task for the approved static public landing. It does not change the weekly
ordering requirements or scenarios and has no prerequisite task.

| Task | Linear issue | After |
| --- | --- | --- |
| [T83](#t83) | [DRA-264](https://linear.app/draude/issue/DRA-264/t83-implement-approved-light-cooperative-landing) | — |

Descriptions record the reconciliation; only T47 changes status. Fields and native relations
outside that authorized tracking update remain intact. T33 stays Todo with all 18 blockers;
T48/T50/T51 remain closure gates. The historical baseline remains byte-identical. No T52 work,
feature closure, deployment or PR merge is performed by this reconciliation.

## Linear mapping — landing rollout

T84 and T85 are standalone Coop tasks of the landing style rollout; neither has a parent. They do not
change the weekly ordering requirements or scenarios. T85 follows the integrated T84 (PR #408), which is
context, not a native blocking relation.

| Task | Linear issue | After |
| --- | --- | --- |
| [T84](#t84) | [DRA-265](https://linear.app/draude/issue/DRA-265/t84-aplicar-la-identitat-de-la-landing-al-pilot-destoc-de-gestio) | — |
| [T85](#t85) | [DRA-269](https://linear.app/draude/issue/DRA-269/t85-aplicar-la-identitat-de-la-landing-a-les-comandes-del-membre) | T84 (integrated) |
