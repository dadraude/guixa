# Compact checks in a Guixa task worktree

Run from the worktree root. Define the shortcut in the current shell or call the script directly.
Use the admitted task number, guarded environment and fixed base from the [profile](../profile.md).
The examples assume those values are already set. No application services are started.

```sh
guixa() { node .agent-workflow/scripts/guixa.mjs "$@"; }
guixa context producers
guixa plan lists shared producers
guixa visual "$BASE" lists shared producers
guixa verify "$NN" "$BASE" .atl/check-plan.json
guixa resume
```

## Visual checks

Use a tracked manifest stem from `resources/js/fixtures`, without `.visual.json`.
Short names for the producer directory are `lists` (catalogue-landing-lists), `shared`
(catalogue-landing-shared) and `producers` (rest-c2-landing-producers-settings).
Plan first. With the isolated fixture server running and `CHROME_BIN` set, the default batch runs
preflight, run and verify in order for each manifest. It stops at the first failure.
For individual stages use e.g. `guixa visual "$BASE" lists:preflight shared:verify`.
Only verify existing evidence for the same candidate. Each manifest reuses its own
`.atl/visual/<stem>` in this worktree. Run one writer at a time. Follow the
[visual workflow](../../skills/agent-workflow/references/visual.md) for admission, coverage,
source identity, change reports and exceptions.

## Focused checks and handoff

The verify command uses the existing check-task helper with its normal test selection and
database guard. Review the plan before execution. The runner saves the helper's JSON as
`results.json` alongside the logs when it receives a report. Setup errors may leave it empty.
Inspect the named log on failure. All logs stay in the ignored worktree directory.

`resume [RUN_ID]` displays the latest batch or the specified directory name under `.atl/checks/`.
It never runs a command from a file. Read `state.json` for the original arguments, candidate,
elapsed times, log byte counts and per-step log paths. A missing completion record means active or interrupted.
The exit status is nonzero for failed, incomplete or stale runs. A changed HEAD, tracked dirty
flag, focused plan or diff fingerprint invalidates the summary. Results are historical. Recheck the plan,
environment, services and fixture data after a restart. Other ignored files and external changes
are outside this fingerprint. Repeat checks as needed. CI and acceptance gates still apply.

## Producer risks

The context command extracts selected live requirements with source lines. Check other applicable
rules and history for the task. Exercise permissions, invitations while inactive, availability
of remaining stock, retained usage and query counts with small and large catalogues. Check
keyboard focus, long names and filtered lists on mobile.

For a screen with persistent checkboxes, reuse the optional Playwright Python async probes from
`.agent-workflow/scripts/switches.py`. Use a fresh, isolated test page and disposable active rows
for each probe. Both probes **save changes** and leave rows off. Use stable locators bound to
distinct IDs, a write URL pattern specific to those rows, and a callback that waits for the
application's pending writes to finish. Supply a restore callback for filters after reload.
The page must load saved state on reload. Verify authorization separately against the real server.

```python
from switches import check_overlap, check_retry

await check_overlap(page, pattern, first, second, settle, restore)
# On fresh test data, check rollback and retry without a manual refresh.
await check_retry(page, pattern, first, row_alert, settle, restore)
```

With the scripts folder on the Python import path, the probes hold the first write through
the second click or abort one write, respectively. See [the offline test](../tests/test_switches.py)
for the callback contract and a deliberately dropped write. This optional test runs when
Python Playwright and `CHROME_BIN` are available.
