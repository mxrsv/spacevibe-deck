# Retire the legacy launcher pieces (launch actions, package E, wave 1)

Record: Active task plan — **Approved 2026-10-08** (owner: "follow your rec"; every item as recommended).
Once approved, this plan and the [umbrella plan](2026-10-08-launch-actions.md)'s shared
contract are the implementing agent's authorization.
Spec: [launch actions](../specs/2026-10-08-launch-actions.md) — RETIRE1; decision 10;
Work packages row E; the R4 note on `newTab`'s fallback under Forks and constraints.
Runs beside packages A and B (wave 1); depends on nothing; nothing depends on it.
Base revision: `origin/main` at or after the `docs(spec): split launch actions into parallel work packages` commit (`75f21ed2`, pushed 2026-10-08).
Canonical path: `/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck/docs/plans/2026-10-08-launch-retire-legacy.md`
(gitignored; the worktree session reads and updates it here by absolute path).
Host: renderer only. Deletion only: no user-visible behaviour changes on either host.

## Problem

Three create routes survive in code with nothing in the app able to reach them: the Quick
Launch popover with its state, a `Create worktree…` option inside the composer's workspace
select, and a `Create branch from here` row that was never wired. They keep the launcher
confusing to read, and their state is still consulted by app policy and the tab manager.

## Facts this plan starts from (read at `origin/main` `2fa6d406`)

- **[`launcher-store.ts`](../../src/launcher/launcher-store.ts) holds two things.**
  - **The Open board's draft**, which stays: `newTaskDraft`, `taskDraftTouched`,
    `updateDraft`, `clearDraft`, `prefillWorkspace`, `selectDraftWorkspace`,
    `transferToBoard` and `resetLauncherStore`.
  - **Quick Launch state**, which goes: `quickLaunchOpen`, `quickLaunchWorkspace`,
    `QuickLaunchRetarget` / `quickLaunchRetarget`, `openQuickLaunch`, `closeQuickLaunch`
    and `toggleQuickLaunch`, plus the retarget helpers `keepDraftWorkspace`,
    `moveDraftToRetarget` and `clearDraftAndUseRetarget`.

  Each export's callers must be confirmed before deleting it: `open-board.tsx` imports from
  this module (:36).
- **Readers of Quick Launch state outside the store:**
  - `app-policy.ts` :8 and :29 (`quickLaunchOpen` in the overlay predicate);
  - `app.tsx` :82, :84, :1123 (`closeQuickLaunch` in `completeTaskHandoff`) and :1868
    (feeding the policy);
  - `app.tsx` :280 and :819: `quickLaunchNotice`, written once and read nowhere except a
    source-text assertion in `app.test.tsx` :338;
  - `tab-manager.ts` :134 (the import) and :1204:
    `(deps.onOpenTaskLauncher ?? toggleQuickLaunch)(activeWorkspacePath())`. `App` always
    passes `onOpenTaskLauncher` (`app.tsx` :629), so the fallback is reached only by
    `tab-manager` tests that omit the dependency;
  - tests: `tab-manager.overlay-guard.test.ts`, `tab-manager.run-action.test.ts`,
    `tab-manager.materialize.test.ts` and `launcher-store.test.ts`.
- **`QuickLaunch` and `QuickLaunchSubview`** ([`quick-launch.tsx`](../../src/launcher/quick-launch.tsx)
  plus its test) mount nowhere in the app. The gallery's
  [`board-section.tsx`](../../src/gallery/sections/board-section.tsx) has its own local
  `QuickLaunch` specimen function (:427), used at :601 and :618.
- **`launcher-fields.tsx`'s `Create worktree…`**: `CREATE_WORKTREE` (:45), props
  `canCreateWorktree` / `onCreateWorktree` (:102, :130), the change handler (:241) and the
  option (:319). `LauncherFields` is used by `quick-launch.tsx`, `board-composer.tsx` (the
  flag-gated staged-prompt composer), `board-agent-launcher.tsx`, `open-board.tsx` and, if
  it renders it (grep matched the name only),
  `app.tsx`. The Open board keeps its own `Create worktree` button in `More`, so the option
  is a second route.
- **`Create branch from here`** ([`worktree-card-menus.tsx`](../../src/ui/worktree-card-menus.tsx)
  :320 `onCreateBranch?`, :481 the row). `App` never passes `onCreateBranch` (the comment
  near `railCardActions`: deliberately unwired), so DL-19.7 already drops the row everywhere.
- **DL-32.4** describes the popover as a raised chrome tool. `scripts/design-language.test.ts`
  guards rule markers, so the rule is withdrawn in place, never deleted.

## Operating contract (package E)

