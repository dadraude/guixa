# Measurement-based UI implementation and review

Load for a task that changes rendered UI or its evidence. The implementer owns fixtures and checks;
the coordinator admits scope and coverage; the independent reviewer checks acceptance and semantics.
Use compact text/JSON reports by default. Routine implementation and review generate and open no
screenshots. Measurements establish only the selected properties, not aesthetic quality.

## Reuse components before building screens

Inspect existing components, layouts, tokens and nearby screens using repository discovery rules.
Record a `component_plan`: affected patterns, exact existing source paths, reuse or extension, and
the concrete gap justifying a new shared component. Carry it through corrections and resumptions.
Extend compatible props/slots/variants before adding parallel styling or another implementation.
Inspect consumers of a shared change; new edit surfaces still require admission. The coordinator
compares the plan with the diff before review; unexplained duplication returns to implementation.

## Declare coverage before implementation

Derive a route/role/state inventory from acceptance. Name each distinct layout, form, table and
overlay pattern and its owning page. Declare applicable populated, empty, error, disabled,
long-content and domain states, explaining omissions. Make fixture roles explicit; a member shell
does not prove manager or producer coverage. Use deterministic data and record mocked requests.
Browser measurements do not establish authorization or persistence.

Use the [manifest example](../examples/visual.json) and the project profile's minimum dimensions.
Select explicit state `cases` by risk; omitted `cases` retains the legacy Cartesian expansion.
Run `node skills/agent-workflow/scripts/visual/run.mjs plan path/to/visual.json` before broad
implementation. The coordinator checks case count, rationale, component reuse and acceptance coverage.
Prove the first end-to-end route and fixture state before widening equivalent patterns. Do not remove
failing cases or omit baseline page/role coverage to reduce execution time.
For a new essential interaction, prove one focused path through the actual component before expanding
the matrix: open its portal, use its real keyboard model, expose a long real option, select it, and
inspect the submitted source, id and action. Inventory portal surfaces from the components in use.
Closed initial markup or geometry alone does not prove that interaction. Apply this checkpoint only
to interaction work that has this risk.

During implementation probe changed patterns at their riskiest combinations first: narrow enlarged
text for forms/tables, both themes for colors, and opened overlays for portals. Fix the pattern before
rolling it out. Use DOM structure, computed styles, bounds and keyboard interactions before any image.

## Fixture and assertion contract

The runner needs Node 22+, installed Chrome/Chromium (`CHROME_BIN`), and a separately started task-owned
fixture server. Use the project profile for its exact server command and environment; record any build
prerequisite. Serve the actual task source and committed assets. The fixture must apply the requested
appearance, text enlargement and motion preference.

- `baseUrl` plus view `path`/`query` selects the route/role. State `query` selects deterministic states.
- `root` and `panels` must match visible content. State `ready` and `settled` select the real prepared
  state, including opened portal surfaces. Do not mistake an in-flight menu animation for readiness.
- `fonts` declares real font faces. `systemFonts: true` is only for intentional platform-font cases.
- `content` selects important text/controls for bounds and clipping checks; the default includes
  headings, labels, controls, links and cells. Narrow truncation exceptions need acceptance evidence.
- `focus` lists controls to reach with real Tab presses, including below the viewport. An empty list
  needs `noFocusReason`. Verify arrow-key menus with their actual interaction model in a focused probe.
- State `checks` can override view selectors/assertions for its owning state.
- Optional `tabOrder` walks the whole page with real Tab presses: `regions` lists selectors in reading order, and every
  visible tabbable control must be reached, show a focus indicator, sit in a region and keep row-then-column reading
  order inside it; the regions themselves must be laid out in the declared order. Order is judged with the page and
  every scroll container back at its start. `focusContrast` and `minTarget` apply to every stop. `regions` is required;
  unknown keys, empty selectors and minimums below 1 fail the case.
- Optional `keys` operates a page or overlay with real keys, after the assertions: each step is `tabTo` (a selector to
  reach by Tab) or `press` (`Tab`, `ShiftTab`, `Enter`, `Escape`, `Space`, `ArrowDown`, `ArrowUp`), with optional
  `assertions` and a `layout` (`root` and `panels`, optional `content`) measured after it. Use it to open an overlay,
  follow its order and require focus back on its opener. An empty list, an unknown key or a malformed value fails the
  case.
