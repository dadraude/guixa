# Coordinate compatible tasks

Use the selected runtime adapter and [project profile](../../../.agent-workflow/profile.md). Load only these,
this sequence and [preflight](preflight.md) at the start; load [the task pipeline](task.md) once a task is admitted,
and leave the implementer, reviewer and lessons briefs to the workers that receive them. Read [scheduling](scheduling.md)
once discovery returns a dependency-ready candidate; cleanup and discovery need only this file. These rules are shared by every runtime; one coordinator owns a feature across
all sessions and runtimes. An in-session table is not a cross-process lock.

## Preflight

Run the [preflight](preflight.md) before discovery and keep its evidence for the selector. A failed
check is reported with its fix line; never repair it in the session.

If the user started the session unattended, it never asks or waits; the first rule that applies
settles what is missing:

1. **Default.** Requirements silent or contradictory and a conservative reading exists (narrower
   behavior, nothing irreversible, no quoted requirement contradicted): take it, record a Deviation
   entry, and list it under **Decisions taken by default** in the PR body. The user's merge accepts it.
2. **Park the task.** No such default, or an operation outside the standing authorization or denied by
   the host: only that task stops. Apply the task's Stop, record a `deferred` disposition, and comment once
   on its issue with the exact question, the options and the answer the session would take.
3. **Skip.** Tasks a failed preflight check affects are `needs-environment` for the session.
4. **End.** Only missing delegation or a failed check that affects every task ends the session.

The user answers between sessions; the next session resumes from that answer.

## Discover and admit

Read the configured tracker project through the adapter, verifying workspace/team/project identities.
First list only its open issues, with identifier, title and status. When there are none, go to the report and
name the accepted tasks that have no issue. Otherwise request only the fields the selector's snapshot needs.
Paginate the eligible issues and their dependency and parent/child relations. Only executable leaves
with a matching task row are candidates: exclude grouping parents even if their title resembles a task;
include eligible children regardless of parent status. Report unmapped leaves rather than guessing.

Dependency-ready means every blocker has the profile's completion status, or no blockers exist. Inspect current source, worktrees
and authorized open PR evidence to establish edit surfaces and actual prerequisite integration. Classify
each candidate as eligible, waiting-integration, needs-scope or blocked-dependency. Done alone is not
proof that prerequisite code exists in the base. Missing tooling/evidence keeps affected tasks waiting.

Classify with the profile's selector rather than by hand: write the tracker snapshot it describes from
the paginated read, run it live, and keep the saved evidence. It ranks by priority, tasks unblocked and
plan order, and queues overlapping or over-capacity work. Its result is advisory, never a claim:
recalculate from saved evidence while it is under 15 minutes old and its catalog and base still match,
and re-read the selected issue's status and ownership immediately before setting it active. Report its
warnings (unmapped issues, done without integration, undeclared blockers) with the batch.

## Clean up merged tasks

Before admitting new work, check each live task worktree's PR. When its integration is verified as in
[scheduling](scheduling.md#integration-and-release), run the profile's cleanup serially: remove the
clean worktree, delete its local branch with `git branch -d` and drop its task databases. GitHub deletes
the remote branch on merge; never delete it from here. If the task has an open spec-sync PR, retarget it to the
configured base and keep its worktree until that PR integrates too. Keep and report a dirty worktree,
an unverifiable PR, or a closed-unmerged PR until the user confirms it is abandoned.

Then close finished grouping parents: when every child of an open grouping parent has the profile's
completion status and the parent holds no other open work, set the parent to that status and read it
back. Leave any other parent untouched. Grouping-parent closure is a tracker operation. If the profile
defines a feature acceptance gate, run it when all in-scope slices are integrated and report its
verdict separately; do not infer product acceptance from parent status.

## Report the batch

Show the compatible batch and queued tasks with reasons, then dispatch the batch without waiting. Ask
one question only when a needed operation falls outside the profile's standing authorization.

Only admitted executable tasks and finished grouping parents change status.

## Run and report

Run [the task pipeline](task.md) for admitted tasks, using task order as a tie-breaker. Use the lesser
of the project's task limit and available runtime capacity. No available independent reviewer means
stop the affected pipeline; do not replace independent review with writer self-review.

Use the [role-scoped handoff](handoff.md); keep the adapter and orchestration context in the coordinator.
Delegate potentially verbose discovery/evidence work, focused execution, preparation and CI observation
to the existing roles with bounded briefs and artifact destinations. Keep routing and decisions in the
coordinator; reuse workers for related internal work and matching current evidence across handoffs.
Workers do not delegate. The single implementation owner remains the sole implementation writer for
each admitted task. The coordinator waits for actual completion and reconciles concise results before
dependent steps, reading detailed artifacts only for concrete gaps. Partial/empty worker output is not
success. Verify actual paths against admitted scope.

An open PR frees an execution slot, not its reservation. Recompute compatibility before admitting the
next task. A stopped task holds overlapping work while its changes remain pending, but not disjoint work.
While CI runs, wait through the adapter's completion mechanism and continue each pipeline as results
arrive. When every remaining task waits on the user's merge, report exact PRs and candidate identities
and stop. Retain every open PR's environment for fixes; resume with current evidence.
On resume reconstruct reservations from live worktrees, retained disposition/ownership evidence and authorized PR evidence, not chat alone.
Recover each task's recorded implementer identity using [implementation ownership](handoff.md#implementation-ownership);
resume that worker for corrections instead of dispatching a new implementer.

Return one table: task, outcome (pending-ci/ci-failed/ci-passed/stopped/waiting-integration), PR, spec-sync PR (or `none`), review rounds, deviations, retained
worktree, reserved surfaces and predecessor PRs. Include pending checks, unresolved decisions and observed stage durations from the retained task record.
Report missing historical timings explicitly; preserve holds and deferred ownership across sessions.
Deduplicate the [lessons](retrospective.md) of stopped or CI-failed tasks and link them; report every
open question and default decision under **Outstanding decisions**.
Write the same report to `<worktree-root>/.implement/status.md`, replacing the previous one, with the session
end time in UTC and the user's actions first (PRs to merge, parked questions with the answer the session
would take, failed preflight checks with their fix lines). It is a convenience, never evidence: a new
session reconciles from the tracker, Git and PRs. In chat give a short summary with PRs, blockers and
the status-file path.
A PR is not an integrated task. Do not mark missing proof as passed.
