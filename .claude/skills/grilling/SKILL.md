---
name: grilling
description: Grill the user relentlessly about a La Guixa plan, decision or idea, one question at a time. Use when the user wants to stress-test their thinking, or uses any 'grill' trigger phrase.
---

# Grilling

Interview the user relentlessly until you reach a shared understanding. Adapted from mattpocock-skills (`productivity/grilling`) to the Guixa [spec flow](../../../.agent-workflow/references/spec-flow.md).

## Map the design tree

Every decision branches into the decisions that hang off it. The **frontier** is every decision whose prerequisites are already settled: the questions you can ask now without guessing answers you haven't heard yet.

Before the first question, read what already settles decisions: the Features and Roadmap tables in [specs/README.md](../../../specs/README.md), the feature's `spec.md` and area files, its history (`node .agent-workflow/scripts/history.mjs read NNN-feature`), the [constitution](../../../specs/constitution.md), the ADRs in `docs/adr/` and the code. Summarise what they settle, and don't ask about it.

## Ask one question at a time

Pick the frontier question that unblocks the most others. Ask it alone with `AskUserQuestion` (2-4 options, the recommended one first) and wait for the answer before the next one. Each option states its cost and what it forecloses; illustrate with a concrete case (a role, an order, a screen state).

Word each question so "yes" accepts your recommendation. Each answer reshapes the tree: recompute the frontier before the next question. Say how many frontier questions remain, so the user sees the end coming.

## Facts are yours, decisions are the user's

Never ask the user for a fact you can look up (files, code, browser behaviour, docs). Look it up yourself. Use an Explore agent only for a broad sweep across many files. While a lookup runs, ask a frontier question that doesn't depend on it.

## Route each answer

- **WHAT** (behaviour, rules, outcomes): it belongs in the spec. If the spec is accepted, the edit goes through the spec flow as a Change entry, with the user's approval.
- **HOW** (architecture, data shape, storage): it lands in the plan.
- Inside a feature, log every answered question as its own **Q&A** history entry: the question, the options offered, the user's words verbatim and the decision.

    ```sh
    node .agent-workflow/scripts/history.mjs add NNN-feature 'Q&A' < body.md
    ```

    Follow [specs/README.md](../../../specs/README.md#history) for the entry format.

## Done

The session is done when the frontier is empty: every branch visited, nothing left silently assumed. Don't act on the decisions, and don't move to the next spec phase, until the user confirms you have reached a shared understanding.
