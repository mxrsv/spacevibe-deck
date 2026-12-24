# Launch page context row (launch actions, package B, wave 1)

Record: Active task plan — **Approved 2026-10-08** (owner: "follow your rec"; every item as recommended).
Once approved, this plan and the [umbrella plan](2026-10-08-launch-actions.md)'s shared
contract are the implementing agent's authorization.
Spec: [launch actions](../specs/2026-10-08-launch-actions.md) — PAGE1, PAGE7, and the
`Open folder…` half of PAGE2 (B1 below); decisions 1 and 9; Work packages row B.
Runs beside packages A and E (wave 1); depends on nothing. Packages B2, C and D build on it.
Base revision: `origin/main` at or after the `docs(spec): split launch actions into parallel work packages` commit (`75f21ed2`, pushed 2026-10-08).
Canonical path: `/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck/docs/plans/2026-10-08-launch-page-context.md`
(gitignored; the worktree session reads and updates it here by absolute path).
Host: renderer only, Electron (the launch page does not exist on Tauri:
`agentLaunchPageAvailable`). No host command, no IPC change.
Mock: `docs/plans/2026-10-06-navigation-rail-mock/index.html`, tab 3 `Launch`, `Q1 One
launcher` (`demo.js` `launchPage`, the `.ctx` row; `demo.css` `.ctx`, `.ctxb`). The mock's
native `<select>`s are a shortcut; the real control is DL-13.1's popover.

## Problem

The launch page names its folder and nothing on it can change that folder. To launch in
another checkout, the user leaves the page and goes back through the rail. Decision 1 makes
the page the one launcher. Its context row must show the workspace, the checkout and the
placement, and let the user change the first two in place.

## Facts this plan starts from (read at `origin/main` `2fa6d406`)

- **The page** ([`agent-launch-page.tsx`](../../src/launcher/agent-launch-page.tsx)) gets
  `target: AgentLaunchTarget` and prints `.agent-launch-page__destination`: the folder name,
  plus `New space` or `New tab` when the target is not a split (about :81–93). The heading
  above it and the cards below it are package C's (PAGE3–6). B replaces only the
  destination block.
- **The target types** ([`agent-launch-target.ts`](../../src/terminal/agent-launch-target.ts)):
  - `split`: `workspacePath`, `tabKey`, `paneId`;
  - `first-pane`;
  - `new-space`.

  `AgentLaunchPlacement` is `"target" | "new-space"`. This file is package D's touch point,
  and B does not change it.
- **The page store** ([`agent-launch-page-store.ts`](../../src/launcher/agent-launch-page-store.ts)):
  - `request` holds `{ target, launch, reveal, restoreFocus, releaseStage, returnToBoard }`;
  - `open` bumps an epoch;
  - `run(agentId, placement)` calls `current.launch(agentId, isCurrent, placement)`.

  Nothing can change `target` after `open`.
- **`App`'s `openAgentLaunchPage(workspacePath)`** (`app.tsx` about :1311) guards against
  overlays, then calls `manager.captureAgentLaunchTarget(workspacePath, roots())` (:1326).
  - Its `launch` closure captures that `target` constant: it launches at
    `{ kind: "new-space", workspacePath: target.workspacePath }` or at `target`, then names
    a new space after `folderName(target.workspacePath)`.
  - `captureAgentLaunchTarget` (`tab-manager.ts` :1394) is a read: it resolves the target
    from the live tabs. Calling it again for another path changes nothing in `tab-manager`.
- **Workspaces the rail knows:**
  - the live tabs' workspace paths;
  - `workspacesData.value.recents` (the remembered tier);
  - each path's scan in `repositoryScans`
    ([`repository-client.ts`](../../src/repositories/repository-client.ts)): `repository`
    with `key` and `worktrees` (`path`, `branch`, `bare`), or `plain`.

  `ensureRepositoriesScanned(paths)` fills the scans.
- **The Deck popover for workspaces already exists.**
  [`WorkspacePicker`](../../src/open-board/workspace-picker.tsx) takes `value`, `paths`,
  `homeDir`, `disabled`, `onSelect` and `onPickFolder`. It prints `Open folder…` first, a
  separator, then folder rows with a check on the selected one, and has the full keyboard
  model (folder-agent-launch plan, AC1).
- **Placement wording today:** a split shows no chip (the cards say Split), `new-space`
  shows `New space`, and `first-pane` shows `New tab`.

## Operating contract (package B)

The umbrella's shared contract applies in full. Package B adds only this:

**Worktree:** `launch-page-context`, branch `feat/launch-page-context`.

