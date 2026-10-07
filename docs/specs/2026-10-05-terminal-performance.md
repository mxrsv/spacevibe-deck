# Terminal performance without unrelated behavior changes

Date: 2026-10-05
Status: Deferred by user on 2026-10-05; implementation proposals remain unapproved.
Owner checkout: `/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck`
Host: Electron. Shared renderer changes must preserve the frozen Tauri fallback.

This is the canonical specification for the performance scope discussed on
2026-10-04 and 2026-10-05. It is local and uncommitted under the repository's
[documentation policy](../../AGENTS.md). Implementation tasks, execution evidence,
and handoff belong in a linked local plan when implementation is authorized.
No implementation plan or production change is authorized by this checkpoint.

On 2026-10-05, the user chose to save this checkpoint and carry out improvements
later. The findings, candidate fixes, behavior constraints, and xterm.js/Ghostty
research below remain the starting point for that future work. Before selecting
an implementation, revalidate the relevant code paths and establish a measured
baseline against the then-current checkout. No native benchmark has been run.

## 1. Goal and approved constraints

Make switching between agent panes responsive and keep Deck's own CPU, GPU, and
memory overhead low as concurrent agent count and output increase.

The user-approved constraint is performance optimization without unrelated
behavior changes. The user also requested research into whether xterm.js can
deliver an experience close to Ghostty. Neither a replacement engine nor a
specific implementation has been approved.

Keep the following invariants:

- Output content and ordering, terminal escape semantics, scrollback settings,
  alternate-screen behavior, selection, search, copy/paste, Vietnamese IME,
  Unicode/graphemes, keyboard shortcuts, mouse reporting, and hyperlinks.
- Immediate focus routing and input delivery to the intended pane; acknowledging
  one pane must not acknowledge another. Activity, attention, unread, and session
  identity remain truthful, including for hidden panes.
- Agent launch readiness, running processes, pane ownership and transfers,
  close/quit safeguards, and session journal/restore semantics.
- Current layout, Focus Expand behavior, animation duration/easing, reduced-motion
  handling, renderer fallback, and visual language.
- Current freshness and failure behavior for process/session information; no
  stale content introduced merely to avoid work.
- Existing analytics, security boundaries, platform behavior, and host availability
  contracts. No new Tauri implementation or change to Electron cutover scope.

## 2. Scope and exclusions

In scope for evaluation:

- Same-tab pane focus, cross-tab/space switching, and interaction during output.
- Output transport/parsing, renderer state projection, session-tail reads, and
  resource retention across visible, hidden, covered, and disposed panes.
- Workloads with 1, 4, 8, and 16 panes, including quiet agents, sustained output,
  bursts, and terminal UI redraws.
- Separating Deck main/renderer/GPU overhead from agent and child-process cost.
- Comparing terminal interaction against Ghostty on a supported common platform.

Excluded from the initial optimization scope:

- Reducing scrollback or dropping/coalescing away terminal bytes.
- Slowing polling, hiding state changes, or changing attention timing as a shortcut.
- Changing animation, Focus Expand, pane arrangement, or product navigation.
- Suspending an agent or ceasing terminal parsing merely because its pane is hidden.
- Retaining extra WebGL contexts, replacing xterm.js, introducing a worker/native
  engine, or upgrading dependencies without a separately justified decision.
- Changes to sibling repositories, release configuration, or live user data.

## 3. Current constraints informing the proposals

These are code observations at base revision `dd496c1` with unrelated uncommitted
work present, not an immutable clean-build benchmark or a measured bottleneck ranking.

- [The output listener](../../src/terminal/tab-manager.ts) visits tab managers for
  every chunk and then finds its owner. [The batcher](../../electron/pty/stream.ts)
  drains its local queue on delivery; [pane writes](../../src/terminal/pane.ts)
  do not acknowledge xterm parsing completion to the host.
- The same tab manager projects every tab/pane in `syncViews`. Its work includes
  lifecycle bookkeeping, not just rendering. [Session journal](../../src/terminal/session-journal.ts)
  and [session tail synchronization](../../src/terminal/session-tail-store.ts)
  depend on view publication. Skipping publication can have nonvisual consequences.
