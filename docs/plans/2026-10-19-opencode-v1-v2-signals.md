# OpenCode V1/V2 Signals compatibility

Record: Blocked 2026-11-03 — cold shared-store V2 startup fails upstream; runtime acceptance needs an owner decision
Base revision: `9d460744fa39c713f3930a8eb5adcd5ced2558e1`
Date: 2026-10-19
Checkout: primary `spacevibe-deck`, branch `main`; clean when surveyed.

## Requirements reference and delivery scope

This is a follow-up to the completed [OpenCode plugin slice](2026-10-12-opencode-signals-plugin.md), not a reopening of its implementation record.
Existing requirements: [agent status spec](../specs/2026-10-11-agent-status-hooks-by-default.md), OC1, NEST1, SUB1 and DOC1.
The owner agreed in conversation to support Signals on OpenCode V1 >= 1.18.29 and V2, including concurrent launches, and requested this plan and verification strategy. V2 local Signals launches should use a private server (`--standalone`).

Execution was authorized on 2026-10-19 through the delegated GPT-6 Astra writer, including the isolated runtime checks in this plan. No commit, push, release, global CLI replacement or change to the owner's running OpenCode service is authorized.

Acceptance checks for this follow-up:

- **A1 — Real loading:** the same generated plugin loads through the actual V1 and V2 plugin loaders; no missing-default-definition error. Deck's generated plugin adds no dependency/import or installation step beyond V1's existing default config bootstrap. V1's own installation of `@opencode-ai/plugin` is accepted (owner, 2026-10-19); Deck's dependencies and minimum supported version stay unchanged.
- **A2 — State parity:** root-session start, working, requested, answered, completed, failed and session-end behavior retains the existing Deck wire contract. Each Start is preceded by SessionStart. Existing/resumed sessions and A -> B -> A switches work.
- **A3 — Pane isolation:** V1/V2 together, V1/V1 and V2/V2 in the same project never move another pane's state or session; child and nested agents never speak for the pane.
- **A4 — Launch compatibility:** local supported V2 session launches with Signals on use a private server; V1 never receives V2 flags. Explicit remote/shared-server commands are not silently redirected. Signals off, informational commands, unsupported versions and failed detection still launch the CLI without Deck's plugin injection or new flags.
- **A5 — Lifecycle and transport:** unload/reload aborts subscriptions, prevents queued stale sends and duplicates, and closes owned resources. Loopback-only transport, bounded payloads, credential validation, ordering and best-effort delivery remain intact.
- **A6 — Integration:** provisioning, the Signals toggle, incoming hook validation and the renderer produce the correct pane state. Default global instructions remain available; the known custom OPENCODE_CONFIG_DIR limitation is not expanded silently.

Coverage remains the existing wrapper-supported macOS/Linux shell route. Windows, absolute-path launches and commands bypassing Deck's wrapper retain inferred activity. This is not a new binary picker or an expansion of platform support.

## Evidence and approach

Confirmed cause: `electron/agent-shell/opencode-plugin.ts:38` emits a named V1 function; the installed file has the same entrypoint. V2 requires a default definition with an id and setup/effect. The current test at `opencode-plugin.test.ts:82-89` removes the export and directly invokes the function, so it cannot detect rejection by a real loader.

Use one stable default-export definition with `server()` for V1 and `setup(ctx)` for V2. Keep the two API adapters small and share only the existing event-state/loopback delivery logic. Do not create a general plugin framework. Verify whether the plain definition object can be loaded dependency-free by both target runtimes before committing to its emitted shape; do not assume that importing `@opencode/plugin` is available inside Deck's generated directory.

V2 events, session lookups and cleanup must follow the V2 contract, not V1 property names copied into a new entrypoint. Prefer a per-session lookup over scanning a paginated catalog when the verified V2 API permits it. Unknown/failed root lookups remain silent. Observe actual permission/question requests; a permission-evaluation hook must not report a user prompt that never happened.

V2's shared service introduces a separate ownership risk: Deck currently captures pane credentials from the plugin process environment. Private-server launches are the selected isolation strategy, but **private process does not by itself prove session/event isolation**, especially when the project or persistent store is shared. Prove this in Task 1 and the runtime matrix.

The wrapper already resolves the actual executable before exec. Probe that executable for the supported version and required capabilities, using bounded, noninteractive probes without pane credentials or Deck plugin injection. Do not cache one global V1/V2 choice; per-pane PATH resolution and upgrades must work. Preserve the final exec and argument boundaries. Inspect the existing Codex wrapper pattern without changing its behavior.

For explicit shared/remote/service operations, do not inject the Deck plugin or standalone mode, and prevent pane credentials from reaching a long-lived shared service. Unknown or unsupported launch forms fall back to inferred activity. Confirm the exact supported command/flag grammar from the target binary rather than inventing it. Ordinary nested launches stay inert. Do not change the user's global service preference.

### Sources

