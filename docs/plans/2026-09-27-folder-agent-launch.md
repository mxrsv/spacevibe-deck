# Open Board folder selection and agent launch

Record: Active task plan
Started: 2026-09-27
Updated: 2026-09-28
Base revision: a35470b807686a392925b6bc4a25cb4592d99c3c
Status: Integrated on local main 2026-09-28 (804524e feature, ac71eba changelog; not pushed). Native acceptance (Task 5) and owner visual acceptance remain.

## Goal and scope

Make the start screen follow one explicit sequence: choose or drop a folder, choose an agent, press Run. Promote the approved gallery treatment into the application without changing process ownership or launch semantics.

The owner confirmed all six items on 2026-09-28 and requested this implementation plan. This turn updates the plan only. The approved scope does not need another design approval round; final rendered integration still needs review. Commit, merge, push, packaging, deployment and release are not authorized by this plan request.

### Approved scope and acceptance criteria

1. **Deck workspace popover (AC1).** Replace the normal Open Board's native select with a Deck-styled popover: Open folder first, a separator when workspaces exist, then folder icon/name rows with a selected checkmark. Clicking Open folder invokes the existing native directory dialog. Cancellation leaves the selection unchanged; failure remains visible. Support Enter/Space, arrow keys, Home/End, Escape, Tab departure and outside dismissal. Escape restores trigger focus. Handle no recents, a selected folder absent from recents, long names and a long scrollable list without clipping or horizontal overflow.
2. **External folder drop (AC2).** One existing folder selects the working directory and never launches. Reject regular files, multiple entries, missing folders, unreadable paths and malformed/failed host replies with visible feedback. Pending validation blocks Run against the previous folder; leaving the view or unmounting invalidates stale completions.
3. **Shared agent cards (AC3).** The Open Board uses the same logo/name/Run card treatment as Quick Launch. Run opens exactly the clicked agent in the selected folder with its existing runtime defaults. No folder, unresolved agents, unavailable agents or pending work prevents launch; rapid repeated activation cannot launch twice. Failure remains retryable.
4. **Secondary actions in More (AC4).** Create workspace, Create worktree, Resume a session and Manage agents retain their current callbacks and availability rules. Remove the duplicate Open folder shortcut from normal mode. More supports keyboard use and closes on Escape/outside interaction.
5. **Quiet recent workspaces (AC5).** Remove the outer recent-list card. Keep readable rows, paths, metadata, selected state, Open badges and existing removal behavior. Clicking a row selects its workspace without launching, and the picker reflects that selection.
6. **Reduced visual clutter (AC6).** Keep the framed folder destination and agent cards as the primary surfaces. Use a quiet GitHub action, remove the redundant instruction, and preserve a useful missing-folder hint. Dark/light themes and narrow layouts remain usable.

### Boundaries

- External file attachment/paste into a terminal is excluded. This task covers folder selection on the Open Board.
- Preserve the staged-prompt feature path, last-session offer and existing Quick Launch behavior.
- No PTY ownership, window coordinator, tab materialization, layout, close/quit, dependency, updater or release changes.
- New native behavior targets Electron. Renderer styling reaches both hosts; Tauri remains feature-frozen. Unsupported native drop capability must degrade to Open folder rather than promise supported drag behavior.
- No sibling-repo edits, unrelated gallery redesign, automatic agent launch on selection, new IPC channel or payload contract.
- English source strings/comments/docs. Reuse Deck tokens and existing numbered design rules.

## Current checkout and implementation

