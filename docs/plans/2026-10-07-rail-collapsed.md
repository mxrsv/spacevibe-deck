# Rail collapsed mode (slice 4)

Record: Active task plan — **Approved 2026-10-07** (owner asked to run Sonnet agents in
parallel right after being offered "approve slice 4 as recommended"; C1–C6 taken as
recommended, C5 as corrected). This plan is the implementing agent's authorization.
Spec: [navigation rail refresh](../specs/2026-10-06-navigation-rail-refresh.md) — COLLAPSE1,
COLLAPSE2; decisions 1, 2, 4.
Base revision: `origin/main` `f1d9e362` or later (slice 3 merged: the rail tree, the needs-you
header count, the strip breadcrumb).
Canonical path: `/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck/docs/plans/2026-10-07-rail-collapsed.md`
(gitignored; a session in a worktree reads and updates it here by absolute path).
Host: renderer only, Electron. Tauri keeps `RepositoryRail` unchanged (feature-frozen). No new
host command, no IPC shape change.
Mock: `docs/plans/2026-10-06-navigation-rail-mock/index.html`, Treatment `C · Slim shell`
(the collapsed column) and `D · Recommended` (the strip breadcrumb stays). The mock invents
data; the code and this plan win over it.

## Facts this plan starts from (read at `f1d9e362`)

- The sidebar already HIDES: `settings.sidebarCollapsed` (app-level setting), toggled by
  `toggleSidebarCollapsed` in [`app.tsx`](../../src/ui/app.tsx) through
  [`SidebarToggle`](../../src/ui/sidebar-toggle.tsx) and a drag-to-collapse
  (`sidebarEffectivelyCollapsed`, `SIDEBAR_HIDDEN_WIDTH`). DL-18.9 owns that rule.
- The tree is [`AgentRail`](../../src/ui/agent-rail.tsx) → one
  [`WorktreeCard`](../../src/ui/worktree-card.tsx) per checkout; the project header's needs-you
  count (DL-27.27, amended) and `WorkspaceIcon` already exist per cluster.
- Anchored popovers use `useSurfacePlacement` / `useDismiss` / `useStageOverlayFlag` from
  [`worktree-card-menus.tsx`](../../src/ui/worktree-card-menus.tsx) (DL-13).
- The strip breadcrumb (DL-35.3, amended) already keeps identity when the rail is narrow.

## Operating contract

This section is what lets a session run every task below without stopping.

**Decided — do not re-ask.** Everything under "Decisions so far" in the spec, every item in
"Approve with this plan" once ticked, and the DL text quoted below once approved. A choice this
plan makes is the owner's choice; an implementing agent applies it.

**Decide alone, then record.** Pixel values inside existing DL scales, CSS structure, file and
component names, test shape, which existing helper to reuse, order of commits inside a task,
deleting code the change leaves without callers. Record each under "Decided alone" in the
handoff, one line with the reason. Never write "Needs owner decision" for these.

**Hard stops — the only reasons to stop and ask:**
1. A change would touch PTY ownership, process classification, the window coordinator, tab
   materialization, pane layout (`split-tree.ts`, `layout-engine.ts`) or close/quit
   coordination.
2. A DL rule outside the approved text would have to change, or a test in
   `scripts/design-language.test.ts` can only pass by deleting a `**DL-N.M**` marker.
3. A red gate that comes from this slice's change and cannot be fixed inside the slice. A red
   gate from another session's change is attributed in the handoff and not fixed.
4. Work belonging to slice 5 (TOOLS1–2) or outside the spec, or a change to the cluster drag
   controller or its drag handle (DL-27.20).

On a hard stop: commit what is green, write the blocker and two or three options with a
recommendation in the handoff, and end the session. Do not wait mid-task.

**Where it runs.** Worktree `/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/rail-collapsed`
on branch `feat/rail-collapsed` (created from `main` `f1ca58f8`), because slice 3b runs on
`main` in the primary checkout at the same time and touches the same rail files. Run
`npm install` there first. Do not edit the primary checkout's code. This plan stays at its
canonical path; update it there by absolute path. Merge (same day, AGENTS.md): when slice 3b's
spec row is `Done`, `git fetch` and `git rebase main` on the branch, resolve conflicts keeping
3b's flat two-line rows (DESIGN-LANGUAGE.md conflicts keep both sides' amendments), rerun the
slice-end gates, then from the primary checkout `git merge --ff-only feat/rail-collapsed`, push,
`git worktree remove` and delete the branch. If 3b is not Done when your tasks are finished,
record "ready to merge, waiting on 3b" in the Handoff and finish; the parent session merges.
A rebase conflict you cannot resolve without changing 3b's behaviour is a hard stop.
One `electron:dev` at a time across checkouts.