The umbrella's shared contract applies in full. Package E adds only this:

**Worktree:** `launch-retire-legacy`, branch `refactor/launch-retire-legacy`.

**Write set:** spec row E. Its touch points change only as follows:
- `launcher-fields.tsx`: the `Create worktree…` option and its two props;
- `worktree-card-menus.tsx`: the `Create branch from here` row and `onCreateBranch`;
- `tab-manager.ts`: the import at :134 and the fallback at :1204, nothing else;
- `app.tsx`: the Quick Launch imports, `completeTaskHandoff`'s `closeQuickLaunch` call, the
  policy feed and `quickLaunchNotice`.

**Decide alone, in addition to the umbrella's list:**
- whether a `launcher-store` export that turns out to have a live caller stays (record it);
- how to reshape the `tab-manager` tests that relied on the fallback (inject
  `onOpenTaskLauncher`).

**Hard stops particular to E:**
- **Any user-visible behaviour change**, on either host. Deletion only.
- **The `tab-manager.ts` fallback.** If deleting it changes any path the app reaches,
  `onOpenTaskLauncher` must become required. If that ripples beyond `App` and the tests,
  stop.
- **An Open board draft export** (listed above) would have to change.

**Merge-time extras:** none beyond the umbrella. No screenshots are needed for a deletion.
The gallery `board` section must still build and render.

## Approve with this plan (one batch)

- [x] **E1. `onOpenTaskLauncher` becomes required** on `TabManagerDeps`, so `newTab` has
  exactly one route and no silent fallback. Tests pass a stub.
  - Options: (a) required; (b) keep it optional and make the missing case a no-op.
  - Recommended: **(a)**. A no-op ⌘T is the silent failure DL-19.7 warns about.
- [x] **E2. The gallery's local `QuickLaunch` specimens** (`board-section.tsx` :427, :601,
  :618) are deleted with the popover. They draw the composer inside the retired shell.
  - Options: (a) delete them; (b) keep them as a composer specimen without the shell.
  - Recommended: **(a)**. The Open board's own specimens already show the composer.
- [x] **E3. DL-32.4 withdrawn text below.**

### DL text to approve

Amend DL-32.4 (append; the marker stays):

> **Withdrawn 2026-10-08 (owner, launch actions decision 10).** The Quick Launch popover
> and its state are deleted; the compact launch page (DL-32.6) is the only launcher. The
> rule stays as the record of the popover's behaviour.

## Tasks

Each task ends green on the per-task gates and in one commit.

### 1. Delete the popover and its state (refactor(launcher))
- [ ] Delete `quick-launch.tsx` and its test, and the Quick Launch exports of
  `launcher-store.ts` with their tests. Keep the draft exports.
- [ ] `app-policy.ts`: drop `quickLaunchOpen` from the state and the predicate.
- [ ] `app.tsx`: drop the imports, the `closeQuickLaunch` call in `completeTaskHandoff`,
  the policy feed and `quickLaunchNotice`, along with its source-text assertion in
  `app.test.tsx`.
- [ ] Gallery `board-section.tsx`: delete the local `QuickLaunch` specimens (E2).

### 2. One route for ⌘T (refactor(terminal))
- [ ] `tab-manager.ts`: remove the `toggleQuickLaunch` import and the `??` fallback, and
  make `onOpenTaskLauncher` required (E1). Update `tab-manager-types.ts` and the
  `tab-manager` tests that relied on the fallback, so they inject a stub and assert that it
  was called with the active workspace.
- [ ] Cross-boundary check, the R4 evidence: `npm test -- src/terminal/tab-manager` green,
  plus an `app.test.tsx` case that ⌘T still opens the launch page for the active
  workspace.

### 3. Second routes to worktree and branch (refactor(launcher))
- [ ] `launcher-fields.tsx`: remove `CREATE_WORKTREE`, `canCreateWorktree` and
  `onCreateWorktree`, then update every `LauncherFields` caller (`board-composer.tsx`,
  `board-agent-launcher.tsx`, `open-board.tsx`, and `app.tsx` only if it renders
  `LauncherFields`) and `launcher-fields.test.tsx`.
  The Open board's own `Create worktree` button is untouched.
- [ ] `worktree-card-menus.tsx`: remove the `Create branch from here` row and
  `onCreateBranch`, plus their tests. The "deliberately unwired" comment inside
  `railCardActions` in `app.tsx` is package A's block: if A is already `Done`, remove it
  there on the rebase; otherwise leave it and note it in the handoff.

### 4. Rule text (docs(design-language))
- [ ] Apply DL-32.4's withdrawal. Grep `docs/` for "Quick Launch popover", `quickLaunchOpen`
  and "Create branch from here" and fix what now reads wrong (D8). No ledger row: nothing
  user-visible changed.

