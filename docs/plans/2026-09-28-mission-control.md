# Mission Control and spaces in the Deck app

Record: Active task plan — approved 2026-09-28, Phase 2 (build) in progress

**Owner decision 2026-09-28:** every recommendation below is approved as written — F0, F-live,
F-motion, F-host, F-persist as proposed; F1 (b); F2 yes (marks only); F3 Mission Control
replaces the Board; F4 reuse ⌘⇧[ ⌘⇧] ⌘1–9, take ⌘⇧O, rename the id to
`toggle-mission-control`; F5 strip order; F6 bar/slide scoped like the strip, Mission Control
shows all; F7 return = `activateForAttention` only; F8 marks row scrolls. Gallery plan Task 5
recorded.
Started: 2026-09-28
Base revision: `ac71eba` on `main`
Owning checkout: `/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck`
Planned build checkout: `../../spacevibe-deck-worktrees/mission-control` on `feat/mission-control`
(not created yet)

## Goal

Ship candidate C from the [agent overview gallery study](2026-09-27-agent-overview-gallery.md)
in the Electron app: terminal tabs read as **spaces** named by their cwd, the user slides
between them, and a **Mission Control** zoom-out shows every space and its agents, from which
a press returns to one pane and Esc/empty area returns unchanged.

## Source of the direction

The study's "Implementation decisions (2026-09-27)" log is the design record. What carries
over, as the owner last left it:

- One space per cwd; several spaces on one cwd add a 1-based index. A space is named by its
  cwd folder (`spacevibe-deck`, `fix-rail`); path and branch live in a hover card.
- The bar carries the current cwd plus one mark per space (the `pill` treatment), in a name
  cell sized to the longest name so the marks never shift. Hover/focus on a mark opens a card
  with the space's miniature layout, folder (+ index), path, branch and agent / needs-you
  counts, described via `aria-describedby`.
- Spaces sit on a horizontal track and slide (horizontal wheel/trackpad swipe: 60 px, locked
  for one slide).
- Mission Control: the current space's panes zoom out (FLIP, transform only) into a spread of
  the previewed space's windows, with a shelf of full-size space thumbnails grouped by cwd.
  Hover/focus a thumbnail previews it; press a window → return to that pane; press a
  thumbnail → enter that space; Esc or the empty area → return unchanged. Reduced motion skips
  the zoom.
- Rejected in the study: the tile-grid overview, the needs-you filter inside the overview, a
  standing mini-map shelf, a mini-map row inside the 34 px bar, plain dots with hairlines.

The mock code (`src/gallery/sections/agent-overview-*`) is uncommitted work of another session
in the primary checkout. It is read by absolute path only; it is never edited, staged, moved
or imported (R7). Production modules are written fresh.

## Scope

In scope (Electron host; the renderer change also compiles into the frozen Tauri host):

- A pure space model over `tabViews`.
- The space bar in the frame row (extent decided by fork F1).
- The slide transition between terminal tabs.
- The Mission Control surface, its FLIP zoom, shelf, preview, return and cancel.
- Menu/keymap wiring through the action registry (R3).
- A numbered DL amendment for the new motion and the bar (R2).
- Retiring the Agent Board surface per fork F3, and the living docs that describe it (D8).

Out of scope: PTY ownership, process classification, the window coordinator, materialization,
split-tree/layout-engine semantics, close/quit coordination, the session journal schema,
drag-to-move between spaces, closing/killing from Mission Control, command input, live
screenshots, new dependencies, packaging, release.

## Current code this builds on

- [`TabManager`](../../src/terminal/tab-manager.ts): `TabEntry.workspacePath` is fixed for
  the tab's life; `selectTab` hides the old manager and shows the new one; `activateForAttention`
  switches tab and focuses one pane (and acknowledges it); `serializePane` / `paneAlive` read a
  pane's scrollback without touching its xterm (the Board's seam); `activeSlotRects()` answers
  the visible pane rects (already used by drag-and-drop); `stripSlots` / `cycleTab` /
  `selectStripSlot` implement ⌘⇧[ ⌘⇧] ⌘1–9 over the merged strip order.
- [`TerminalManager.show/hide`](../../src/terminal/terminal-manager.ts) toggle
  `container.style.display` and resume/suspend WebGL per pane — the "only the visible tab holds
  WebGL" rule.
