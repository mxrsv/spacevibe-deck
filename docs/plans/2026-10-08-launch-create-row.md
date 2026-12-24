# Sidebar create row (launch actions, package A, wave 1)

Record: Active task plan — **Approved 2026-10-08** (owner: "follow your rec"; every item as recommended).
Once approved, this plan and the [umbrella plan](2026-10-08-launch-actions.md)'s shared
contract are the implementing agent's authorization.
Spec: [launch actions](../specs/2026-10-08-launch-actions.md) — ROW-C1–C7; decisions 3, 4,
11, 13; Work packages row A (write set and touch points).
Runs beside packages B and E (wave 1); depends on nothing.
Base revision: `origin/main` at or after the `docs(spec): split launch actions into parallel work packages` commit (`75f21ed2`, pushed 2026-10-08). Read `origin/main`
again at the start: peer sessions land rail work often.
Canonical path: `/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck/docs/plans/2026-10-08-launch-create-row.md`
(gitignored; the worktree session reads and updates it here by absolute path).
Host: renderer only, on the Electron rail. Tauri's `RepositoryRail` keeps its pinned
`New Workspace`. The plan adds no host command. Worktree creation reuses the existing
`worktree-host` call, and folder picking reuses `dialog-host`'s `open`.
Mock: `docs/plans/2026-10-06-navigation-rail-mock/index.html`, tab 1, treatment D,
`Q6 One row of three` (`demo.js` `railBar` and `railPopHtml`, `demo.css` `.rail-bar`,
`.rbtn` and `.railwt`). The mock invents data; the code and this plan win.

## Problem

The rail has one create control, `+ New` on the identity row. It opens the Open board, and
dragging it docks an agent pane. A second create control is the `+` on every checkout line,
which opens the launch page. Creating a worktree or opening a folder means leaving for the
Open board. Spec decision 3 replaces both create controls with one row of three verbs —
`Agent`, `Worktree`, `Folder` — and puts nothing on the tree rows.

## Facts this plan starts from (read 2026-10-08; re-verify at `origin/main`)

- **`+ New` on the identity row** (`e006ce05`, DL-27.14 amended 2026-10-07):
  - `App` passes `<SidebarNewButton onOpenWorkspace={openTaskBoard} newPaneDrop={newPaneDrop}>`
    as `SidebarFrameActions`' `newButton`, only when `avatarColumn` is set (Electron);
  - `newPaneDrop` is built once in `App` and shared with Tauri's launcher;
  - the accessible name stays `New Workspace`;
  - the drag controller is `createNewPaneDragController` in
    [`new-pane-drag.ts`](../../src/ui/new-pane-drag.ts), with ghost label `New agent pane`.
- **The checkout `+`** ([`worktree-card.tsx`](../../src/ui/worktree-card.tsx), the
  `asr-checkout__add` button, about :296–318) calls `actions.onOpenAgentLauncher(group.path)`
  when it is wired, and toggles the checkout's actions menu otherwise.
  - A checkout with nothing open prints its label as plain text. The comment there says
    "the `+` beside it is the way in (DL-27.26, amended)". Removing the `+` therefore leaves
    a bare checkout with only the right-click menu (`onContextMenu` on `.asr-checkout`,
    :265), unless approval item A3 gives it a press.
  - DL-27.28 names the trailing `+` and DL-27.26's "Checkout creation" paragraph names
    `New agent` rows.
- **Launch page entry**: `openAgentLaunchPage(workspacePath)` (`app.tsx`, about :1310)
  guards against overlays, captures the target and opens the page.
  `railCardActions.onOpenAgentLauncher` is that function when `agentLaunchPageAvailable`
  (Electron). ⌘T (`new-tab`) goes through `openTaskLauncher(workspacePath)`, which opens the
  page when a workspace exists and the Open board when it is `null`. The `null` case stays
  until package D (EMPTY1). The Agent Board's `New agent` calls the same function.
- **"Focused checkout"**: rail groups carry `active` (`agent-rail-model.ts` :171), drawn as
  `data-current` on `.asr-checkout` (RAIL1, "the checkout holding the focused pane").
  `AgentRail` builds the view, so a button inside the rail can read the active group's `path`
  and `repositoryPath` without asking `App`. The fallback is `activeWorkspacePath()`.