### 5. Merge (docs(changelog))
- [ ] Merge gates, then the umbrella's merge queue:
  - `CHANGELOG.md` (a short "Removed" line under Unreleased) and spec row E `Done`;
  - push;
  - remove the worktree;
  - handoff.

  If A and B are also `Done`, draft B2's plan.

## Risks

- **`LauncherFields` callers in package B's area.** `app.tsx` passes `LauncherFields` props
  somewhere other than `openAgentLaunchPage`. E edits only those props. Package B owns
  `openAgentLaunchPage` and the `<AgentLaunchPage>` props, so the two changes should not
  overlap. If they do, whichever merges second rebases.
- **A hidden live caller.** A `launcher-store` export may still be used by the Open board
  in a way grep misses (re-exports). `npm run build` with `tsc` is the proof; a kept export
  is recorded under "Decided alone".

## Handoff

- 2026-10-08: plan drafted at `origin/main` `2fa6d406`. No code. Waiting on the owner:
  E1–E3 and the umbrella's U0–U2.

- 2026-10-08 (package E agent, resumed from a dead predecessor's uncommitted work, kept after review): tasks 1-4 done on branch `refactor/launch-retire-legacy` in `/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/launch-retire-legacy`, rebased on `origin/main` `75f21ed2` (no upstream movement). Not pushed; no CHANGELOG, no spec row edit, task 5 not started.
  - Task 1 `4f2ebc6e` refactor(launcher): popover, store exports, app-policy, app.tsx, gallery specimens (E2), app.test.tsx.
  - Task 2 `150d2f25` refactor(terminal): `onOpenTaskLauncher` required (E1), fallback and import removed, fixtures inject a stub; the `app.test.tsx` source-text case for the ⌘T route sits in the task 1 commit.
  - Task 3 `18b08b1a` refactor(launcher): `CREATE_WORKTREE` option and handler removed from `LauncherFields`; `Create branch from here` row and `onCreateBranch` removed with tests.
  - Task 4 `582c5a8d` docs(design-language): DL-32.4 withdrawal appended (marker kept); header link and DL-32.6 wording repointed.
  - Follow-ups `61f66f7f` (dead `.nt-quick-launch__retarget` CSS + Windows weight entries + test pair, needed because `windows-weights.test.ts` failed on the deleted class; vitest mock type param for lint) and `c8a8f40d` (prettier).
  - Gates: `tsc --noEmit` pass; `npm run lint` pass (0); `generate:menu:check` pass; `npm run build` pass; `npm test` full run 3 failed / 5637 passed, then: windows-weights fixed (89 pass in `src/styles` + design-language), `electron-dev-build` and `search-bar` (known flake) pass on rerun. The full suite was not rerun end to end after the last two commits. `electron:smoke` unrun (deletion only, renderer).
  - Decided alone: `canCreateWorktree` / `onCreateWorktree` moved from `LauncherFieldsProps` onto `BoardComposerProps` (Open board's own buttons still use them); `createTabManager`'s `deps` parameter lost its `= {}` default because a required field makes it unsatisfiable; the "deliberately unwired" comment in `app.tsx` `railCardActions` left for package A (it now describes a removed prop; A should delete it); `board-agent-launcher.tsx` needed no change; `docs/user/agents.md` "quick launcher" wording left (it means the launch page).
  - Ready for review at head `c8a8f40d`.
- 2026-10-08 (lead, merge): reviewed by a read-only agent (report
  `/private/tmp/claude-501/scratch/review-e/report.md`): merge, 0 blockers. Its gates at
  `c8a8f40d`: `npm test` 5639 passed / 5 skipped, `build` and `lint` exit 0. Lead spot-checked
  every `createTabManager(` caller passes `onOpenTaskLauncher`. Rebased on `ad176579`
  (AGENTS.md only, so the tested code is unchanged; gates not re-run). Pushed
  `ad176579..dc3abba6`: `10fb2912` `a684e26c` `1988bdd3` `d08ed321` `63dbcd3c` `741477f1` and
  the spec row commit. Decided alone (lead): no CHANGELOG line, because the file is
  user-facing release notes and nothing a user could reach changed. Follow-ups, not done:
  S1 dead `.nt-quick-launch*` CSS in `18-new-task-launcher.css` and
  `21-windows-weights.css:58`, pinned by `design-language.test.ts:364-365`; stale "Create
  branch from here" comments at `agent-rail-card-model.ts:72` and `agent-rail-model.ts:797`;
  the "deliberately unwired" comment in `app.tsx` `railCardActions` (package A's block).
  Worktree removed, branch deleted. Done.
