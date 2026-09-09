## Why

The rail spends five controls on "create" — the sidebar frame's `+ New`, the
tab strip's `+`, the project header's `+`, the open card's `New agent` row (and
the bare checkout row that stands in for it), and the closed card's strip `+` —
and they share one glyph while doing three different things. Since Quick Launch
was deferred (owner, 2026-09-02, `docs/CONTEXT.md`), four of the five spawn a
**plain shell** with no word about where: `⌘T`, the strip `+`, the header `+`
and the `New agent` row all route through `openQuickAgent(null, path)`, so the
row whose label says *agent* starts none. Only the closed card's `+` reaches
the agent list, and only the card beside it says which checkout that is.

The owner's screenshot on 2026-09-02 boxed four `+` in one 276px column and
asked for fewer, with a better flow. The interview that followed settled three
things: pressing `+` **prefers opening an agent**; the user **must see which
checkout** the agent will run in; and the destination is **stated, never
re-chosen** at that surface. This is the 2026-09-02 direction's own work —
finishing the rail card so no press lies — not a new feature, and it closes
the strip spec's own open questions §15.2 ("does the actions menu belong on
the OPEN card too?") and §15.3 ("should the project header's `+` open the
actions menu?").

## What Changes

- **One create control per checkout, and it opens the agent list.** The open
  card's `New agent` row, the bare checkout row (nothing running) and the
  closed card's strip `+` all raise the same actions menu, anchored to that
  checkout, whose first group is `Run <agent>`. A checkout git does not know
  (a plain folder, rendered as flat entries) gets the same `New agent` row, so
  no project is left without a create path when the header `+` goes.
- **The project header's `+` is removed.** DL-27.18 is retired. Its only
  distinct job — a launcher for a project whose single card is open — is now
  the open card's own row.
- **The tab strip's `+` is removed in both layouts.** No DL rule owns it;
  DL-27.18's text is the one reference and goes with that rule.
- **`⌘T` opens the same agent list for the active checkout, free-standing.**
  With no card beside it, the surface states its destination in a heading
  (`project · checkout · branch`) and carries one extra row,
  `Open another project…`, which raises the Open board. An active tab with no
  workspace path raises the Open board directly. This replaces the
  `openTaskLauncher(null)` ↔ `newTab()` round trip in the current working
  tree, which recurses when no tab is active.
- **A plain shell is reached only through `New split here`.** The
  `openQuickAgent(null, …)` route from a `+` is gone on purpose. The split row
  adds a shell PANE to the checkout's existing tab, and creates a tab only when
  the checkout has none — so a shell pane is one menu row away, and **a second
  shell TAB in a checkout that already has one is no longer reachable from the
  rail.** The interview did not touch shells; this consequence is recorded for
  the owner's veto (the alternative is a `New shell tab` row in the menu).
- **The sidebar frame's `+ New` is untouched.** It adds a project or worktree
  and is the DL-27.14 drag source; it is the one control whose job is not "an
  agent in this checkout".
- **`new-tab` keeps its id and chord and changes its label** to say what it
  does now (`New Agent…`); the menu is regenerated (R3).
- **BREAKING (interaction only):** DL-27.18 retired; DL-27.25 amended (the
  open card's row and the bare row open the menu; the menu's heading returns
  ONLY for the keyboard-raised placement); DL-13.7 gains a keyboard-raised
  placement for a popover whose trigger is a chord rather than a control. No
  API, no IPC, no settings field and no R4 seam moves; the `new-tab` id and
  every keymap binding are unchanged.

### Assumption recorded for the owner

**Top-tab mode (`tabBarPosition: "top"`, selectable in Settings → Appearance)
has no sidebar, so removing the strip's `+` leaves it with no mouse create
control at all and no mouse route to the Open board.** The owner accepted
"sidebar hidden → only `⌘T`" but was not asked about a layout with no sidebar.
This change resolves it by making `⌘T`'s free-standing list complete (agents
plus `Open another project…`), so every layout has one keyboard route to
everything. The alternative — keeping `.tab-add` in `TabBar` only — was
rejected because it keeps a control whose destination is implicit exactly
where nothing on screen can state it. The owner may veto this in review.