**Commits.** One per task, `git commit -- <paths>`, conventional scope, never `git add -A`.
Push `main` to `origin` after the slice's final gate run is green — approving this plan
authorizes that push. No tag, no release, no version bump.

**Gates — approving this plan is the request to run them.**
- After every task: `npm test`, `npm run build`.
- Slice end, in addition: `npm run lint`, `npm run electron:build`, `npm run
  generate:menu:check` (only if a menu registry changed), and `npm run electron:smoke` when no
  other `electron:dev` / Deck Dev is running (else record it as unrun with the reason).
- Report each gate as passed / failed / unrun with the output's last lines in the handoff.
- Known flakes, attribute and rerun once: `search-bar` timeout under the full suite,
  `prompt-popover` teardown "Errors 1", `codex-integration` EPIPE,
  `verify-electron-monaco-smoke-package` "kill EPERM". Files under `.claude/worktrees/` are
  another session's nested worktree that vitest picks up; attribute, never touch.

**Done.** Every task ticked, slice-end gates reported, `CHANGELOG.md` Unreleased entry
committed, spec's Delivery slices row 4 set to `Done` with date and commits, slice 5's plan
drafted with its own Operating contract and marked "Proposed, awaiting owner approval". Do not
start slice 5's code.

## Approve with this plan (one batch)

Each item has a recommendation; the owner ticks or overrides once.

- [x] **C1. Which collapse.** Deck already has one sidebar collapse, and it hides the column
  (DL-18.9). Options: (a) the existing collapse becomes the avatar column — one state, one
  control, one setting, and hiding the column entirely goes away on Electron; (b) a third
  state: full tree, avatar column, hidden, with a second control; (c) the avatar column only
  below a width, no control. Recommended: **(a)** — the spec's decision 4 makes C "the rail's
  collapsed mode", a collapsed rail that still says who needs you beats an empty edge, and a
  second control beside DL-18.9's would be two ways to lose the rail. Tauri keeps hiding.
- [x] **C2. Persistence.** Recommended: keep `settings.sidebarCollapsed` as the one stored fact
  (app-level, as today), so the drag-to-collapse, the toggle and restart keep their meaning;
  no new setting.
- [x] **C3. Avatar column contents.** Recommended: one avatar per project cluster, in rail
  order (DL-27.20's stored order), drawn by the existing `WorkspaceIcon`, with the header's
  needs-you count as a corner badge in the same two inks (yellow, red when any failed) and
  nothing at zero; the project holding the focused pane carries DL-27.28's current mark.
  Remembered projects are omitted (the column is live work).
- [x] **C4. Flyout.** Recommended: pressing an avatar opens a DL-13 anchored popover beside the
  column that renders that project's checkouts with the SAME `WorktreeCard` tree, so focus
  (RAIL5), close, rename and the `+` behave exactly as in the full rail. Choosing a row
  focuses its pane and closes the flyout; Esc closes it and returns focus to the avatar;
  hover alone opens nothing.
- [x] **C5. Keyboard (COLLAPSE2).** Correction (2026-10-07, read of `default-keymaps.ts` and
  `action-registry.ts`): the sidebar toggle has **no action and no chord today** — only the
  `SidebarFrameActions` / `SidebarToggle` buttons and the grip (`app.tsx:1476`). Recommended:
  add a `toggle-sidebar` action with **⌘B** (Ctrl+B on the Windows keymap only if free there;
  otherwise Ctrl+Shift+… chosen alone and recorded) and a View menu item through the menu
  registry (`generate:menu`), matching the editor-wide "toggle side bar" chord; ⌘⇧B stays
  Explorer's. The buttons and the chord then switch tree ↔ column; avatars are a roving-tabindex column (↑/↓, Enter opens the
  flyout); collapsing or expanding never moves the focused pane; reduced motion drops the
  flyout's transition (DL-1.5).
- [x] **C6. The DL text below.**

### DL text to approve

