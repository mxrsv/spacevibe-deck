# Space names

Status: tasks 1–6 merged into `main` 2026-09-30; tasks 7 and 8 open, DL edits await owner
approval. Owner chose the direction 2026-09-29.

## Problem

A space is a terminal tab (`src/ui/spaces/space-model.ts`). Several spaces in one folder read
`spacevibe-deck 1`, `spacevibe-deck 2`, which says nothing about what each is for. Worktrees
are not an acceptable answer: not every user wants them.

## Decisions (owner, 2026-09-29)

- No nested sub-workspace tier. A space stays a tab; the user may **name** it.
- Default is unnamed and shows today's `folder N` label. No name prompt on create.
- Rename in place: double-click the label, Enter saves, Esc cancels, an empty name reverts to
  the default. The name belongs to the tab, so every surface updates together.
- **Strip and Mission Control: candidate A** ("name replaces the folder").
  - Strip label cell shows the name; branch only in the hover card.
  - Shelf keeps its folder header; a thumbnail shows the name, an unnamed one its index.
  - Hover card title is the name; the subtitle is `folder N · branch · agents · needs`.
- **Sidebar: candidate C** ("name over sentence").
  - Every pane row of a named tab shows two lines: the name in semibold, then the pane's
    sentence.
  - No ordinal suffix (`auth 2`) for named rows.
  - Unnamed rows stay one line, unchanged.
- Rejected:
  - B (`folder · name`), because it needs a wider strip cell and loses the rail sentence.
  - C on the strip, because it puts too much text on the strip.
  - A on the rail, because it prints `auth` and `auth 2` and hides the sentence.
- Specimens: gallery section `space-names` (`src/gallery/sections/space-names-*`), uncommitted.

## Facts that shape the work

- Persistence already exists. `TabView.name` travels through `captureSession()` into the
  journal (`src/terminal/tab-manager.ts`, `name: override?.name`) and comes back on restore
  and reopen. No schema change is needed.
- No runtime setter exists; the old rename control is gone. `overrides` is set only on
  restore and adoption.
- The Electron rail has no tab row since 2026-08-26 (DL-27.23/27.24). The row label comes from
  `buildCardEntries` in `src/ui/agent-rail-card-model.ts`
  (`row.named ? row.title : pane.message…`) plus the ordinal dedupe that follows it.
  `identityOf` feeds only the Tauri `RepositoryRail`.

## Scope and host

Renderer only, plus one TabManager method. It works on Electron and compiles into frozen
Tauri, where the legacy rail already prints `customName`.

## Tasks

1. `TabManager.renameTab(index, name | null)`: set or clear `overrides[key].name`, then run
   `syncViews`. Add a unit test that covers rename, clear and survival across a poll.
2. `space-model.ts`: add `name: string | null` to `Space`.
3. Strip (`space-bar.tsx`) and hover card: label = name ?? `folder N`. Add inline rename,
   keeping the cell width fixed while editing so the marks do not shift (a specimen gap).
4. Mission Control shelf (`mission-control.tsx` `Shelf`): thumbnail label = name ?? index;
   inline rename. The shelf button must hold an input, so solve the button-in-button problem.
5. Rail (`agent-rail-card-model.ts` + `CardAgentRow`): add a two-line row for named tabs, drop
   the ordinal for named rows, and add inline rename on double-click.
6. `DESIGN-LANGUAGE.md`: amend DL-35.3 (strip label), DL-35.1 (shelf) and DL-27.15 (one-line
   row → two lines for named tabs), and update the ledger.
7. `CHANGELOG.md` entry at merge time.
8. Park the gallery section the `unread-mark-variants` way once shipped.

## Open questions

- Should the keyboard get a rename entry (menu action `rename-space`)? The registry
  (R3) is generated; this is not a fork, but a chord would need its own choice. **Still open;
  not built.** Rename is double-click only, so it has no keyboard path today.
- ~~What is the name length cap?~~ Resolved: the journal bounds no `name`, so
  `MAX_TAB_NAME_LENGTH = 40` in `tabs-store.ts` (implementer's choice, cheap to change).

## Rulings made while implementing (2026-09-29)

- **Name cap 40**, trimmed, enforced in `normalizeTabName` and as the field's `maxLength`.
- **Rail label:** a named pane's `label` is `name · sentence`, and the dedupe ordinal lands on
  the sentence (`auth · Claude 2`), never on the name. The plan said "drop the ordinal"; moving
  it keeps `label` unique within a checkout, which the aria-label and close label need.
  `RailCardPane` gained `tabName?` and `sentence?`, optional so nine fixtures did not change.
- **Blur saves** the rename (the plan named only Enter and Esc); an unchanged name is a cancel.
- **Strip label** for an unnamed space is `folder N` (the plan's wording); shipped code showed
  the bare folder there, so a shared folder now shows its index in the label too.
- **Strip field floats** over the name's cell (`width: max(100%, 148px)`) instead of resizing
  it, so marks never shift; it overlaps the first marks while open.
- **Shelf thumbnail is `div[role=button]`**, not `<button>`, to hold the input; Enter and Space
  are wired by hand. A press on the label does not enter the space, or a double-click could
  never rename; Esc in the field cancels the edit only.
- **Segment-menu copy of the rail row** renders two lines for a named tab but has no rename
  gesture (no `onRenameTab` is passed there).

## Checkout

Worktree `/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/space-names`, branch
`feat/space-names`, cut from `main` at `a22f420`; commits `d5d82cd..112d20d`. It was cut from
committed `main` because the primary checkout still holds uncommitted work in `space-bar.tsx`,
`tab-strip.tsx`, `agent-rail.tsx`, `use-mission-control.tsx`, `tab-manager.ts` and
`DESIGN-LANGUAGE.md`, the same files this task edits. Owner chose the worktree on 2026-09-29.

## Verification

Run 2026-09-29 in the worktree: `tsc --noEmit` clean; `oxlint` + `prettier` on the changed
files (warnings only, none new in kind); `vitest run src/ui` (88 of 89 files passed, the two
failures were `agent-rail-model.test.ts` cases that asserted the old label and were rewritten);
then the 10 touched suites plus `scripts/design-language.test.ts` together, 262 of 262 passed.

Not run: full `npm test`, `npm run build`, `npm run lint`, `generate:menu:check`, and the
`electron:dev` eye check (standing rule: gates run when asked). Eye check to owe: the strip field
over a short and a 40-character name, the shelf field inside a 96px thumbnail, a named and an
unnamed space in one folder across strip, shelf and rail, a rail double-click on a row whose tab
is not current (the first click switches tab, then the field opens), and two-line rows in the
segment menu.

## Handoff

2026-09-30: tasks 1–6 merged into `main` (fast-forward, tip `f11d896`) after the owner
authorised committing the dirty batch as `27d7a1b`; the branch was rebased onto it, two
conflicts in `space-bar.tsx` and `tab-strip.test.tsx` resolved, the worktree and branch removed.
The same branch also carries the Quick Launch `Split` / `New space` buttons (`f11d896`), which
belong to no plan. `Space.name` broke one gallery fixture, fixed in `space-names-data.ts`.
Remaining:

- `DESIGN-LANGUAGE.md` amendments (DL-27.15, DL-32.6, DL-35.1, DL-35.3, the §35 intro, one
  ledger row) are applied to `main`'s working tree, uncommitted, awaiting owner approval (D14).
- Task 7, the `CHANGELOG.md` entry, is not written: `CHANGELOG.md` already heads `2.2.0`.
- Task 8, parking the `space-names` gallery section: not done; it is on `main` now.
- Eye check on `main` via `electron:dev` is still owed (list under Verification).
