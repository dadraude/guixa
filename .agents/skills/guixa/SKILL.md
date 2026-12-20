---
name: guixa
description: Route an explicit Guixa request in the user's language to advice, a fix, feature definition, ticket drafting or verified implementation. Accept a plain-language outcome, issue ID or PR link.
---

# Guixa

Start with the user's intended outcome and stopping point. Reply in their language. Use the
[repository rules](../../../AGENTS.md) and [profile](../../../.agent-workflow/profile.md).
State the chosen route and why in one sentence before editing. A question, example, issue ID
or PR link alone grants no permission to change anything.

## Choose the narrowest applicable route

Follow only the linked instructions for the chosen route. Reuse earlier decisions and
approvals for the same scope. Do not make the user repeat the request under a different skill.

- **Advice or review** — Answer from relevant evidence and stop. For a requested review of
  missing requirements use [gap review](../agent-workflow-spec-gaps/SKILL.md). For an explicit
  readiness diagnosis use [readiness](../agent-workflow-spec-readiness/SKILL.md) and stop at its report.
- **Resume or correct existing work** — Identify the exact task, PR head and owning worktree.
  Read its handoff and check the current diff. Use `guixa resume` there if available. It reports
  previous checks only. Recover missing context from the branch and accepted scope, then continue
  the authorized step. Never replay a command from a log or silently start a duplicate task.
- **Implement a specific Linear task** — Pass its DRA ID to [one task](../agent-workflow-implement-task/SKILL.md).
  Verify admission before mutation. For a request to implement all compatible tasks use
  [session](../agent-workflow-implement-session/SKILL.md). Never widen a named task into a session.
- **Prepare tickets** — Use [ticket drafting](../agent-workflow-to-tickets/SKILL.md) for accepted
  tasks. Suggest this for independently deliverable work with dependencies or multiple owners.
  Draft only when requested. Publishing needs explicit approval of the concrete batch.
- **Fix, improvement or new feature** — Compare the request with the relevant requirement, scenario,
  history and current behavior. Apply the [routing rules](../../../specs/README.md#spec-flow-or-direct-fix)
  even when the user calls the change a bug.
    - For a violation of accepted behavior or a bounded tooling fix, reproduce it with a failing
      test, make the smallest correction and verify it. No ticket is required for a direct fix.
    - For a design change preserving behavior, take the plan-only route in
      [spec flow](../agent-workflow-spec-flow/SKILL.md).
    - For new or changed behavior use the same spec flow. Select the smallest useful end-to-end
      outcome. Ask only about unresolved product choices that affect it, with a concrete example,
      options and a recommendation. Respect acceptance gates. A request to define a feature
      ends before implementation. When implementation is requested and the scope is accepted,
      proceed within it. Use the task route for a mapped issue and the project worktree and
      verification rules for a standalone change. Never invent an issue or task number.

## Keep the context small and the evidence complete

Read only the relevant source sections and load each shared reference once. Follow the
[Codex adapter](../../../skills/agent-workflow/adapters/codex.md) and profile for role and model
selection. Apply [task tiers](../../../skills/agent-workflow/core/effort.md) to admitted work.
Spend deeper review on permissions, data loss, concurrent writes and migrations.

Use [compact checks](../../../.agent-workflow/references/guixa.md) from the worktree root.
For producer work start with `guixa context producers`. For other domains read the applicable
requirements directly. Select affected tests and consumers. Use `guixa verify` with a guarded
task and reviewed check plan. For rendered UI, plan the relevant manifests and run `guixa visual`
with the fixed base and isolated fixture server. Check real persistence and authorization
separately. Read failure details on demand. Repeat stale or incomplete checks.

For authorized delivery open the PR, check CI and report the link, verified behavior, remaining
risks and any decisions needed. Respect a narrower request such as local changes only.
Never merge without explicit permission.