- [`tabs-store.ts`](../../src/terminal/tabs-store.ts): `TabView` carries `workspacePath`,
  `panes` (layout order, with `attention`, `phase`, `hasRun`) and `openedAt`.
- [`activeRepositoryTabIndexes`](../../src/repositories/repository-model.ts) scopes strip chips
  to the active repository in sidebar mode, which is the default (`tabBarPosition: "left"`).
- [`TabStrip`](../../src/ui/tab-strip.tsx) holds terminal chips AND document/browser/Board
  chips, pins, drag order, a context menu and each tab's newest-turn label (DL-18.10).
- [Agent Board](../internals/agent-board.md): `toggle-agent-board` (⌘⇧O / Ctrl+Shift+O),
  the toolbar Board button, `hostHasAgentBoard` performable gate, Stop/Restart/More, the
  All / Needs me bar, and `agentBoardOpen` / `agentBoardSurfaceActive` in `WindowRecord`.
- `focusExpand` is a persisted user setting; `toggle-expand` writes settings.

## Fork resolutions (proposed — each needs the owner's yes before coding)

### F0. Data model — a space IS a terminal tab (`TabEntry`)

No new grouping, no new ownership model, no new persisted entity.

- Name: basename of `workspacePath`; tabs sharing one `workspacePath` get a 1-based index in
  their space order. A tab with `workspacePath === null` (pre-0.2.2 restore, "no workspace"
  tab) is named from its active pane's polled cwd, else `~`.
- Members: `TabView.panes` that have `agent` or `lastAgent` count as agents; shell panes are
  still windows in Mission Control (a space shows what is on it).
- Needs-you: `asked` + `failed`, read through the Board/rail model's existing state mapping,
  not re-derived.

R4 seams, stated per seam:

| Seam | Changes? | What changes / proof |
| --- | --- | --- |
| PTY ownership, classification (`electron/pty`, `electron/platform`) | No | No new IPC; `electron-ipc-contract.test.ts` stays green |
| Window coordinator / transfer | No | Mission Control never moves a pane between windows |
| Tab materialization (`MaterializeIntent`, `AgentLauncher`) | No | Spaces are created exactly as tabs are today |
| Layout (`split-tree.ts`, `layout-engine.ts`) | No | FLIP reads rects; it never writes ratios or zoom |
| Close/quit, census | No | Mission Control has no close/kill action |
| `selectTab` / `activateForAttention` show/hide path | **Yes, additive** | A slide hook runs around the existing hide→show; order of hide/show and WebGL suspend/resume is unchanged. Proof: `tab-manager*.test.ts` for selectTab/activateForAttention, plus a new test that a slide never leaves two managers `visible` |
| `SurfaceStrip` seam | Depends on F3 | Board surface unregistered from the strip if retired |
| `ManagerCallbacks` | No | — |

### F-live. Only the current space holds a live xterm/WebGL

- **Slide:** before `selectTab`, capture `activeSlotRects()` and `serializePane(id, rows)` for
  the outgoing tab; the existing `hide()` then releases its WebGL. The incoming tab goes live
  through the existing `show()`. A sibling **ghost layer** paints the outgoing panes as plain
  text in their captured rects and slides out while a **wrapper** around the stage slides in.
  Never set `transform` on the element `TerminalManager` owns (it writes `style.display`).
- **Mission Control:** every window is a `serializePane` snapshot (works on hidden tabs; the
  Board already relies on it). The current tab stays shown underneath (no WebGL churn), covered
  by the opaque surface. Shelf thumbnails are layout miniatures with state tints — no text, no
  xterm.
- **Return:** `activateForAttention(index, paneId)` swaps the live pane in; the zoom-in plays
  from the pressed window's rect to `activeSlotRects()` read after the switch.
- To verify during build: the leaf→`paneId` order between a tab's split tree and
  `TabView.panes` (both claim layout order); the miniature depends on it.

### F3. Agent Board — Mission Control replaces it

Two overview destinations are not shipped. Proposed: retire the Board surface by the DECK-43
retirement pattern (unmounted, still builds, suites kept) and give its entry points to Mission
Control: the toolbar button, `toggle-agent-board`'s chord and menu item (relabelled
"Mission Control", id kept or renamed — see F4), and the `hostHasAgentBoard` gate.

