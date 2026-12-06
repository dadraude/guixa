---
name: implement-preflight
description: Verify, with the user, everything implement-session needs from this machine (gh auth, disk, worktree folder, PHP 8.5, Postgres, Redis, Node, pnpm, CI workflow) so sessions run unattended. Run once per machine and whenever a session reports a failed preflight check. Explicit invocation only.
disable-model-invocation: true
---

Run `node .agent-workflow/scripts/preflight.mjs` from the main checkout and follow [preflight with the user](../../../skills/agent-workflow/core/preflight.md#with-the-user) until it prints `Environment ready.` It does not check the Linear connector: confirm it with one read of the `Coop` project.