- [Session-tail resolution](../../electron/resume/session-tail.ts) is called by a
  [main-process IPC handler](../../electron/ipc/register-services.ts), with
  [synchronous file reads](../../electron/resume/head.ts). Tail synchronization
  already has a debounce, fingerprint, and one request in flight.
- [Terminal show/hide](../../src/terminal/terminal-manager.ts) resumes/disposes
  WebGL renderers without disposing terminal state. Hidden terminals still parse
  output. Cross-tab preparation precedes the [space slide](../../src/ui/spaces/space-slide.ts).
- [Pane configuration](../../src/terminal/pane.ts) already uses WebGL with DOM
  fallback, grapheme support, and zero smooth-scroll duration. [Settings](../../src/settings/settings-schema.ts)
  currently default to 10,000 scrollback rows and disabled Focus Expand.

## 4. Candidate decisions, not implementation approval

| Candidate | Intended outcome | Behavioral boundary | Recommendation |
| --- | --- | --- | --- |
| A. Direct output routing | Avoid redundant per-chunk manager visits | Resolve the current owner using the existing mechanism; preserve activity/notification order and transfer handling | First low-scope candidate to measure |
| B. Reduce redundant state work | Reduce allocations and repeated derivation on focus/status updates | Preserve lifecycle work, journal triggers, freshness, time-dependent labels, and immediate focus; do not debounce user interaction | Evaluate after A, in isolated changes |
| C. Nonblocking transcript I/O | Keep main responsive while reading session metadata | Preserve pinned/exact identities, ranking, positional results, read limits, errors, and late-result invalidation; initially no cross-request cache | Evaluate after B; parsing may remain a separate measured cost |
| D. End-to-end output flow control | Bound output awaiting renderer processing under overload | Preserve bytes/order and input; account for exit, ownership transfer, renderer loss, and late/duplicate acknowledgements | Separate protocol decision and cross-boundary plan |

Candidate D has an explicit tradeoff: backpressure can slow a producer under
overload. That timing change cannot be described as behavior-neutral. Thresholds,
acknowledgement accounting, lifecycle recovery, and acceptance of the throughput
tradeoff must be settled before implementation. No fixed thresholds are approved.

Retaining recently used WebGL contexts, skipping covered-pane drawing, changing
snapshot extraction, and caching transcript results remain research candidates.
They are not bundled into A-D or assumed safe because they improve one metric.

## 5. Acceptance criteria

- **AC1 — Behavioral equivalence:** for matched input/output and user actions,
  optimized Deck preserves the invariants in section 1. Include close, transfer,
  exit with pending output, restore, and late asynchronous results where affected.
- **AC2 — Measurable benefit:** an adopted change improves its target metric beyond
  observed measurement noise on a controlled workload. Report regressions in other
  metrics; no benefit is claimed from a passing build or isolated parser benchmark.
- **AC3 — Interaction:** report distributions for input-to-visible-response and
  pane-switch-to-first-correct-frame, distinguishing animation completion from
  input readiness and synchronous preparation. Include sustained output.
- **AC4 — Resource accounting:** report Deck main, renderer, GPU, and agent/child
  process costs separately, with the memory metric identified. Check idle,
  populated scrollback, hidden/covered panes, and repeated open/close cycles.
- **AC5 — Integrity under pressure:** no lost/reordered terminal output, incorrect
  focus/attention, permanently stalled stream, or unbounded accumulation hidden
  behind an earlier queue's limit. Apply this criterion to D if approved.
- **AC6 — Host and visual limits:** Electron-specific changes retain availability
  gating; shared changes retain Tauri behavior. Rendered changes require the
  repository's visual acceptance. Report platform checks actually performed.
- **AC7 — Honest Ghostty comparison:** a claim of near parity names workloads,
  versions, hardware, display refresh, settings, and a previously agreed tolerance.
  A result in one workload is not universal speed, memory, or feature parity.

Performance tolerances and a target machine are still open. No percentage
improvement, maximum pane count, fixed RAM budget, or Ghostty parity has been promised.

## 6. Research questions

1. How much interaction latency comes from Deck bookkeeping versus xterm parsing,
   glyph rendering, and browser scheduling under identical output?
2. Does GPU-context recreation dominate cross-tab preparation on target hardware,
   and what memory cost would a bounded retention policy introduce?
