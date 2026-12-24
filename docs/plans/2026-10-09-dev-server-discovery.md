# Dev server discovery — core delivery

Record: Active task plan — core implementation proposed, not authorized
Date started: 2026-10-09
Current source baseline: `ec35f4e4` on `main`
Spec-only update committed on `main`: `a55aae8f`; no production source changed by this task.
Owner checkout: `/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck`

## Requirements and delivery split

Canonical scope and ACs: [Workspace dev server discovery](../specs/2026-10-09-dev-server-discovery.md).
The owner confirmed external servers, including already-running servers that print no URL.
The latest request separates core planning from UI mocks being built by other sessions.
This updates the existing execution record; it does not create a second competing plan.

Core delivers native observation, project/worktree attribution, lifecycle/protocol state,
shared observation, IPC and a nonvisual renderer client/store. It does not mount a surface,
modify browser behavior or require a panel/popover decision. UI integration and owner eye-review
remain later gates; core success cannot complete AC5 or the user-flow portion of AC8.

Scope exclusions remain those in the spec. In particular, no server start/stop/kill, persisted
server history, terminal-output observer, PTY association, new dependency or Tauri backend.
Servers launched inside Deck are discovered by the same cwd/listener evidence as external ones.

## Decisions and authorization

- Planning is authorized; implementation, live fixture execution and app launches are not yet.
- Platform decided 2026-10-09 (owner): macOS-first core, Windows reports an explicit
  unavailable capability until external ownership is proven on a real device. C1's Windows
  spike is no longer a blocker; it stays future work. Delivery is not claimed as cross-platform.
- Recommend observing the canonical union of open workspace roots and retained recents,
  supplied explicitly by the caller. Current recents contain at most eight entries; this is
  not all projects ever opened. Core has no dependency on that UI selection policy.
- Core uses feature-owned process metadata, not changes to the classifier/PTY/coordinator.
  Approve this concrete collection/probe/IPC approach before coding. A change that touches
  R4 seams, a new native dependency or a different platform scope returns for approval.
- UI placement, mock styling and browser/terminal actions do not block C1–C6. They block I1.
- Approval of the core plan includes its named tests/native checks; do not ask again for each
  routine check. No merge, release or external tracker action follows from plan approval.

## Ownership and concurrency

| Owner                             | Write set                                                                                                           | Boundary                                                   |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| This planning session             | This ignored plan and its canonical spec                                                                            | Preserve mock files and other records                      |
| Future core implementation writer | `electron/dev-servers/**`, new IPC handler, channels/main wiring, `src/host/dev-server-host*`, `src/dev-servers/**` | No gallery, UI, browser, menu, PTY or coordinator edits    |
| Existing mock sessions            | Their assigned `src/gallery/**` specimens and registry coordination                                                 | Mock data only; no imports from gallery into shipping code |
| Later integration owner           | `src/ui/app.tsx`, selected UI surface, settings/actions/browser as approved                                         | Starts only after core contract and eye-approved mock      |

Primary currently has concurrent gallery changes: `src/gallery/section-registry.ts`,
`dev-servers-mock-*`, `dev-servers-prototype-*`, plus the unrelated terminal-performance spec.
Do not edit, stage, reformat or revert these. Documentation ownership remains this session.
Future core coding must use an isolated worktree while those writers are active. At this
survey, all three permitted side-worktree slots are occupied (`high-dependency-fixes`,
`release-train`, `review-fixes-2026-09-29`); recheck before starting. Do not delete another
session's worktree to make space; coordinate a free slot or wait for the primary writer.
The spec is versioned; this plan stays only in the primary checkout, read by absolute path.

## Existing seams to reuse

- [macOS platform](../../electron/platform/macos.ts): batched `lsof` cwd pattern, but
  `processCwds` suppresses errors. Reuse native invocation patterns, not that failure contract.
  `PsRow` lacks parent/start identity; leave it unchanged.