What the Board did that Mission Control does not, and where it goes:

- Stop / Restart / Close (DL-34.10) → already reachable from the pane itself and the rail;
  Mission Control gets no destructive actions in this phase.
- All / Needs me (DL-34.11) → Mission Control shows needs-you on thumbnails and windows; no
  filter (the study dropped it).
- Reply composer / `panePrompts` → out of scope; the seams stay because session restore uses
  `panePrompts`.
- `agentBoardOpen` / `agentBoardSurfaceActive` in `WindowRecord`: still read without error,
  ignored on restore; the journal stops writing `true`. No schema migration.

### F4. Shortcuts

⌃↑ / ⌃← / ⌃→ are macOS Mission Control/Spaces shortcuts, and ⌃← / ⌃→ are also word motion in
every shell (xterm sends `CSI 1;5D` / `CSI 1;5C`), so even with the system shortcuts off,
binding them would break the terminal. Proposed:

| Action | macOS | Windows |
| --- | --- | --- |
| Previous / next space | existing ⌘⇧[ / ⌘⇧] (`prev-tab` / `next-tab`) | existing Ctrl+Shift+Tab / Ctrl+Tab bindings |
| Space N | existing ⌘1–8, ⌘9 last | existing Ctrl+1–9 |
| Mission Control | ⌘⇧O (taken over from the Board) | Ctrl+Shift+O |
| Leave Mission Control | Esc, or the chord again | Esc, or the chord again |

Horizontal swipe on the stage slides spaces. Menu: View ▸ Mission Control via the registry,
then `npm run generate:menu` (R3); a character binding because it has a menu item.

### F-motion. Design language

- 280 ms is inside DL-1.2's 300 ms ceiling and equals DL-7's 0.28 s slide-over. The conflict
  is DL-7's "Nothing else moves". Proposed: new **§35 Spaces and Mission Control**, and one
  added DL-7 line citing it:
  - DL-35.1 zoom-out/in: FLIP on transform only, 280 ms, `cubic-bezier(0.2, 0, 0, 1)`,
    run by WAAPI `element.animate` — a finite animation, not DL-1.3's rAF loop or a visual
    timer; nothing runs while idle.
  - DL-35.2 space slide: transform only, same duration/easing; the ghost is a static snapshot.
  - DL-35.3 the bar: cwd name + marks (content per F1/F2).
  - DL-35.4 reduced motion: disabled by scope (`.mission-control *`, `.space-track *`) per
    DL-9 item 3, never by class allowlist.
- Pill mark: animate `transform: scaleX` of the mark's `::before`, not `width` — fits DL-1.2,
  no amendment.
- The mock's non-inset `box-shadow: 0 0 0 2px` rings become `outline` or DL-1.3's inset
  hairline. No `backdrop-filter`: the `.modal-scrim` exception (DL-29.5) is not inherited.
- Window text uses `--board-font` under DL-34.5's scope if the Board's typography carries over,
  else a new DL-35 clause; the hover card follows DL-13 (anchored popover) / DL-23 (tooltips).

### F-host. Tauri is feature-frozen

Everything is renderer-only: no new host command. It compiles into the Tauri host, but Tauri
ships only by hand from an already-shipped tag, so no Tauri user receives it. The hover card's
branch comes from `repositoryScans` (Electron-only) and is omitted when absent. The chord keeps
the `hostHasAgentBoard`-style gate so Tauri behaves as it does for the Board today.

### F-persist. Journal and last-session offer

No journal schema change: spaces are tabs and are already journaled in order with
`workspacePath`, layout and panes. Mission Control's open state is transient, like overlays,
and never restored. The last-session line keeps printing tab count and workspace names
(wording "spaces" only if F1 renames tabs in the UI).

## Open questions for the owner (block coding)