- Optional `assertions` is an array of rules, each with a CSS `selector` and one or more expectations:
  `count` (including zero), `text` (exact trimmed text), `attributes` (exact values; null means absent),
  `styles` (CSS property/value pairs), `fontSizeRem`, `gapRem` (both axes; distinct gaps use `rowGapRem`/`columnGapRem`), `minWidth`/`minHeight` (CSS pixels), or
  `contrast` (minimum ratio). All matching nodes must satisfy the expectations. Rem expectations
  scale with enlarged text. Use selectors covering every instance of a repeated acceptance pattern.
  `borderContrast` (minimum ratio, 3 for WCAG 1.4.11) measures each border side of a field, or the sides listed in
  `borderSides` for a divider, against the colour behind the element (painted by its parent and ancestors); a listed
  side without a visible border fails.
  `focusContrast` (minimum ratio) requires the matched element to hold focus; see
  [focus indicator contrast](#focus-indicator-contrast).
  `fillContrast` (minimum ratio) compares the matched element's own background fill, such as a divider drawn as a thin
  element or a highlighted option, with the colour behind the element (painted by its parent and ancestors). It needs
  no focus and measures no outline or shadow; a transparent fill fails.
  `filter` narrows the matched nodes to the `visible` ones, or to the `text` ones (visible, enabled elements that render
  their own text), so one rule covers every width.

For example:

```json
{
    "assertions": [
        { "selector": "h2", "fontSizeRem": 0.875 },
        { "selector": ".actions", "gapRem": 0.5 },
        {
            "selector": "button",
            "minWidth": 44,
            "minHeight": 44,
            "contrast": 4.5
        },
        { "selector": "#confirm", "attributes": { "aria-expanded": "true" } }
    ]
}
```

`contrast` handles solid RGB/RGBA foregrounds and ancestor backgrounds, including alpha composition. Any other colour
format, images, gradients, opacity, filters, blending, an unknown background or a hidden element are explicitly
unverified.

`borderContrast`, `fillContrast` and `focusContrast` read RGB/RGBA, `color(srgb …)` and `oklab()` colours; any other
colour format is unverified for all three. `borderContrast` and `fillContrast` compare with the backgrounds of the
element's ancestors, not with what hit testing finds on screen; they leave unverified a hidden element, an unknown colour
behind it, and a background image, opacity, filter or blending on it or an ancestor. `borderContrast` also leaves
unverified a border image and a listed side whose style is not solid, none or hidden.

Unsupported assertions/properties also remain unverified and block the gate. Resolve them with a
focused check or the justified preview path; do not remove the requirement or claim a full
accessibility audit. Cover relevant DOM state and interaction semantics alongside geometry.

### Focus indicator contrast

The indicators are the element's solid outline and its zero-offset, zero-blur shadow rings with a positive spread.
The strongest one counts, graded at its weakest sample point: the middle of the ring on each of the four sides. A ring
that reaches past the viewport is measured with the page scrolled to centre the control, and the scroll is restored. A
background or border colour change alone is not measured.

A point is left out only when the ring is proven not to be painted there:

- it lies before the origin of a left-to-right, top-to-bottom page, where nothing can be scrolled into view;
- an ancestor in the control's containing block chain, other than a `display: contents` or inline box (where `overflow`
  does not apply), clips it away with `overflow` and no clip margin;
- an opaque ring of the control painted over it covers it;
- an opaque background, of an element and ancestors without opacity, filter, blending, clip-path or mask, covers it, and
  the CSS stacking order puts that element above that kind of indicator.

A ring with no point left does not count; with no ring left the rule fails. Every other point is graded against the
backgrounds proven to lie beneath it. A box shadow of another element that reaches the point, and a translucent blurred
or offset shadow of the control over the ring, only lower the result: the ratio is the worst of the untinted one, the
tint beneath the ring and the tint over both, with mixed tint colours bounded by black and white. A shadow is therefore
graded as if it could lie over the ring, even where it lies beneath.

For the control's own outline and box shadows painted beneath a ring, **the outer side decides**. Such a layer counts
only when it shows just past the ring's outer edge, the edge away from the control's centre (for an inward outline,
the one towards the border edge): it starts less than half a pixel beyond that edge, or nearer the centre, and ends
more than half a pixel beyond it. A blurred or offset shadow reaches as far as its offset, blur and spread together. A
passing reading then has to stay passing with every such layer at full strength over the graded colour, bounded like
any other tint; otherwise the point is unverified, and a passing one under an opaque layer always is. The reported
ratio leaves these layers out. A layer that ends at the outer edge or nearer the centre is not counted: **the contrast
between a ring and what lies on its inner side, such as the control's own halo, is not graded**. Such a layer is also
ignored under a translucent ring, although it changes the colour the ring paints there: the rule can then pass a ring
whose contrast on the outer side is below the minimum. The control's border is never one of these layers: an inset
ring or inward outline is graded without a border just past its outer edge, and can pass beside one it does not
contrast with.