**Write set:** spec row B. In `agent-launch-page.tsx`, only the destination block and the
props it needs. In `app.tsx`, only `openAgentLaunchPage` and the `<AgentLaunchPage>` props.

**Decide alone, in addition to the umbrella's list:**
- whether the checkout control is a second `WorkspacePicker` or a small sibling component
  (reuse beats a copy);
- the component that groups workspaces by repository;
- the empty and loading wording for a scan that has not answered.

**Hard stops particular to B:**
- **`tab-manager.ts` and `agent-launch-target.ts`.** Changing either is a hard stop;
  re-capturing a target uses the existing `captureAgentLaunchTarget` only.
- **Package C and D surfaces.** The heading, the cards, the preview, the footer and the
  empty-agents state are package C's. The no-workspace state is package D's.
- **`New worktree…` in the checkout dropdown** is package B2's; B does not add it.

**Merge-time extras:** gallery screenshots of the launch page with the context row and with
each dropdown open, beside the mock's `Launch` tab.

## Approve with this plan (one batch)

- [x] **B1. `Open folder…` arrives with B.** `WorkspacePicker` requires `onPickFolder`. B
  wires it as: native dialog → the chosen folder becomes the page's workspace → the target
  is re-captured → nothing launches. That is PAGE2's folder half.
  - B2 later swaps in package A's folder action, so the folder is also recorded in the rail.
  - Options: (a) as written; (b) hide `Open folder…` until B2, which needs a new prop on a
    shared component.
  - Recommended: **(a)**.
- [x] **B2. How the page re-targets.** `App` hands the request a
  `retarget(path) → AgentLaunchTarget | null` built on `captureAgentLaunchTarget`. The store
  gains `retarget(path)`, which replaces `request.target` and bumps the epoch, so a launch in
  flight cannot commit to the old checkout. It refuses while `pending`. `launch` reads the
  target from the request at run time instead of a captured constant.
  - Options: (a) as written; (b) close and reopen the page for the new path, which loses
    focus and flickers.
  - Recommended: **(a)**.
- [x] **B3. The workspace list** is one row per project: live projects first, in rail order,
  then remembered ones. A repository's row selects its checkout that holds the focused pane,
  else its primary.
  - The checkout dropdown lists that repository's non-bare worktrees by branch, marking
    linked ones `worktree`.
  - A `plain` folder has no checkout dropdown (DL-19.7).
  - Recommended as written.
- [x] **B4. Placement chip wording.** `Split beside <agent>` for a split (the agent label of
  the target pane, read from `tabViews`), `New space` otherwise — `first-pane` included,
  replacing `New tab`, as PAGE1 says. The chip is identity only: no press, no hover wash
  (DL-32.2).
  - Recommended as written.
- [x] **B5. The DL text below** (amends DL-32.6).

### DL text to approve

Amend DL-32.6 (append):

> **Amended 2026-10-08 (owner, launch actions decision 1): the page chooses its own
> context.** The destination line becomes a context row without field labels (DL-32.2): a
> workspace popover (DL-13.1, `Open folder…` first), a checkout popover (the repository's
> checkouts by branch; absent for a folder git does not know) and a placement chip that
> reads `Split beside <agent>` when the focused pane belongs to the chosen checkout and
> `New space` otherwise. Changing the workspace or checkout re-captures the target in place
> and starts nothing; the launch does what the chip says. The chip is identity, not a
> control.

## Tasks

Each task ends green on the per-task gates and in one commit.

### 1. Re-targetable request (feat(launcher))
- [ ] `agent-launch-page-store.ts`: `retarget(path)` per B2 and the request's
  `retarget` dependency, with `run` reading `request.value.target` at run time.
- [ ] `app.tsx` `openAgentLaunchPage`: provide `retarget`, and make `launch` and the
  new-space naming read the current target.
- [ ] Tests in `agent-launch-page-store.test.ts`:
  - re-target replaces the target and bumps the epoch;
  - a launch that started before a re-target cannot commit;
  - re-target is refused while pending;
  - `run` uses the new target.

### 2. Context row (feat(launcher))
- [ ] Context-row component (new): the workspace `WorkspacePicker` (B1, B3), the checkout
  popover (B3) and the placement chip (B4). It replaces `.agent-launch-page__destination`,
  with styles in `agent-launch-page.css`'s destination rules only (C owns the rest of that
  file in wave 2).
- [ ] `<AgentLaunchPage>` gets the lists, the selected paths and `onSelectWorkspace`,
  `onSelectCheckout` and `onPickFolder`. `App` feeds them from tabs, recents and
  `repositoryScans`, and calls `ensureRepositoriesScanned` for the listed paths.