- **Worktree form**: [`useWorktreeForm`](../../src/open-board/use-worktree-form.ts) holds
  `repoPath`, `branch`, `destPath`, `error` and `creating`, and
  `submit(onSuccess(path))` calls `addWorktree`
  ([`worktree-host.ts`](../../src/host/worktree-host.ts), Electron-only, with an `available`
  flag). The Open board's view is
  [`open-board-worktree-form.tsx`](../../src/open-board/open-board-worktree-form.tsx)
  (repo picker with recents and browse, branch, destination). On success the board only
  selects the new path (`submitWorktree`).
- **How a path joins the rail without a tab**:
  - the rail's remembered tier reads `workspacesData.value.recents`
    (`agent-rail.tsx` :172 → `workspaceHistoryPaths`);
  - a history path under a live project's repository prints as a bare checkout of that
    project; any other path prints as a remembered project;
  - `recordWorkspaceOpen(path)` ([`workspaces-store.ts`](../../src/open-board/workspaces-store.ts)
    :41) with `presetId` and `agent` left `undefined` adds the path and keeps any existing
    memory;
  - `ensureRepositoriesScanned([path])` refreshes the scan that names the branch.
- **Folder picking**: `open({ directory: true, multiple: false })` from
  [`dialog-host`](../../src/host/dialog-host.ts), as the Open board's `pickFolder` does
  (`open-board.tsx` :490). The board also checks liveness before it accepts a path.
- **Collapsed rail**: [`RailAvatarColumn`](../../src/ui/agent-rail-column.tsx) is avatars, a
  flyout and a `footer` (the Tools button from the navigation rail's slice 5). It uses native `title`s, and the
  identity row is not mounted when the rail is collapsed (`App`'s `sidebarToggle` requires
  `!effectiveSidebarCollapsed()`), so today the collapsed rail has no create control at all.
- **Tests that pin today's controls**:
  - `sidebar-toggle.test.tsx`, `agent-rail.test.tsx`, `agent-rail-column.test.tsx`,
    `worktree-card.test.tsx`, `app.test.tsx`;
  - the gallery's `chrome-fixtures.tsx`;
  - CSS in `02-shell.css`, `04c-rail-worktree-card.css` and `21-windows-weights.css`.

  `scripts/design-language.test.ts` guards the `**DL-N.M**` markers: amend them, never
  delete them.

## Operating contract (package A)

The [umbrella plan](2026-10-08-launch-actions.md)'s shared contract applies in full:
worktree, merge queue, gates, hard stops 1–5 and the hotspot rules. This section adds only
what is particular to package A.

**Worktree:** `launch-create-row`, branch `feat/launch-create-row`.

**Decide alone, in addition to the umbrella's list:**
- the icon for each button (Phosphor);
- button spacing within the DL scales;
- how the sidebar form reuses `useWorktreeForm`;
- the form's anchor and popover plumbing (reuse `useSurfacePlacement` and
  `useStageOverlayFlag` from `worktree-card-menus`);
- the keyboard model inside the form.

**Write set:** spec row A. In `app.tsx`, A edits only:
- the `newButton` passed to `SidebarFrameActions`;
- `railCardActions` where it feeds the row;
- the new folder handler.

**Hard stops particular to A:**
- **The drag.** It reuses `newPaneDrop` and `dropAgentPane` unchanged; any change to either
  is umbrella hard stop 1.
- **Package B and E files.** The launch page (`agent-launch-page*.tsx`, the page store) is
  package B's, and `worktree-card-menus.tsx` belongs to package E. A does not edit them.
- **Later waves.** ⌘T with no workspace stays on the Open board (package D).

**Merge-time extras:**
- Gallery screenshots of the `navigation` section: the expanded rail (the row, and the
  worktree form open) and the collapsed rail (the stacked icons), beside the mock's
  `Q6 bar` state. The gallery draws the legacy rail unless an init script hides
  `__TAURI_INTERNALS__`. Reuse the recipe from the navigation rail's slice 5 handoff
  ([rail-tools](2026-10-07-rail-tools.md)).
- `docs-compliance.sh` if a living doc changed.

