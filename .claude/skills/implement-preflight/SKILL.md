---
name: implement-preflight
description: Verify, with the user, everything implement-session needs from this machine (gh auth, origin, clean main checkout, git hooks, Node, PHP, worktree folder) so sessions run unattended. Run once per machine and whenever a session reports a failed preflight check. Explicit invocation only.
disable-model-invocation: true
---

Run `node .agent-workflow/scripts/preflight.mjs` from the main checkout. It is read-only and prints `ok` or `FAIL` plus a fix line per check; the Linear connector check in the [profile](../../../.agent-workflow/profile.md) stays manual.

Settle each `FAIL` with the user, one question at a time, and rerun until it reports the environment ready. Give the fix line for anything that installs software, authenticates a tool or changes git configuration, and wait: the user does those. Never touch the tracker, create a branch or start a task.