- [Windows platform](../../electron/platform/windows.ts): parent/start metadata exists but
  `processCwds` is empty. CIM command-line text alone does not prove an external cwd.
- [Workspace resolution](../../electron/fs/workspace-for-path.ts): existing first-match sync
  guard is not a drop-in deepest-canonical-root matcher. Use async realpaths in this feature.
- [Service registration](../../electron/ipc/register-services.ts): main-owned asynchronous
  services and `will-quit` disposal precedent. Add a focused registration module rather than
  expanding this file with the entire implementation.
- [Channel table](../../electron/ipc/channels.ts), [main](../../electron/main.ts) and
  [host facade pattern](../../src/host/worktree-host.ts): allowlisted flat IPC and unavailable
  host behavior. Never import Electron/Node runtime code into the renderer client/store.
  `INVOKABLE_CHANNELS` derives from `Object.values(CHANNELS)`; no separate preload edit is
  required. Register the new focused handler directly in main beside the existing services.
- [IPC contract test](../../scripts/electron-ipc-contract.test.ts) scans handler and facade
  source. Use literal channels/flat object payloads it can inspect, plus runtime validation tests.

## Core contract proposed for approval

### Observation model

Keep process identity opaque to UI. A snapshot contains `generation`, `sequence`, `observedAt`,
`capability`, listener-scan `completeness`, diagnostics and a readonly row list. Metadata and
protocol errors are separate from listener-scan completeness. Diagnostics are bounded and
exclude raw command lines; no new telemetry payloads.

Each row carries an opaque `id` and `instanceToken`, canonical `workspacePath`, display root,
endpoint (address/family/port), last observation time, liveness (`running`, `stopped`, `unknown`),
protocol (`http`, `https`, `unknown`), `url: string | null` and bounded identification error.
No invented `paneId`, framework name or terminal origin. Native identity remains main-owned.
Ambiguous ownership never appears as a confirmed project row; incomplete metadata is reflected
in diagnostics so an empty confirmed list cannot masquerade as a complete negative result.

A root-to-instance mapping is computed per sender's roots; the union exists only to share
collection/probes. A more specific root registered by another window cannot steal a row from
this window. Responses and action resolution are filtered to the requesting sender's current
interests. Root/generation changes invalidate late replies without resetting unrelated windows.

### Flat IPC

| Command                 | Payload                 | Result/purpose                                                                                                                        |
| ----------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `dev_servers_set_roots` | `{ roots }`             | Validate/canonicalize bounded absolute roots; replace this sender's interest; return capability and generation                        |
| `dev_servers_snapshot`  | `{}`                    | Cached snapshot for this sender; does not start a second OS scan or create an implicit subscription                                   |
| `dev_servers_release`   | `{}`                    | Idempotently release this sender's interest                                                                                           |
| `dev_servers_resolve`   | `{ id, instanceToken }` | Immediately revalidate the sender-visible instance; return current verified URL or explicit unavailable/stale/unknown-protocol result |

Proposed limits: 64 roots/sender, 4096 characters/root, reject invalid types/NUL/relative paths;
missing or unreadable directories produce explicit per-root diagnostics, not a silent full
replacement with an empty success. Capability distinguishes unavailable host/platform from
available-but-empty discovery. Process/tool failures are typed snapshot diagnostics; invalid
IPC rejects clearly. Validate host responses before updating renderer signals.

The renderer store exposes start/update-roots/refresh/stop and snapshot state, reference-counts
local consumers, serializes root changes and discards stale generations. It polls cached IPC
snapshots only while observed; main owns native timing. No production `App` subscription is
mounted in the core slice. A scratch Electron test activates this contract directly.

Resolution prevents knowingly acting on a detected takeover; it cannot make browser navigation
atomic with process ownership. UI integration calls resolve immediately before handing a URL
to the browser. This core operation does not itself navigate, copy or write to a terminal.

## Implementation design

### Native collection and attribution

