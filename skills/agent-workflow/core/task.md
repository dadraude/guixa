# Run one task

The coordinator owns every transition using the selected adapter and [project profile](../../../.agent-workflow/profile.md).
Workers never launch other workers. This also applies to standalone task requests.
Dispatch with [role-scoped context](handoff.md); process and adapter documents stay with the coordinator.

## 1. Admit

Read the issue before updating it. Verify an executable leaf, matching task row, completed dependencies,
integration evidence and compatible allowed edit surfaces using [scheduling](scheduling.md). Validate
required runtime capabilities, and that the proposed operations fall within the profile's standing authorization.
On a wait or missing scope/capability, report it before any mutation. Then set the admitted issue active.
Classify its [tier and Reviewer B condition](effort.md) and record the tier with a `tier` event once the
owner record is initialized.

## 2. Prepare and implement

The coordinator fetches the approved remote and creates the configured task worktree from the verified
base, serializing shared Git operations. Pass issue/task IDs, branch, root/worktree/database, fixed base
SHA, predecessor evidence, shared owners and allowed edit surfaces to the [implementer](implementer.md).
Use the adapter's implementer role once, then preserve and resume that owner through the whole task
under [implementation ownership](handoff.md#implementation-ownership). Recover its recorded identity
before any continuation; routine fixes or a new session never require a new implementer.
For visual tasks, check the implementer's route/state inventory, component plan, selected case count
and rationale against acceptance before broad UI implementation. Return missing coverage or reuse
decisions to that implementer without consuming an independent review round.

Inspect the first vertical checkpoint's behavioral and persisted/rendered evidence before broad
implementation; class existence, test counts and a green geometry report do not establish acceptance.
Return a missing invariant to the same owner without creating another independent review round.
For changed contracts, check the consumer inventory before implementation widens: graph callers,
exact literals, fixtures and dynamic HTTP paths, with exclusions explained in the check plan.

Accept `committed` only after comparing actual paths with admitted scope and with every line of the
red-proof run `red`; a survivor goes back to the implementer before any review. A scope request pauses writes
until the coordinator readmits it; a product question goes to the user. `stopped` goes to Stop.

## 3. Focused local verification

Validate the implementer's focused evidence against the actual HEAD/base, covered requirements and
changed test files, existing tests of changed contracts, and formatting for all changed supported
source/document files. Reuse complete matching evidence; do not rerun it in a check worker by default.
Run missing focused checks in the isolated task environment. Full build, lint, type analysis and test
suites belong to CI, not an additional local gate. Run a local build only when a focused test needs it
or the change specifically needs a build reproduction; record the reason.

Report checked HEAD/base and command/result, not passing logs. On failure, include the failed check
and at most 40 sanitized output lines; send it to the implementer. Classify failures and apply the profile's separate budgets using
[correction budgets and recovery](#correction-budgets-and-recovery); local success never resets a CI failure counter.
Pending/unavailable evidence is not a passing attempt. Focused
green covers only that HEAD/base and never means full validation has passed.

For rendered UI changes, apply the [visual pre-review gate](../references/visual.md#pre-review-gate):
check the [component reuse plan](../references/visual.md#reuse-components-before-building-screens)
against the diff, compare the manifest to acceptance and the affected page/role/state inventory, require a successful
shared verifier on the current HEAD/base, and require text-based inspection of distinct layouts/states, changed
patterns and failures plus focused acceptance checks. Generate previews only through the visual workflow's optional path.
Missing coverage returns to implementation before launching a reviewer; it is not a review round.

## 4. Independent review

Launch a fresh read-only Reviewer A using [the reviewer brief](reviewer.md), fixed base and scheduling
handoff, plus a fresh Reviewer B in parallel when the [B condition](effort.md#reviewer-b-condition)
holds; merge and dedupe their findings as one round. Aim for one complete review of the prepared candidate. Additional rounds address concrete
findings or behavioral changes, within the profile's substantive review budget including post-integration reviews; never
reset counters on rebase. Verified mechanical corrections use the separate focused follow-up budget.
Save each round's findings verbatim, never condensed, with stable IDs to `review<N>-findings.md` next to
the task handoff before dispatching a fix; record each fix's reproducing test, evidence, commit and
recheck result there, and pass the file to the next reviewer.
Clean proceeds to preparation for publication. Product questions stop. Fixes while the applicable budget remains return to
the implementer for the [whole-pattern correction](../references/visual.md#correct-a-defect-pattern)
when visual findings apply, then focused verification, then a fresh reviewer. Require the instance
sweep and remaining-gap report before relaunching review. Any unresolved finding at the applicable review limit stops, with one exception: when the substantive budget
runs out and every open finding is marked `test-only`, run one more fix and one fresh focused review without
asking, once per task. Record it as a `review` event classified `test-only` with its `evidence`, and list it
in the PR body. If the fix exposes a behaviour defect or the review is not clean, stop.
This task-level review does not replace any applicable repository-native review/consent requirement.

## 5. Prepare publication (no push)

The coordinator fetches the approved remote; a preparation worker records previous checked HEAD/base,
rebases onto the current configured base and regenerates affected derived files. It returns prepared
with final identities/changed paths and behavioral or contract changes needing review. On conflict,
abort the rebase and return conflict/paths. Missing evidence returns stopped. Never blindly keep both
sides or hand-merge generated files. The worker cannot publish or launch gates/reviewers.

The coordinator routes the result:

- Conflict: the implementer resolves semantically within admitted scope. A still-unresolved conflict
  stops rather than retrying delivery. Update the handoff base and inspect the resolution diff.
- Changed HEAD/base or resolved conflict: rerun focused checks on the final candidate, including after
  a clean rebase; full validation is pending CI. Only identical HEAD/base can reuse focused evidence.
- Behavioral/contract changes in resolution, regeneration or check fixes: require another independent
  review if a round remains; otherwise stop without pushing. A clean review returns here without
  resetting counters. Update the review base rather than reusing the old one.
- Missing evidence, stopped result or exhausted gate/review budget: Stop.

## 6. Publish for CI

Once focused checks and required independent/native reviews cover the final candidate, send the exact
checked HEAD/base to a publisher. It verifies they still match before push/PR; mismatch
returns to preparation without pushing. Publish using the profile's branch and PR conventions.
On partial/uncertain publication failure, stop and report confirmed remote state; do not blindly retry
or send an already-pushed branch into the pre-push amend/rebase loop. Never force-push automatically.

Record the confirmed PR as `pending-ci`, retaining its worktree, database and reservation. Publication
is not full validation. A feature-branch push alone does not trigger the configured PR workflow.

### Sync requirements documents

Once the task PR is confirmed, the implementation owner compares its full diff against the profile's
requirements documents and returns `none`, or each requirement/scenario the code now contradicts or
extends, with code evidence. Plan/task deviations the profile lets the task PR carry stay in it.

When a requirements document must change, the implementation owner writes those edits and their
history entries in the profile's spec-sync worktree, on the spec-sync branch created from the task
branch. A fresh reviewer checks that the edits describe the published code and add no new behaviour.
A publisher then opens a stacked PR whose base is the task branch, and links each PR from the other.
The stacked PR is the proposal; accepting the requirement change stays the user's decision.

New task commits that change behaviour repeat the comparison: merge the task branch into the
spec-sync branch as a new commit and update its edits. Record the spec-sync PR, or `none`, with the
task; an unrun comparison is missing proof. After the task PR integrates, retarget the stacked PR to
the configured base before the user merges it.

## 7. Observe CI and close

Use authorized read access to resolve expected checks from the current workflow/scripts and any
required branch checks. Record PR, head SHA, base SHA, tested revision/merge parents when applicable,
run URL and each expected check's conclusion. For PR merge-ref runs, verify their parents match the
current head/base. Re-read PR identities before accepting success; changed head/base invalidates prior
CI evidence. A green badge or an unrelated/stale run is insufficient.

- All expected checks succeeded for the current candidate: report `ci-passed`; the PR waits for the user's merge.
- Queued/running, absent, skipped, cancelled, partial, stale or unreadable checks: remain `pending-ci`,
  report missing proof and retain state. Use a bounded native wait/completion event if available; do not
  busy-poll or run the full suite locally as a substitute. Resume observation when results are available.
- Failed CI: report `ci-failed` with failed check names and bounded sanitized excerpts. Within the
  existing correction/review budgets, return to the implementer for a focused reproduction and fix.
  Recheck focused evidence and independently review the changed candidate before another push. Use new
  commits on the published branch, never the pre-publication amend/rebase loop. New commits restart CI
  evidence collection.

Do not mark the task validated, clean up its environment or release its reservation while CI is pending
or failed. Missing CI capability remains missing proof, not permission to skip full validation. If the
PR conflicts with a moved base, merge the configured base into the task branch as a new commit, rerun focused
checks, get an independent review for behavioral/contract changes, then push.

After `ci-passed`, keep the worktree, database and reservation while the PR is open: review feedback,
conflicts or a new CI run reuse them. Delivery ends at a CI-validated PR; the user merges. Cleanup runs
only after verified integration, at the start of a later session ([Clean up merged tasks](session.md#clean-up-merged-tasks)).

## Stop

Preserve the worktree and changes. Post the exact blocker/question on the issue and return it to the
profile's stopped status. A failed
status update is pending, not a reason to retry publication. Keep the task reservation and report status,
HEAD/base, checks/review rounds, remote outcomes and the exact decision or missing capability needed.
The implementer writes the [task lessons](retrospective.md) of a stopped or CI-failed task.

## Correction budgets and recovery

The project profile supplies limits; retain counters and stable failure mechanisms in the existing
implementation-owner record using the [state helper](../scripts/state.mjs). Classify before retrying:

- Product: behavior, contracts or acceptance are wrong; count consecutive failures separately for
  local verification, visual verification and CI. Success resets only that stage's product streak.
- Harness/infrastructure: a diagnosed selector, readiness, probe, browser or service failure prevented
  valid evidence. Record diagnosis, fix and focused reproduction before another broad run; use the
  bounded recovery allowance. Ordinary prerequisite preparation before a failed validation is a
  `preparation` event and spends no recovery attempt. An unexplained failure cannot be assumed to be infrastructure.
- Mechanical: formatting or test wiring preserves production behavior and existing assertions.
  Prove that classification with the diff and focused checks. Use a fresh independent focused
  follow-up review; changed behavior/assertions require substantive review.

Record a non-product `failure` first, then a `recovery` event before each correction retry with its
stable `mechanism`, `diagnosis`, focused `reproduction` and correction `evidence`. Close that pending
attempt with a matching `recovery-result` (`outcome: success|failure`, focused `evidence`) before any
further validation, preparation, review or authorization event. Disposition, reservation and timing
events can still record a pause while the attempt remains pending. A failed correction counts
against that mechanism's unsuccessful-correction limit;
successful corrections do not. All started corrections count toward the stage's total-attempt limit,
including successful corrections, so changing mechanism names cannot create unlimited retries.
Neither a non-product result nor a non-product validation success resets a product failure streak:
only a product success at that stage does. An initial harness failure alone does not consume a
recovery attempt. A failed final allowed correction stops the task; another attempt beyond either
limit is refused.

If an explicitly authorized extra correction is needed, record `recovery-authorization` with
`stage`, stable `mechanism`, `additionalAttempts` (one or two), `authorization` and decision `evidence`.
It can be recorded once for a known non-product mechanism and adds at most two extra attempts per
stage. Only the named mechanism can spend those extra stage attempts. It extends only that
mechanism's unsuccessful limit and that stage's total limit; it never
changes product failures, review counts, scope, permissions or the fresh independent review gate.
Do not edit counters to grant an exception.
Substantive and mechanical review counts remain separate. Missing, pending or stale evidence is never success.
Before declaring recovery exhausted or requesting an exception, query
`node skills/agent-workflow/scripts/state.mjs status OWNER_JSON STAGE MECHANISM` and retain its
read-only admission result. A successful focused `recovery-result` closes that attempt; a later
full-validation failure is a new failure event, not a retroactive change to the result.
Budget exhaustion stops the task with preserved evidence; publishing, restarting a session or
rebasing resets no correction or review counter.

Use `node skills/agent-workflow/scripts/state.mjs OWNER_JSON EVENT_JSON` from the task worktree.
The coordinator alone writes this record. First send an `initialize` event with admission/recovery
`evidence` and explicit known `counters`: `substantive`, `mechanical`, `product` and `recovery`
(stage-keyed objects for the latter two). New tasks explicitly start recovery at zero. A pipeline
without a complete versioned recovery ledger, including one initialized with a nonzero recovery
baseline, refuses new corrections and authorizations. Retain that owner record and reconcile its
history with the coordinator; do not reset counters or initialize it again. Product/review events remain
usable. Optional owner `workflowLimits` initializes profile limits (`recovery` is unsuccessful
corrections per mechanism; `recoveryTotal` is all corrections per stage);
existing pipeline limits/counters are retained. JSON events support `review` (classification
`substantive|mechanical|test-only`, verdict `clean|findings`), `failure|success|recovery` (stage `local|visual|ci`,
classification `product|harness|infrastructure|mechanical`, stable `mechanism`), `preparation`,
`recovery-result` and `recovery-authorization` as described above,
`disposition` (value and decision `evidence`), `reservations` (paths and ownership `evidence`),
`tier` (`S|M|L` and `reason`; refused if lower than the current tier),
`worktree-path` (`previous_worktree`, `worktree`, `reason`, `evidence`; the CLI first verifies the new path
is a registered worktree and the old one is not; accepted while a correction is pending),
`replacement` (`implementer_id`, `reason`, `handoff_path`, `previous_cannot_write: true`, `evidence`;
appends `replacement_history` under [implementation ownership](handoff.md#implementation-ownership)),
and `start|end` (stage `implementation|verification|review|ci|decision-wait`).
Optional `at` is an ISO timestamp; otherwise use current UTC time. A nonzero result may mean the
record was successfully saved with an exhausted-budget blocker; read it before deciding next action.
The helper preserves implementation identity and writes atomically under an exclusive record-write
lock; a leftover `.lock` is inspected, never removed automatically. The lock serializes writes only; it
is not a task claim.

Record stage starts/ends as they occur. Report completed durations, open periods, first-pass CI
success, review counts and repeated verification; do not invent missing historical timings.
Assess the next five feature deliveries before claiming a speed improvement.