New rule after DL-27.28 (never renumber; existing markers stay):

> **DL-27.29** **Collapsed, the rail is a column of project avatars (2026-10-07, owner).**
> On Electron the sidebar's collapse (DL-18.9's control, setting and drag) narrows the rail to
> one avatar per live project, in rail order, instead of hiding it. An avatar is the project's
> `WorkspaceIcon` with a corner badge counting the panes that need the user — `--status-unread`,
> `--red` when any failed, absent at zero (DL-27.27) — and the project holding the focused pane
> carries the current mark. Pressing an avatar opens a DL-13 popover beside the column with that
> project's checkout tree exactly as DL-27.28 draws it; choosing a row focuses its pane and
> closes the popover, Esc closes it. Collapse and expand never move the focused pane, and the
> strip's breadcrumb (DL-35.3) keeps the identity the column cannot print. The state word stays
> in each avatar's accessible name (DL-27.2).

Amend DL-18.9 (append):

> **Amended 2026-10-07 (owner):** on Electron the collapsed column is DL-27.29's avatar column,
> not an empty edge; Tauri still hides it.

## Tasks

Each task ends green on the per-task gates and in one commit.

### 1. Collapsed model (feat(rail))
- [x] A pure projection beside `agent-rail-model.ts`: per live cluster, the avatar's path, name,
  needs-you count, failed flag and current flag, from the same `buildAgentRail` view the tree
  draws (so the counts cannot disagree with the header). `dcf3c7aa` (+ DL text `1df5dbf0`)
- [x] Tests: order follows `railOrder`, remembered projects absent, counts and tones, current.

### 2. Avatar column (feat(rail))
- [x] `AgentRail` renders the column when the sidebar is collapsed on Electron (C1); the
  sidebar paint width for the collapsed state becomes the column's width instead of
  `SIDEBAR_HIDDEN_WIDTH` on Electron only. Badge reuses the row badge mechanism's sizes.
  `80d8c07f`
- [x] Tests: collapsed shows avatars and no tree, expanded shows the tree, Tauri unchanged,
  drag-to-collapse lands on the column.

### 3. Flyout (feat(rail))
- [x] Avatar press → anchored popover rendering that cluster's `WorktreeCard`s; row press
  focuses and closes; Esc returns focus to the avatar; the browser's native view steps aside
  (`useStageOverlayFlag`). `9b9656a4`
- [x] Tests: RAIL5 wiring through the flyout, Esc, outside press, one flyout at a time.

### 4. Keyboard and motion (feat(rail))
- [x] Roving focus over avatars, Enter opens, the new `toggle-sidebar` chord (C5) switches modes, the
  focused pane is untouched across a switch; reduced motion keeps everything still. `7b7402ab`
- [x] Tests for each.

### 5. Rule text and living docs (docs(design-language))
- [x] Apply the approved DL text (committed first, `d394086b`); update `docs/internals/agent-rail.md` and
  `docs/user/keyboard-shortcuts.md` / `getting-started.md` where they describe hiding the
  sidebar; add the surface to DL's "Chưa khớp thực tế" ledger as `building` until walked. `0f811400`

### 6. Slice end (docs(changelog))
- [x] Slice-end gates; `CHANGELOG.md` Unreleased entry; push; spec row 4 `Done`; draft slice
  5's plan (already existed: `2026-10-07-rail-tools.md`). Then hand off. `d1c656e0` `387ff258`

## Risks
- The sidebar's width, drag and `:root` paint (`sidebar-shell.ts`, the "DesktopChrome root
  props frozen" trap) are where the column's width lands; a percentage beside padding or a
  one-pixel overflow moves the window (AGENTS.md Known traps).
- A flyout over the browser tab must raise the stage overlay flag or the native view paints
  over it.
- Gallery specimens that photograph the collapsed sidebar will change; update them.

## Handoff
- 2026-10-07: plan drafted by the slice 3 session at `f1d9e362`; no code. Waiting on owner:
  the "Approve with this plan" batch (C1–C6).