Use asynchronous `execFile` with fixed executable/arguments, timeout and output caps; no shell
interpolation, sudo or startup rc modifications. macOS enumerates TCP LISTEN via machine-readable
`lsof`, then reads candidate cwd and process creation evidence in bounded batches. C1 must
prove empty-success versus failure/truncation and usable instance identity on the target OS.

Canonicalize roots/cwd asynchronously, compare path components and prefer the deepest root
within the sender's interest set. Never join by port alone, executable path, focus or command
substring. Treat each process/endpoint identity distinctly; conservatively deduplicate IPv4/v6
and preserve shared-port ambiguity. Revalidate metadata and discard cached ownership/protocol
when process identity is missing, changes or cannot establish continuity.

### State and scheduling

One service per Electron process; one native collection in flight, shared across windows.
Publish listener observations promptly; protocol enrichment must not block liveness updates.
A running process remains running when cwd/HTTP/TLS inspection fails.

Two consecutive complete scans missing a known instance confirm stopped. Partial/failed
scans do not count as absence; stale observations become unknown. Store scan completeness,
metadata completeness and per-probe outcome independently. Never invent stopped entries for
servers not observed during this session.

Initial named constants, measured before acceptance: 3-second active and 15-second background
native scans; stale after twice the applicable interval; stopped retention 60 seconds/max100;
4 concurrent probes, 1-second probe deadline, 16KiB headers. Report native output cap breaches
as partial/failed; never claim a complete list after truncation. Cache successful protocol by
instance, back off failed probes and deduplicate in-flight resolution/probing.

First nonempty interest starts observation; last release stops and cancels work. Use main's
window focus/visibility to select cadence, not caller-supplied trust. Add feature cleanup on
renderer crash/reload/window close; re-registration creates a fresh generation. Resume/focus
refreshes promptly. Dispose at `will-quit`, not at cancelable `before-quit`; no changes to quit
or close decisions. Every asynchronous result checks its service/sender generation before commit.

### Protocol identification

Only probe project-associated, locally reachable numeric loopback endpoints. Map wildcard bind
addresses to matching loopback targets without displaying unspecified addresses as URLs.
Try bounded HTTP `HEAD /`, headers only, no redirects/cookies/credentials. Any valid HTTP status
(including 404/405/500) proves protocol, not health. If unidentified, try TLS with ordinary
certificate validation, then HTTPS; a certificate error is a hint/error, not verified HTTP.
No global TLS bypass, arbitrary DNS, off-loopback requests or automatic downgrade of known HTTPS.
Always abort/close sockets and bodies on deadline, shutdown or stale identity.

Unknown protocol means nullable URL, not stopped. Custom-host/SNI/path-only servers may remain
unidentified without a future URL hint; disclose this limit. No terminal log scanner is needed
for generic pre-existing external HTTP servers in the first delivery.

## Core execution checklist

- [ ] **C1 — Prove native feasibility and freeze the contract**
  - Files: scratch fixtures only; record outcomes in this plan/spec as appropriate.
  - Depends on: core/spike authorization and platform choice; no UI decision.
  - Run macOS listener/cwd/identity experiments with controlled dynamic-port Node servers
    started outside Deck, including before app launch, two projects and separate worktrees.
    Establish missing process, denied/partial read, IPv6/wildcard and port/PID-reuse handling.
    Exercise restart and same-port takeover with real owned fixtures; simulate PID reuse with
    injected native identity records/clock, never by waiting for OS PID wraparound.
    Windows, if included: actual Windows `Get-NetTCPConnection -State Listen` plus identity
    collection; prove non-elevated external ownership for relative-script launch or return
    the unresolved result to the platform decision. No command-line guessing fallback.
  - Verify: record exact fixture commands, OS/version, expected versus observed PID/root,
    native durations and absence/error semantics. No Windows access means unrun, not passed.
  - Freeze IPC names/payloads/outcomes above for mock integration; AC1/AC2/AC7.

