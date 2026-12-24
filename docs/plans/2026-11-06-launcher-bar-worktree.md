# Launcher bar worktree: plan

Spec: [launcher-bar-worktree](../specs/2026-11-06-launcher-bar-worktree.md) (in the worktree
checkout until merged). Ledger: [decisions](../specs/2026-11-06-launcher-bar-worktree-decisions.md).
Checkout: `.claude/worktrees/launcher-worktree`, branch `worktree-launcher-worktree`, from `ee74907c`.
Baseline for the end review: `ee74907c`. Owner picked: Sonnet 5.5 subagents at medium effort.

## Operating contract

Owner said "làm luôn đi" on 2026-11-06 after approving the ledger. Run the waves without asking.
Stop only for: push, merge, cut-over (deleting the old forms), eye approval after the last wave.
No Playwright launch of the app (memory 2026-10-24); the eye walk is the owner's.

## Findings that shaped the tasks

- `src/host/worktree-host.ts` has only `worktree_add`. Status, removal and branch listing do not
  exist, so LW-6 needs new IPC (`electron/git/`, `electron/ipc/channels.ts`, contract test R6).
- ⌘T already opens the launcher (LCH-4), so no new chord is needed.
- The rail `Worktree` button and `New worktree…` reach the corner form through
  `requestRailWorktreeForm` / `openStageWorktreeForm` in `src/launcher/stage-launcher-actions.ts`.

## Tasks

| #   | Task                                                                                           | Owns                                                              | Wave | Status |
| --- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ---- | ------ |
| T1  | Host: inspect, remove (never force), branch list, default-branch resolution + facade + tests    | `electron/git/worktree*.ts`, `electron/ipc/`, `src/host/worktree-host.ts` | 1    | todo   |
| T2  | Pure model: scopes, results, destination, Enter rules, cleanup eligibility + tests               | new `src/launcher/bar-*.ts` model files                           | 1    | todo   |
| T3  | Bar UI: scope icons, results list, chip as destination, Run creates then launches, Create only | `command-bar*.tsx/css`, `stage-launcher-*`                         | 2    | todo   |
| T4  | Manage UI: status rows, `⌫` remove + confirms, bulk clean, rail entry preset                    | new `src/launcher/*cleanup*`, `rail-create.tsx`, actions          | 3    | todo   |
| T5  | Docs (`docs/user`, `docs/internals`, CHANGELOG), end review, fixes                              | docs                                                              | 4    | todo   |

## Verification

Per commit: tests beside the changed files, `scripts/check-changed.sh`, and
`vitest run scripts/ src/styles/ --exclude '.claude/**'` is unnecessary inside the worktree.

## Handoff

2026-11-06 handoff. All tasks T1-T5 done, plus T3b (host `base`/`checkoutExisting`), T6 (review
fixes) and T7 (low findings, rail preset). Checkout `.claude/worktrees/launcher-worktree`, branch
`worktree-launcher-worktree`, 9 commits `4c4aa585..d0201e3f` on top of `ee74907c`, 50 files.
Observed: `tsc` clean, `oxlint` 0 errors, vitest on launcher/host/rail/open-board/scripts/styles
1821 pass and 3 fail; the 3 fail at the base commit too (ui-preset-boundary, ui-raw-controls,
composition-rules for `pane-agent-header.css`). `electron-dev-build.test.ts` flaked once under load,
6/6 alone. Review (correctness, tests, security-code): no blocker/high; 6 medium all fixed (T6).
Not done: owner eye walk of the running app (AC-9), cut-over deleting the three old forms (AC-10),
push/merge, user docs and CHANGELOG (switch is off in releases). Not covered by a test: `timed-out`
removal at host level, interrupted-run recovery with `checkoutExisting`, real browser Enter on the
removal confirm, the `app.tsx` `aimStageLauncher` path. `command-bar.tsx` is ~550 lines (F8 limit 800).
Note: `scripts/electron-ipc-contract` channels are always invokable in release builds even with the
switch off (security low, accepted until cut-over).

/goal Finish docs/specs/2026-11-06-launcher-bar-worktree.md (AC-1..AC-8, AC-11) on branch worktree-launcher-worktree: host IPC for worktree status/remove/branches, bar scope icons + results + destination chip + create-then-run + clean-up, rail entry, docs; verified by the tests beside each file, lint, and the scripts/ and src/styles/ suites; stop before push, merge and cut-over.