## Approve with this plan (one batch)

Each item has one recommendation. The owner ticks or overrides it once.

The worktree count is the umbrella's U0.

- [x] **A1. The row.** Three equal buttons sit under the identity row and above the
  scrolling list:
  - each is an icon plus a label: `Agent`, `Worktree`, `Folder`;
  - they use DL-27.14's scale (24px, `--type-meta`, `CHROME_ICON`) and a `--hair` outline;
  - each has a DL-23 tooltip (below) naming its target.

  The identity row's `+ New` goes on Electron.
  - Options: (a) labelled buttons, as in the mock; (b) icon-only buttons with tooltips;
    (c) labels only.
  - Recommended: **(a)**. The labels are the verbs the owner chose.
- [x] **A2. Targets.**
  - `Agent` calls `onOpenAgentLauncher(activeGroup.path)`, falling back to
    `activeWorkspacePath()`. With neither, it keeps today's Open board until package D.
  - `Worktree` opens the form with the active group's `repositoryPath` preselected, or the
    first git repository in the rail. With none, the form's own repository browse is the way
    in.
  - `Folder` follows A5.
  - Recommended as written. The alternative, making `Agent` always ask for a checkout first,
    adds a step to the common path.
- [x] **A3. A bare checkout's label becomes its press.** A checkout with nothing open loses
  its `+` (ROW-C2), so pressing its label opens the launch page on it. The label renders as a
  button, styled like the row and not as a control. It is a row press, like an agent row
  focusing its pane, not an action button.
  - Options: (a) this; (b) right-click menu only; (c) keep a `+` on bare checkouts only.
  - Recommended: **(a)**. (b) hides the only way in, and (c) is the per-row button the owner
    ruled out.
