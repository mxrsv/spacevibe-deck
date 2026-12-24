# Launcher in the stage — plan

Spec: [docs/specs/2026-11-04-launcher-in-stage.md](../specs/2026-11-04-launcher-in-stage.md). Mock: direction A in
`~/scratch/spacevibe-deck/launcher-flow-2026-11-04/index.html`.

Status: approved by the owner 2026-11-04 ("làm đi" via run-agents); baseline `7976ab13`.

## Operating contract

Once the owner approves this plan:

- **Run order:** run the stages in order without asking again.
- **Commits:** commit each verified stage on the primary checkout's `main` with `git commit -- <paths>`,
  or in its own worktree when `git status` shows another session's changes.
- **Stop only for:**
  - a fork under `AGENTS.md` Forks that this plan does not name;
  - push or merge to `origin`, because local `main` carries other sessions' unpushed commits;
  - the final eye approval (S7).
- **Launching the app:** never launch the app through Playwright unless the owner asks in that task.
  The E2E walk of S7 is the owner's, or runs only when asked.

## Named forks (authorized with this plan)

- **F1 Close/quit surface.** With the switch on, the last tab closing shows the stage launcher, with
  the rail visible, instead of raising the Open board. Only the surface shown afterwards changes. The
  close flow, busy dialog and window survival are untouched.
- **F2 Tab layout for several agents.**
  - **Mechanism:** N agents open through the existing target launch path
    (`launchAgentAtTarget`): the first agent at the `new-space` or `first-pane` target, each next one
    at a `split` target beside the pane just created. `tab-materialize.ts` is not changed.
  - **Stop:** if equal widths for N = 3 or 4 need a split ratio the path cannot take, stop and ask.
    That would be an unnamed layout fork.

- **F3 A `remembered` key in `session.json`.**
  - **Why the archive can't carry the rows:** the per-workspace `archive` is replaced on every
    main-window write for each workspace that has a live tab (`pushArchiveEntry` in
    `session-journal.ts`). Resuming one of two remembered panes of a project would therefore
    overwrite the other.
  - **The new key:** an additive key holds per-pane entries: workspace, cwd, agent, launch command,
    title, branch and `savedAt`.
  - **Seeding:** it is seeded at boot from the previous main record before the first journal write.
    Panes that are still live at quit are merged into it, de-duplicated by agent + cwd + session
    ref.
  - **Removal:** an entry is removed when it is resumed or forgotten.
  - **Caps and validation:** 24 entries per workspace, validated on read.
  - **Trap:** an unreadable store stays write-locked, so nothing writes defaults over it. Read
    `docs/internals/traps.md#data-and-contracts` first.
  - **Untouched:** the `archive` and window records keep their shape and writers.

Not touched: PTY ownership, process classification, the window coordinator, `MaterializeIntent`,
bundle and dependencies, signing, the updater, and the DL invariants.

## Decisions taken (owner did not choose; recommended options)

- **Several agents via chained launches, not one N-leaf `materialize`.** The `paneCommands` path does
  not record a per-pane launch command (`launchCommandByPane` is set only from `intent.launchCommand`
  in `tab-manager.ts`), and it skips per-pane analytics. Chained launches keep both without touching
  materialization.
- **Remembered rows resume one pane through the single-session path.** That path is
  `resumeSession`, extended so it accepts the restore resolver's answer (an exact id, or `latest`
  where the resolver table allows it, for example Gemini) instead of exact ids only. The batched
  `resume_lookup` stays. The per-workspace archive restore stays, because the archive is keyed by
  workspace and restores whole tabs.
- **Known gap:** a resumed pane records no launch command, because it goes through `paneCommands`.
  So after a resume-and-quit cycle, a row's fresh-start fallback uses the agent's default command
  (spec LCH-2). Closing that gap means changing materialization, which is not done here.
- **Checkout menu:** its per-agent list becomes one **New agent…** item that opens the launcher on
  that checkout. This is the spec's "one launcher".
- **Switch:** the switch is `stageLauncher`. Its surfaces assume the project rail, so it reads as on
  only where `projectRail` is on; the plan checks the existing `shellStage`/`projectRail` chain.

## Stages