- Primary checkout: `/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck`, branch `main`. It contains another session's agent-overview gallery work; do not edit or stage those changes.
- Task checkout: `/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/folder-agent-launch`, branch `feat/folder-agent-launch`, HEAD at the base revision above. Task changes are uncommitted.
- Already implemented in the task checkout: shared cards, explicit clicked-agent launch, validated folder drop, More disclosure, simplified recents/GitHub treatment and focused tests.
- Production picker landed 2026-09-28: `src/open-board/workspace-picker.tsx` is mounted by BoardAgentLauncher; the gallery mock `workspace-picker-preview.tsx` and its hiding CSS were deleted.
- Untracked task files: `src/launcher/agent-launch-cards.tsx`, `src/open-board/board-agent-launcher.{tsx,css}`, `src/open-board/use-workspace-drop.ts` + test, `src/open-board/workspace-picker.tsx` + test.
- README and DL-32.1 edits already exist in the task checkout. CHANGELOG is deferred to an authorized integration on main under the repo rule.
- This canonical plan remains local and gitignored under `docs/plans/` in the primary checkout. Do not duplicate it into the worktree or commit it.

## Approach

Promote the approved picker into a small production component owned by `src/open-board/`, mounted directly by BoardAgentLauncher. Reuse the mock's treatment and interaction intent, not its DOM querying/portal adapter. Feed it the current selection, valid recent paths, busy state and existing selection/picker callbacks. It owns only transient open/focus state, not workspace persistence or launching.

Use existing `OpenBoard.selectWorkspace`, `pickFolder` and `runLaunch` paths. Preserve their pending/error behavior and asynchronous selection guards. Keep the dropdown's selected mark synchronized with recent-row selection and folder drops. Deduplicate paths by full path; retain full-path access for truncated or identical folder names.

Keep the shared AgentLaunchCards component and use the existing Electron preload `getPathForFile` plus `dirs_exist` for native folder validation. Verify host capability before exposing drag affordances. Do not implement a second Tauri native path bridge.

After the production picker works, have the gallery render it through BoardComposer. Remove the now-redundant workspace-picker-preview adapter and scoped hiding rules only after the replacement renders successfully. Preserve simulated gallery callbacks and the app-to-gallery dependency direction.

## Implementation tasks

- [x] **Task 0 — Lock the six-part scope and inspect the baseline.**
  - Owner approval recorded above; primary/task checkout status and existing implementation inspected on 2026-09-28.
  - Current planning pass confirmed the native production select and gallery-only picker split. Existing picker candidates searched before proposing a component.

- [x] **Task 1 — Promote the workspace picker (AC1, AC5).** Done 2026-09-28.
  - Files: `src/open-board/workspace-picker.tsx` (proposed new component), `src/open-board/board-agent-launcher.tsx`, `src/open-board/board-agent-launcher.css`.
  - Depends on: Task 0.
  - Build: mount the picker directly; connect existing callbacks; implement menu roles, selection, focus restoration, dismissal, busy guards and bounded scrolling. Reuse current Deck styling tokens and the approved mock treatment.
  - Cover empty/current-outside-recents/duplicate-path/long-name cases. Close safely when disabled or unmounted; avoid stealing focus after the native dialog opens or an async selection finishes.
  - Verify: add `src/open-board/workspace-picker.test.tsx` (proposed new test) for selection versus launch, keyboard behavior, disabled state and callback/dismissal cleanup; adapt native-select assertions in existing board tests.

- [x] **Task 2 — Complete production flow and host boundaries (AC2–AC6).** Done 2026-09-28: `canResolveDroppedPaths()` in `window-host.ts` gates the drop handlers and the `canDropFolder` hint; without Electron's `getPathForFile` the board leaves drops to the window-level path.
  - Files: `src/open-board/open-board.tsx`, `src/open-board/board-composer.tsx`, `src/open-board/use-workspace-drop.ts`, `src/host/window-host.ts`, shared card files and existing associated tests.
  - Depends on: Task 1; reuse already implemented behavior rather than rebuilding it.
  - Confirm popover, native dialog, recent rows and drops all feed one workspace-selection path, while only Run invokes launch. Check failure/retry, double activation and pending selection over a previously valid folder.
  - Make drag availability explicit for Electron and hide unsupported drag affordances on Tauri; preserve Open folder fallback. Check interaction with window-level drop handling so one folder drop is handled once.
  - Verify existing More actions, missing-folder hint, Open badge/removal, last-session offer and staged-prompt mode remain wired. Restrict fixes to confirmed in-scope defects.

