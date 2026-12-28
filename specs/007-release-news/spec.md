# 007 — Release news

**Status: Accepted (2026-12-28) and built.**

This feature uses a single document in place of discovery, plan and tasks, as Soundy did for the same feature: it
is one small outcome with no domain change.

## Goal

A signed-in person can read what each release brought, in the words reviewed before publishing it.

## Language

| Term | Català | Meaning |
| --- | --- | --- |
| Release news | Novetats | The reviewed text of a published release, for the people who use Guixa. |

## Requirements

- **R1 — Signed-in only.** Only a signed-in person with a verified email can read the news, whatever their roles. Anyone
  else is sent to log in, and the news file itself has no public address.
- **R2 — Way in.** The account menu has a *Novetats* entry above *Configuració*. It leads to a page of its own. Nothing
  opens by itself after logging in.
- **R3 — Page.** It lists every release that has news, newest first, each with its version, date and text. Lines that
  start with `- ` or `* ` are lists; other lines are paragraphs. Markup in the text shows as text.
- **R4 — Nothing to read.** With no news, or a file that cannot be read, the page says there is no news yet. It never
  fails.
- **R5 — Conditions.** 003 R16 and 005 R5 to R9 hold: translatable copy with Catalan default, contrast, 44 × 44 px
  targets, visible focus, 375 px without horizontal scroll, light and dark, 200% text.

**Out of scope:** marking news as unread, opening by itself, translating the news text, and adding the page to the
section map or the section search of 006.

## Scenarios

- **S1 — Signed out (R1).** *Given* a release with news, *when* a signed-out person opens the page's address, *then*
  they are sent to log in and see no news.
- **S2 — Reading (R2, R3).** *Given* two releases with news, *when* a signed-in person of any role chooses *Novetats* in
  the account menu, *then* both show, newest first.
- **S3 — Text only (R3).** *Given* news containing `<b>x</b>`, *then* the page shows those characters.
- **S4 — Nothing to read (R4).** *Given* no news file, an empty one or a broken one, *then* the page says there is no
  news yet.

## Design

- The deployment (the `gator` repository, task `deploy:news`) writes `novetats.json` at the root of the release, outside
  `public/`: `[{ "version", "date", "text" }]`, newest first. It is not in this repository.
- The route `news` uses the `auth` and `verified` middleware. Its controller gets the releases from a reader that drops
  whatever is not a release with text, and renders an Inertia page.
- No database change. `DemoSeeder` needs no change, because the news is not in the database.

## Checks

- Feature test: S1, S2 (order), S4.
- Component tests: S2 (menu entry), S3, and the empty state of S4.
