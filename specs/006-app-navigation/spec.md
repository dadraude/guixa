# 006 — App navigation

**Status: Proposed (2026-12-23).** Merging this spec accepts it. It authorizes no plan, tasks, tickets or
implementation. Selection and boundary are in the [discovery](discovery.md).

A signed-in person sees every section they may use in one menu, always in the same place, and can also find a section
by typing its name. What each role may do does not change.

## Language

Terms from [001](../001-weekly-orders/spec.md#glossary) and [003](../003-role-management/spec.md#language) keep their
meaning. The terms below describe navigation only and create no domain entity.

| Term | Català | Meaning |
| --- | --- | --- |
| Section | Secció | A page of the menu or of the account pages that a person can go to directly. |
| Group | Grup | A titled set of sections in the menu. |
| Section map | Mapa de seccions | The one ordered list of groups and sections of R1. Each person sees the part their roles allow. |
| Account pages | El meu compte | Profile, Security and Appearance: a person's own settings, outside the menu. |
| Wide menu, narrow menu | Menú ample, menú estret | The desktop sidebar with names, and the same sidebar reduced to icons. |
| Mobile menu | Menú mòbil | The menu as an overlay, where the desktop sidebar does not show. |
| Section search | Cerca de seccions | The dialog of R9. It finds sections, never data. |

## Section map

| Group | Section | Shown to |
| --- | --- | --- |
| (no title) | Inici | everyone |
| La meva unitat | Comandes | Member |
| | Les meves cistelles | Member |
| | Estoc disponible | Member |
| | Moneder | Member |
| Cooperativa | Cicles | Manager |
| | Recepcions | Manager, Finance, Receiver |
| | Cistelles | Manager, Finance |
| | Unitats de convivència | Manager |
| Catàleg i estoc | Productors | Manager, Catalogue |
| | Estoc | Manager, Finance |
| | Envasos retornables | Manager, Catalogue |
| Producció | Productes | Producer |
| | Hora de tancament habitual | Producer |
| Administració | Comptes | Manager |
| | Rols | Manager |
| | Configuració | Manager |

## Requirements

### Menu

- **R1 — One map.** The menu follows the section map: its groups, names and order are the same for everyone. A person
  sees the sections their roles allow, each one once even when several roles allow it, and no group without sections.
  A group with a single section still shows its title. This replaces the separate *Economia*, *Recepció* and
  *Catàleg* groups; 003 R14 keeps deciding what each role reaches.
- **R2 — Same destinations.** Every section leads where it leads today for that person. Where a section has one page
  for the manager and another for a staff role (*Estoc*, *Productors*), an account holding both goes to the
  manager's. Routes, permissions and refusals do not change.
- **R3 — Open groups.** Groups are always open and their titles are not controls. *Administració* is the exception: it
  starts closed and its title opens and closes it. It opens by itself when the person goes to one of its sections. It
  then stays as the person leaves it until the page is reloaded; a reload applies the starting rule again.
- **R4 — One active mark.** Only the current section is marked active, not its group. A page below a section, or
  attached to it, marks that section, as today. If the person closes *Administració* while in one of its sections, its
  title carries the mark until it is opened. A page that belongs to no section of the person's menu marks nothing.
- **R5 — Narrow menu.** The narrow menu shows one icon per section, *Administració* included even when that group is
  closed, with a separation between groups. Pressing an icon goes to the section and does not widen the menu. Each
  icon has the section's name as its accessible name and shows it on hover and on keyboard focus.
- **R6 — Distinct icons.** No two sections of the map share an icon.
- **R7 — Mobile menu.** It has the same content and rules as the wide menu. Going to a section closes it.
- **R8 — Clearer name.** The member's stock page is called *Estoc disponible* instead of *Catàleg d'estoc*, in the
  menu, the search and the page itself. Only the visible name changes: 001 keeps the terms stock catalogue and
  available stock.

### Section search

- **R9 — Opening.** A search control sits above the first section in the wide and mobile menus; in the narrow menu it
  is an icon. It opens a dialog with the text field focused and empty. ⌘K on Apple devices and Ctrl+K elsewhere open
  it from any signed-in page, also while typing in a field, and close it when it is open. While another dialog is open
  the shortcut does nothing. The wide menu's control shows the shortcut that applies to the device.
- **R10 — What it finds.** Exactly the sections of the person's menu plus their account pages, in a group called *El
  meu compte*. It never shows a section the person's menu does not have, nor data. The typed text is not stored or
  sent anywhere.
- **R11 — Matching.** A section matches when every typed word is the beginning of some word of its name, its group's
  title or its synonyms (R12). Capitals, accents and surrounding spaces do not count, and an apostrophe separates
  words. With no text, every section is listed in map order, account pages last. With text, sections matching by name
  alone come first, then those that needed a synonym, then those that needed the group title; map order decides within each.
- **R12 — Synonyms.** The search knows at least these words. They are translatable like any copy and are not shown.

| Section | Synonyms |
| --- | --- |
| Inici | tauler, panell |
| Comandes | demanar, comprar |
| Les meves cistelles | recollida, compra |
| Estoc disponible | magatzem, botiga |
| Moneder | saldo, diners, moviments |
| Cicles | setmana, calendari |
| Recepcions | entrega, arribada, repartiment |
| Cistelles | recollida, cobrament |
| Unitats de convivència | família, casa, llar, saldo, moneder |
| Productors | proveïdors, pagesos |
| Estoc | magatzem, inventari |
| Envasos retornables | pots, ampolles, retorn |
| Productes | articles, preus |
| Hora de tancament habitual | termini, límit |
| Comptes | usuaris, persones, invitacions |
| Rols | permisos |
| Configuració | ajustos, dia de recollida |
| Perfil | nom, correu |
| Seguretat | contrasenya, clau, verificació |
| Aparença | tema, fosc, clar |

- **R13 — Results.** Each result shows the section's icon, its name and its group; *Inici* shows no group. The current
  section says so in text. When nothing matches, the dialog says that no section matches and keeps the typed text.
- **R14 — Choosing.** The first result is selected whenever the list changes. The arrow keys move the selection, Enter
  goes to the selected section, and a press on a result goes to it. Going to a section closes the dialog. Choosing the
  page already open closes it and changes nothing. With no results, Enter does nothing.
- **R15 — Closing.** Escape, the close control and a press outside close the dialog without navigating. Focus returns
  to where it was. Opened from the mobile menu, the dialog replaces that menu, and focus returns to the control that
  opens the menu.

### Both

- **R16 — Conditions.** 003 R16 and 005 R5 to R9 hold for the menu and the dialog: translatable copy with Catalan
  default, contrast, 44 × 44 px targets, visible focus, 375 px without horizontal scroll, light and dark, 200% text.
  The shell corrections of 005 R23 stay: reading order, a single Escape in the mobile menu, and `aria-current`. A
  screen reader announces group titles, whether *Administració* is open, the number of results as it changes and the
  selected result. When the menu is taller than the window it scrolls on its own and the current section is in view
  after a page load.

## Acceptance scenarios

**S1 — Manager from the dashboard (R1, R3).** Given a manager with no household on the dashboard, when they open the
wide menu, then they see *Inici*, *Cooperativa* with four sections and *Catàleg i estoc* with three, all open, and
*Administració* closed; one press on *Cicles* opens the cycles page.

**S2 — Same place for every role (R1, R2).** Given a Receiver-only, a Finance-only and a manager account, when each
opens the menu, then *Recepcions* is under *Cooperativa* for all three. The Receiver sees no other section in that group;
Finance also sees *Cistelles* there and *Estoc* under *Catàleg i estoc*, which opens Finance's stock page.

**S3 — Several roles (R1, R2).** Given an account that is a member and holds Manager, Finance, Catalogue and Producer,
when it opens the menu, then it sees the 17 sections of the map once each, in map order, and *Estoc* opens the
manager's stock page.

**S4 — Administration (R3, R4).** Given a manager on *Cicles* with *Administració* closed, when they go to *Rols* from
the search, then the group is open and only *Rols* is marked; when they close the group, its title is marked; when they
reload, it is open again. When they then go to *Cicles* and reload, it is closed.

**S5 — Page below a section (R4).** Given a manager on a stock product's movement history, then only *Estoc* is marked.
Given a Finance-only account on a household's wallet, then nothing is marked.

**S6 — Narrow menu (R5, R6).** Given a manager with the narrow menu and *Administració* closed, when they press the
*Comptes* icon, then the accounts page opens and the menu stays narrow. All its icons are different, and focusing one
by keyboard shows its name.

**S7 — Mobile menu (R7, R16).** Given a manager at 375 px, when they open the menu, then *Cicles* shows without opening any group;
pressing it opens the page and closes the menu.

**S8 — Search by keyboard (R9, R11, R14).** Given a manager typing in a form field, when they press the shortcut, type
"cist" and press Enter, then the baskets page opens and the dialog is closed.

**S9 — Accents and synonyms (R11, R12).** Given a manager, when they type "FAMILIA", then *Unitats de convivència* is the
only result; when they type "saldo", the same. Given a member, "saldo" finds *Moneder*.

**S10 — Only what is allowed (R10).** Given a Catalogue-only account, when it types "rols" or "cicles", then it is told
that no section matches. With no text, it sees *Inici*, *Productors*, *Envasos retornables*, *Perfil*, *Seguretat* and *Aparença*.

**S11 — Result order (R11, R13).** Given an account that is a member and a manager, when it types "estoc", then it sees
*Estoc disponible* and *Estoc*, then *Productors* and *Envasos retornables*, which match by group, each with its group's name.

**S12 — Closing (R9, R15).** Given the dialog opened from the wide menu's control, when the person presses Escape, then
the page is the same and focus is on that control. Opened from the mobile menu, focus goes to the control that opens the
menu. Given a confirmation dialog is open, the shortcut does nothing.

**S13 — Choosing the current page (R13, R14).** Given a manager on *Cicles*, when they open the search, then *Cicles*
says it is the current section; choosing it closes the dialog and the page does not reload.

**S14 — Renamed page (R8).** Given a member, when they open *Estoc disponible*, then the page's title and heading say
*Estoc disponible*.

**S15 — Enlarged text (R16).** Given the account of S3 at 1024 px and 200% text, then the menu scrolls to its last
section, no name is cut without a way to read it, and the page has no horizontal scroll.

## Supersedes

- The group names per role implied by 003 R14 (*Catàleg* and *Recepció* areas), for the menu only. The dashboard
  shortcuts (003 R15) keep their names.
- In [the shell decisions of 2026-10-27](../../docs/ux-discovery/2026-10-27-material-app-shell.md): the collapsible
  groups, the six-icon narrow sidebar and the absence of a search field.

## Open questions

None.