- [x] **Task 3 — Replace the gallery adapter with production UI (AC1, AC4–AC6).** Done 2026-09-28; the specimen passes `canDropFolder` so the hint shows as Electron prints it (browser drops stay inert).
  - Files: `src/gallery/sections/board-section.tsx`, `src/gallery/sections/new-task-launcher-section.css`; remove `src/gallery/sections/workspace-picker-preview.tsx` after promotion.
  - Depends on: Tasks 1–2.
  - Keep the approved composition and interactive simulated callbacks. Remove only the picker adapter and obsolete mock styles/imports; keep unrelated specimens intact.
  - Verify: dark/light, wide/narrow screenshots; workspace selection followed by simulated Run; visible focus and dismissal; no clipped menu or horizontal overflow. Inspect the actual production component in the gallery, not a parallel imitation.

- [x] **Task 4 — Regression checks and code review.** Done 2026-09-28; evidence below.
  - Depends on: Tasks 1–3. Commands below are planned; this planning turn runs no implementation gates.
  - `node_modules/.bin/vitest run src/open-board src/launcher/agent-launch-page.test.tsx src/host/window-host.test.ts scripts/design-language.test.ts` → all focused tests pass, including new picker tests.
  - `node_modules/.bin/tsc --noEmit` → no type errors.
  - Targeted `node_modules/.bin/oxlint --quiet <changed TS/TSX paths>`, `node_modules/.bin/prettier --check <changed source paths>` and `git diff --check` → no new issues.
  - `npm run build` → renderer bundles successfully, with no shipping imports from `src/gallery/`.
  - Obtain React and TypeScript reviews of the final implementation; review native-path validation/security if it changes. Record findings and fixes here. Broaden tests only when changes or failures justify it.
  - Per repo policy, execute gates when requested for implementation; record omitted gates explicitly rather than assuming success.

- [ ] **Task 5 — Native acceptance and final visual review.**
  - Depends on: Task 4. Native sessions/manual gates run only when explicitly requested; never start a second electron:dev process against the owner's shared userData.
  - In Electron, open and cancel the real folder dialog; select a recent workspace; drop one existing folder with spaces in its path; confirm none starts a process.
  - Press Run for an installed agent and confirm exactly one launch in the chosen working directory. Confirm pending/failed selection cannot launch in an old folder.
  - Drop a regular file, multiple entries and an unavailable folder: visible rejection, no launch. Check More navigation, returning to the board and selected-workspace consistency.
  - Review final wide/narrow and dark/light rendering against the approved mock. Capture evidence outside the repo. A Windows-native drag claim requires Windows evidence; otherwise state it is unverified.
  - Owner accepts final rendered integration. This is acceptance of implementation, not another request to choose the approved design.

- [ ] **Task 6 — Documentation and authorized integration.**
  - Depends on: implementation and applicable verification above; integration additionally requires owner authorization and coordination with the main-checkout writer.
  - Reconcile existing README and DL-32.1 edits with actual final behavior; keep links resolvable. No new doc catalog or architecture rewrite.
  - When integration is authorized, inspect current main/branch divergence and the exact diff, preserve unrelated changes, and use scoped English conventional commits with explicit paths. Do not silently rebase/reset a dirty checkout.
  - Update CHANGELOG on main at integration time. Apply the repo's worktree cleanup convention only after confirmed integration. Push/release remain separate actions.
  - Mark this local plan historical only when acceptance is satisfied; add actual verification and implementation revision references, then remove obsolete task scratch artifacts.

## Verification evidence already recorded

Counts are separate runs, not additive.