- [x] **A4. The sidebar worktree form.** A DL-13 popover anchored under `Worktree` reuses
  `useWorktreeForm`: repository select (the rail's repositories plus Browse…), branch, and a
  destination prefilled by `suggestWorktreeDest` behind a quiet `Location` line.
  - On success it calls `recordWorkspaceOpen(path)` and `ensureRepositoriesScanned([path])`,
    so the rail prints the new checkout. It starts nothing, and the success line says so.
  - Esc and Cancel close it without creating anything. It raises the stage overlay flag while
    open.
  - Recommended as written. The alternative, opening the Open board's form, contradicts
    decision 3.
- [x] **A5. Folder.**
  1. `open({ directory: true })`;
  2. a liveness check, as the Open board does;
  3. `recordWorkspaceOpen(path)` and `ensureRepositoriesScanned([path])`.

  The folder appears as a remembered project (or a checkout of a project already in the
  rail) and nothing launches. Cancel changes nothing, and a failure shows the Open board's
  message in the rail's notice slot.
  - Options: (a) this; (b) open the launch page on the folder right away.
  - Recommended: **(a)**. It matches "starts nothing", and A3 makes the new row one press
    from the launcher.
- [x] **A6. Collapsed column** (decision 13). The three verbs become stacked icon buttons at
  the top of `RailAvatarColumn`, above the avatars, with a hairline between. They use native
  `title` and `aria-label`, like the avatars and the navigation rail's `Tools` button. `Agent` keeps the
  drag, and `Worktree` anchors its popover beside the column.
  - Recommended as written. A tooltip opening to the right would paint over the browser's
    native view.
- [x] **A7. The drag moves to `Agent`** unchanged: same controller, same `newPaneDrop`, same
  ghost. `Worktree` and `Folder` are not draggable.
- [x] **A8. The DL text below.** It amends DL-27.14, DL-27.26's checkout-creation paragraph,
  DL-27.28 and DL-27.29.

### DL text to approve

Amend DL-27.14 (append):

> **Amended 2026-10-08 (owner, launch actions decision 3): one create row.** On Electron the
> identity row's `+ New` gives way to a row of three equal buttons beneath it — `Agent`,
> `Worktree`, `Folder` — outside the scrolling list, at this rule's scale with a `--hair`
> outline and DL-23 tooltips that name the target. `Agent` opens the launch page on the
> focused checkout and keeps the drag onto a pane; `Worktree` opens a sidebar form that
> creates a checkout and starts nothing; `Folder` adds a folder to the rail and starts
> nothing. Tauri's legacy rail keeps its pinned `New Workspace`.

Amend DL-27.26's "Checkout creation" paragraph (append):

> **Amended 2026-10-08 (owner):** tree rows carry no create control. The checkout `+` goes; a
> checkout with nothing open is entered by pressing its label, which opens the launch page on
> it. The create verbs live in DL-27.14's row.

Amend DL-27.28 (append):

> **Amended 2026-10-08 (owner):** the checkout line ends without a `+` (DL-27.26 amended).

Amend DL-27.29 (append):

> **Amended 2026-10-08 (owner):** the column opens with DL-27.14's three verbs as stacked
> icon buttons above the avatars, a hairline between, native `title`s like the avatars.

## Tasks

Each task ends green on the per-task gates and in one commit.

### 1. Create row (feat(rail))
- [ ] A component for the row (name decided alone) taking `onAgent`, `onWorktree`,
  `onFolder`, `newPaneDrop`, `disabled`, the target labels and `variant: "row" | "column"`.
  The drag controller is attached to `Agent` only (A7).
- [ ] `AgentRail` mounts it under the identity row in the expanded tree and at the top of
  `RailAvatarColumn` (A6). It resolves targets from the view's active group (A2). `App`
  stops passing `newButton` on Electron, and `SidebarNewButton` stays for Tauri.
- [ ] CSS beside the rail's (`04a`, or a new partial if `04a` would pass the size limit) plus
  a `21-windows-weights.css` entry if a weight is set; remove the `+ New` frame-row rules
  that become unused on Electron.
- [ ] Tests:
  - three buttons, in order, with their names;
  - `Agent` calls the launcher with the active group's path, and falls back to the
    workspace;
  - the drag starts only from `Agent`;
  - the collapsed column renders the stack;
  - Tauri's rail still renders `New Workspace`.

### 2. Tree rows lose `+`; bare checkout label press (feat(rail))
- [ ] `worktree-card.tsx`: drop `asr-checkout__add`. A bare checkout's label becomes a
  button that calls `onOpenAgentLauncher(group.path)` (A3). The right-click menu is
  unchanged.
- [ ] Update `worktree-card.test.tsx` and the `agent-rail.test.tsx` cases that pressed `+`.
  Remove the `asr-checkout__add` CSS and its windows-weights entry.

### 3. Sidebar worktree form (feat(rail))
- [ ] Popover form per A4, reusing `useWorktreeForm` and `suggestWorktreeDest`. On success
  it records the path and rescans. Placement and dismissal follow the existing rail popover
  plumbing, and the form is omitted when `worktree-host`'s `available` is false (DL-19.7).
- [ ] Tests:
  - opens with the active repository;
  - Enter creates;
  - an error code shows its message;
  - success records the path and starts nothing (no launcher call, no tab);
  - Esc closes without a call;
  - the overlay flag is raised and cleared.

### 4. Folder (feat(rail))
- [ ] Handler per A5 in `App` (or the row's owner): picker, liveness check, record and
  rescan, plus the cancel and failure paths.
- [ ] Tests:
  - a picked folder is recorded and nothing launches;
  - cancel is a no-op;
  - a failure shows the message;
  - a missing folder is refused.

### 5. Rule text and living docs (docs(design-language))
- [ ] Apply the approved DL text and add the "Chưa khớp thực tế" ledger row (`building`).
  The walk list covers:
  - the three buttons by pointer and keyboard;
  - `Agent` from the expanded and the collapsed rail;
  - the drag onto a pane;
  - creating a worktree and seeing its row;
  - opening a folder;
  - pressing a bare checkout's label;
  - Tauri unchanged.
- [ ] Update [`internals/agent-rail.md`](../internals/agent-rail.md) where it describes
  `+ New` and the checkout `+`. Grep `docs/user/` for `New Workspace`, `+ New` and "New
  agent" and fix what now reads wrong (D8, D12).

### 6. Merge (docs(changelog))
- [ ] Merge gates and screenshots, then the umbrella's merge queue:
  - `CHANGELOG.md` and spec row A `Done`, in merge step 4;
  - push;
  - remove the worktree and delete the branch;
  - handoff.

  If B and E are already `Done` on `origin/main`, also draft package B2's plan (umbrella
  "Drafting the next wave").

## Risks

- **Peer rail work.** Other sessions still edit `worktree-card.tsx`, `04a`/`04c` CSS and
  `agent-rail.test.tsx`, the same files as tasks 1 and 2. Rebase conflicts are likely.
  Resolve them keeping the peer's behaviour. If that cannot be done inside this package, it
  is umbrella hard stop 4.
- **Package E edits the menu beside the checkout card.** E removes the `Create branch from
  here` row from `worktree-card-menus.tsx`, and A removes the `+` from `worktree-card.tsx`.
  The files differ, but `worktree-card.test.tsx` may exercise both. Whichever merges second
  rebases its test edits.
- **Recents as the rail's source.** `recordWorkspaceOpen` puts the new worktree or folder at
  the top of the Open board's Recent list too. That is acceptable and matches what the rail
  shows. Removing it from Recent removes it from the rail, as today.
- **`active` without a focused pane.** With the browser tab or a dock surface focused, no
  group may be `active`. In that case `Agent` falls back to the active tab's workspace and
  its tooltip says which.
- **Collapsed column height.** Three more buttons push the avatars down. A short window must
  still scroll the avatar list, not the buttons.
- **The identity row loses its only control besides the toggle.** Check that the row's drag
  region and traffic-light spacing still look right (DL-18.9).

## Handoff

- 2026-10-08: plan drafted against `origin/main` `ae395a9e`. No code. Waiting on the owner:
  the "Approve with this plan" batch.
- 2026-10-08: re-split into parallel packages. This is now package A of wave 1; the shared
  rules moved to the umbrella plan, and A0 became the umbrella's U0. Waiting on the owner:
  A1–A8 and the umbrella's U0–U2.

- 2026-10-08 (package A agent, resumed from a dead predecessor's uncommitted task-1 work, kept after review and finished): tasks 1-5 done on `feat/launch-create-row` in `/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/launch-create-row`, rebased on `origin/main` `ad176579` (lock taken for the rebase only, released). Not pushed; no CHANGELOG, no spec row edit, task 6 not started.
  - Commits: task 1 `020a6953` (create row, collapsed stack, `+ New` removed on Electron); task 2 `09975bfe` (checkout `+` gone, bare label press); task 3 `b0a53ac0` (worktree form + `rememberOnRail`); task 4 `e58dee13` (Folder tests; handler `addFolderToRail` was committed with task 3 because both share `rememberOnRail`); task 5 `dc65af8c` (DL-27.14/26/28/29 amended, ledger row, `internals/agent-rail.md`, `user/getting-started.md`); follow-ups `5329797a` (lint duplicate import, prettier on `app.tsx`) and `73aedc90` (gallery chrome fixture drops the frame-row `New`).
  - Gates: gates ran once on the combined tasks 2-5 tree (the machine was loaded, so a full run per task was not affordable), not per commit. Post-rebase `npm test` 412 files passed / 5684 tests passed, 1 file skipped; `npm run build` exit 0 (`built in 14.95s`); `npm run lint` exit 0; `npm run electron:build` exit 0; `generate:menu:check` exit 0 (no registry change); `tsc --noEmit` clean; `docs-compliance.sh` passed; `docs-anchors.sh` FAILED on `AGENTS.md:4 [../AGENTS.md] file does not exist`, pre-existing (the worktree sits outside the workspace root), not from this package; `npm run electron:smoke` UNRUN: the owner's Deck Dev (`pgrep` printed PIDs for `electron-dev-watch.mjs` and `Deck Dev`). Earlier full runs showed the known flakes (`search-bar`, and `electron-dev-build` "recovers when a missing dependency is created") red under load and green alone; the post-rebase run was fully green. One real failure of mine was fixed: `windows-weights.test.ts` (a 500 weight on `.rail-wt__label`, now 400).
  - Gallery screenshots in `/private/tmp/claude-501/scratch/launch-a/`: `expanded.png` (navigation section, row above the tree), `chrome-expanded.png` and `worktree-form.png` (window chrome section: row, and the form open; the form floats in the wrong place there only because the gallery's `.gx-section` transform becomes the containing block of `fixed`), `chrome-collapsed.png` and `collapsed-form.png` (stacked icons above the avatars, form beside the column). Mock `Q6 bar` was not rendered beside them. Legacy rail swallowed by wrapping `Object.defineProperty` for `__TAURI_INTERNALS__` in an init script.
  - Decided alone: (1) component names `RailCreateRow` (stateless), `RailCreate` (targets and state), `RailWorktreeForm`, `addFolderToRail`; new CSS in its own partial `04f-rail-create-row.css` since `04a` is over its size limit. (2) The plan's "rail's notice slot" does not exist, so a Folder failure prints as a red `role="alert"` line under the row (`.rail-create__notice`). (3) `Worktree` is omitted when `worktree-host`'s `available` is false (DL-19.7), so in jsdom tests and Tauri only `Agent` and `Folder` draw. (4) The form's Location field is editable, raw path (no `~`), quiet until focused. (5) The folder handler lives in `rail-add-folder.ts` and `App` is untouched beyond dropping `newButton` and the unused import, so no new `app.tsx` handler. (6) With no launcher wired (gallery, Tauri), a bare checkout's label stays plain text and the old menu-toggle press is gone; right-click still raises the menu. (7) `Agent` stays enabled while the Open board is the fallback; `disabled` follows `taskOperationPending` through the existing `legacy.openWorkspaceDisabled`.
  - Open: the walk list in the DL ledger row is owed (no `electron:dev` run). Whoever merges second between A and E rebases `worktree-card.test.tsx`.
  - **Ready for review: branch head `73aedc90`.**

- 2026-10-08 (package A, review fixes): rebased onto `origin/main` `dc3abba6`-or-later cleanly (7 commits, no conflicts; lock taken and released). Reviewer report `/private/tmp/claude-501/scratch/review-a/report.md`.
  - Commits: `8c6eb345` stale "deliberately unwired" comment removed from `railCardActions`; `1b91dcf4` S1 Worktree tooltip/title names the focused project (`New worktree in <project>`; new `rail-create.test.tsx`); `bf906a0e` S2 focus returns to the `Worktree` button on form unmount (DL-13.2, real `focus()` test); `01760ff9` done line names the created branch; `b403f464` Location row hidden until there is a destination.
  - Gates after the last commit: `npm test` 412 files passed / 5660 tests passed, 1 file skipped; `npm run build` exit 0; `npm run lint` exit 0 (pre-existing `app.test.tsx` perf warnings, prettier clean); `npx tsc --noEmit` clean. Electron not launched.
  - Follow-ups (not done): dismissing the form while `creating` loses the "Created" confirmation (N3); `SidebarFrameActions.newButton` in `sidebar-toggle.tsx` has no caller (N4).
  - **Ready for review: branch head `b403f464`.**
- 2026-10-08 (lead, merge): read-only review (`/private/tmp/claude-501/scratch/review-a/report.md`):
  no blocker, S1 (Worktree tooltip named no project) and S2 (focus not returned on Esc) plus
  two nits, fixed by `fix-pkg-a` (`8c6eb345` `1b91dcf4` `bf906a0e` `01760ff9` `b403f464`) after
  a clean rebase on `dc3abba6` (package E). Review E2E in Electron (scratch userData, stub
  agent): 12 flows passed, S1 failed and is now fixed; Folder ran with the dialog stubbed;
  Tauri host not launched. Fix gates at `b403f464`: `npm test` 5660 passed, `build`, `lint`,
  `tsc` clean. Lead re-ran `scripts/electron-release-config.test.ts` (35 passed) after the
  CHANGELOG edit. `electron:smoke` unrun (owner's `electron:dev` running). Pushed
  `dc3abba6..9e787248` with the CHANGELOG rewrite (the unreleased `+ New` and checkout `+`
  bullets replaced by the create row) and spec row A `Done`. Worktree removed, branch deleted.
  Follow-ups: dismissing the form while `creating` loses the done line; the unmount focus
  return also fires on outside press and scroll close (focus lands on `Worktree` before the
  pressed target takes it); `SidebarFrameActions.newButton` has no caller.