- [ ] Tests:
  - the row shows workspace, branch and placement;
  - choosing another checkout re-targets and the chip follows (split only when the focused
    pane is in it);
  - a plain folder has no checkout control;
  - `Open folder…` re-targets to the picked folder, cancel changes nothing, and a failure is
    shown;
  - nothing launches on any selection;
  - keyboard: Tab reaches both popovers, Esc closes a popover before it closes the page.

### 3. Rule text and docs (docs(design-language))
- [ ] Apply the DL-32.6 amendment. Add the ledger row (`building`), whose walk list is:
  - change the workspace and the checkout;
  - see the chip follow;
  - `Open folder…`;
  - launch from a re-targeted page.
- [ ] Update the launch-page passage of [`internals/terminal.md`](../internals/terminal.md)
  (launch section) where it says the target is fixed at open.

### 4. Merge (docs(changelog))
- [ ] Merge gates and screenshots, then the umbrella's merge queue:
  - `CHANGELOG.md` and spec row B `Done`;
  - push;
  - remove the worktree;
  - handoff;
  - draft package C's plan (C waits only on B).

  If A is also `Done`, draft B2's plan too.

## Risks

- **A stale target after the tab set changes.** The focused pane can move while the page is
  open. Re-capturing on every selection keeps the chip honest. The page does not re-capture
  on its own. That is today's behaviour, and package D revisits it.
- **`WorkspacePicker` lives in `src/open-board/`.** Importing it from `src/launcher/` is
  allowed (both are app code; R7 only forbids importing the gallery). Moving it is not
  this package's job.
- **Package C edits the same page file in wave 2.** B keeps its change to the destination
  block and the props, so C's rebase stays small.

## Handoff

- 2026-10-08: plan drafted at `origin/main` `2fa6d406`. No code. Waiting on the owner:
  B1–B5 and the umbrella's U0–U2.

- 2026-10-08 (package B session, resumed after the first agent died): worktree
  `/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/launch-page-context`, branch
  `feat/launch-page-context`, rebased on `origin/main` `75f21ed2` (no new upstream commits).
  - **Task 1** `a42b11d2` feat(launcher). The dead agent's diff was kept as-is (it matched B2)
    except for typing in the test (tsc errors on `mock.calls` tuples). Gates: `npm test` 5673
    passed; `npm run build` passed.
  - **Task 2** `ded30731` feat(launcher). New: `agent-launch-context.tsx` (the row),
    `agent-launch-context-model.ts` (rail stream + scans -> rows), `launch-checkout-picker.tsx`
    (+ tests). `WorkspacePicker` gained an optional `labels` map so a project row names its
    project. Gates: targeted `vitest src/launcher src/open-board` 256 passed; `npm run build`
    passed; full `npm test` ran three times under load with 3-5 failures that differ per run
    and all passed alone: `updater-smoke`, `verify-electron-monaco-smoke-package`,
    `search-bar`, `tab-manager.launch-task` (attributed, not caused by this branch).
  - **Task 3** `7977adf5` docs(design-language): DL-32.6 amendment, ledger row (`building`),
    `internals/terminal.md` launch section. Gates: `scripts/design-language.test.ts` 18 passed;
    `npm run build` passed.
  - **Lint fix** `04bc2594`: `jest/no-export` on a helper I had exported from a page test.
  - **Merge gates (task 4, minus the merge itself):** `npm run lint` passed (exit 0, prettier
    clean, only pre-existing warnings); `npm run electron:build` passed;
    `docs-anchors.sh` clean in the primary checkout, but in the worktree it reports
    `AGENTS.md:4 [../AGENTS.md] — file does not exist` (the worktree sits outside the
    workspace, so the relative link cannot resolve; environmental, present on any worktree);
    `npm run electron:smoke` under the Electron lock: **24/27 passed, FAILED** on `the page
    receives real, trusted input`, `a real copy reaches the renderer as a grab` and one more
    in the browser-panel/react-grab block. Nothing in this branch touches the browser panel or
    input; not compared against a pristine `origin/main` run (unrun), so attribution is by
    surface only. `pgrep -f "Deck Dev"` matched only the claude-hud statusline helper, which
    runs the cached Deck Dev Electron binary as node; no Deck Dev app was running.
  - **Screenshots:** none. The gallery has no launch-page specimen
    (`git grep AgentLaunchPage src/gallery` is empty); building one exceeds the 15 min cap.
  - **Decided alone:**
    - the checkout dropdown is a small sibling component (`LaunchCheckoutPicker`) sharing
      `WorkspacePicker`'s `nt-workspace-picker*` classes, not a second `WorkspacePicker`
      (that one is folder-specific: `Open folder…`, folder icon);
    - project rows come from `buildAgentRail`'s stream (live in rail order, then remembered),
      each selecting the checkout with `active`, else the primary;
    - `Open folder…` failure is shown inline in the row as `Couldn't open the folder picker —
      try again`; a plain or unscanned folder shows no checkout control, no loading text;
    - the page's Escape handler skips an Escape that starts inside an open `[role="menu"]`, so
      the popover closes first;
    - `.agent-launch-page__destination` became `__context` (+ `__chip`); no other CSS touched;
    - scans for tabs and recents are requested once in `openAgentLaunchPage`, not in render.
  - **Ready for review.** Branch head `04bc2594` after `7977adf5`; the worktree is kept. Not
    done on purpose: CHANGELOG, spec row B, push, plan C, B2.