- [Official plugin migration, including dual entrypoints and minimum V1](https://opencode.ai/v2/docs/build/plugins/migrate-v1)
- [V2 plugin context, events and cleanup](https://opencode.ai/v2/docs/build/plugins)
- [V2 CLI shared service and standalone mode](https://opencode.ai/v2/docs/cli)

Reviewed on 2026-10-19. Pin the actual tested releases in runtime evidence; documentation alone does not establish compatibility with every future minor release.

### Decisions and hard stops

- Selected: V1 >= 1.18.29 plus V2, dual entrypoints, private V2 servers for supported local Signals launches. Rejected: replacing the common plugin file per launch (races), dropping V1, or building a shared-server session-to-pane broker in this fix.
- Older/unknown versions must still run without injected Signals. Do not claim all V1 releases are supported.
- The previous spec/docs say Deck opens no OpenCode server. Revise that wording during implementation to distinguish V2's own private runtime from the retired Deck-managed port/SSE adapter; preserve the reason for the original decision.
- Stop if the oldest claimed V1 cannot load the dependency-free dual entrypoint; a dependency, separate entrypoint scheme or higher minimum version needs owner agreement.
- Stop if private V2 processes see unrelated live events or cannot safely establish the owning root. Do not substitute directory equality for ownership or silently broaden the project to a broker.
- Stop for required PTY/process-classification/coordinator/materialization/layout/close changes, dependency or bundling changes, or a new public hook payload. Preserve the wrapper's exec contract.
- Stop if explicit server selection cannot be preserved safely, if test isolation would touch live user data/service registration, or if required runtime binaries/credentials are unavailable. Record a blocked gate, not a pass.
- If an owning GitHub issue exists at implementation time, record the resolved fork and rejected alternatives there under the appropriate authorization. No issue has been identified in this planning task.

## Tasks

- [x] **Task 1: Prove runtime contracts before implementing**
  - The dependency-free dual definition activates in all three pinned loaders. The owner accepted V1's existing config bootstrap installation under clarified A1; remaining runtime probes still precede Tasks 2–3.
  - Files: read `electron/agent-shell/opencode-plugin.ts`, `agent-wrappers.ts`, `codex-wrapper-branch.ts`, `provision.ts`; scratch probes outside the repo.
  - Obtain isolated, explicitly pinned executables for V1 1.18.29, a newer V1 release, and the V2 release under test. Do not replace the installed `opencode` or migrate its configuration.
  - Record absolute binary paths, versions and package provenance. Verify help/version flag placement for interactive launches, directory arguments, resume, run/mini if supported, and remote/service forms.
  - Reproduce the reported error by loading the current generated file through the real V2 loader. Confirm the existing V1 baseline, then prove a minimal dual definition activates once in each loader without new dependencies.
  - Capture redacted real event shapes for busy/idle/error, session identity/parentage, permission/question requests and responses, and unload. Use disposable sessions and an isolated local provider fixture where possible; if model access is required, record that prerequisite rather than quietly using the owner's account.
  - Prove OPENCODE_CONFIG_DIR and instruction discovery in the private V2 runtime. Confirm separate runtime credentials and event scope with two V2 clients in the same project.
  - Verify: documented commands with expected/actual output, baseline failure and minimal success, pinned event samples. A hand-created mock does not close this gate. This task blocks Tasks 2 and 3.

- [x] **Task 2: Add regression coverage and the dual plugin**
  - Files: `electron/agent-shell/opencode-plugin.ts`, `opencode-plugin.test.ts`; new `opencode-plugin-v2.test.ts` only if splitting materially improves readability.
  - First add a failing module-loading regression that imports the complete generated JS as an ES module in an isolated child process and verifies the supported entrypoints. Do not strip exports or replace the loader check with a source substring assertion.
  - Add V2 contract tests using samples established in Task 1; retain the V1 behavior suite. Share delivery logic without assuming identical SDK response/event shapes.
  - Exercise existing/resumed roots, child/unknown roots, ordered and duplicate events, A -> B -> A, permission/question answer/reject, failures, invalid credentials and missing Deck listener. Preserve raw loopback sockets and payload bounds.
  - Verify cleanup while events/posts are pending; abort is handled without unhandled rejection, no new sends occur after disposal, and reload does not create a second active subscriber.
  - Verify: `npx vitest run electron/agent-shell/opencode-plugin.test.ts` plus any new V2 test file. Observe the new regression fail before production edits and pass afterward. These tests complement, not replace, real loader checks.

- [x] **Task 3: Make wrapper launch behavior version-aware**
  - Depends on: Task 1.
  - Files: `electron/agent-shell/agent-wrappers.ts`, `opencode-wrapper-branch.test.ts`; optional new `opencode-wrapper-branch.ts` for the expanded branch, following the existing Codex organization.
  - Classify only verified launch forms; detect the resolved executable's version/capabilities without leaking credentials or starting a shared service. Use a bounded timeout and fall back safely on probe failure/malformed output.
  - For supported local top-level V1 launches, inject the dual plugin directory without V2 flags. For supported V2 launches with Signals on, inject it and add standalone exactly once.
  - Keep explicit remote/shared/service invocations intact and remove inherited pane credentials from those modes. Help/version and Signals-off launches remain non-invasive. Preserve quoting, option values and `--` prompt boundaries.
  - Tests: minimum V1, newer V1, V2, old V1, future/unknown major, probe failure/hang, two different resolved executables, paths with spaces, resume/directory forms, existing standalone, remote selection, service operations, nested and CLAUDECODE cases, and marker off. Assert final exec/PID semantics and original argv as separate arguments, not only joined text.
  - Verify: `npx vitest run electron/agent-shell/opencode-wrapper-branch.test.ts electron/agent-shell/agent-wrappers.test.ts` (confirm existing wrapper test path before execution), plus actual CLI help checks from Task 1.

- [x] **Task 4: Verify provisioning and the Deck boundary**
  - Depends on: Tasks 2 and 3.
  - Files: `electron/agent-shell/provision.test.ts`, `electron/agent-hooks/opencode-integration.test.ts`, `electron/agent-hooks/hook-request.test.ts`, `hook-server.test.ts`, `src/terminal/agent-attention.opencode.test.ts`; production changes only where a demonstrated defect requires them.
  - Ensure atomic provisioning emits the same artifact for simultaneous versions, and the AGENTS.md link remains valid. Use a scratch userData, not the installed generated file.
  - Exercise captured plugin POSTs through the real hook receiver and attention mapping: correct pane/session, authentication, current generation, late old-session events, agent mismatch and cross-pane isolation.
  - Toggle Signals off/on: incoming delivery stops immediately while off; new launches follow the marker; already-running private sessions are not silently restarted. Record which re-enable cases require a new launch, matching existing behavior.
  - Verify: focused suites listed in the verification commands below and the applicable new integration case.

- [ ] **Task 5: Run the real-runtime matrix and isolated Electron check**
  - Depends on: Task 4.
  - New file if useful: `scripts/verify-opencode-signals.mjs`, an opt-in runner accepting explicit binary paths and scratch locations; never part of the default test suite and never an installer. Otherwise use a recorded scratch driver with its exact command.
  - Run actual OpenCode processes outside the Electron stub harness, through the generated Deck wrapper, against an isolated loopback receiver. Select V1/V2 per-process PATH (exec-preserving shims if needed), so the test does not bypass the wrapper with absolute-path CLI launches.
  - Isolate version-specific config/data/state to avoid V1/V2 database migration conflicts. For the two-V2 case, test both independent stores and a shared disposable store, since same-user usage is the meaningful case. Never share the owner's DB/config.
  - Matrix: oldest V1 alone; newer V1 alone; V2 alone; V1 + V2; V1 + V1; V2 + V2 in one repo. Require independent pane tokens and root session IDs, interleaved turns, and two repeated cycles without misrouting or duplicate subscriptions.
  - Exercise working -> requested -> answered -> completed; a controlled failure; child/nested sessions; resume/switch; plugin reload/unload; one process exiting while another runs. A missing event scenario is recorded as not verified, not inferred from a mock pass.
  - Verify a pre-existing disposable shared V2 service does not capture the local standalone launch or change its credentials. Stop only test-owned PIDs; never restart/disable the owner's service.
  - Separately follow the `test-deck-app` skill for an isolated Electron instance using controlled agent stubs. Use Playwright real keyboard/click input to launch panes and toggle Signals; replay verified protocol sequences through the real hook boundary. Check the rail and session identity for the correct pane, with screenshots and measured state. This proves Deck integration, not a real-CLI-through-Electron end-to-end claim.
  - Electron prerequisite when execution is authorized: `npm run build && npm run electron:build`. No browser-preview substitute. Keep screenshots/logs in scratch; redact tokens, prompts and credentials.
  - Verify: per-case binary/version, command, runtime PID, scratch data paths, expected/actual wire sequence and pane ownership, result and evidence path. Any mandatory runtime case blocked means compatibility is not fully verified.

- [ ] **Task 6: Update the contract, run focused gates and hand off**
  - Depends on: Task 5.
  - Files: update affected OC1 support wording in `docs/specs/2026-10-11-agent-status-hooks-by-default.md`, the plugin section in `docs/internals/terminal.md`, and relevant `docs/internals/traps.md` constraints in place. `CHANGELOG.md` only at authorized merge time on main.
  - Document minimum V1 support, tested V2 release, standalone ownership tradeoff, unsupported modes and restart/re-enable semantics. Avoid broad claims based on mock tests or macOS-only evidence.
  - Run changed-file formatting/typecheck/lint/tests and policy suites. No unrelated full-suite runs unless asked or a new concern warrants them; full builds above are for the explicitly planned Electron verification.
  - Close only when A1-A6 have evidence or the owner explicitly accepts a named remaining gap. Summarize actual results and remaining platform limits. Do not claim all future V2 releases or Linux runtime behavior based on a macOS run.

## Verification commands and evidence rules

After implementation, use the actual touched-file list with `sh scripts/check-changed.sh <files>` (this command rewrites formatting). Add new test paths explicitly.

Focused boundary/regression command:

```sh
npx vitest run electron/agent-shell electron/agent-hooks/opencode-integration.test.ts electron/agent-hooks/hook-request.test.ts electron/agent-hooks/hook-server.test.ts src/terminal/agent-attention.opencode.test.ts
```

Repository policy gate:

```sh
npx vitest run scripts/ src/styles/
```

Use three distinct evidence levels:

1. Automated module/adapter/wrapper tests: deterministic semantics and regression coverage.
2. Real pinned OpenCode runtimes: loader compatibility, event contracts, private-server scope and concurrency.
3. Isolated Electron with controlled stubs: actual PTY/IPC/rail/toggle integration using verified events.

Do not describe these separate checks as a single full real-CLI Electron E2E test. If that additional check is requested, agree on a safe recipe explicitly; the current Electron skill requires stubs.

## Verification evidence

- Planning only: read current plugin, wrapper, provisioning, existing tests, relevant internal docs and prior completed plan; consulted the official V2 migration/plugin/CLI documentation.
- `git status --short --branch`: clean `main...origin/main` at survey time.
- `git rev-parse HEAD`: `9d460744fa39c713f3930a8eb5adcd5ced2558e1`.
- `git check-ignore docs/plans/2026-10-19-opencode-v1-v2-signals.md`: confirmed the plan is intentionally gitignored per repo policy.
- The preceding bullets describe the planning baseline. Execution evidence follows; no fixed/fully verified compatibility claim is made.

### Execution evidence — 2026-10-19

Scratch root (abbreviated below as `S`):
`/private/var/folders/nt/zj7xhw255_l3wqq14hw4109w0000gn/T/opencode/deck-signals-runtime-20261019`.

- Entry `git status --short --branch`: clean `main...origin/main`; `git rev-parse HEAD`: unchanged baseline `9d460744fa39c713f3930a8eb5adcd5ced2558e1`.
- Read the complete plugin, wrappers, Codex branch, provisioning and existing plugin/wrapper tests, architecture overview and traps. Consulted the official V2 migration, plugin, CLI and provider docs. No repository application file was edited.
- Downloaded platform tarballs directly from npm metadata, verified their SHA-512 integrity before extracting only `bin/opencode`; no installer or npm lifecycle script ran. Full metadata, tarball URL and integrity are in `S/<version>/provenance.json`.
  - `S/1.18.29/opencode`: `opencode-darwin-arm64@1.18.29`; `--version` => `1.18.29`; binary SHA-256 `2f24593f1b8e578d0b7ed7ca399440d4b6c125330eece20a69ad8d380190d669`.
  - `S/1.19.3/opencode`: `opencode-darwin-arm64@1.19.3`; `--version` => `1.19.3`; binary SHA-256 `6d3e6458fce4b649edf974c19959d5dbfe1e7f255a503dcfc01215b24ad3ea5b`.
  - `S/2.0.32/opencode`: `@opencode/cli-darwin-arm64@2.0.32`; `--version` => `opencode v2.0.32`; binary SHA-256 `e43ec2df6f36842fd17d1a71a866acb9a84884b489988376c19bf9a7250dabbf`.
- Every child received an explicit environment with scratch `HOME`, all four XDG roots and `TMPDIR`, and system-only PATH; no inherited owner credentials or Deck tokens. `debug paths` on V2 confirmed the scratch DB/config/data/state paths. Disposable synthetic pane credentials were used only in the wire/isolation probes. Test servers were bound to loopback and only test-owned PIDs were stopped.

Commands actually run and their results:

1. For each binary: `--version`, `--help`, `run --help`, `debug --help`, all exit 0. V2 also: `debug paths`, `serve --help`, `api --help`, `mini --help`, all exit 0. Outputs are `S/<version>/*.txt`. V1 has root `--mini`, `run --dir`, `run --attach` and `attach`; V2 has a `mini` subcommand, `--standalone`/`--server` on root/run/mini, no advertised `run --dir`, and root does not advertise `--model`. The command grammar is not interchangeable.
2. `python3 S/loader.py` (expand `S` to the absolute scratch root): exit 0. Runs the complete generated baseline module and `S/dual.js` through each actual loader, with a deliberately missing model to avoid account access. Each CLI exits 1 for that controlled model failure; those exit codes are not loader failure evidence. Individual argv/env/cwd records and outputs are in `S/<version>/<baseline|dual>/command.json` and `output.txt`.
   - V2 baseline log contains `Plugin must export a default definition with an id and an effect or setup function ... Missing key ... ["default"]`, at `S/2.0.32/baseline/data/opencode/log/opencode.log:40`.
   - The same plain default object uses only `node:fs`, no package imports. It activates `server()` once in V1 (PIDs 22756 and 24048), `setup()` once in V2 (PID 26114), recorded in the respective `dual/events.jsonl` files. V2 cleanup is recorded too. This proves the object shape, not A1's no-install condition.
3. `python3 S/baseline.py`: first run failed an intentionally strong wire-sequence assertion; the immediate missing-model exit delivered only `SessionStart` on oldest V1. The assertion was narrowed explicitly to loader activation and rerun: exit 0 for the harness; both real CLIs exit 1 for missing model. Final `baseline-wire/posts.json` records `SessionStart` on 1.18.29 and `SessionStart, SessionStart, Start` on 1.19.3. **This does not prove failure delivery or complete lifecycle parity**; queued best-effort POSTs can be lost on an immediate process exit. Keep that gap for the lifecycle matrix.
4. `python3 S/isolation.py`: final version uses a disposable git repo, one shared scratch HOME/config/DB, separate synthetic pane credentials and two actual `2.0.32 run --standalone` processes. A loopback OpenAI-compatible fixture holds both requests concurrently, then answers them without external model calls. Both exit 0 (PIDs 70332, 70453). `S/isolation-v2-repo/A.jsonl` and `B.jsonl` each contain only their own session events, from execution start through success; roots `ses_eac9d5ea3ffeSRoP29W6AtvHeX` and `ses_eac9d5c7dffeOrbnckMfsjXmmd`. Both record cleanup. Global AGENTS.md marker appears in both captured fixture requests (`requests.json`), while the plugin is discovered under custom `OPENCODE_CONFIG_DIR`. An earlier run in a shared non-git directory also passed (PIDs 37275, 37378), retained under `isolation-v2/`. These are limited ownership probes, not the complete matrix or wrapper tests.
5. `python3 S/api.py`: initial attempt could not fetch OpenAPI without the test server's authentication; after authenticating with its disposable password, exit 0 and saved the **actual binary's** schema to `S/openapi.json`. The public web OpenAPI fetch separately returned HTTP 403. No owner service was queried.
6. `python3 S/contracts.py`: exit 0, twice. First run raced plugin activation and missed early events; second explicitly waited for the location's plugin to load. `S/contracts-v2/events.jsonl` and `responses.jsonl` contain real permission request/reply, form create/reply/cancel, child-session lookup, session delete and reload/unload. The runtime's `ctx.session.get({ sessionID })` returns a direct Session.Info with `parentID`, not `{ data: ... }`. V2 event envelopes use `data`, with `form.created.data.form.sessionID`. Working/completion/failure are `session.execution.started`, `session.execution.succeeded`, `session.execution.failed`; the missing-model probe captures failure `data.error.message`. Reload records cleanup followed by setup. These are real API operations, not mock callbacks, but they are not yet an actual question-tool turn through a model.

### Resolved finding: V1's existing config bootstrap installs its plugin package

After the fresh oldest-V1 dual-loader launch, `S/1.18.29/dual/deck-config/` contains `node_modules/`, `package-lock.json` and this runtime-generated `package.json`:

```json
{ "dependencies": { "@opencode-ai/plugin": "1.18.29" } }
```

The original baseline produces the same dependency, so the dual definition did not introduce it. The pinned upstream source confirms why:
`https://raw.githubusercontent.com/anomalyco/opencode/v1.18.29/packages/opencode/src/config/config.ts`, in `loadInstanceState`, unconditionally calls `npmSvc.install(dir, { add: [{ name: "@opencode-ai/plugin", version: InstallationLocal ? undefined : InstallationVersion }] })` for each discovered config directory, then tracks the dependency fiber. There is no import-dependent guard at that call. V2's tested custom directory contains only `plugin/`.

**Owner decision, 2026-10-19:** A1 means "the generated plugin introduces no dependency/import or extra installation beyond V1's own built-in config bootstrap". V1's own `@opencode-ai/plugin` installation is accepted. This preserves the single-file design, existing loading route and V1 minimum; changing provisioning or adding a Deck dependency to enforce literal zero installation was rejected as unnecessary. Execution is authorized to continue; all other hard stops remain.

On resumption, the real CLI help parser accepted directory paths with spaces, resume options, V1 root `--mini`/`run --dir`/remote forms and V2 root/run/mini standalone/remote forms (21 commands, all exit 0); argv/output is saved in `S/<version>/grammar/results.json`. `python3 -u S/tool-probe.py` passed using V2's real question and shell tools driven by a local provider fixture: three requests, `form.created/replied`, `permission.asked/replied`, and `session.execution.succeeded` (PID 84496, evidence in `S/tool-probe-v2/`). The first attempt timed out before API admission; disabling Python's inherited proxy handling for loopback fixed the probe, and no test process remained. Task 1's early loader/contract/ownership gate is satisfied under clarified A1. Repeated turns, interactive resume, all concurrency pairs and wrapper/Electron integration remain mandatory Task 5 checks, not implied by this early gate.

## Handoff

Resumed on 2026-11-03 in `/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck/.claude/worktrees/opencode-signals-verification`, branch `worktree-opencode-signals-verification`, from fetched `origin/main` at `acebcd097dfb149fcb1b376212fe9cc9cbdc7cbf`. Primary HEAD is `4b082e999f53c057cef005795d5f49d56b986af8`, with foreign file-tree and agent-dock changes left untouched. `.worktreeinclude`'s `.env.local` was copied without reading its contents; runtime probes must use explicit environments, not that file. `npm install` succeeded (941 packages); no dependency upgrade was requested or applied.

Commits `e12de2a3` and `7c8699f4` already contain the dual plugin, complete-module regression, adapters, receiver integration and version-aware wrapper with a 5-second probe. These relevant source files had no differences between origin/main and primary HEAD at entry. Historical red-green evidence is in the conversation: the complete-module regression first failed (`undefined` default id), then passed after implementation. On the new baseline, `node node_modules/vitest/vitest.mjs run electron/agent-shell electron/agent-hooks/opencode-integration.test.ts electron/agent-hooks/hook-request.test.ts electron/agent-hooks/hook-server.test.ts src/terminal/agent-attention.opencode.test.ts` passed: 11 files, 227 tests passed, 1 skipped (10.03 s). Task 4 reconciliation and the narrowly scoped V1 shutdown fix are now complete below; the existing wrapper/probe was preserved.

The October scratch root no longer exists. Its recorded Task 1 results remain historical evidence, not fresh runs. New scratch root: `/private/var/folders/nt/zj7xhw255_l3wqq14hw4109w0000gn/T/opencode/deck-signals-runtime-20261103` (`S2`). Re-downloaded all three pinned npm platform packages, verified tarball integrity and each binary SHA-256 against the October values; paths are `S2/<version>/opencode`, provenance is `S2/<version>/provenance.json`. No global installation occurred. Current status: independent runtime/Electron/provisioning/docs checks below are complete; the cold shared-store acceptance remains blocked. No commit/push/merge/release is authorized.

### Fresh verification and blocking result — 2026-11-03

Platform: macOS arm64. Source baseline remains `acebcd097dfb149fcb1b376212fe9cc9cbdc7cbf`. The initial matrix below ran before the V1 shutdown fix; the current uncommitted changes and subsequent evidence are recorded below. `npm install` removed optional entries from the lockfile; that install-only diff was inspected and restored to HEAD, retaining the original dependency configuration.

- `npm run build && npm run electron:build`: both passed. Vite reported its large-chunk warning; no build error.
- `node node_modules/vitest/vitest.mjs run scripts/ src/styles/`: 32 files and 510 tests passed (16.92 s).
- `python3 -u S2/matrix.py`: completed 14 case/cycle records, 22 actual CLI launches through freshly generated Deck wrappers (`S2/render.mjs` bundles the current source). Each launch used an explicit disposable HOME/XDG/TMP environment, a loopback model fixture and distinct synthetic pane credentials. The driver records failures rather than exiting nonzero; process exit 0 is not matrix acceptance. Exact versions, argv, PIDs, HOME paths, wire sequences and failed assertions are in `S2/matrix/summary.json`; outputs in each case's `<cycle>-<pane>.txt`. `requests.json` contains only disposable fixture requests.
  - V1 1.18.29 and 1.19.3 alone, mixed V1/V2, and V1/V1: all CLI runs exited 0. All ten V1 runs delivered `SessionStart, SessionStart, Start` but no `Stop`. This initial failure is preserved in `summary.json.before-drain` and `*.txt.before-drain`; the cause and fix are below.
  - V2 alone and V2/V2 with independent stores: both cycles received `SessionStart, SessionStart, Start, Stop` per pane, independent session IDs and matching pane credentials. V2 in the mixed cases also completed that sequence.
  - V2/V2 sharing a fresh disposable store: cycle 0 failed for PID 20597 (exit 1, no events), while PID 20596 completed. The runtime log at `S2/matrix/v2-shared/shared/data/opencode/log/opencode.log:7` reports `SQLiteError: table account_state already exists` during schema bootstrap. CLI output is `Standalone server exited before reporting readiness`. Cycle 1, after initialization, passed for both panes (PIDs 21161 and 21162). No cross-pane session was observed, but that does not satisfy the two-cycle acceptance gate.
- Causal control: ran three pairs of **direct** `2.0.32 run --standalone --model fixture/fixture --title Fixture ...` commands, with fresh shared stores, no Deck plugin, no Deck credentials and no wrapper. Results in `S2/cold-no-deck-{0,1,2}/result.json`: exits `[1,1]`, `[0,1]`, `[1,0]`. The third reproduces the same `account_state already exists` error at `cold-no-deck-2/data/opencode/log/opencode.log:3`. The first two also fail readiness, but their precise causes have not been classified. Thus the observed schema race can occur independently of Deck.
- Initial `node S2/electron-probe.cjs` attempts launched successfully but timed out on obsolete selectors. These were driver failures, not established app failures. The corrected full flow now passes, as recorded below.
- Checked all 22 matrix and six direct-control CLI PIDs with `ps`: none remained. No owner service, live userData or global CLI installation was modified.

**Decision needed:** the required first-launch shared-store case fails inside the pinned upstream V2 runtime before plugin activation. Do not silently increase the supported minimum, substitute a newer test version, weaken A3, or add a startup/bootstrap coordination mechanism. The owner must choose whether to accept this explicitly named upstream cold-store limitation while retaining the current support scope, or authorize investigating a different pinned V2 release / a separately planned mitigation. This is not a claim that all remaining work is blocked technically: it is the scope decision needed to close the mandatory runtime gate.

The owner directed continuation of independent work without changing the pinned version, minimum, A3 or startup coordination. That work is recorded below. Task 4 is complete; Task 5 remains blocked by the cold shared-store gate. Task 6's documentation and focused checks are complete, but overall closure still requires the unresolved acceptance decision. Preserve the worktree and scratch evidence; no commit/push/merge/release is authorized.

### Independent work completed — 2026-11-03

**V1 defect and bounded fix.** `python3 -u S2/v1-cause.py` recorded raw runtime events and socket lifecycle for both pinned V1 releases. The idle event reaches the plugin and starts a `Stop` POST, but upstream calls plugin disposal before that socket connects. Delaying process exit 300 ms does not rescue it. Traces in `S2/v1-cause-sockets/*/trace.jsonl` show `post: Stop`, disposal, socket close, and no connect. Upstream `v1.18.29/packages/opencode/src/plugin/index.ts` does not await the event callback but does await `hook.dispose()`.

- Added the minimal shutdown regression first: it failed with `[]` instead of `["Stop"]` against the baseline. The plugin now closes admission immediately, drains only already-admitted V1 work up to the existing 2-second POST timeout, then cancels resources. V2 retains immediate cancellation. No new dependency, wire shape, wrapper, PTY or coordinator behavior was introduced.
- Added bounded shutdown coverage with a receiver that never closes. Its first assertion incorrectly required only one POST during drain; admitted `Start` may legitimately send before the deadline. Corrected it to assert no count increase after disposal completes, with a 3500 ms test deadline. Current plugin suite: **36 passed**.
- `python3 -u S2/matrix.py` after the fix: **14/14 case-cycles, 22 CLI launches passed**, including every V1 `Stop`, independent credentials/session IDs and both initialized shared-store cycles. `S2/matrix/summary.json` is the post-fix result. **All stores in this rerun were initialized; it does not close the cold-store gate.**

**Current-artifact real-runtime lifecycle.** Every probe uses explicit disposable HOME/XDG/TMP, loopback provider fixtures and freshly rendered source. API probes invoke direct `serve` for instrumentation; they prove runtime/plugin contracts, not the wrapper path. Wrapper evidence is separate.

- `python3 -u S2/v1-lifecycle.py 1.18.29` and `... 1.19.3`: first turn, A → B → A, real child turn silent, instance disposal/reload then A and B without duplicate delivery, missing-model `Failed`, and root deletion `SessionEnd` all passed. Evidence: `S2/lifecycle-<version>/{results.json,openapi.json,server.txt}`; results include PID and argv.
- `python3 -u S2/v1-lifecycle.py <version> --tools`, for **1.18.29, 1.19.3 and 2.0.32**: actual built-in question tool answered, actual shell tool permission approved, then completion; a second turn rejects/cancels the question and completes. Wire sequence includes two `PermissionRequest/PermissionReplied` pairs for the answered/tool turn and one pair for cancellation, followed by `Stop`. Evidence: `S2/tools-<version>/{results.json,requests.json,openapi.json,server.txt}`. The shared driver labels the first result “bash permission”; V2 actually calls its `shell` tool, recorded in the provider request. No external model/account was used.
- `python3 -u S2/server-probe.py`: V2 current-artifact first turn, A → B → A, form reply/cancel, permission reply, child silent, location reload then A/B, controlled missing-model failure and root delete passed. `S2/server-v2/{results.json,wire.json,openapi.json}`. API-created forms are supplemental; the actual tool turns above close the earlier tool gap.
- `python3 -u S2/wrapper-lifecycle.py`: all three pinned versions resumed existing matrix sessions through the generated wrapper with the same session ID and `SessionStart, Start, Stop`. Nested launches for each version exited 0 with no posts, even with an inherited plugin directory. V2 nested command supplies explicit standalone to keep this test private. Evidence: `S2/wrapper-lifecycle/results.json` and version-specific stdout/stderr. This supplemental subprocess.run harness records argv/exit but not per-launch PID; the main matrix records PIDs.
- `python3 -u S2/wrapper-lifecycle.py --pair-only`: V2 processes **92917/92978**, same initialized disposable store/repo, separate pane tokens. The provider held pane 1 while pane 2 completed and exited; pane 1 remained alive, then completed after release. Both delivered exactly their own session sequence. `S2/wrapper-lifecycle/exit-pair-results.json` and `exit-pair/*.txt`.
- `python3 -u S2/service-nested.py`: started a disposable managed service at `127.0.0.1:56674`, then launched a local private wrapper run with complete signals. Service endpoint and SHA-256 of scratch `state/opencode/service.json` were unchanged. Nested run was silent. Test-owned service stopped with exit 0. `S2/service-nested/results.json` and status/stop logs. An earlier attempt encountered occupied default port 49374; only the scratch service configuration was changed to a free port.

**Isolated Electron with controlled stubs.** Rebuilt main after the plugin fix using `npm run electron:build` (passed); renderer source was unchanged, so its already-passing build was reused. `node S2/electron-probe.cjs` passed on checkout HEAD `acebcd097dfb149fcb1b376212fe9cc9cbdc7cbf` plus this diff, Electron PID **44212**, isolated userData `S2/electron-1793718387048/userdata`.

- Baseline: new-task screen, measured text and no renderer errors in `baseline.json`, screenshot `baseline.png`.
- Real clicks/keyboard launched OpenCode, drove working → needs-input → answered/working → completed/unread, repeated working, toggled Signals off (incoming ask dropped), toggled on (request delivered again), then failure. No process was restarted by toggle.
- Real input launched pane 2: pane 2 working while pane 1 stayed failed; returning to pane 1 and completing a turn left pane 2 working. Every emitted session ID matched its pane ID. `results.json` contains measured rows for every step; adjacent named screenshots agree, including visually inspected `second-pane-unaffected.png`. `errors` is empty.
- Synthetic input was limited to the folder-dialog response; the event listener only collected diagnostics. Stubs sent verified hook protocol through the real receiver. This is **Electron-stub integration**, not a real-CLI Electron E2E claim. `app.exit(0)` stopped the test instance.
- Driver corrections: current launch label is `Run OpenCode`; current rail uses `data-rail-row` with `needs-input`/`unread`; leave Agents before dismissing settings; hover project before its add action; target the selected pane's terminal instead of the last terminal. No product fix was needed for these timeouts. Skill suggestion: mention pane-scoped terminal targeting for split-flow tests; skill left unchanged.
- Not checked: real CLI inside Electron (excluded by the approved stub recipe), Linux/Windows runtime, an interactive OpenCode TUI resume gesture (API A/B/A and actual wrapper `run --session` are the evidence instead).

**Task 4 reconciliation.** Existing focused suites already cover authentication, current generation, late old-session rejection, agent mismatch, marker behavior and attention mapping. The plugin suite's real receiver integration still passes with the V1 change. Added provisioning coverage that holds an old plugin file open across atomic replacement, then confirms two concurrent readers get the same complete current artifact with no temp leftovers. The AGENTS.md link test now reads actual scratch instructions through the link. Provisioning writes one version-neutral artifact, not one per CLI version. No provisioning production change was needed. Marker-off launch behavior is covered by existing wrapper tests; the Electron toggle proves immediate receive gating and re-enable for an already-loaded session. A launch made without the plugin needs a new launch; toggling does not inject code retroactively.

**Docs and final checks.** Updated OC1, the terminal plugin section and the config-dir trap in place: V1 minimum, V2 private-server tradeoff, tested release/platform limits, unsupported modes, re-enable semantics and bounded V1 disposal. The cold-start defect is documented as unresolved, not accepted support.

- `sh scripts/check-changed.sh electron/agent-shell/opencode-plugin.ts electron/agent-shell/opencode-plugin.test.ts electron/agent-shell/provision.test.ts docs/internals/terminal.md docs/internals/traps.md docs/specs/2026-10-11-agent-status-hooks-by-default.md`: exit 0; formatting, renderer typecheck and changed-source oxlint passed; **45 tests / 2 files passed**. Markdown follows the repo's existing formatter ignore.
- `node node_modules/vitest/vitest.mjs run scripts/ src/styles/`: **510 tests / 32 files passed** after the docs changes.
- `git diff --check`: passed. Read all six changed files' diff, the complete shared plugin/disposal adapters and related tests/callers. Inline correctness/tests/security review: no actionable finding; no subagents. `gitleaks dir --no-banner --redact -f json -r - electron/agent-shell` and Semgrep `p/default` over the three changed TypeScript files both exited 0 with no findings/errors. Static scanners do not validate generated-template runtime semantics; module/runtime tests provide that evidence.
- Full renderer build and broad focused boundary suites remain the earlier recorded passes; no unrelated full test suite was run. No commit, push, merge, release, global install or owner service/userData modification.
- Final PID check at 22:14 +07:00 found none of the new lifecycle/tool server PIDs, Electron PID 44212 or peer-exit PIDs 92917/92978 still running. The worktree contains exactly the six intended modified files; the plan remains only in the primary checkout's gitignored plans directory.

**Remaining closure blocker:** V2 2.0.32 concurrent first launch on a fresh shared store (A3). Do not rerun initialized-store successes as a substitute. Independent implementation/provisioning/docs and feasible lifecycle/Electron-stub work above are complete; Task 5 and overall Task 6 stay open pending the owner's explicit decision on this named upstream limitation. Interactive TUI and other-platform coverage remain outside the evidence, not inferred passes.
