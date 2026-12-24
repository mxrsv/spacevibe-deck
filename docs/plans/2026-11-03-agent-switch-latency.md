# Agent switch latency fix

Date: 2026-11-03
Status: historical — completed 2026-11-03; fix 7dd7c408, changelog ac592af2
Scope: the conversation's confirmed agent-switch stall, authorized by "fix now".
Primary checkout: /Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck
Implementation checkout: /tmp/deck-agent-switch-fix (removed after integration)
Branch: worktree-agent-switch-latency (removed after integration)
Base: 4ddd0ca7

## Approved approach and boundary

Move the outgoing tab's `display: none` after all calls to `suspendRenderer()` in
[TerminalManager](../../src/terminal/terminal-manager.ts). xterm's WebGL disposal creates
a DOM fallback and measures glyph widths; the tab must remain measurable during that
handoff. Keep background WebGL disposal, PTYs, scrollback, attention, focus and split
ownership unchanged. Do not remove redesign CSS or change dependencies.

This is the small, explicitly authorized renderer-visibility fork discussed in the
conversation. The older [terminal performance record](2026-10-05-terminal-performance.md)
covers separate experiments and remains unchanged.

## Acceptance and verification

- The regression check fails before the change and passes afterward: all outgoing
  panes still have a displayed container while retiring their renderer, and the
  container is hidden when `hide()` returns.
- Focused terminal manager, pane-renderer, hidden-pane render, and tab-focus tests pass.
- Changed-file formatting, lint, TypeScript and relevant policy checks pass.
- Electron Dev with isolated userData: repeated actual Playwright clicks select the
  correct pane and retain keyboard focus, idle and with background output; include a
  tab with split panes and same-tab focus.
- Matched workload from the investigation: no multi-second click stall; record actual
  handler and next-frame timings rather than claim a universal latency guarantee.
- Commit only the fix, its regression test and the existing internals explanation.
  No push/release. Integrating the isolated commit into main requires the owner's
  merge authorization under AGENTS.md.

## Execution

- [x] Inspect current source and preserve the primary checkout's foreign dock changes.
- [x] Create an isolated worktree from current main (includes the redesign under test).
- [x] Add the regression check and observe its expected failure.
- [x] Apply the ordering fix and update the existing internals entry.
- [x] Run targeted checks and the isolated Electron measurements.
- [x] Review correctness and tests, then commit exact paths.
- [x] Integrate into main after merge authorization and add the changelog entry there.

## Investigation evidence already established

On Electron 43.7.5, 1500x1000 CSS pixels at DPR 2, two stub agents through real PTYs:
20 unmodified switches cost 2428.5-2588.5 ms per click handler. Keeping the outgoing
tab measurable during disposal reduced 20 idle switches to 66.6-92.7 ms and 20
streaming switches to 58.4-166.9 ms; all 40 selected the expected pane and keyboard
target. Returning to the original order reproduced 2476.9-2571.6 ms in 4/4 switches.

The old v2.13.0 dev renderer used the same problematic ordering but was much cheaper.
Adding the redesign preset to it reproduced the stall; removing the preset's
`:has` rules greatly reduced it. That CSS interaction explains the regression,
but the minimal accepted fix avoids uncacheable hidden glyph measurements.

## Handoff

