# 006 — App navigation discovery

**Status:** Discovery recorded (2026-12-23). The user selected both outcomes below as one slice. No plan, tasks,
tickets or implementation are authorized.

## Problem and outcome

Requests (verbatim, 2026-12-23): "Em pots fer un replantejament del sidebar?" and "també voldria que hi hagués una
cerca per trobar ràpid seccions".

What the current navigation does (`resources/js/composables/useAppNavigation.ts`, `resources/js/components/NavMain.vue`):

- Every group with more than one entry starts closed unless it holds the current page. A manager on the dashboard sees
  three closed groups and needs two presses to reach cycles or baskets. A reload closes the other groups again.
- The group of a destination depends on the role: receptions are under *Cooperativa*, *Economia* or *Recepció*.
- Names and icons repeat: *Estoc* and *Catàleg d'estoc*; the basket and package icons each stand for several entries.
- In the narrow desktop sidebar a group icon only widens the sidebar; it does not navigate.
- The group and the entry of the current page are both marked active.

**Outcome:** a signed-in person reaches any section they may use in one press from the menu, or by typing its name.

**Audiences:** every signed-in role, and accounts holding several.

## Boundaries and dependencies

**Non-goals**

- Searching data (a producer, a household, a product). It needs server queries and permissions per kind of data.
- Changing routes, roles, permissions, dashboard content (004) or the visual identity (005).
- Personal customisation: favourites, recent sections, reordering. Pending-work counters in the menu.
- Bottom navigation on phones.

**Existing obligations**

- 003 R14: each area shows only what the roles allow; a direct link to anything else is refused.
- 003 R15: the dashboard shortcuts of Catalogue and Receiver stay as they are.
- 005 R5 to R9 and the three shell corrections of 005 R23 stay in force.
- `docs/ux-discovery/2026-10-27-material-app-shell.md` decided collapsible groups, a six-icon narrow sidebar and no
  search field without an application-wide search. This feature replaces those three decisions.

## Candidate delivery slices

1. **One map, open groups.** The menu groups are the same for every role and stay open. Useful alone.
2. **Section search.** A dialog finds a section by name. Useful alone, but it shows each result's group, so it needs
   the groups of 1 to be settled.

**Selected (2026-12-23):** both as one slice, the menu first. They share one list of destinations, and the user
asked for one spec with the two parts.
