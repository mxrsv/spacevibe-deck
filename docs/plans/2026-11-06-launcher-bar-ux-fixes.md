# Launcher bar UX fixes: plan

Spec: [docs/specs/2026-11-06-launcher-bar-ux-fixes.md](../specs/2026-11-06-launcher-bar-ux-fixes.md)
(LBX-1 to LBX-16, AC-1 to AC-16). Ledger: LUX-1 to LUX-15.

## Operating contract

Approved by the owner on 2026-11-06 (LUX-11, "approve"): once the spec is committed, S1 to S3 run
through without asking again; S4 stops at its gallery mock for an eye pick. Expected fork, already
approved (LUX-12): LBX-6's tab-strip `+` target and the new-space target passed into the
multi-agent launch. No Playwright launch (owner rule 2026-10-24). Hard stops: any other fork in
AGENTS.md, a red policy suite that belongs to this change and cannot be fixed, or a decision the
spec does not make.

## Checkout

- Worktree `.claude/worktrees/launcher-ux-fixes`, branch `worktree-launcher-ux-fixes`, from local
  `main` at `05448d66` (the launcher code is not on `origin/main`).
- A peer session commits to `main` in the primary checkout; rebase before the fast-forward.
- Merge: rebase on `main`, fast-forward local `main`, remove the worktree, delete the branch. No
  push: local `main` holds unpushed peer work.

## Tasks

| Task | Requirements | Files | Checks |
| --- | --- | --- | --- |
| S1 keyboard safety | LBX-1 to LBX-5 | `command-bar.tsx`, `command-bar-agent-chip.tsx`, tests | AC-1 to AC-5 |
| S2 lost capabilities | LBX-6, LBX-7 | `command-bar.tsx`, `stage-launcher-bar.tsx`, `stage-launcher-actions.ts`, `app.tsx`, `agent-launch-page-store.ts` | AC-6, AC-7 |
| S3 copy and polish | LBX-8 to LBX-12 | `command-bar.tsx`, `command-bar-results.tsx`, `command-bar.css`, tests | AC-8 to AC-11 |
| S4 mock | LBX-14 to LBX-16 | gallery specimen | AC-13 (owner eye pick) |
| Merge + owner walk | — | — | AC-16 |

## Approach notes

- S1: Enter runs only when `isListOpen` is false; the default highlight skips the create row unless
  the Worktrees or Branches icon is on or `fromPending` is set; an agent row's apply runs that agent
  (Enter and a press share `applyRow`); Esc resets a `new-worktree` or `pending-worktree`
  destination before closing; a chip press with ⇧, ⌘ or Ctrl is additive and a modified
  double-click never runs.
- S2: `CommandBar` holds the placement (keyed like the pick, reset per opening) and calls
  `onRun(ids, placement)`; the app turns `new-space` into a `{ kind: "new-space" }` target for
  `runMany`. The tab strip's `+` opens the launcher with a `new-space` default. A missing agent's
  row calls `openSettingsAt("agents")`.
- S3: the result list renders inside `.command-bar__bar` as an absolute overlay with the project
  menu's 6.5-row cap and keeps its highlight in view.

## Verification log

- S1 `138f2bda`, S2 `1d3d9ada`, S3 `e3b5f7a3` + `380fc44b`: `scripts/check-changed.sh` on each
  slice's files (prettier, `tsc --noEmit`, `oxlint --quiet`, sibling tests) green;
  `vitest run src/launcher/ src/ui/app.test.tsx` 31 files / 482+ tests green after S2, 30 files /
  397 after S3.
- Policy suites `vitest run scripts/ src/styles/`: 4 failures, identical (same payload hash) on
  the pristine base `05448d66`: `ui-raw-controls` (`src/terminal/pane-header-action-buttons.tsx`),
  `composition-rules` (`src/terminal/pane-agent-header.css` gap 1px), two `ui-preset-boundary`
  cases. Not this work; left to their owner.
- S3 follow-up `380fc44b`: the result list became a floating list, so it takes DL-3.8's
  `--popover-bg` and DL-20.9's `MENU_ROW_SIZE` rows; its cap counts 28 rows.
- No Playwright launch of the app (owner rule 2026-10-24): the AGENTS.md E2E gate was not run.
- S4 mock `31caf689` captured headless from the gallery (graphite) and checked by eye before the
  owner saw it; frames in `~/scratch/spacevibe-deck/grill-ux/`.
- S4 `ebeda1af`: `vitest run src/launcher/ src/ui/app.test.tsx src/gallery/` 33 files / 514 tests
  green; `tsc`, `oxlint --quiet`, prettier clean; policy suites back to the same 4 base failures
  (one run showed a 5th, a load-timing flake, gone on rerun). A `--ground` name collided with the
  preset and was renamed. Real-component frames captured headless: split chip, checkout menu with
  `⋯`, Remove → wrapped inline confirm, grouped results. A synthetic headless press opens and
  closes base-ui menus on mouseup, the rail's shipped `⋯` included; a real click is unaffected.

## Handoff

- 2026-11-06: S1–S3 fast-forwarded onto local `main` (`380fc44b`), CHANGELOG entry `79bd706d` on
  `main`. Not pushed (local `main` carries unpushed peer work; the pre-push hook is red on the 4
  pre-existing failures).
- Later the same night local `main` was fast-forwarded again to `6820d96e` (S4 mock `31caf689`,
  regular-weight result rows). `origin/main` has 2 commits local `main` lacks; rebase before any
  push.
- S4 (owner picks C + 3a, "làm theo các rec của bạn đi"): decision record `ced450a3`, build
  `ebeda1af`, CHANGELOG `69591802`, all on local `main`. The static mock was retired; the gallery's
  `stage launcher` section now draws the real split chip (frame 7) and grouped results (frame 8).
  Worktree and branch removed after the fast-forward. Still not pushed (LUX-19).
- Owner walk (AC-16) checklist in `electron:dev`: Enter traps (scope icon + Enter, typo + Enter
  Enter, Esc after a new worktree); ⌘T over a live space → Beside/New space toggle and ⌘↵; the tab
  strip's `+` → New space (only a source-pin test covers this path); "not installed" row → Settings;
  the disabled Run's "Type a branch name" tooltip (hover only, jsdom cannot prove it); the toggle's
  14px text inside the 12px destination line; the result list's new 28 rows over the chips; S4:
  the chip's two zones, the checkout menu (arrows, Esc back to the zone), a worktree's `⋯` and
  right-click → Remove worktree… → inline confirm, the layers glyph, the group labels.
- Build choice to confirm: a press on an agent row runs it, like ↵ (LUX-8 named ↵ only).

/goal Launcher bar UX fixes: AC-1 to AC-12, AC-14, AC-15 and AC-17 pass as tests beside the changed files, lint and the `scripts/` and `src/styles/` suites are green apart from the 4 pre-existing failures, and the owner walks the bar in `electron:dev` and approves it by eye (AC-16).