The owner authorized integration and push with "push now" on 2026-11-03.
Original commit `c773bbb0` was rebased unchanged onto `c9b3c757` as `7dd7c408`
(`git range-diff` reports `=`). Main and origin/main were at the same revision
before integration. The primary checkout fast-forwarded to the fix, and changelog
commit `ac592af2` was added on main as required by the repository's merge workflow.
The primary checkout's 16 foreign dirty files have unchanged SHA-256 hashes.
The clean isolated worktree matched local main and was used for the pre-push hook;
it and its merged branch were removed after the successful push.
Push succeeded: local main, origin/main and the live remote ref all match
`ac592af2dcc505ab05832ec8b97f5760fbdc04af`. CI run
[41618674302](https://github.com/mxrsv/spacevibe-deck/actions/runs/41618674302)
passed; no PR or release was requested.

### Verification on 2026-11-03

- Red: focused `terminal-manager.test.ts` check failed with
  `expected [ 'none', 'none' ] to not include 'none'` before the source change.
- Green: `vitest run` on terminal-manager, pane-renderer, hidden-pane-render-fix,
  tab-manager.attention-focus, webgl-addon-dispose and tab-manager.board-seams:
  **6 files / 95 tests passed**. The existing jsdom canvas-not-implemented messages
  do not perform GPU rendering; native evidence is recorded separately below.
- `prettier --check` on all three changed files, scoped `oxlint --quiet`,
  `tsc --noEmit` and `git diff --check`: exit 0.
- `vitest run scripts/ src/styles/ --maxWorkers=2`: **32 files / 510 tests passed**.
- Electron dev main compilation: passed; Vite served the worktree's actual source.
  No runtime ordering patch was used in this verification.

Native instance: Electron 43.7.5, PID 66585, checkout `/private/tmp/deck-agent-switch-fix`,
base `4ddd0ca7` plus the committed fix, 1500x1000 CSS pixels, DPR 2. Isolated userData
was `/private/tmp/deck-switch-verify.HoIQWK/userdata`. Stub Claude/Droid processes ran
through real PTYs. All navigation and command input used Playwright Core real input;
store/buffer reads and timing instrumentation were diagnostic observations.

| Flow | Selections | Click-handler time | Two-rAF observation |
| --- | ---: | ---: | ---: |
| Two idle agent tabs | 20 | 61.6-78.4 ms | 64.8-82.6 ms |
| Both agents streaming | 20 | 47.1-74.3 ms | 50.5-77.8 ms |
| Split tab vs other tab, streaming Unicode | 12 | max 230.9 ms | max 244.9 ms |
| Focus within split (including entry from other tab) | 8 | max 67.0 ms | max 71.9 ms |
| Idle buffer retention across all three panes | 6 | max 237.6 ms | max 244.2 ms |

All **66/66** selections matched the requested active pane, selected row and keyboard
target. Visible pane counts matched the tab layout, and hidden tabs held **zero xterm
screen canvases**. All three buffers were byte-for-byte unchanged across the final idle
switch sequence. Streaming reached the normal 10,000-line scrollback cap in two panes;
initial lines there were correctly evicted before the retention comparison. Unicode
output and split geometry were inspected in the screenshot. Renderer errors: **0**.
The two-rAF figure is an observation of frame callbacks, not input-to-photon measurement.

Inline `review-change`: correctness and tests ran over all three changed files and both
production hide callers; security-code skipped because there is no boundary, settings,
dependency, path or serialization change. No findings. Review source was base
`4ddd0ca7b8634915f9e2e2d6a3c47fb791ff3b34`, working-tree digest
`43f26308a306df668363f3dff7ee0cdb1ae84d4a`; commit contains that reviewed diff.

Not run locally: full Vitest suite, shipping renderer/Electron release builds, real agent TUIs,
Windows checks. Native test processes and diagnostic artifacts were stopped/removed.

### Integration verification

- TypeScript and changelog formatting passed after rebase/integration.
- The first normal push was stopped by the pre-push hook: 548 tests passed, and
  the unchanged `scripts/electron-dev-build.test.ts` missing-dependency watcher
  test exceeded its 6-second rebuild wait. No remote ref changed.
- Running that suite alone passed all 6 tests. The second push uses the installed
  Vitest's supported `VITEST_MAX_WORKERS=2` environment option; all hook checks
  still run, with no tracked configuration change or hook bypass. It passed:
  **33 files / 549 tests**, lint and formatting green; push completed normally.
- CI run 41618674302 completed successfully: **590 test files / 8,816 tests passed**,
  1 file and 18 tests skipped; frontend build, Electron typecheck/bundle and backend
  job passed. Windows jobs were skipped by the workflow's push policy.

### Owner-requested double-check after push

The owner asked to double-check while CI was running. Read-only review confirmed both
production `hide()` callers and the resource lifecycle contract. Zoom reparents one pane
into an overlay; it does not set the underlying split to `display: none`, so retirement
still has measurable geometry. No additional code defect was established.

A clean `git archive ac592af2` snapshot, without the primary's foreign dock edits, was
compiled and launched with isolated userData. Electron PID 52672, 1500x1000 CSS pixels,
DPR 2, Inter loaded. The snapshot shared installed dependencies through a symlink;
Vite's scratch allowlist was adjusted for the font files before the measured run.
An earlier inspector bootstrap attempt also required a retry. Neither setup failure
was used as application evidence. The final run had **zero renderer errors**.

Actual Playwright clicks on the pushed source passed **32/32** additional selection,
keyboard focus and hidden-canvas checks:

| Flow | Selections | Handler time | Two-rAF observation |
| --- | ---: | ---: | ---: |
| Split tab vs another tab | 6 | 173.0-386.1 ms | 180.4-410.0 ms |
| Zoom preserved across tab changes | 6 | 176.2-389.2 ms | 187.6-411.9 ms |
| Rapid alternating tab selection | 12 | 179.4-408.7 ms | 194.7-438.0 ms |
| Focus Expand with three Unicode-output stubs | 8 | 176.5-502.3 ms | 187.8-526.2 ms |

Selecting the other split pane also correctly exited zoom. Hidden tabs held zero xterm
screen canvases throughout. The experimental old-order toggle in the diagnostic driver
remained false; it was not used in these checks. No source was edited during this review.
These heavier cases did not reproduce the multi-second stall, but show that the earlier
47-78 ms result is specific to the two-single-pane-tab workload, not a universal latency
guarantee. Real agent TUIs and Windows remain untested locally.

The clean snapshot, its isolated app, and diagnostic artifacts were removed. Main,
origin/main and the live remote ref were verified equal to ac592af2; all 16 foreign dirty
file hashes remained unchanged.

/goal Fix agent-tab switching latency with measurable outgoing renderer retirement; pass regression, targeted checks and isolated Electron idle/streaming/split focus checks; commit the scoped fix and report measured results and any remaining integration gate.

