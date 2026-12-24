# Workspace drop implementation

Spec: [workspace drop](../specs/2026-10-20-workspace-drop.md).
Checkout: `/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck`.
Branch: `main`. Initial working tree: clean.

## Approach

Reuse the existing File-backed preload grant, returning its validated canonical
workspace path. Extend the existing board drop hook to accept batches. Add a
window capture listener that delegates board and terminal targets to their existing
handlers, imports other external drops, and opens the board with the selected folder.
Keep the terminal manager, PTY ownership, materialization and layout unchanged.

## Tasks and verification

- [x] Validate folder/file roots in main and preserve the private preload boundary.
- [x] Extend board drops, persist deduplicated recents and add shell drop routing.
- [x] Check invalid batches, stale replies, pending operations and terminal routing.
- [x] Run focused tests, changed-file lint/typecheck and policy suites.
- [x] Build and exercise an isolated Electron instance; capture visual evidence.
- [ ] Owner visual acceptance, then scoped commit.

## Verification — 2026-10-20

- Focused tests plus policy suites:
  `node_modules/.bin/vitest run src/open-board/ src/ui/workspace-drop.test.tsx src/ui/app.test.tsx src/host/window-host.test.ts electron/fs/dropped-workspace.test.ts electron/wire-contract.test.ts scripts/ src/styles/ --exclude '**/.claude/**' --maxWorkers 2`
  → **37 files passed, 574 tests passed**.
  Exclusion avoids collecting nested worktrees, whose source-reading tests otherwise
  inspect the primary checkout using obsolete assertions.
- Changed-source Prettier and oxlint checks passed; `git diff --check` passed.
- `npm run build` passed (existing large-chunk warnings).
  `npm run electron:build` passed.
- An initial parallel policy run hit `kill EPERM` in the unchanged Monaco process
  cleanup test. The isolated rerun passed 8/8, and the final combined run passed.
- Independent correctness, tests and security reviews completed. Fixed the
  Board/chrome concurrent-selection race, added recents/draft assertions and
  rejected batches exceeding existing `MAX_RECENTS` instead of silently truncating.
  Follow-up correctness review found no remaining issue in those paths.
  Gitleaks passed; Semgrep returned one pre-existing INFO and taint-analysis
  warnings in large components, so static security coverage is partial.

### Isolated Electron

Instance: this checkout, base `a0947148` plus this working tree. Electron PIDs
49112 and 53316. Temporary userData:
`/var/folders/nt/zj7xhw255_l3wqq14hw4109w0000gn/T/deck-workspace-drop-IBthcp/userdata`.
Both processes exited and their temporary fixtures/userData were removed.

Input: native Chromium drag events via Playwright's CDP session with disk-backed
paths; explicit Playwright click to run Terminal and keyboard input to clear its
line. Host IPC and persistence were real, not mocked. A DOM fixture dragged with
`page.mouse` was also tried, but Chromium stripped its script-added Files from the
drag data; that attempt is not counted as file-drop evidence.

| Flow                             | Observed result                                                        |
| -------------------------------- | ---------------------------------------------------------------------- |
| Baseline                         | No workspace and no terminal                                           |
| Folder onto chrome               | Alpha selected, persisted; zero panes                                  |
| Mixed file/folder batch on Board | Beta file selected its parent; duplicate Alpha roots produced one row  |
| Repeat drop                      | Two roots remained two                                                 |
| Missing file                     | Recoverable error; recents unchanged                                   |
| Explicit Run Terminal            | One terminal opened only after click                                   |
| File onto terminal               | PTY echoed escaped path; Board stayed closed; no new workspace         |
| Same file onto rail              | Gamma workspace added and selected; existing terminal count stayed one |
| Exit and relaunch                | All three workspaces persisted; zero auto-launched panes               |
| Repeat after relaunch            | Three unique roots, zero panes, renderer errors empty                  |

Artifacts (retained outside the repo for owner review):
`/Users/kyantran/scratch/spacevibe-deck/workspace-drop-20261020/`.
`evidence.json` records inputs, instances, checks and screenshot names.
`drop-hint-final.png` shows the new hint; `rail-file-selected.png` shows the result.

Not checked: cross-app Finder dragging, Windows native dragging, embedded browser
content (intentionally keeps its own drop behavior), full test suite.
Native cross-app behavior is not inferred from Chromium input injection.

## Handoff

Implementation and automated verification complete; owner visual acceptance pending.
All task files remain uncommitted on `main` as required for UI changes. No unrelated
tracked changes observed. No push or release authorized.

/goal Implement the workspace-drop spec, pass focused and isolated Electron checks, obtain owner visual acceptance, and commit only this task's changes.