| Stage | Covers | Work | Checks |
| --- | --- | --- | --- |
| S1 Shell | LCH-1, LCH-10, F1 | **Switch and rail.** Declare `stageLauncher` in `src/lib/release-switches.ts`. With it on, `liveRailAvailable`/`sidebarEffectivelyCollapsed` keep the rail at zero tabs.<br>**Boot and empty window.** A normal boot does not set `boardOpen`, and the stage hosts the launcher slot. `bootOpensTheBoard`'s adopt branch stays. Closing the last tab shows the slot. | Tests beside `app-policy.ts` and `app.test.tsx` for both switch states and the adopt boot. AC-1 and AC-7 by test. |
| S2 Command bar | LCH-5, LCH-9 | **Components.** A `src/launcher/command-bar.tsx` component, plus its project menu (search, list that scrolls, separator, fixed actions), built on `src/ui/controls` (R12) and the type scale (R11).<br>**Behaviour.** Single-agent Run goes through the existing launch-page store and `launchAgentAtTarget`. Profiles caret, Install and Retry come from the current page's pieces. | Tests beside each new file: pick/⇧-pick, default pick, filter ↵, menu ↑↓/↵/Esc, scroll-into-view, Run label. AC-5. |
| S3 Entry points | LCH-4 | **What opens it.** With the switch on: ⌘T (`new-tab`), the rail's Agent button, a project header press (retarget) and the checkout menu's **New agent…** open the command bar.<br>**Over a live space.** It floats at the top of the stage over dimmed, inert panes, reusing the covered-stage mechanism so no PTY resizes. Esc returns. | `rail-create`, `worktree-card-menus` and launch-store tests, plus a test that the covered stage keeps its size. AC-4 by test. |
| S4 Several agents | LCH-6, F2 | **Chained launches** per F2.<br>**Widths.** Equal widths: N = 2 is a plain split. For N = 3–4, use the split ratio if the path takes one; otherwise stop.<br>**Per pane.** Each pane journals its agent and command and counts one launch. | Tab-manager launch tests: two agents give one tab, two panes, two commands, two journal entries. AC-3. |
| S5 Remembered rows | LCH-2, LCH-3, F3 | **Rows.** Add the `remembered` key per F3 and draw the dimmed rows from it. Drop the Last session line with the switch on.<br>**Resume.** Pressing a row resolves its conversation (`resume_lookup`; `latest` where allowed), opens one pane through the extended single-session path, and removes the entry. With no resolution it falls back to a fresh launch and marks it.<br>**Forget.** ✕ forgets the row. | Tests:<br>- schema/validation tests for the key, including the unreadable-store lock;<br>- resuming one of two rows leaves the other after the next journal write and after a reboot;<br>- one row types the same command Reopen would.<br>AC-2. |
| S6 Homes and first run | LCH-7, LCH-8 | **Rail `+` menu** entries.<br>**Clone and Create workspace** forms render in the stage slot, using their existing controllers.<br>**First run:** first-run bar, and drop-to-add that targets the dropped folder. | Clone-flow and workspace-drop tests under the switch. |
| S7 Owner walk | AC-6, AC-9 | **Walk.** The owner runs `npm run electron:dev` (all switches on in dev) and walks J-1 to J-6 against mock A.<br>**Fixes.** Fidelity fixes go in one batch.<br>**Approval.** One eye approval for the whole track. | The owner's yes. Cut-over (spec LCH-10) is a separate change after it. |

Every stage: run the tests beside the changed files, `scripts/check-changed.sh` on the touched files,
and `npx vitest run scripts/ src/styles/ --exclude '.claude/**'`. The full suite and builds stay CI's
job unless the owner asks.

## Progress

- 2026-11-04: intent confirmed, mock A picked, spec written; plan approved.
- S1 done `2282c551`.
  - Behind `stageLauncher`: rail at zero tabs, no board at boot, stage slot.
  - F1 close guard in `src/launcher/stage-launcher-close-guard.ts`. It is a raw `effect` that lowers
    the board `disposeTab` raises; it depends on that ordering.
  - Open: with the switch on, the dock and strip paint at zero tabs.
- S4 done `8f46d01c`.
  - `launchAgentsAtTarget` chains splits. N=2 gives equal columns.
  - N=3/4 follow Deck's auto-tiling (`chooseTilePlacement`): 50/50 with one column stacked, then 2x2.
  - **Owner decision pending:** accept the tiling, or force columns (an unnamed layout fork in
    `createPageLaunchPane`).
- S5 data done `5cae0e29`.
  - `remembered` key, `resumeRememberedPane` (id or `latest`, fresh fallback, `cwd-missing`).
  - `branch` is always null: the journal records no branch.
  - Wiring must call `mergeFromRecord` with the main record from `readWindowRecords()` before the
    journal's first write.
- S2 done `de74bea5`: `CommandBar` and its project menu, props-driven, plain CSS on type-scale steps.
- S3 done `19b2e1c0`.
  - The bar is resident when no tab is live and floats over inert panes otherwise.
  - ⌘T, the rail Agent button, the header `+` and the checkout menu's **New agent…** open it.
  - A header press only retargets a bar that is already up, because the header press also folds
    the project.
  - The "⇧ adds" hint is restored, per mock A.
  - Gaps carried to S6: `MAX_RECENTS` is 8, so the menu never holds 23; there is no ⌘O binding
    behind the key caps; New worktree… needs a mounted rail.