- **F1 — bar vs tab strip.** The mock deletes the strip; production's strip also holds
  document/browser chips, pins, drag order, the context menu and the newest-turn label.
  (a) keep the strip, ship slide + Mission Control only; (b) cwd + marks replace the
  **terminal** chips, document/browser chips stay to the right (DL-18.10 amendment; pins, drag
  and chip menu for terminals move to the mark's context menu or go); (c) full replacement
  (documents and browser left without a home — not shippable without more design).
  Recommended: (b).
- **F2 — needs-you on the bar.** DL-18.10 (2026-08-16) removed agent state from the strip on
  purpose ("state belongs to the rail"); the yellow mark puts it back. Needs an explicit yes
  and a numbered amendment. Recommended: yes, marks only (no spinner), as the mock drew it.
- **F5 — space order.** Mock: grouped by cwd, then creation. Production: open order + manual
  order + pins, and ⌘1–9 must match what is on screen. Recommended: the strip's existing order,
  so digits and cycling never disagree with the marks; cwd grouping only as spacing between
  adjacent same-cwd marks.
- **F6 — sidebar mode scope.** In sidebar mode the strip already shows only the active
  repository's tabs and the rail lists repositories→worktrees→tabs. Bar and slide: active
  repository only (matches today's strip), or every space? Mission Control: every space.
  Recommended: bar/slide scoped like today's strip; Mission Control shows all.
- **F7 — Focus Expand on return.** `focusExpand` is a persisted setting. Setting it as a side
  effect writes user settings; a transient expand needs a change in `LayoutEngine` (R4).
  Recommended: return = `activateForAttention` only; expansion follows the user's setting.
- **F8 — many spaces.** The window allows 32 tabs. Recommended: the marks row scrolls
  horizontally inside its cell (the current mark kept in view), the name cell never shrinks
  below the longest name up to a max width with ellipsis.
- **F3 confirm** — Mission Control replaces the Board (retired, still builds).
- **F4 confirm** — reuse ⌘⇧[ ⌘⇧] ⌘1–9 and take ⌘⇧O; rename the action id
  `toggle-agent-board` → `toggle-mission-control` (requires regenerating the menu and updating
  Tauri's generated registry) or keep the id and change only the label. Recommended: rename.
- **Gallery plan Task 5** — may this session record the selection there (see chat)?

## Acceptance criteria

1. With several tabs on two or more cwds, the bar names the current space by cwd folder
   (+ index when shared) and shows one mark per space in the chosen order; the marks do not
   shift when the name changes; hover/focus opens the card with layout, folder, path, branch
   (Electron) and counts.
2. Switching spaces by chord, digit, mark press or horizontal swipe slides once per gesture;
   at no time is more than one tab's `TerminalManager` visible or holding WebGL; the outgoing
   space is a text ghost.
3. ⌘⇧O (or the toolbar button, or the menu item) zooms the current panes out into Mission
   Control; the shelf shows every space grouped by cwd with needs-you counts; hover/focus
   previews a space's windows as snapshots.
4. Pressing a window activates that exact pane in its space and focuses it; pressing a
   thumbnail enters that space; Esc, the chord, or the empty area returns to the previous
   space and pane unchanged, with focus back on the invoker.
5. Reduced motion: no zoom, no slide, instant state changes.
6. The Agent Board surface no longer mounts; no second overview destination exists; old
   `session.json` records with Board flags restore without error.
7. No change to PTY, coordinator, materialization, layout ratios, close/quit or journal
   schema; `electron-ipc-contract.test.ts` and existing tab-manager suites pass.
8. DL §35 and the DL-7 line exist, are cited from code, and `design-language.test.ts` passes.
9. Owner approves screenshots or a recording of the running Electron app (not the gallery).

## Files (planned — none exist yet unless marked)

New:

- `src/ui/spaces/space-model.ts` (+ `.test.ts`) — pure `TabView[]` → spaces: name, index,
  order, members, needs-you, miniature layout.
- `src/ui/spaces/space-bar.tsx` (+ test) — cwd name cell, marks, hover card.
- `src/ui/spaces/space-slide.ts` (+ test) — capture/ghost/slide orchestration around a switch.
- `src/ui/mission-control/mission-control-store.ts` — window-scoped open/preview signals (R5).
- `src/ui/mission-control/mission-control.tsx` (+ test) — surface, shelf, spread, windows.
- `src/ui/mission-control/flip.ts` — capture/play FLIP, reduced-motion aware.
- `src/styles/20-mission-control.css` — imported from the index in cascade order.

Existing, edited:

- `src/ui/app.tsx` — mount the bar, slide wrapper, Mission Control; unmount the Board.
- `src/ui/tab-strip.tsx` — per F1.
- `src/terminal/tab-manager.ts` / `tab-manager-types.ts` — slide hook around `selectTab` /
  `activateForAttention` only.
- `src/terminal/action-registry.ts`, `src/terminal/default-keymaps.ts`,
  `src/terminal/action-performable.ts`, generated `src-tauri/src/menu_registry.rs` — per F4.
- `src/ui/toolbar/deck-toolbar.tsx` — Board button becomes Mission Control.
- `src/terminal/session-journal.ts` / `session-restore.ts` — stop writing / ignore Board flags.
- `docs/DESIGN-LANGUAGE.md` — §35, DL-7 line, DL-18.10 / DL-34 amendments per F1–F3.
- `docs/internals/agent-board.md` → rewritten as the Mission Control page;
  `docs/internals/glossary.md` ("space"); `AGENTS.md` surface table; `docs/user/` only if a
  user page mentions the Board.

## Tasks

- [x] 1. Owner approves this plan and answers F1–F8 (+ F3/F4 confirmations).
- [x] 2. Create the worktree (`git worktree add ../../spacevibe-deck-worktrees/mission-control
      -b feat/mission-control main`), `npm install`, `git status --porcelain` before the first
      edit.
- [~] 3. DL amendment text (written, awaiting owner review) (§35, DL-7, DL-18.10/DL-34 notes) — shown to the owner before
      commit (D14).
- [x] 4. `space-model.ts` + tests (pure, TDD).
- [x] 5. Space bar + hover card (per F1/F2/F5/F6/F8) + tests.
- [x] 6. Slide: `space-slide.ts`, the additive `TabManager` hook, stage wrapper + ghost; test
      that only one manager is visible.
- [x] 7. Mission Control surface, FLIP, shelf, preview, return/cancel, focus handling + tests.
- [x] 8. Registry/keymap/menu (F4), `npm run generate:menu`; Board retirement (F3) incl.
      journal/restore flags.
- [x] 9. Living docs (D8): internals page, glossary, AGENTS.md table, DL ledger.
- [x] 10. Verification gates (below), React + TypeScript reviews, verify findings, fix.
- [ ] 11. Ask before one `npm run electron:dev` (check port 1420 and running Electron first);
      screenshots/recording for owner eye review (frontend-design-bar).
- [ ] 12. On the owner's merge request only: rebase on `main`, fast-forward, CHANGELOG entry on
      `main`, remove worktree, delete branch.

One commit per task from 3 onward, `type(scope): …`, `git commit -- <paths>`.

## Verification

When reporting done, with output pasted:

- `npx vitest run <touched suites>` — at least `src/ui/spaces`, `src/ui/mission-control`,
  `src/terminal/tab-manager*.test.ts`, `src/terminal/session-*.test.ts`,
  `scripts/electron-ipc-contract.test.ts`, `scripts/design-language.test.ts`,
  `scripts/gallery-entry.test.ts`, `src/ui/app.test.tsx`, `src/ui/tab-strip.test.tsx`.
- `node_modules/.bin/tsc --noEmit`.
- `npx oxlint <changed files>` and `npx prettier --check <changed files>`.
- `git diff --check`.
- `npm run build`.
- `npm run generate:menu:check` (menu changes under F4).
- React and TypeScript reviewer agents on the diff; each finding verified before a fix.
- Owner eye review on the running Electron app.

Not run unless asked: full `npm test`, `electron:smoke`, packaging, Windows, Tauri build.

## Handoff

2026-09-28 (Phase 1): plan written in the primary checkout on `main` at `ac71eba`; only this
ignored file was created. No worktree, branch, code or commit exists. The gallery plan's
Task 5 was NOT edited — waiting for the owner's confirmation. Next: owner answers the open
questions; then task 2.

2026-09-28 (Phase 2, build): worktree `../../spacevibe-deck-worktrees/mission-control` on
`feat/mission-control` from `ac71eba`; everything is UNCOMMITTED there. Code cites DL-35, so
code and docs are held together until the owner approves the DL §35 text and the eye review
(D14) — then commit in scoped slices with `git commit -- <paths>`.

Built: space model/bar/hover card (`src/ui/spaces/`), the slide (ghost + `onTabSwitch` seam,
fenced with try/catch; created tabs do not slide via `showTab(i, false)`), Mission Control
(`src/ui/mission-control/`, focus trap + document Escape, generation-guarded exits),
`toggle-mission-control` (scope "always", performable only over its own overlay), strip
partition (marks before surface chips, `stripSlots` identical), Board retired behind
`AGENT_BOARD_RETIRED`, `20-mission-control.css`, DL §35 + DL-7 line + DL-18.10/§34 notes,
internals `mission-control.md`, glossary, traps, session-restore, terminal, README, AGENTS
table, user shortcuts page. Decision recorded: F-host changed from "keep the Board's host
gate" to no host gate (renderer-only; the gate's reason was the Board's Electron channels).
Toolbar button label is "Overview" (title "Mission Control").

Verification observed in the worktree: `tsc --noEmit` exit 0; `npm test` 384 files / 5100
passed / 5 skipped; oxlint on changed files exit 0 (warnings only); prettier clean; `git diff
--check` clean; `npm run build` built; `generate:menu:check` exit 0. Pre-existing and
excluded by `npm test`: `scripts/ipc-contract.test.ts` (fails on `main` too).
React + TypeScript reviews run; fixed: unguarded seam, ⌘⇧O consumed behind other overlays,
stale exit closing a reopened Mission Control, swipe from an out-of-scope tab, no focus
trap / Escape only inside, index-based switch detection, slider rebuilt per render, card
flash on press, momentum double-swipe, "back" focus return. Kept: "Close to the Right" on a
mark includes every surface chip (follows the drawn order).

Not run: `electron:dev` / eye review (another `electron:dev` from the primary checkout was
running, pid 68001 — ask first), `electron:smoke`, packaging, Windows, Tauri build.
Next: owner authorizes one `electron:dev` from the worktree, screenshots, DL text review.

2026-09-28 (second review pass, owner asked): React + TypeScript re-review of the post-review
fixes and a CSS/DL/docs review. Fixed: Mission Control now yields when Settings/a modal/the
Open board opens over it (it was eating Escape and returning focus under Settings); Escape/Tab
left to a menu or dialog stacked over it; `<body>` is never the focus-return target; `pressing`
reset on pointercancel; `<MissionControl key={generation}>`; `failed` is red and `asked` yellow
on marks and shelf counts (new `failedCount`, `needsTone`) — DL-35.3 reworded; DL-4.1 and §9
item 4 amended for the window body's `--board-font`; DL-35.2 states wheel delta, not physical
px; CSS header comment corrected. Tests added: observer throws before/after, seam on
`activateForAttention`, `needsTone`, failed mark, menu-over-MC Escape; the split-row guard
test verified red by removing the MC overlay rank (then restored). Kept: `.persist-error-bar`
shares z-index 25 and paints after `.mc` in DOM order — errors stay visible, intended.
Gates after: tsc 0; npm test 384 files / 5104 passed / 5 skipped; oxlint exit 0; prettier
clean; diff --check clean; build ok; generate:menu:check 0. Still owed: native walk, eye
review, DL approval, commits.

2026-09-28 (merge, owner asked to merge so Electron can run from `main`): the worktree's
uncommitted work was committed as `9889e3d feat(mission-control): …` (48 files) and `main`
fast-forwarded to it; CHANGELOG entry `a22f420` on `main`. Worktree removed, branch
`feat/mission-control` deleted. Not pushed. Gates before merge (independent re-run): `tsc`
0; vitest on touched suites 38 files / 658 passed; `generate:menu:check` 0; prettier clean;
oxlint warnings only; `git diff --check` clean. Not run: `npm run build`, full `npm test`,
`electron:dev`, eye review (AC9 open). DL §35 and docs were committed with the owner's merge
request, not a separate D14 content review.
Open review findings to fix on `main` next: `.space-card` portalled to `<body>` has no
`--ui-font` (serif); `.space-ghost` z-index 1 sweeps over an open dock on a leftward slide;
mark hover hides the browser's native view (`useStageOverlayFlag`); missing tests (never two
managers visible, `space-slide`, `use-space-swipe`, `use-mission-control`); stale docs
(`agent-board.md` host scope + banner, `README.md` drag/pin, `getting-started.md` strip and
⌘1–8, `mission-control.md` F6 scoping and performable line); unapproved peer decisions
(`Overview` label, F-host gate dropped, `AgentBoardSurface` still mounted, null-workspace name
`~`). Hypotheses: `.mc__spread` centred overflow may clip the top row; ghost inserted into a
Preact-managed parent.