The rule is unverified, never passed, when any ring has a point it cannot prove, for example:

- a non-solid or browser-default (`auto`) outline, or an unreadable colour or shadow;
- the control or an ancestor with opacity, a filter, blending, a clip-path, mask, `clip`, paint containment,
  `content-visibility`, rotation, scale, a transform other than a translation, a negative `z-index`, or in the top layer;
- a point still outside the viewport after that scroll, or with no opaque background beneath it; clipping by an ancestor outside the
  containing block chain, or with a clip margin;
- inert content, a painting `::before`/`::after`, an image, drawing or replaced element, a border, a background image, a
  background clipped to text, or a table row or column background that hit testing leaves out;
- a translucent cover, or a cover painted through opacity, a filter, blending, a clip-path or a mask;
- a glyph that may paint at the point, above the first opaque background found there: a character box across, the
  glyph's own height down; the whole line box under decorated, case-changed or rescaled text;
- an unproven stacking order: two boxes in the flow of one layer, positioned content under an outline, content under an
  outset shadow, content with a negative `z-index` under an inset shadow, `order`, `will-change`, containment, a
  backdrop filter, a 3D transform context, the top layer, or a size container where trapping or not trapping `z-index`
  would change the answer;
- a solid outline or ring of the control covering another ring only partly or translucently, or an opaque blurred or
  offset shadow of the control over it;
- a layer of the control beneath a ring that shows past its outer edge and could take a passing ring below the minimum;
- an element that still computes `pointer-events: none` under the runner's override (a layered or inline `!important`)
  with a box at the point, or any `::before`/`::after` with content that still does;
- another element's outline at the point; or, anywhere on the page, a filter, text shadow or border image, or a
  `::before`/`::after` with a box shadow, outline or one of those, since what they paint outside a box is not located;
- a tint that, beneath the ring, could stop the ring being lighter (or darker) than its backdrop as it is without the
  tint, or one over both that could reverse them (one that only brings them together lowers the ratio, down to 1);
- no ring passes while an offset or blurred shadow might be the visible indicator.

Limits: four points per ring. A ring is graded against the backgrounds under it at those points, with the shadows
above, and against the control's own shadows past its outer edge. Not graded: the control's border, also just past the
outer edge of an inset ring or inward outline; a shadow of the control beneath a translucent ring that stops at or
inside the ring's outer edge; other colours beside a ring, on either side. Not detected: other paint outside a box,
such as column rules, list markers, reflections and selection highlights; what a box that ignores the pointer paints
outside its own boxes, such as overflowing text; the content of shadow trees; scrollbars and rounded corners. Glyphs
are bounded by their character box across and their own height down, not by their shape. The stacking order is the
part of CSS modelled here, checked against Chrome pixels.

## Pre-review gate

Commit code, fixture and manifest; keep generated evidence in an untracked task artifact directory.
Run from the task worktree:

```sh
CHROME_BIN="/path/to/chrome" node skills/agent-workflow/scripts/visual/run.mjs preflight path/to/visual.json .atl/task-name/visual FIXED_BASE_SHA
CHROME_BIN="/path/to/chrome" node skills/agent-workflow/scripts/visual/run.mjs run path/to/visual.json .atl/task-name/visual FIXED_BASE_SHA
node skills/agent-workflow/scripts/visual/run.mjs verify path/to/visual.json .atl/task-name/visual FIXED_BASE_SHA
```

A preflight checks Node, the installed browser, the tracked manifest, fixed base, safe ignored output,
and readiness of the first expanded fixture case (route, ready selector, fonts and settled elements).
It writes no report or screenshots and does not start the server. Its result is readiness only; the
full run still checks every case. Confirm separately that the server uses the intended task source,
role authorization and deterministic data. Neither readiness nor visual measurement establishes
source identity, authorization or persistence acceptance.

A default run writes a version-2 `report.json` and integrity sidecar, with measurements, assertion
observations, focus results, failures and execution identities. No PNG/gallery is created. The verifier
rejects missing/duplicate/failed cases, unverified assertions, incomplete focus/matrix evidence,
dirty tracked files, altered reports and incompatible identities. A failed new run invalidates prior
success. Keep the report and successful verifier output for the reviewer.

Require source-backed acceptance coverage, component reuse, the successful report, focused behavior
checks and complete correction sweeps before launching independent review. A green report does not
prove that the manifest covers every requirement. Missing evidence returns to implementation without
consuming a review round.

## Report what shared CSS changes

`report-changes.mjs` lists each computed style and box that the task's CSS changes, so nobody writes before/after
probes by hand. It reuses the visual manifest for routes, states, appearances, text sizes and widths.