- S5 UI done `df86069b`.
  - Boot seeds the store from `readWindowRecords()` before `initSessionJournal`. `holdEmpty` releases
    the record once it is seeded, so a forgotten row stays gone.
  - Rows reuse `ROW_LAYOUT`. The resume mark is Hugeicons `Rotate01Icon`, because Phosphor is banned
    in the project rail; check its direction by eye.
  - Notices go through `reportChromeMessage`.
  - Gaps: rows show only in By-project grouping, and an active search hides a project's remembered
    rows when the project has no live match.
- S6 done `a26f09c0`.
  - The rail `+` menu holds New agent, Open folder, Clone, New worktree, Create workspace and Resume
    a session.
  - Clone, Create workspace, the session list, and New worktree (when the rail is collapsed) render
    in the stage slot.
  - First-run hint; a drop aims the launcher.
  - Workspace history: the store keeps 50 (`MAX_STORED_RECENTS`); old lists slice to 8 through
    `shownWorkspaces`. An older build reading the file keeps the newest 8 and drops the rest on its
    next write.
  - The release-cut policy tests time out under machine load (load average 60–90), and they also do
    so on a pristine HEAD copy. Not this change.
- ⌘O done `936509d9`: `open-folder` registry action gated on `stageLauncher`. Windows binds none:
  Ctrl+O is a terminal key and Ctrl+Shift+O is Mission Control.
- Review: `review-change` on `7976ab13..936509d9` (correctness Opus, tests and security Sonnet). No
  blockers.
  - Fixed in `3f61f6de` (data side):
    - sibling conversations of one checkout stay separate rows;
    - a total workspace cap on the store;
    - `shouldHoldRecord`, with a two-boot test;
    - the 50-entry history applies only with the switch on.
  - Fixed in `1ad489e9` (launcher/app):
    - the `dirsExist` check fails closed;
    - a second retry keeps its split target;
    - a fresh start uses the workspace path;
    - orchestration is extracted into `createStageLauncherActions`, with tests;
    - the dead `stageLauncherSlotShows` is gone;
    - tests for the AC-1 chain, `open-folder` routing, the `projectRail` conjunct and the
      switch-off checkout menu.
  - Spec clarified in `f04b1d8e`: rows come from the main window only, and a header press
    retargets.
  - Reported, not fixed:
    - remembered launch commands replay profile flags (security low; same validator as the
      journal);
    - a possible rail/bar flash in adopt windows with the switch on (hypothesis, not render-checked);
    - the switch-on checkout menu no longer has "Choose quick agents".
- Decision taken: a project header press opens nothing new. Spec LCH-4 is to be reworded to
  "retargets a bar that is up; the header `+` opens it" in the closing docs pass.

## Handoff

S1–S6, the review fixes, the internals docs (`01236ad4`) and the eye-check fix (`b55d6386`: long project name truncates; resume mark mirrored) are committed on local `main` (`2282c551`..`892f2fde`). Eye-check shots, from a scratch harness without launching Deck, are in `~/scratch/spacevibe-deck/launcher-eye/shots/`, and nothing is
pushed. Local `main` was already 37 commits ahead of `origin`.

Last checks: the launcher/rail/app tests passed, 41 files and 615 tests. The policy suites passed
512/512. `tsc` is clean.

Fidelity pass `892f2fde`: a gallery section `launcher` renders the real parts in graphite and deck-dark.
- The compare sheet is `~/scratch/spacevibe-deck/launcher-compare/index.html`.
- The bar now uses the chrome-ladder tokens.
- Remaining differences, each with its cause:
  - graphite's Run button is teal (`--primary`), while the mock is ivory;
  - text #e7e8e9 instead of #f1f1ef (theme token);
  - the 1px frame on the menu and the panel (DL-13.1);
  - two ⌘O keycaps (`Chord`);
  - the rail row is 52px (shared layout).

Waiting for the owner:
- Run colour in graphite: keep teal, or change the theme token.
- the S7 walk and eye approval in `npm run electron:dev`, which writes the owner's real userData;
- the N=3/4 layout decision;
- the Manage-agents entry in the checkout menu;
- push.

`/goal` Build the stage launcher behind `stageLauncher` per docs/specs/2026-11-04-launcher-in-stage.md: stages S1–S6 committed on main with their tests, lint and policy suites green (AC-1 to AC-5, AC-7, AC-8), then the owner's walk of J-1 to J-6 and eye approval against mock A (AC-6, AC-9).