- 2026-10-07: approved (see Record line); worktree `feat/rail-collapsed` created from `f1ca58f8` for a parallel run beside slice 3b.
- 2026-10-07: implementing session (Sonnet) in the worktree. Tasks 1–2 committed.
  Gates after task 2: `npm test` first run 2 red from my own CSS (letter-spacing, weights 620/640,
  fixed to 600, reran `scripts/design-language.test.ts` + `src/styles` green); `npm run build` green.
  Task 1 gate: `npm test` red only on `design-language` citing DL-27.29 before its text existed
  (fixed by committing the DL text first, `1df5dbf0`), `electron-dev-build` load flake (green alone),
  monaco-smoke `kill EPERM` (known).

  **Decided alone**
  - DL-27.29 / DL-18.9 text committed FIRST (before the model), so every later citation resolves
    and `design-language.test.ts` stays green per task. The "Chưa khớp thực tế" row waits for task 5
    (appended at the table's end, so 3b's edit of its own row cannot conflict).
  - Shell attribute: collapsed on Electron writes `data-sidebar-collapsed="column"` (a new value),
    Tauri keeps `"true"`; every existing hiding rule keys on `"true"` and stays untouched.
  - Frame row is hidden in column mode (`.deck-frame { display: none }`); the column carries its own
    `asr-column__drag` strip where the OS paints the traffic lights and the stage strip's left inset
    is `max(0, --frame-lights-w - --sidebar-w) + 8px`. Keeping the frame mounted would put its
    78px lights box into a 52px cell.
  - The expand control stays on the stage strip's leading edge (DL-18.9's existing second mount),
    NOT at the column's foot as in mock D: a third mount would be a DL change outside the approved
    text. The mock's grid/tools icon is slice 5, not drawn.
  - Column width 52px (mock) as `SIDEBAR_COLUMN_WIDTH` in `panel-resize.ts`; paint width moved into
    `app-policy.ts` `sidebarPaintWidth` so the armed-drag case is unit-tested.
  - An avatar with no favicon prints the project's initials (last name word, `spacevibe-deck` →
    `De`, as in the mock) instead of the identical folder glyph; `WorkspaceIcon` moved to
    `workspace-icon.tsx` with a `fallback` prop so the header and the column share one icon.
  - No `+ New Workspace` launcher in the column (not in mock D; a checkout's `+` lives in the flyout).
  - Project-header count formula is mirrored in `agent-rail-collapsed-model.ts`, not extracted from
    `agent-rail.tsx`, to keep clear of slice 3b's edits to the same file.
  - Dead CSS noticed, left alone: `04a-agent-rail.css` "the collapsed column" block keyed on
    `[data-sidebar-collapsed="true"]` under an element that is `display: none` (retired icon-rail
    reading).
- 2026-10-07 (end): **Done and merged.** Rebased on `main` `8be0c4fa` (3b Done; one DL conflict
  kept both amendments), fast-forwarded to `7c08001c`, CHANGELOG `d1c656e0`, spec row 4 `387ff258`,
  pushed `main`, worktree and branch removed. Gates after the rebase, in the worktree:
  `npm test` 408 files / 5625 tests passed; `npm run build` exit 0; `npm run lint` exit 0 (warnings
  only, none new in kind); `npm run electron:build` exit 0; `npm run generate:menu:check` exit 0;
  `npm run electron:smoke` UNRUN — the owner's Deck Dev (electron:dev) is running in the primary
  checkout. `docs-compliance.sh` passed; `docs-anchors.sh` reported only the workspace-map link
  `../AGENTS.md`, which does not resolve from a worktree path (clean in the primary checkout).
  Gallery screenshots (dark and light, scratch only) show the 52px column, badges, current mark and
  the flyout; the flyout's offset in the gallery is a gallery-only artifact (`.gx-section` carries a
  `transform`, which becomes the containing block for `position: fixed`), the same for every
  existing card menu.
  **Owed:** native walk in `electron:dev` (DL ledger row `building`): traffic lights over the
  52px column on macOS, drag past the floor and back out, flyout over the browser tab, Esc focus
  return, ⌘B from a terminal / document / tree.
  **Decided alone (continued):** Windows chord is Ctrl+Shift+L (bare Ctrl+B is readline/tmux,
  Ctrl+Shift+B is the explorer); `toggle-sidebar` is performable only with a tab open, tier `pane`,
  chrome-scoped like the dock toggles, and returns focus to the stage; roving tabindex starts on
  the current project; gallery chrome specimens (including the Windows caption frame) now draw the
  column for their collapsed state; a checkout menu opened inside the flyout shares its Esc listener
  (one Esc closes both), recorded in `agent-rail.md`, not fixed.
