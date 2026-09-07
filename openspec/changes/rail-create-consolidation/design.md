## Context

See `proposal.md` — Why. What shapes the approach is where the pieces already
are:

- **The menu exists and is pure over its inputs.** `CardActionsMenu`
  (`src/ui/worktree-card-menus.tsx`) renders `actionGroups(actions, group)`
  as DL-13.8 rows, places itself beside a `DOMRect` with
  `useSurfacePlacement`, flips and clamps against the viewport, re-measures
  when discovery lands, and sets `railCardMenuOpen` so `browserPanelObscured`
  hides the browser's native view under it. Since 2026-08-30 it has no
  heading; the card 6px away states the subject.
- **The menu's state lives in one place too many and one too few.**
  `WorktreeCard` owns `actionsAt`/`actionsTrigger` and mounts the menu; the
  strip's `+` and a right-click reach it. `BareCheckout` (a checkout with
  nothing open) and `FlatEntries` (a folder git does not know) have no mount
  at all, and the open card's `New agent` row bypasses the menu for
  `onNewTabIn`.
- **Every `+` except the strip's resolves to a shell today.**
  `onNewTabIn(path)` → `App.openTaskLauncher(path)` →
  `openQuickAgent(null, path)`; `⌘T` → `TabManager.newTab()` →
  `deps.onOpenTaskLauncher(activeWorkspacePath())` → the same, and a `null`
  path calls `newTab()` back, which recurses when no tab is active. This is
  the uncommitted Quick Launch deferral in `app.tsx` (275 lines deleted,
  another session's work).
- **Two layouts, two hosts.** `tabBarPosition: "left"` mounts the rail and
  the sidebar frame; `"top"` mounts `TabBar` and no sidebar at all
  (`desktop-chrome.tsx`). `AgentRail` routes Tauri to `RepositoryRail`, which
  has no header `+`; the tab strip and `⌘T` reach both hosts.
- **Standing constraints.** R3 (menu output is generated), R4 (no
  materialization change without a plan), DL-19.7 (omit a control the host
  cannot wire, never disable it), DL-13.7/13.8 (the popover and row genre),
  the 2026-09-02 direction (finish the rail card; no new feature; Quick Launch
  stays deferred, `AgentQuickPicker` stays compiled and unmounted;
  `Create branch from here` stays unwired until it has a create surface).

## Goals / Non-Goals

**Goals:**

- One surface for "start an agent here", reached from three places on a
  checkout and from one chord, with one row vocabulary.
- The destination is readable in every placement: the anchored card or row
  when there is one, a heading when there is not.
- Nothing starts on a `+` press. Every process starts from a row that names
  it.
- Both layouts and both hosts keep a keyboard route to an agent and to the
  Open board.

**Non-Goals:**

- Re-choosing the destination inside the menu (the Open board's job).
- Quick Launch's return, or any change to what `Run <agent>` or
  `New split here` do once chosen.
- Materialization, PTY, layout or close/quit changes (R4 seams untouched).
- The Tauri rail (`RepositoryRail`), drag-to-dock (DL-27.14), the `new-tab`
  id or any keymap binding.

## Decisions

### D1. One menu, two placements — not two menus, not a revived picker

`CardActionsMenu` gains a placement: **anchored** (today's behaviour — hangs
off the card or row rect, no heading, DL-27.25 as amended 2026-08-30) and
**free-standing** (raised by `⌘T` — placed at the stage strip's leading edge
under the frame row, with a heading stating the destination and one trailing
group holding `Open another project…`). The row set between heading and
trailer is identical in both.

- *Alternative: `⌘T` reveals the sidebar and pins the active card's menu.*
  Rejected — a chord that resizes the layout is a side effect, and top-tab
  mode has no sidebar to reveal.
- *Alternative: revive `AgentQuickPicker` for `⌘T`.* Rejected — a second row
  vocabulary for the same list, which is the thing this change removes; DL-29.7
  stays retired in practice.
- *Alternative: keep `⌘T` as "shell in the active checkout".* Rejected — the
  implicit destination the owner named as the defect.

The heading is the composed destination line (`project · checkout · branch`,
via the same `whereOf` rule that already drops a repeated segment), NOT an
`Actions for …` or `Runs in …` line, so the pending `rail-worktree-card` delta's
literal "no `Actions for` / `Runs in` line" still holds; its "first thing is an
action row" scenario is scoped to the anchored placement when that change
archives (proposal — Coordination note).

### D2. The menu reads a small subject, not the card model

`actionGroups` and the menu's accessible name today read a `RailWorktreeGroup`.
`App` does not hold those — they are built inside the rail from `tabViews`,
the cached git scans and the workspace history — and the free-standing
placement needs one for a path. So the menu takes a `MenuSubject`:
`{ project, path, repositoryPath, branch: string | null, label, labelled }`.
A pure `subjectOf(project, group)` derives it from a card's group; a pure
`subjectForWorkspace(path, scans, workspaces)` in `agent-rail-model.ts`
derives it for `⌘T` from the same inputs the rail uses, answering
`labelled: false` and `branch: null` when git does not know the path (which is
every path under Tauri).

- *Alternative: lift the rail model into `App`.* Rejected — moves a rendering
  concern into the app root for one caller and re-derives the model twice.
- *Alternative: `⌘T` opens the board when the rail has no card for the path.*
  Rejected — makes `⌘T` answer differently depending on what is on screen.

### D3. Menu state lifts into a hook every checkout shape can use

`useActionsMenu()` owns `{ rect, trigger, toggleAt(rect, trigger), close }`
and returns the menu element to render as a sibling (`position: fixed`, so
the host's box does not matter). `WorktreeCard` (open and closed),
`BareCheckout` and the flat-entries wrapper each call it. `trigger` is the
pressed row or `+`, so the outside-press exemption keeps a second press a
toggle rather than a close-and-reopen, exactly as the strip's `+` behaves
today. A right-click on the card still anchors to the card rect with
`trigger: null`.

### D4. The project header's `+` is deleted, unconditionally

`.asr-cluster__add`, `groupPath`, `headerDestination`, the `aria-label`
"New tab in …", the `:has(.asr-cluster__add)` caret offset and the CSS block
go. Not kept for unlabelled projects (D5 covers them), not kept for a
single-checkout project (its open card's row covers it — the exact case the
strip spec §7.4 kept it for).

- *Alternative: keep it for unlabelled projects only.* Rejected — two rules
  for one glyph; the row in D5 is the shape the open card already uses.

### D5. Flat entries gain the open card's row

A folder git does not know renders `FlatEntries` with no box, head or strip.
It gets the same `New agent` row after its entries (or alone, for a remembered
folder with none), opening the anchored menu with `labelled: false`: no
`Create branch from here` (needs git; already optional), OS rows as today.

### D6. The tab strip's `+` goes in both layouts

`.tab-add`, `onNewTab` and `newTabDisabled` leave `TabStrip` and `TabBar`;
`05-tab-bar-toolbar.css`'s block and `11-settings-screen.css`'s
`[data-tauri-drag-region] .tab-add` rule go. Top-tab mode's loss of every
mouse create control is recorded in the proposal and covered by D1's trailing
`Open another project…` row.

- *Alternative: keep `.tab-add` in `TabBar` only.* Rejected in design, named
  for the owner's veto — it keeps a control whose destination is implicit
  exactly where nothing on screen can state it.

### D7. `⌘T` routing stays on the seam it already has

`TabManager.newTab()` is unchanged: it hands `activeWorkspacePath()` to
`deps.onOpenTaskLauncher`. `App`'s handler becomes: `null` → `openTaskBoard()`;
a path → set a window-scoped `keyboardMenuFor` signal (R5) that mounts the
free-standing `CardActionsMenu` with `subjectForWorkspace(path)`. `App` never
calls back into `newTab()`, which removes the recursion as a consequence
rather than a fix. The `taskOperationPending` guard and `new-tab`'s
"board"-tier rank (blocked while the board is up) are unchanged.

### D8. A shell is `New split here`, nowhere else

`openQuickAgent(null, path)` is no longer reachable from any `+`. The split
row (`TabManager.splitInWorkspace`) adds a shell pane to the checkout's
existing tab and materializes a tab only when the checkout has none, so a
shell PANE is one named row away in every placement — and a second shell TAB
in a checkout that already has a tab is not reachable from the rail any more.
Recorded as a decision so both losses are read as intended; the owner may ask
for a `New shell tab` row, which would ride `openQuickAgent(null, path)` on the
existing `onRunAgent` shape and change no seam.

### D9. `new-tab` keeps its id and chords and changes its label

Label `New Agent…`; `npm run generate:menu` regenerates the Tauri menu (R3).
A new action id would break every user keymap override bound to `new-tab`
for no gain.

### D10. The obscured state reuses `railCardMenuOpen`

The free-standing placement sets the same signal the anchored one does; it is
already in `browserPanelObscured`. No new signal, no IPC.

### D11. DL rules that move

- **DL-27.18** takes a retirement banner (rule text stays for citations and
  DL-28.1's history; nothing binds to it).
- **DL-27.25** amended: the open card's `New agent` row and the bare row open
  the actions menu; a folder git does not know renders the row too; the menu's
  heading returns ONLY for the keyboard-raised placement.
- **DL-13.7** amended: a popover may be KEYBOARD-raised when its trigger is a
  chord — no hover mechanics, pinned on open, closes on Escape / outside press
  / a choice, states its subject in a heading because no trigger is on screen.
- **DL-27.14** untouched. The frozen strip spec's §7.4, §7.5, §15.2 and §15.3
  are superseded by reference here and in `docs/CONTEXT.md`; the frozen file is
  not edited.

### D12. Gallery draws the heading before it ships

`chrome-fixtures.tsx` and `rail-worktree-cards.tsx` drop `onNewTabIn` /
`onNewTab`. A free-standing-menu specimen is added so the heading's type and
the anchor point are seen and chosen in the gallery rather than described
("show, don't ask" — the owner's standing preference for visual choices).

## Risks / Trade-offs

- [`app.tsx` carries another session's uncommitted deferral] → tasks that
  touch `openTaskLauncher` and the `onNewTabIn` wiring run only after that
  diff lands or reverts; every other task is independent of it.
- [Top-tab mode loses its only mouse create control] → `⌘T`'s list is complete
  (agents + board); the owner may veto by keeping `.tab-add` in `TabBar` only.
- [The free-standing heading vs. the pending `rail-worktree-card` scenario]
  → heading wording avoids the two banned lines; scope the scenario on archive.
- [Keyboard-only use of the free-standing menu] → the menu's roving focus
  exists; open focuses the first row; Escape returns focus to the terminal.
- [Tauri gains a surface while feature-frozen] → removing the strip `+` forces
  a `⌘T` answer on Tauri; D2's subject makes it the same component with fewer
  rows, not a second implementation.
- [One-press shell is gone] → `New split here` in every placement; stated in
  D8 for the owner to veto.
- [`rail-cluster-drag.test.ts` builds `.asr-cluster__add` as its
  "a header control never starts a drag" fixture] → retarget to
  `.asr-cluster__remove`; the assertion stays.
- [`agent-rail.test.tsx` asserts the header `+`, its labels and the `:has`
  caret CSS] → replaced by absence assertions and the D5 row.

## Migration Plan

No data, no settings field, no IPC. Rollback is reverting the change's
commits; `AgentQuickPicker` remains compiled and unmounted as before.

## Open Questions

- Heading type and ink for the free-standing placement (DL-13.8 gives rows
  `--type-meta` 600 over `--type-micro` faint; the heading likely takes
  `--type-meta` 600 in `--text-muted`) — decided in the gallery, changes no
  spec or task.
- The free-standing anchor's exact x (strip leading edge vs. first chip) —
  decided in the gallery, changes no spec or task.
