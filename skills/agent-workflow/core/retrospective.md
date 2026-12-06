# Task lessons

A stopped or CI-failed task gets three lines from its implementer, written into `retrospective.md` next
to the task handoff from the evidence already in its artifacts (owner record, findings files, focused-check
and CI results). No separate worker, no reruns, no new analysis; a clean `ci-passed` task records
`retrospective: none`.

1. **What happened:** the stop or CI failure, with the artifact or finding that shows it.
2. **What would have caught it earlier:** the cheapest check, pointer or brief change, or `nothing obvious`.
3. **Proposal:** at most one change to an existing instruction or check, marked `proposed` or `deferred`.

The session report deduplicates the lessons and counts how many tasks show the same problem.

| Session evidence                                  | Candidate improvement                                                |
| ------------------------------------------------- | -------------------------------------------------------------------- |
| Repeated searches or a hidden dependency          | A pointer from an instruction the role already reads to the source   |
| A mistake a tool could catch                      | Repair an unwired check before proposing a new one; then a new check |
| A reviewer missed a fixed, mechanical rule        | A deterministic check, not a prose reminder                          |
| A handoff or tool call cost more than it returned | A narrower query, output or context pack                             |
| Instructions repeat defaults or no longer matter  | Prune or clarify the authoritative instruction                       |

## Choose and record improvements

Each proposal names its category, the observed problem and evidence, the smallest change, the affected
instruction or tool, and the signal the next applicable task will show. A proposal must amend or replace
an existing instruction, never append one; if nothing can be amended or removed, it stays `deferred`.

A session never edits the workflow it is running. Proposals are applied in one batch per week, in a
session and PR of their own, and only when the same problem appears in at least two retrospectives or a
single occurrence stopped a task, failed CI or cost more than one session of rework. Every other proposal
stays `deferred` with the count of retrospectives that show it. Permission changes, weaker validation or
review and altered correction limits need the user's decision.
