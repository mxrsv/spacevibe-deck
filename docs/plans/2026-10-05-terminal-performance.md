# Terminal performance: baseline and Candidate A

Date: 2026-10-05
Spec: [2026-10-05-terminal-performance.md](../specs/2026-10-05-terminal-performance.md)
Host: Electron (renderer change would also reach the frozen Tauri host unchanged).
Status: active — Candidate A rejected; hidden-tab render fix (option 1) pushed as 65a0f6b8 on 2026-10-06, shipped in 2.5.0 (release run 37354741033, published 2026-10-06); upstream xtermjs/xterm.js#6208 filed; owner native review passed 2026-10-06.

## Scope approved in conversation (2026-10-05)

The user chose "measure a baseline, then Candidate A (direct output routing)".
That authorizes launching an isolated Electron build for profiling. It does not
approve B–D, a dependency change, or editing the shared primary checkout.

## Findings before measurement

- **Ownership trap (AC1/AC5).** `handleOutput` writes through the manager's
  `life.panes` map ([terminal-manager.ts](../../src/terminal/terminal-manager.ts)),
  while the owner lookup in the output listener uses tree leaves via `paneIds()`
  ([tab-manager.ts](../../src/terminal/tab-manager.ts)). A pane sits in
  `life.panes` but in no tree while an adoption is placing it, and between
  `spawnPane` and its tree insertion. Routing writes by tree owner would drop
  those bytes. Any Candidate A must route by `life.panes` membership and keep
  fan-out as the fallback when no manager holds the id.
- **Cost shape.** The fan-out is one `Map.get` per tab per chunk. The only
  allocation A could remove is `paneIds()` → `leafIds(tree)` per tab per chunk
  in the owner lookup. Expected benefit is small; AC2 decides.
- **Raised for Candidate B, not fixed here:** a `clearTimeout`/`setTimeout`
  pair per chunk for the activity resync, and `noteOutputEvents` scanning
  every chunk.

## Tasks

1. [x] Resolve the ownership question above (AC1, AC5).
2. [x] Baseline from a pristine detached `HEAD` build in scratch, isolated
   `userData`, CDP CPU profile of the renderer under a deterministic flood at
   1/4/8/16 panes; repeated runs (AC2, AC3 headline only).
   - Attribute self-time: output listener excluding `handleOutput`,
     `leafIds`/`paneIds`, `noteOutputEvents`, xterm parse/render, GC, idle.
   - Headline interaction number: keystroke-to-echo in one pane while others flood.
3. [x] Decision gate: if the listener's self-time excluding `handleOutput` is
   within run-to-run noise, A is not adopted and this plan ends with the
   baseline and attribution as its result.
4. [x] Closed without implementation: the gate rejected A (see evidence below).

## Measurement setup

- Scratch: `/private/tmp/deck-perf-2026-10-05/` (detached worktree, userData,
  producer script, profiles). Removed at the end; nothing in the repo.
- Producer: a deterministic Node script emitting fixed colored lines at a fixed
  rate; no real agent, never `lastAgent: "claude"`.

## Progress and evidence

### 2026-10-05 baseline (tasks 2 and 3 done; task 4 not started)

Setup actually used: `HEAD` `72b525e` in a detached scratch worktree, renderer
built with `vite build --minify false` (shipping uses terser), Electron main via
`electron:build`, launched through a wrapper with scratch `userData` and the
analytics endpoint blocked. Apple M4 Pro, 12 cores, 24 GB, macOS 27.2, 4K display
at 1920×1080 @ 60 Hz, window 1680×1013 CSS px at DPR 2. One tab, N panes in a
balanced grid, all visible, focus on pane 0. Each pane runs a plain-shell producer
(colored ASCII + Vietnamese lines, 60 writes/s). CPU profile of the renderer at
200 µs sampling over 8 s of sustained output; process CPU from `ps` cumulative
time over the same window. Runs interleaved by N, three per cell.

Per 8 s window, three runs each (ms of renderer main-thread time unless noted):