- [ ] **C2 — Native reader and deterministic state model**
  - Files NEW: `electron/dev-servers/native.ts`, `native.test.ts`, `discovery.ts`, `discovery.test.ts`.
  - Depends on: C1 evidence for enabled platforms; keep other platforms explicitly unavailable.
  - Order: native collector/parser and tests first, then instance/ownership/reconciliation tests.
  - Verify: `npm test -- electron/dev-servers/native.test.ts electron/dev-servers/discovery.test.ts`.
    Cover deepest-root/path-boundary/symlink cases, two sender root sets, shared endpoints,
    restarts, takeover, identity ambiguity, incomplete scans, stale time and retention. AC1–3/AC6–7.

- [ ] **C3 — Bounded protocol and resolve operation**
  - Files NEW: `electron/dev-servers/protocol.ts`, `protocol.test.ts`; extend discovery/tests.
  - Depends on: C2. Do not block listener publication on probe completion.
  - Verify: `npm test -- electron/dev-servers/protocol.test.ts electron/dev-servers/discovery.test.ts`.
    Local fixtures: HTTP errors/redirects/non-HTTP, trusted HTTPS/bad certificate, IPv4/v6,
    slow/huge headers, cancellation, max concurrency, stale result, shared-port ambiguity,
    resolve after interest removal/takeover. Fixture CA trust only. AC3–4/AC6.

- [ ] **C4 — Main lifecycle and flat IPC**
  - Files NEW: `electron/ipc/register-dev-servers.ts`, `register-dev-servers.test.ts`;
    existing `electron/ipc/channels.ts`, `electron/main.ts`.
  - Depends on: C2–C3. First implement handler validation/filtering/tests; then main wiring.
  - Verify: `npm test -- electron/ipc/register-dev-servers.test.ts scripts/electron-ipc-contract.test.ts`.
    Invalid roots, missing dirs, zero interest, cross-window filtering, root replacement races,
    one shared collector, renderer crash/reload/close, last release, resumed observation and
    final quit disposal. Cancellation of quit must not kill observation. AC2–4/AC6–7.

- [ ] **C5 — Nonvisual host facade and signals store**
  - Files NEW: `src/host/dev-server-host.ts`, `dev-server-host.test.ts`,
    `src/dev-servers/dev-server-store.ts`, `dev-server-store.test.ts`.
  - Depends on: C4. Facade first, then validated state/subscriber lifecycle; no `App` mount.
  - Verify: `npm test -- src/host/dev-server-host.test.ts src/dev-servers/dev-server-store.test.ts scripts/electron-ipc-contract.test.ts`.
    Response validation, out-of-order roots/generations, stale clock, multiple consumers,
    final release, errors preserved, available-empty versus unsupported host/OS. AC3/AC6–7.

- [ ] **C6 — Core review and native Electron verification**
  - Files: existing core tests; scratch wrapper/fixtures/evidence; this plan for outcomes.
  - Depends on: C2–C5. Perform TypeScript, correctness and security reviews; fix in-scope issues.
  - Verify: `npm run electron:build`, `npm run build`, and
    `npm test -- electron/dev-servers electron/ipc/register-dev-servers.test.ts src/host/dev-server-host.test.ts src/dev-servers scripts/electron-ipc-contract.test.ts`.
    Use isolated worktree checks; gallery errors in another checkout are not core failures.
  - With installed `playwright-core`, launch actual Electron through a scratch wrapper setting
    `app.setPath("userData", scratchDirectory)` before requiring `dist-electron/electron/main.cjs`.
    From the trusted app renderer invoke the preload's real IPC: register roots, read snapshots,
    resolve/release; no production UI edit needed. Start external fixture before Electron and
    after; test two windows, project/worktree roots, stop/restart/port takeover, no-output server,
    unknown protocol, root removal and recovery. Observe within two complete active scans.
    Measure native/probe load and terminal responsiveness; retain exact environment/results.
    Stop only fixture-owned processes; never run against owner userData.
  - Completion: core/IPC acceptance for AC1–4/AC6–7 and native portion of AC8, explicitly not
    UI flow/eye acceptance. If Windows is enabled, obtain actual Windows evidence separately.