3. Is synchronized output already effective for the exact agent/CLI versions used,
   and does any flicker originate in application redraw sequences?
4. How close can the current xterm/WebGL architecture get to Ghostty on interaction,
   throughput, and idle/load resource use, evaluated separately?
5. Would an engine change solve a demonstrated remaining limitation while preserving
   Windows, IME, terminal compatibility, accessibility, and Deck's pane lifecycle?

## 7. Decisions still open

- Approving A-D individually and resolving any affected PTY/layout/IPC forks.
- Defining "close to Ghostty" using named metrics and an agreed tolerance.
- Selecting the reference machine and exact Deck, Ghostty, and agent versions.
- Authorizing native profiling/visual checks; research authorization does not
  launch Electron, Ghostty, a dev server, browser automation, or real agents.
- Any renderer lifecycle, dependency, worker, or native-engine experiment.

## 8. Ghostty comparison: research inputs, 2026-10-05

### What can reasonably be targeted

Recommendation, not a measured conclusion: retain xterm.js for the first optimization
round and target comparable interaction quality on normal multi-agent workloads.
There is no evidence yet that Deck matches Ghostty in latency, throughput, or RAM.
Bulk parsing speed, input responsiveness, pane navigation, visual correctness, and
memory are separate outcomes; one cannot stand in for the others.

The installed checkout has xterm.js 6.0.0, addon-webgl 0.19.0, and Electron 43.7.5.
These identify inspected dependencies, not an independently verified shipping binary.
WebGL is already enabled in Deck: "enable GPU acceleration" is not a new fix.

### Architectural differences and their implications