It needs two fixture servers: the manifest's `baseUrl` serves the committed HEAD, and `--base-url` serves a separate
checkout of the fixed base commit (for example a local clone inside the ignored artifact directory). Commit first,
then run from the task worktree:

```sh
CHROME_BIN="/path/to/chrome" node skills/agent-workflow/scripts/visual/report-changes.mjs path/to/visual.json .atl/task-name/changes FIXED_BASE_SHA \
    --base-url http://127.0.0.1:PORT --history path/to/feature/history --task ISSUE-ID
```

- Properties come from the changed declarations, with shorthands expanded. A changed custom property is followed to
  the served rules that read it; a changed `@apply` compares every property.
- Elements are everything under the nearest flex, grid or container ancestor of each element a changed rule matches.
  Their boxes are compared even when no property of theirs changed.
- `:hover`, `:focus`, `:focus-visible`, `:focus-within` and `:active` rules are read with the state forced on the whole page.
- Each affected width threshold is measured on both sides. Viewports where a container query flips are searched
  between 320 and 1920 px.
- It compares the base with HEAD, and the previously measured HEAD with HEAD. Keep the output directory between
  commits: it holds that earlier measurement.

The output directory gets `measured-changes.md`, a `measured-changes` fenced block with one line per change:
`base or previous | element | property | before -> after | cases`. The command exits nonzero and prints each line that
the task's latest Change entry does not carry exactly. Paste the block into a new entry; describe it in prose outside
the block. `unmeasured | …` lines name what the run could not read, such as a rule that matches no element of the
manifest: extend the manifest, or keep the line and say why in the entry.

Not detected: a reordering of rules that changes no declaration, changes from markup or utility classes alone, and
state combinations on separate elements.

## Reuse unchanged rendering evidence

Without a reviewed input declaration, evidence remains bound to its original HEAD/base. For safe reuse,
add `renderInputs` with a nonempty `review` reference identifying the coverage review, and arrays named
`fixtures`, `source`, `styles`, `assets`, `configuration`, `dependencies` and `data`. Each array lists
repository-relative tracked files or directories, without globs. Empty categories require a reason in
`notApplicable` under that category name. Include full transitive imports, shared layouts, fixture data,
fonts/assets, build configuration, lockfiles and backend providers actually used by the fixture.

The coordinator reviews completeness against the served pathway; a declaration alone is not proof.
Reuse requires deterministic fixture data and environment. Live database/network responses without
hashed deterministic snapshots, or symlinks to external content, cannot establish reuse.
Unknown coverage means no reuse: omit the declaration and rerun. Inputs with untracked files or
unresolved paths cannot establish reuse. Generated/ignored assets need a reproducible build tied to
declared source and recorded prerequisites; otherwise rerun.

The runner fingerprints declared tracked inputs, including newly added files within directories.
`verify` may reuse successful version-2 evidence across HEAD/base changes only while those inputs,
the manifest and the harness are unchanged. It leaves the execution report intact and writes
`verification.json` with original and current identities, input/report hashes and verification time.
Report reused evidence as reused, never as a fresh execution. Changed inputs require a new run.
Legacy capture reports retain their original strict identity and screenshot checks. This exception
does not waive focused application checks, acceptance reconciliation or current-candidate CI.

## Optional previews

Generate a small preview only for a new design direction, an unexplained failure, or the user's
request. Append `--capture=<case-id>` for selected cases (repeat as needed); `--capture` captures all
declared cases only when that breadth is justified. Measurement coverage still runs for every case.
Only requested cases produce PNGs; a gallery is optional output of capture mode. Do not automatically
open it. Inspect the affected region once when appearance needs judgment. Explicit design approval
gates remain in force; unchanged captures need no repeated inspection.

## Correct a defect pattern

Reproduce each measurable finding with a failing probe, name its mechanism and inventory comparable
instances inside admitted scope. Correct or verify every instance before the next review. Return
`pattern`, `instances_checked`, `fix_or_evidence_per_instance` and `remaining_gaps` with regression
results. Do not fix only the reviewer's selector. New surfaces require admission; out-of-scope
instances are recorded with evidence. Keep focused probes during corrections and regenerate or
verify reusable final evidence before review.

## Review handoff

Supply component decisions, route/role/state inventory, selected cases/rationale, current successful
verification, focused assertions/interactions, prior finding ledger and completed instance sweep.
The reviewer reads compact reports and source/tests, checking all affected requirements and the full
diff on the first round. Report all findings together and identify uninspected areas. Follow-up reviews
focus on corrections and affected patterns while retaining coverage of the candidate. Repeated new
instances of the same defect mean an incomplete sweep, not an invitation for another blind full run.