## Later integration gate — owned separately

- [ ] **I1 — Wire the eye-approved UI to the verified core**
  - Depends on: C6, selected mock, UX review and owner eye-review. Not part of current core scope.
  - App owner supplies open roots + approved history policy, mounts store observers, filters
    presentation and calls resolve before URL actions. Do not widen monitored membership silently.
  - Surface decided by the owner on 2026-10-09: a popover from a strip chip, not a dock tab. So
    no dock action, settings union, dock fallback or generated-menu change. The chip mounts
    beside the needs-you chip (`attention=` slot in `app.tsx`, rendered by the tab strip), the
    popover follows DL-13 (dialog, Esc/outside press, focus return, portal to `<body>`) and
    raises the stage overlay flag so the browser's native view is hidden while it is open.
    The looping live dot the owner asked for needs a DL-1.2 amendment first; if it is not
    approved, ship a still dot. Mock: `src/gallery/sections/dev-servers-mock-*` (variant B),
    `?section=dev-servers-mock&variant=b`; awaiting the owner's eye-review, delete variant A and
    the simulator harness once the popover is promoted.
  - Browser opening must explicitly navigate the selected URL (existing `openBrowser` preserves
    an old page and swallows transport failures), deactivate competing surfaces before activation,
    notify stage changes and surface `BrowserState.error`. Optional PTY links need separate R4
    approval/current ownership; core does not fabricate them.
  - Run affected UI/browser/action tests and real Electron user flows, capture screenshots and
    obtain visual approval. Only then assess AC5 and full AC8; never call core-only work shipped UI.

## Verification evidence and handoff

The previous overall draft passed independent plan review iteration 2 after fixing PTY method,
dock action/capability wiring, browser error/order and step sizing. A separate review of this
core revision returned `EXECUTABLE: Yes, as a gated core implementation plan. Blockers: None.`
The reviewer assessed root-collected live source excerpts and the complete substantive plan;
it did not run local commands. This verifies the plan, not feature behavior.

Current survey: HEAD `ec35f4e4`; production core has not been implemented. Existing main service
registration/teardown, channel allowlist, facade convention and TS configs were read. Three
side worktrees and concurrent gallery edits were observed; no gallery files were changed here.
Earlier read-only lsof durations (26ms + 26ms) were a single sample with no project fixture,
not core acceptance. No app/fixture/test/build/E2E ran during this planning update.

Document checks: local Markdown links/anchors returned `Checked 13 local Markdown links;
0 errors`; the spec diff passed `git diff --check`. Formatting is checked with Prettier's
`--ignore-path /dev/null` so the ignored plan is included; result:
`All matched files use Prettier code style!`.

Next: record the platform answer and obtain approval of this concrete core approach.
Once authorized, establish an isolated writer slot, execute C1–C6
and record evidence here. UI mock sessions continue independently; I1 stays unstarted.

## Handoff — shipped on main, macOS-first (2026-10-09)

C1–C6 core and I1 popover are on local `main` (`3361c201`..`38c5e8c1`, not pushed). Branch `feat/dev-servers` merged by fast-forward and deleted; its worktree removed. Verified: unit/policy suites green for the touched areas (`src/ui/tab-strip.test.tsx` 20 and `tab-bar.test.tsx` 7 fail on pristine main too, from `13648bef`); real-Electron E2E walks (scratch userData, fixtures by PID) passed for chip/dot, popover, pre-launch and post-launch servers, stop/restart/takeover, scopes, Open in Deck (terminal/file/launch page/Mission Control), copy, two windows, symlinked workspaces. Not verified: Windows (unavailable by decision), sleep/resume on a real machine, lsof permission/timeout paths, long active-cadence measurements, Agent Board (retired). Open: owner eye-review of the running app; HTTP status token needs a status field in the core row; non-git folder spelled two ways can still miss; delete the gallery mock (`dev-servers-mock-*`) once reviewed; not pushed or released.
