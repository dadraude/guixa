---
name: domain-modeling
description: Build and sharpen La Guixa's domain model. Use when discussing terminology, editing a spec glossary, or recording or amending an ADR.
---

# Domain modeling

Actively build and sharpen the domain model while you design: challenge terms, invent edge-case scenarios, and write terms and decisions down as soon as they settle. Merely reading the glossary for vocabulary is not this skill. Adapted from mattpocock-skills (`engineering/domain-modeling`) to Guixa's documents.

## Where the model lives

- **Glossary.** A feature's `spec.md` keeps its glossary ([specs/README.md](../../../specs/README.md)) as a `## Glossary` table with `Term`, `Català` and `Meaning` columns; [001](../../../specs/001-weekly-orders/spec.md#glossary) is the reference. A feature without one gets the table when its first term settles. Read the glossaries of the features the topic touches. There is no `GLOSSARY.md`.
- **Decisions.** `docs/adr/NNNN-slug.md`. The [constitution](../../../specs/constitution.md) holds principles and architecture rules, and changing one needs an ADR.

## During the session

- **Challenge against the glossary.** When the user uses a term that collides with a feature glossary, say so at once and settle it first, quoting both meanings.
- **Sharpen fuzzy language.** Propose one precise term for a vague or overloaded one.
- **Discuss concrete scenarios.** Stress the relationships with specific cases: an order placed after the cutoff, a role change mid-week, a collection that is only partly picked up.
- **Cross-reference with code.** When the user states how something works, check the code. If it disagrees, show the line and ask which is right.

## Write terms down inline

When a term is resolved, add or edit its row in the feature's glossary table right away, with its Catalan term ([constitution](../../../specs/constitution.md)). Keep it short: one or two sentences that say what the term is, with no implementation detail. Use the same term for the same thing everywhere. An edit to an accepted spec goes through the spec flow as a Change entry.

## Offer ADRs sparingly

Offer an ADR only when all three hold:

1. **Hard to reverse**: changing your mind later costs something real.
2. **Surprising without context**: a future reader would wonder why it was done this way.
3. **A real trade-off**: there were genuine alternatives, and one was picked for specific reasons.

Follow the format of the existing ADRs in `docs/adr/`: front matter with `status` (`proposed` until the user accepts it), a title that states the decision, the context, then `## Rules`, `## Considered options` and `## Consequences`. Use the next free number.

Never delete an accepted ADR or rewrite its decision. A changed decision gets a new ADR that names the one it amends or supersedes. The only edit to the old ADR is its `status`, which then links the new one.