| Recorded state | Observed evidence | Limit |
| --- | --- | --- |
| Production picker (Tasks 1–4), 2026-09-28 | Focused Vitest (Task 4 list): 13 files / 155 tests passed; `src/launcher src/gallery scripts` run: only `ipc-contract`, `verify-updater-manifest`, `verify-windows-bundle` fail, all three excluded from `npm test` and unrelated; tsc exit 0; oxlint/prettier/`git diff --check` clean; `npm run build` exit 0; no shipping import of `src/gallery/` | Full `npm test` not run; no Electron/native run |
| Gallery, production component, 2026-09-28 | 1280px dark: menu Open folder + 3 rows, focus on checked row, ArrowDown+Enter selects spacevibe-api, recents row highlights, simulated Run targets spacevibe-api; recent-row click updates trigger/check; Escape closes and refocuses trigger; outside click closes; board scrollWidth = clientWidth. 760px light: menu 151px inside 177px content, names ellipsize, no overflow | Browser only; console shows 3 pre-existing chrome-fixture duplicate-key errors + favicon 404, none from the board |
| Reviews, 2026-09-28 | TypeScript review: no contract defects. React review: (1) native `disabled` on the focused trigger drops focus to body when selection turns the board busy → fixed with `aria-disabled` + refocus on busy; (2) `aria-label="Workspace"` hid the folder name → now `Workspace: <name>`; (3) selected recent jumped to top → keeps recents order. Tests added for all three | Focus loss proven in Chromium 151 by the reviewer, not in Electron |
| Initial cards/drop implementation, 2026-09-27 | Focused Vitest: 12 files / 131 tests passed; tsc exit 0; targeted lint/format/diff checks passed | Predates latest picker mock and final integration |
| Simplified More/recents, 2026-09-28 | Vitest: 2 files / 50 tests passed; tsc exit 0; targeted lint/format/diff checks passed | The expected rejection test logs a launch error intentionally |
| Workspace picker mock, 2026-09-28 | Browser selection + simulated Run targeted spacevibe-api; Home/End, arrows/Enter, Escape and outside dismissal checked; dark/light boards 446/868px had equal scroll/client width; zero console errors/warnings | Simulated host/dialog/launch; no production picker test/typecheck/build run for that mock increment |
| Prior reviews | React/TypeScript reviews had no remaining actionable findings; earlier drop security review found no new issue | Must revisit changed production code after promotion |

Screenshot artifacts: `/tmp/deck-folder-agent-wide.png`, `/tmp/deck-folder-agent-more.png`, `/tmp/deck-workspace-popover.png`, `/tmp/deck-workspace-popover-narrow.png`, `/tmp/deck-workspace-popover-light.png`. Temporary files may disappear; recapture rather than treating them as permanent evidence.

Native Finder/Explorer drop, real CLI launch, Windows runtime and packaging have not been verified. Full-suite/build evidence is absent for the final combined change. User approval on 2026-09-28 settles scope and mock direction, not those runtime results.

## Latest handoff

- 2026-09-28 integration (owner asked "merge into main"): committed 804524e on feat/folder-agent-launch, fast-forwarded main (a35470b → 804524e, no overlap with the peer's dirty agent-overview files), added CHANGELOG entry ac71eba on main. On main: focused Vitest 13 files / 155 tests passed, tsc exit 0. Worktree removed, branch deleted, gallery server on 5176 stopped. Not pushed. Test the change with `npm run electron:dev` from the primary checkout.

- 2026-09-28 implementation session: Tasks 1–4 complete in the worktree, all uncommitted. Existing tests that queried `.nt-board__shortcuts` (removal, workspace-flow, worktree-flow) were adapted to the More menu / picker trigger; the Ctrl+Shift+O `kbd` assertion was dropped because normal mode no longer prints that row (the chord still works and stays tested).
- Open follow-ups raised by review, out of scope: `resumePastSession`/`retryDelivery` in `open-board.tsx` lack `try/finally` (a rejection leaves the board busy); liveness `dirs_exist` reply is cast unchecked; Quick Launch now shows missing agents as disabled "Not installed" through the shared cards — owner to confirm.
- Screenshots: `/tmp/deck-folder-agent/`.
- Next: Task 5 (native acceptance, only when the owner requests) and owner visual acceptance; then Task 6 integration when authorized.
- Plan stays active until Task 5 and owner acceptance; then mark historical with 804524e/ac71eba.