### Handoff: review fixes (2026-10-08)

- Commits: 8f738f2d (S-1: owner resolved via repository scan `key` == group `orderKey`, model test added), 8082207f (prettier on the model), 30f5b769 (stale Open folder failure cleared on re-target; checkout picker closes when disabled; both tested).
- B-1 (Esc in popover closes page) NOT fixed: cause is `src/terminal/tab-manager.ts`, a hard stop; awaits owner decision (reviewer recommends skipping Escape whose target is inside `.agent-launch-page [role="menu"]`).
- Gates: `npm test` 5685 passed, 1 failed (`verify-electron-monaco-smoke-package` kill EPERM, known flake); `npm run build` passed; `npm run lint` passed (warnings only, pre-existing).
- Ready for review at head 30f5b769.

### Handoff — fix-B1 (2026-10-08)

- Owner approved (2026-10-08) that package B change exactly the Escape branch in `tab-manager.ts` `handleShortcut` so an open launch-page popover answers Escape before the page closes. Nothing else in `tab-manager.ts` changed.
- Rebase: onto `origin/main` (`9e787248`+), clean, no conflicts.
- Fix: `eventInOpenLaunchPopover(target)` in `src/launcher/agent-launch-page-store.ts` (target inside a `.agent-launch-page .nt-workspace-picker` that has a `[role="menu"]`, so it also covers focus left on the trigger after a mouse open); used by `handleShortcut` and by the page's own Escape guard. Both popovers already `stopPropagation` their Escape, so the terminal never receives `\x1b`.
- Test: `src/terminal/tab-manager.launch-page-escape.test.tsx` (real tab-manager + real pickers): Esc closes only the workspace/checkout popover, focus returns to the trigger, page stays; second Esc closes the page; Esc with no popover closes the page.
- Gates: `npm test` 5681 pass, 1 fail `updater-smoke` (known flake; 9/9 alone); `npm run build` ok; `npm run lint` ok (warnings only); `npx tsc --noEmit` clean.
- E2E (Electron, scratch userData `/private/tmp/claude-501/scratch/fix-b1/userdata`): for workspace and checkout popovers, opened by click and by ArrowDown, Esc closes the menu, page stays, focus on trigger; second Esc closes the page. Screenshots in `/private/tmp/claude-501/scratch/fix-b1/shots/`. Electron closed.
- Ready for merge: head `6044a517` on `feat/launch-page-context`.
- 2026-10-08 (lead, merge): B-1 fix `6044a517` after the owner approved the one Escape-branch
  touch in `tab-manager.ts` (diff: the import plus the `!eventInOpenLaunchPopover(event.target)`
  guard). Lead proved the new `tab-manager.launch-page-escape.test.tsx` fails on
  `origin/main`'s `tab-manager.ts` (2 failed, 1 passed) and passes with the fix (3 passed).
  Fix agent: `npm test` 5681 passed (1 `updater-smoke` flake, 9/9 alone), `build`, `lint`,
  `tsc` clean; Electron E2E with scratch userData: Esc closes only the popover, focus returns
  to the trigger, a second Esc closes the page. Review E2E earlier: context row, popovers,
  chip, plain folder, re-targeted launch passed; Open folder with the dialog stubbed.
  Smoke 3/27 failures attributed by the reviewer to another Electron window holding focus
  (26/27 alone, same as clean origin/main). Pushed `9e787248..e5d01b5f` with the CHANGELOG
  bullet and spec row B `Done`. Worktree removed, branch deleted. Remaining nits: the bare-repo
  `linked` label and nested tab paths (unverified), `buildAgentRail` on every render.