| Dimension | Evidence | Consequence for this scope |
| --- | --- | --- |
| Parsing and scheduling | xterm 6.0.0's [WriteBuffer](https://github.com/xtermjs/xterm.js/blob/6.0.0/src/common/input/WriteBuffer.ts) schedules JS parsing in slices with a 12 ms time check; this is not a hard upper bound for every parse operation | Several terminals share the renderer JS thread with Deck UI. WebGL does not move parsing to the GPU. Do not change private scheduling constants as a shortcut |
| Native architecture | Ghostty's [pinned architecture description](https://github.com/ghostty-org/ghostty/blob/5dc28bb8eebaf57a6c793a406bfea8c632d4fa94/README.md#competitive-performance) describes per-terminal read/write/render threads, SIMD parsing, Metal on macOS and OpenGL on Linux | This is an architectural reason to investigate high-output differences, not proof of a particular speed ratio or lower RAM |
| Producer/consumer balance | xterm's [flow-control guide](https://xtermjs.org/docs/guides/flowcontrol/) uses processing acknowledgements and high/low watermarks | Tune responsiveness and throughput together if D is approved; smaller backlog can improve input recovery while reducing throughput |
| Screen redraw completeness | Ghostty's [synchronized-output guidance](https://ghostty.org/docs/help/synchronized-output) explains why partial application redraws can flicker even on a fast terminal | Attribute tearing using the exact CLI output and version; neither switching engines nor rendering faster guarantees a fix |
| Existing synchronization | xterm 6.0.0's [RenderService](https://github.com/xtermjs/xterm.js/blob/6.0.0/src/browser/services/RenderService.ts) buffers refreshes during synchronized output, with recovery handling | First establish whether the CLI emits DEC mode 2026. Do not synthesize frame boundaries by delaying arbitrary byte chunks |
| Scroll feel | [xterm's option](https://xtermjs.org/docs/api/terminal/interfaces/iterminaloptions/#optional-smoothscrollduration) controls animated scrolling; Deck deliberately sets zero | Changing this is a behavior/visual experiment, not an automatic performance fix; preserve the current setting |

Ghostty's [own overview](https://ghostty.org/docs/about#fast) treats performance as
multiple dimensions. Comparisons to the classic X11 `xterm` are not comparisons to
the JavaScript library `xterm.js` used by Deck.

### Relevant external experiment, not Deck benchmark evidence

[ghostty-xterm-bench at 046045c](https://github.com/mxschmitt/ghostty-xterm-bench/blob/046045cc5743a155c2975bb7a690384eaa42ef32/README.md#measured-reproducible-from-head)
reports Apple Silicon/macOS medians:

| Reported scenario | xterm.js | Embedded Ghostty |
| --- | --- | --- |
| 50 MiB PTY output completion | 4,720 ms | 1,133 ms |
| Interrupt response during flood | 19.2 ms | 9.9 ms |

These are author-reported, not reproduced here. The experiment's
[lockfile](https://github.com/mxschmitt/ghostty-xterm-bench/blob/046045cc5743a155c2975bb7a690384eaa42ef32/package-lock.json)
uses xterm 6.1.0-beta.288 and Electron 42.5.0, unlike this checkout.
Its historical large interrupt ratio was corrected after changing flow-control
watermarks. The [DOM harness](https://github.com/mxschmitt/ghostty-xterm-bench/blob/046045cc5743a155c2975bb7a690384eaa42ef32/bench/pty-race-dom.html)
detects a buffer marker and waits for animation frames, with a timeout fallback;
this is not input-to-photon measurement. Neither these results nor synthetic
throughput establish Deck's multi-agent experience or memory parity.

Inference: an interaction gap can be much smaller than a throughput gap; the
transport configuration materially affects the result. This justifies measuring
the current engine before replacing it, not copying benchmark thresholds blindly.

### Embedding Ghostty is a separate architectural option

The current [Ghostty README](https://github.com/ghostty-org/ghostty/blob/5dc28bb8eebaf57a6c793a406bfea8c632d4fa94/README.md#cross-platform-libghostty-for-embeddable-terminals)
describes usable C/Zig `libghostty-vt` on macOS, Linux, Windows and WebAssembly,
with API signatures still changing and no tagged library release at that revision.
This is newer status than the 2025 roadmap; do not describe the C API as nonexistent.

[Ghostling's pinned README](https://github.com/ghostty-org/ghostling/blob/63842bf8e5e481160f81d348da9ff6fd27986798/README.md)
distinguishes terminal/render state from drawing: `libghostty-vt` does not provide
the complete renderer or windowing integration. A WASM parser therefore does not
automatically deliver Ghostty's native Metal pipeline or a drop-in xterm replacement.

The external Electron experiment demonstrates a patched native Ghostty embedding
on macOS; its current path lacks Windows presentation and some Deck-required features.
Electron's [sharedTexture API](https://www.electronjs.org/docs/latest/api/shared-texture)
can import native textures as VideoFrames, but its relevant APIs are experimental.
These establish a research route, not a production recommendation for Deck.

Any future engine proposal must explicitly account for input/IME, accessibility,
search, clipboard and links, terminal serialization, PTY ownership, multi-window
transfer, native builds, updates, and Windows parity. Merely swapping a parser
does not satisfy the invariants in section 1.

### Comparison contract to settle before parity claims

Three subjects isolate the question: production-style Deck, minimal xterm/WebGL
with the same versions/settings/transport policy, and stock Ghostty on the same
supported OS. The minimal harness separates Deck overhead from engine cost; it is
a future authorized experiment, not a file created by this specification.

- Match hardware, display refresh/DPR, power mode, terminal grid, font, scrollback
  retention, output bytes, output rate, and visible/background pane counts. Record
  actual retained history, because equally named scrollback settings may use
  different units. Keep engine-specific capability differences visible.
- Separate controlled output replay from live agent runs, whose network/model/tool
  timing is not a terminal performance measurement. Include Unicode, colored text,
  alternate-screen redraws, resize, idle, and sustained-output interaction.
- Distinguish data enqueued, parsed, scheduled for paint, and visibly presented.
  Compare p50/p95/p99 and repeated/interleaved runs, not a single average or FPS.
- Compare equivalent terminal focus/tab interactions. Deck's sidebar, attention,
  and space animation have no exact Ghostty counterpart; assess those against
  Deck's baseline rather than treating different UI semantics as engine latency.
- Report CPU and retained memory separately from throughput. Report total app
  overhead as well as incremental cost per pane; do not label all child-process
  RAM as terminal cost or double-count shared memory without qualification.

One possible interaction target is a p95 gap within one display refresh interval
on agreed workloads (about 16.7 ms at 60 Hz or 8.3 ms at 120 Hz). This is a proposed
decision aid, not an approved threshold, a universal perception guarantee, or a
claim already achieved. Throughput and resource tolerances remain separate decisions.