| Workload | Renderer busy | Listener total | `handleOutput` | Bookkeeping (listener − write) | Owner lookup (A's target) | xterm parse | Render |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 pane, 100 KB/s | 543–598 | 22–30 | 8–13 | 15–18 | ~0 | 37–69 | 260–267 |
| 4 panes, 100 KB/s | 849–890 | 54–59 | 19–24 | 33–36 | ~1 | 179–188 | 287–291 |
| 8 panes, 100 KB/s | 1138–1177 | 78–97 | 28–40 | 51–57 | 2–5 | 292–311 | 320–331 |
| 16 panes, 100 KB/s | 1657–1853 | 127–134 | 45–46 | 82–88 | ~11 | 572–626 | 338–366 |
| 16 panes, 400 KB/s | 2528–2700 | 224–276 | 62–75 | 162–212 | ~32 | 1137–1154 | 322–351 |

- Responsiveness proxy (renderer event-loop lag, MessageChannel ping every 20 ms):
  p99 ≤ 0.5 ms at 100 KB/s for every N, ≤ 1.7 ms at 16 × 400 KB/s. rAF interval
  p95 17.5–17.6 ms everywhere (60 Hz). This is input readiness, not input-to-photon.
- Process CPU, % of one core: renderer 15/21/26/36–42/49–54, main 6/8–14/10–11/13–20/24–28,
  GPU 9/22/35–36/50–55/50–53 for 1/4/8/16/16-stress.
- Working set at the end of the window: renderer 268–283 MB (1 pane) → 524–576 MB
  (16 panes) → 626–661 MB (16 stress); main 377 MB and GPU 154 MB at 16 panes.

### Hidden tabs: one pane per tab, only the active tab visible

Same build and setup; tabs created through Quick Launch's "Run … in a new space",
so `tabs.length` equals N and N−1 tab containers are `display: none`. Window grows
past 8 s when the renderer saturates, so figures are per profile window (8–15 s).

| Workload | Renderer busy | Listener total | xterm parse | Render | Lag p50 / p95 | rAF p95 | Renderer CPU |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2 tabs, 100 KB/s (×2) | 7.3–7.4 s | 12 ms | 81 ms | 7.0 s | 0.2 / 52 ms | 51 ms | ~103% |
| 4 tabs, 100 KB/s (×2) | 8.1 s | 7–11 ms | 135–140 ms | 7.8 s | 92 / 265–268 ms | 267 ms | ~111% |
| 16 tabs, 100 KB/s (×3) | 13.3–14.7 s | 27–46 ms | 430–469 ms | 12.6–14.1 s | 3.0–4.8 s / 4.6–6.4 s | 2.7–3.5 s | 238–250% |
| 2 tabs, 5 KB/s (×1) | 7.4 s | 11 ms | 19 ms | 7.1 s | 0.2 / 49 ms | 50 ms | ~103% |
| 4 tabs, 5 KB/s (×1) | 8.0 s | 7 ms | 18 ms | 7.9 s | 87 / 256 ms | 266 ms | ~108% |
| control: 4 visible panes, 5 KB/s (×1) | 0.7 s | 52 ms | 77 ms | 0.29 s | 0.0 / 0.1 ms | 17.5 ms | 19% |

**Confirmed (profile stacks, every hidden-tab run):** one hidden tab whose shell
scrolls saturates the renderer main thread, and the cost does not depend on output
rate (5 and 100 KB/s match). In `run-tabs16-r1`, 12.6 s of a 13.3 s window is
self time in xterm's `WidthCache._measure`, reached by:
scroll → `SelectionService.refresh()` → rAF `_refresh` → `onRedrawRequest` →
`RenderService.handleSelectionChanged` → `DomRenderer.handleSelectionChanged` →
`renderRows(0, rows − 1)` → `createRow` → `WidthCache.get` → `_measure`
(`offsetWidth` per glyph). Hidden panes run the DOM renderer because WebGL is
disposed on hide.

**Mechanism, verified 2026-10-06:**

- xterm 6.0.0 source (`src/browser/services/RenderService.ts`):
  `handleSelectionChanged` forwards to the renderer without checking `_isPaused`,
  while `refreshRows` and `_fullRefresh` respect the pause. Upstream `master`
  still has the same code. `DomRenderer.handleSelectionChanged` calls
  `renderRows(0, rows − 1)`; `WidthCache.get` caches only widths `> 0`.
- Running build, hidden pane: `.xterm-width-cache-measure-container
  .xterm-char-measure-element` holds 32 characters and reports `offsetWidth` 0,
  so the cache never fills (`run-tabs2-rhyp1`, and the idle control).
- Idle control: a hidden tab without output costs 92 ms busy and 1 ms render per
  8 s (`run-tabs2-ridle1`). The cost needs scrolling output.

**Prototype (scratch only, not in the repo):** in a private copy of
`@xterm/xterm/lib/xterm.mjs`, `handleSelectionChanged` stores the state and, when
paused, sets `_needsSelectionRefresh` and `_needsFullRefresh` and returns. Those
flags already exist: resume runs `refreshRows`, and `_renderRows` re-applies the
stored selection; `setRenderer` (WebGL resume on show) also forces it.

| Workload, 100 KB/s (×2 each) | Renderer busy | Render | Lag p95 | rAF p95 | Renderer CPU | Renderer WS |
| --- | --- | --- | --- | --- | --- | --- |
| 2 tabs: baseline → prototype | 7.3–7.4 s → 0.70–0.75 s | 7.0 s → 0.29 s | 52 → 0.1–0.7 ms | 51 → 17.6 ms | ~103% → 18–20% | 386–418 → 252–280 MB |
| 4 tabs: baseline → prototype | 8.1 s → 0.81–0.86 s | 7.8 s → 0.28 s | 265 → 0.1–0.2 ms | 267 → 17.6 ms | ~111% → 21–22% | 450–470 → 346–358 MB |
| 16 tabs: baseline → prototype | 13.3–14.7 s → 1.57–1.67 s | 12.6–14.1 s → 0.28–0.29 s | 4.6–6.4 s → 0.1–0.2 ms | 2.7–3.5 s → 17.5 ms | 238–250% → 35–38% | 879–909 → 436–580 MB |

xterm parse time rises with the prototype (16 tabs: 430–469 → 700–747 ms),
likely because a responsive renderer parses more of the produced output inside
the window; not separately measured.

Behavior check (`check.mjs`, two runs per build, scratch): select rows in pane A,
hide A behind a new space and show it again, then let A print 180 lines while
hidden and show it again; screenshots right after showing, after 3 s, and after
moving the mouse away. All five screenshots are pixel-identical across the two
baseline and two prototype runs (`compare -metric AE` = 0 for every pair).
An earlier run differed only by a transient scrollbar; a later run with a
launch race made the shell swallow a typed character, so the check waits for the
agent launch before typing.

Not verified: real agent TUIs, alternate-screen apps, a selection made inside a
pane while output is arriving, find-highlight decorations, and the DOM fallback
on a visible pane (unaffected by the gate because it is not paused).

This is outside A–D and the exclusions in the spec (it is not covered by
"hidden terminals still parse"). Any fix touches hide/show renderer lifecycle or
the xterm dependency, both forks under AGENTS.md; options and approval belong to
the user.

Fix options (2026-10-06; the user chose 1):

1. **Runtime shim in Deck (recommended).** A small module wraps
   `term._core._renderService.handleSelectionChanged` with the same pause gate,
   applied in `pane.ts` after `open()`. Precedent: `webkit-ime-fix.ts` already
   reaches `_core` with a shape guard. The private names survive in the shipped
   `lib/xterm.mjs` (`_renderService`, `_isPaused`, `_needsSelectionRefresh`). When
   paused, the wrapper must itself write `_selectionState` plus
   `_needsSelectionRefresh` and `_needsFullRefresh`, because it skips the
   original method that sets the state. If the shape changes on an upgrade, the
   guard leaves xterm untouched and the freeze returns silently, so a required
   test opens a real `@xterm/xterm` `Terminal` in jsdom (not a mocked `_core`) and
   fails unless the shim installed. Renderer change, so it reaches both hosts.
2. **Patch the dependency at install** (`patch-package` + `patches/`), same three
   lines in xterm. A new devDependency and an install-time step that release CI
   must run; fails loudly on upgrade.
3. **Upstream only.** Report or PR to xtermjs and wait for a release. Nothing
   changes in Deck until then; the latest stable is 6.0.0 and the beta line has
   the same code.

Upstreaming suits 1 and 2 as well; posting an issue or PR is outward-facing and
needs the user's go-ahead.

### 2026-10-06 implementation of option 1

Decision (user, 2026-10-06): option 1, on `main` in one pass, and report upstream.

- `src/terminal/hidden-pane-render-fix.ts` wraps the render service after
  `term.open()` in `pane.ts`; `hidden-pane-render-fix.test.ts` opens a real
  `@xterm/xterm` `Terminal` in jsdom (with a `matchMedia` stub) and fails if the
  shim cannot install.
- Checks run: the new test file (4/4), the pane test files that build panes
  (`pane`, `pane-renderer`, `pane-detach`, `pane-adopt`, `pane-lifecycle`, all
  green), prettier and oxlint on the touched files. Not run: the full `npm test`,
  `tsc`, `npm run build`, a native Electron or Tauri acceptance.
- Measured with the real shim on stock xterm 6.0.0 (scratch build of `HEAD` plus
  the two files, 100 KB/s, two runs each): 2 tabs 0.68–0.70 s busy, 4 tabs
  0.81–0.85 s, 16 tabs 1.42–1.53 s; lag p95 ≤ 0.2 ms; rAF p95 17.5–17.6 ms;
  renderer CPU 18 / 21–22 / 33–36%. Same as the prototype.
- Behavior check, four runs per build, compared pairwise run by run: selection,
  hide/show and hidden output screenshots are pixel-identical except (a) run 4,
  where the producer printed 177 lines instead of 178 in both builds alike, and
  (b) a scrollbar thumb visible right after revealing in one shim run (and once
  with the prototype), never in five baseline runs; it is gone once the pointer
  leaves the pane. Owner's native review (2026-10-06): the scrollbar shows only
  while hovering the pane and hides when the pointer leaves — xterm's normal
  hover behavior, not a regression. Terminals feel much smoother in `electron:dev`.
- `CHANGELOG.md` carries another session's uncommitted edits, so the entry for
  this fix was not written; add it at the next release note.
- Commit `eee721e` on local `main`; shipped to `origin/main` as `65a0f6b8` (same
  change composed onto origin, which differed in `pane.ts` imports; the six pane
  test files passed on that tree). Release prep `2093ee21` (README) and `7670a784`
  (`chore(release): 2.5.0`) pushed 2026-10-06. Upstream report:
  https://github.com/xtermjs/xterm.js/issues/6208 (filed 2026-10-06); the module
  comment says to remove the shim once a release carries a fix.

**Gate result: Candidate A is not adopted, on immateriality rather than noise.**
In one tab with 16 panes, the owner lookup costs ~11 ms per 8 s (9–12 ms across
runs, ~0.6% of renderer busy time, ~0.14% of one core) and ~32 ms under stress.
In the 16-tab layout A was written for, the whole output listener totals 27–46 ms
against 13–15 s of renderer work. A reduction of that size could clear its own
metric's run-to-run spread, but it cannot move responsiveness or CPU in any
measured workload.

Raised for Candidate B (attribution only, not approved):

- Per-chunk `setTimeout`/`clearTimeout` for the activity resync costs more than
  A's target. Observed in the unminified, unpackaged build: the Sentry browser
  SDK's timer wrapper (`_wrapTimeFunction`) plus `clearTimeout` total ~26 ms per
  8 s at 16 panes and ~70 ms under stress. Whether that wrapper is active in the
  shipped build is unconfirmed.
- `noteOutputEvents` 11–26 ms and `noteOutputVisibility` 10–16 ms per 8 s at 16 panes.
- With all panes visible, xterm parsing and WebGL rendering dominate, and the GPU
  process reaches ~50% of a core at 16 visible panes.

Not measured: pane-switch latency, covered panes, idle hidden tabs (no output),
real agent panes (the producer is not a recognized agent, so tracker transitions
are gated off), agent TUIs that redraw in place instead of scrolling, the shipping
terser build, input-to-photon, and any Ghostty comparison.

Scratch harness at `/private/tmp/deck-perf-2026-10-05/` (`run.mjs` with `grid`
and `tabs` layouts, `analyze.mjs`, `children.mjs`, producer, profiles). macOS
purges `/private/tmp`; it is not in the repo. Plan state: A closed; the hidden-tab
render cost is fixed by option 1 (see the 2026-10-06 implementation section).

## Active follow-up: process resource audit, 2026-10-14

The owner requested a comprehensive CPU/RAM review and immediate optimizations,
and explicitly approved a separate worktree. This follow-up uses the conversation
scope; the earlier Ghostty comparison and PTY protocol proposals are not approved.
The measured app is 2.10.0; source baseline is `b8ba849d` (package version 2.9.0).
Do not equate source benchmarks with the installed app's performance.

Checkout: `/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/performance-audit`
Branch: `perf/process-resource-audit`. The primary checkout has other UI work.

Approach: retain the current user-visible behavior and polling cadence. Bound
session-history cache retention to one fingerprint per path and at most the two
agents' maximum query capacity. Reuse immutable unchanged usage records, copying
only before ingestion or age-based compaction. Test stale fingerprints, bounded
retention, unchanged usage, append, compaction, and prior-snapshot integrity.

- [x] Inspect PTY transport/ownership, renderer lifecycle, process polling,
  transcript/history/usage scanners, browser retention, watchers and collectors.
- [x] Measure live process ancestry and separate host, agents, and their tools.
- [x] Reproduce history-cache growth and warm-usage allocation in scratch.
- [x] Implement and regression-test bounded history cache (one version per path,
  at most 4000 paths; null records remain cached).
- [x] Implement and regression-test unchanged-usage structural sharing. Compaction
  copies totals before folding entries; append ingestion still clones its input.
- [x] Resolve asynchronous transcript I/O scope: the owner explicitly deferred
  it and selected review plus the two cache fixes only, on 2026-10-14.
- [x] Run focused tests, lint/format, policy suites, inline change review under
  the small-diff rule, and matched before/after microbenchmarks.
- [ ] Policy gate: two unchanged updater CLI tests still exceed their fixed
  five-second child-process deadline. No push/merge/release performed. Full builds,
  native UI automation and a controlled ten-agent end-to-end benchmark were not run.

Evidence so far: descendant RSS snapshot approximately 672 MiB host/helpers,
2503 MiB agents, 1379 MiB shells/tools/MCP. RSS sums can double-count shared pages.
Native sample reports main footprint 1.2 GiB, peak 1.4 GiB. The machine was heavily
loaded, so wall-clock benchmarks are not clean-machine latency estimates.
Synthetic history probe retained 2000 entries for 2000 revisions of one path.
Warm usage scan (10 files x 2000 entries): median CPU 39.5 ms and heap delta
22.4 MiB. Real-corpus synchronous tail calls for ten sessions took 1.6–3.3 s wall,
204–249 ms CPU. These calls run synchronously inside the main IPC handler.
Scratch: `/private/tmp/deck-performance-HxB5iQ` (temporary, not a durable report).

### Verification and review outcome

- Regression tests before the fix: 3 failed / 15 passed, specifically historical
  fingerprint retention, total cache capacity, and warm-record reuse.
- Final focused command: `node_modules/.bin/vitest run electron/sessions/list.test.ts
  electron/usage --maxWorkers=1 --testTimeout=30000` -> 8 files / 56 tests passed.
- `node_modules/.bin/tsc --noEmit -p tsconfig.electron.json` -> exit 0.
- Scoped oxlint -> exit 0 (four warnings: three existing and the intentionally
  sequential cache-capacity test); Prettier -> all matched files use its style;
  `git diff --check` -> exit 0.
- Policy command: `node_modules/.bin/vitest run scripts src/styles --maxWorkers=1`
  -> 269 passed / 4 failed. Retrying only the three failing suites -> 57 passed /
  2 failed; design-language and release-notes suites pass. Remaining failures are
  `scripts/updater-smoke.test.ts` CLI subprocess deadlines, outside the diff.
  A direct `--help` probe reproduces `ETIMEDOUT`, SIGTERM, status null at 5197 ms
  with the 5000 ms deadline. The same command with a 30000 ms allowance returns
  expected help and status 0 after 12703 ms. No timeout or updater code was changed.
  The second CLI case (`async-exit-hook` preload, no install arguments) still
  returns `ETIMEDOUT` with a 30000 ms allowance (32905 ms elapsed, status 1,
  no expected refusal text, no build). Its underlying delay is unresolved;
  do not claim both CLI cases pass with a larger timeout or attribute the whole
  failure solely to machine load.
- Inline correctness, tests and security review covered all four modified files,
  direct callers (`listSessions` IPC, usage service), cache serialization and
  aggregation. No additional defects found in the final diff. Gitleaks scanned
  all four paths with no findings. Semgrep returned zero findings but partial
  parsing warnings on existing NUL separators in `scan.ts`; manual review covers
  that limitation. No independent subagent review was run.
- Source: working tree at `b8ba849dade3d5cdd0090633d39d7d73f47cf979`, dirty=true;
  porcelain digest `4cccf6f245408776e110318443fb2521557fbda5`.
- Installed ASAR independently confirms 2.10.0 still contains the old history
  cache, `compacted(cloneRecord(previous), ...)` warm path, and synchronous tail
  resolver. This establishes presence, not their share of live memory.

Two before/after rounds, each with nine warm usage scans (10 synthetic files x
2000 entries), measured CPU medians 39.47/35.96 ms before vs 3.12/3.19 ms after;
temporary heap deltas 22.37/21.28 MiB before vs 0.090/0.090 MiB after. The 2000-file-
revision probe retains 2000 records before and 1 after. These are module-level
benchmarks, not claims of a percentage reduction in total Deck/agent RAM. Wall
times varied markedly with system contention and are not used for improvement
claims. The live usage cache file itself is only 3,105,769 bytes.

### Remaining performance findings (not part of the two-cache delivery)

1. High priority: synchronous candidate listing, head parsing and tail reads in
   `electron/resume/session-tail.ts`, called directly by main IPC. Ten-request
   real-corpus probes measured 1.6–3.3 s wall / 204–249 ms CPU. Async I/O is deferred
   by the owner; exact pairing, ranking, freshness and errors must be preserved.
2. Lower priority, code-path confirmed: the long-lived reader in
   `electron/pty/info.ts` retains `cwdByPane` and Codex `identities` for removed
   pane ids. Empty requests return before cleanup; closed panes are absent from
   later batches. Do not prune using one window's partial snapshot. A follow-up
   needs authoritative pane teardown and the PTY/process-classification fork.
   Its contribution to observed RAM has not been measured.
3. Overload risk, not reproduced in a live Deck workload: OutputBatcher's local
   queue drains on IPC send without xterm parser acknowledgement. `pane.write`
   calls `term.write(data)` without a completion callback. xterm's inspected
   WriteBuffer throws beyond 50,000,000 pending units; this is not an end-to-end
   memory bound. A flow-control protocol is a separate previously unapproved
   fork and needs an overload/transfer/exit test matrix.

Renderer inspection confirms the hidden-pane selection shim remains installed,
WebGL is retired on hide/dispose, and terminal state/scrollback is intentionally
kept for hidden panes. Process/cwd polls are asynchronous and batched, browser
panels retain their page when hidden by design, usage scans are single-flight,
and filesystem watches have teardown/coalescing. These are code observations,
not native leak/visual acceptance. Agent CLI/tool memory was measured separately;
no process was killed or agent/MCP configuration changed.

Handoff: the two cache fixes are implemented and focused verification passes,
with the policy limitation above. Four modified tracked files in the isolated
checkout remain uncommitted; the primary checkout's UI work is untouched. No
commits, merge, push, release, or intervention in live agents performed. Scratch
benchmark/profiling artifacts are removed after recording these results.