## Capabilities

### New Capabilities

- `rail-create-controls`: which controls start an agent from Deck's chrome
  (the checkout rows, the card's strip `+`, `⌘T`, the sidebar's `+ New`), what
  each of them opens, and how each states the checkout it will run in.

### Modified Capabilities

None. `openspec/specs/` holds no capability yet; `rail-worktree-card` is
declared new by the in-progress change `rail-card-menu-agents-and-naming` and
is not modified here. **Coordination note:** that delta's "No heading block"
scenario is written against a menu raised from a card. This change adds a
keyboard-raised placement that has no card and therefore states its subject
in a heading. When that change archives, its scenario should read "raised from
a card"; until then the two texts are consistent in practice because the
free-standing heading is the composed destination line, not an `Actions for`
or `Runs in` line.

## Impact

- `src/ui/worktree-card.tsx` — `New agent` row and `BareCheckout` open the
  actions menu; the menu's open/anchor state moves into a hook both can use;
  `FlatEntries` gains the row; `onNewTabIn` leaves `WorktreeCardProps`.
- `src/ui/worktree-card-strip.tsx` — unchanged behaviour; its `+` is now one
  of three entry points to one surface.
- `src/ui/worktree-card-menus.tsx` — a free-standing placement with a
  destination heading and the `Open another project…` row; `Create branch from
  here` dropped for a checkout git does not know.
- `src/ui/agent-rail.tsx` — the header's `+`, `groupPath` and
  `headerDestination` go; `onNewTabIn` leaves `AgentRailProps`.
- `src/ui/tab-strip.tsx`, `src/ui/tab-bar.tsx` — the `+` button and the
  `onNewTab`/`newTabDisabled` props go.
- `src/ui/app.tsx` — `⌘T` routing (`onOpenTaskLauncher`) raises the
  free-standing menu or the board; `onNewTabIn` wiring goes. **This file
  carries another session's uncommitted 275-line Quick Launch deferral; work
  here is sequenced after that lands or reverts.**
- `src/terminal/tab-manager.ts` — `newTab()` keeps handing
  `activeWorkspacePath()` to the app; no materialization change.
- `src/terminal/action-registry.ts` — `new-tab` label; `npm run generate:menu`.
- `src/chrome/events.ts` — `railCardMenuOpen` already covers the obscured
  state; the free-standing placement sets the same signal.
- Styles: `04a-agent-rail.css` (`.asr-cluster__add` and its `:has` caret
  offset), `04c-rail-worktree-card.css` (`.asr-card__new`, `button.asr-bare`),
  `05-tab-bar-toolbar.css` and `11-settings-screen.css` (`.tab-add`),
  `04d-rail-card-menus.css` (heading and board row).
- Tests: `agent-rail.test.tsx`, `worktree-card.test.tsx`,
  `worktree-card-menus.test.ts`, `tab-strip.test.tsx`, `tab-bar.test.tsx`,
  `rail-cluster-drag.test.ts` (its "a header control never starts a drag"
  fixture is built on `.asr-cluster__add` and must be retargeted, not
  deleted), `keymap.test.ts` (unchanged — the id stays).
- Gallery: `src/gallery/chrome-fixtures.tsx` and
  `src/gallery/rail-worktree-cards.tsx` pass `onNewTabIn`/`onNewTab`.
- Docs: `docs/DESIGN-LANGUAGE.md` (DL-27.18, DL-27.25, DL-13.7), `AGENTS.md`
  (fork queue + current direction), `docs/CONTEXT.md` (a dated section),
  `docs/ARCHITECTURE.md` (resolved fork, at close).
- **Hosts:** the rail half is Electron-only (`AgentRail` routes Tauri to
  `RepositoryRail`, which has no header `+`). The tab strip and `⌘T` halves are
  renderer-wide and reach BOTH hosts; under Tauri the free-standing list has
  no branch to state and no git-backed rows, so its heading names the folder
  and its row set is the agents, `New split here` and `Open another project…`.
- **Not touched:** PTY ownership, process classification, the window
  coordinator, tab materialization, layout, close/quit coordination, IPC, the
  settings schema, the keymap, or any sibling repo.
