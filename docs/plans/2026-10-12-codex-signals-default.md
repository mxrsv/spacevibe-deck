# Codex Signals on by default (slice 3)

Started 2026-10-12. Status: done 2026-10-12 (merged to local main, not pushed).

- **Spec:** [Agent status from hooks, on by default](../specs/2026-10-11-agent-status-hooks-by-default.md),
  slice 3. Requirements: **DEF1** (codex), **CX1**, **CX2**, **SUB1** (codex), **DOC1**, and the
  **RISK1** check the spec assigns to this slice. This plan does not repeat them.
- **Builds on:** [slice 1](2026-10-11-shell-bootstrap-wrappers.md) (the Codex wrapper under
  `electron/agent-shell/`, `DECK_AGENT_ID`, `DECK_AGENT_NESTED`, the nesting guard, generation
  per pane and agent) and [slice 2](2026-10-12-claude-signals-default.md) (the DEF1 revision
  ladder, bounded hook bodies, working-clears-requested). Before code, re-read both "Decided
  alone" lists and the merged `main`; fix this plan first if a name moved, and record why.
- **Host:** Electron on macOS and Linux. Windows stays inferred. Tauri gets no new host command.
- **Plan location:** gitignored, primary checkout only; edit by absolute path from the worktree.
- **Worktree:** `../../spacevibe-deck-worktrees/agent-status` on `feat/agent-status`. Rebase on
  `main` before the first task.

## Codex's shared app-server daemon — owner chose (a), 2026-10-12

Found in slice 1's task 0: an interactive `codex` in a pane does not run its session in its own
process on Codex 0.162.1.

- `codex features list` shows `daemon_auto_start  stable  true`. The TUI connects to a shared
  `codex app-server --managed-daemon` over a socket under `/private/tmp/codex-daemon-501/`
  (`lsof`: the pane's codex fd 35 is the peer of the daemon's fd 18), and that daemon hosts the
  turn. TUI selection: `codex-rs/tui/src/startup_orchestration.rs:509-575` @ `rust-v0.162.0`.
- Hooks run with the hosting process's environment
  (`codex-rs/hooks/src/registry.rs:79`, `std::env::vars_os()`), so they carry the **daemon's**
  env, frozen when it started. On the owner's machine it had been started from a Deck 2.7.0
  pane (`DECK_PANE_ID=5`, port 58911).
- With Codex Signals on, a typed `codex` in a scratch pane fired **no** hook into that pane (two
  runs, and a third with `--disable daemon_auto_start`, which does not detach from an
  already-running daemon). `codex --no-daemon` in the same pane fired `SessionStart`,
  `UserPromptSubmit` and `Stop` into it at once. `codex exec` runs in-process.
- A daemon started from a live Deck pane would carry that pane's `DECK_*` env, so every
  daemon-hosted Codex session, from any terminal, could post into that one pane. Superset's
  model has the same exposure; its wrapper adds no `--no-daemon`.

**Decision (owner, 2026-10-12): option (a).** Turned down: (b) routing Codex hooks by session
id with a per-installation endpoint — a new authentication and routing design that needs its
own spec; (c) shipping as specified — CX1/CX2's "a typed `codex` reports `working`" cannot pass
on Codex 0.162 with env-scoped hooks, and interactive Codex would stay inferred. The departure
from Superset goes in the spec's parity table.

What ships, all in this slice:

- **`--no-daemon` on interactive launches (the decision).** The wrapper and `launch-augment` add
  `--no-daemon` only to the TUI forms that accept it — bare `codex [PROMPT]`, `codex resume …`,
  `codex fork …` — never to `agents` or `--remote` (Codex rejects the flag with both,
  `codex-rs/cli/src/main.rs:2408-2417` @ `rust-v0.162.0`), nor to `exec`, `review` or other
  subcommands, which already run in-process; only when `--help` lists `--no-daemon`; never
  doubled. Like the bypass, it is added only while Codex Signals is on. Cost: Deck's interactive
  Codex sessions do not appear in `codex agents` or remote control.
- **A daemon-hosted hook is refused in main.** Any daemon keeps the pane credentials it was
  started with — one already running, or one a TUI outside Deck's wrapper auto-starts with its
  own env (`startup_orchestration.rs:509-552`; the daemon is spawned from the absolute binary
  with the caller's env, `app-server-daemon/src/backend/pid_start.rs:88-114`). So the Codex hook
  script reports where it runs: it walks up from its parent with
  `ps -o ppid=,tty=,comm= -p <pid>` (at most four levels, stopping at pid 1) to the first
  process whose `comm` basename is `codex` or starts with `codex-` — the CLI also ships as
  platform binaries such as `codex-x86_64-unknown-linux-musl` (`codex-rs/cli/src/main.rs:123-125`),
  Linux truncates `comm` to 15 characters, and macOS may report the full path — and sends that
  process's tty in an `X-Deck-Tty` header. Main already knows each pane's tty (the PTY's `ptsName`, which is also the
  classification join key) and accepts a `/hook/codex` post only when the header equals the
  pane's tty. `HookServerDeps` gains a `ttyFor(paneId)` beside `tokenFor`, wired in
  [main.ts](../../electron/main.ts) from the PTY manager's session store, and
  `validateHookHead` takes it. A daemon has no tty (`??`), so its hooks are refused even with a
  live pane's token. Tests: `hook-request` accepts a matching tty and refuses `??`, a missing
  header and another pane's tty; a script test against a fake process chain (a `ps` stub on
  `PATH`).
- **Defense in depth for explicit daemon commands.** The wrapper, and `launch-augment` for
  composed commands where no wrapper runs, launch `codex agents`, `codex app-server …`,
  `codex remote-control …` (`remote_control_cmd.rs:125-132` starts the daemon too) and any
  `--remote` form with `DECK_PANE_ID`, `DECK_HOOK_TOKEN` and `DECK_HOOK_PORT` unset. Those
  launches stay inferred. Tests: each form on both paths reaches the fake binary without the
  three variables.

## Operating contract

**Decided — do not re-ask.**

- The spec's decisions (including decision 2, the hook-trust bypass, and its accepted RISK1)
  and requirements, approved 2026-10-11; the one-session queue decision of 2026-10-12.
- Every approach choice in this plan once its Codex review passes.

**Decide alone, then record** (one line of reason each, under Handoff):

- the runtime switch's file name and location under `<userData>/agent-shell/`;
- how the wrapper caches or repeats the `--help` probe;
- the new `agent_signal_config` field names;
- which Codex events keep forwarding stdin and which post a built body;
- test shape, commit order, comment and doc wording.

**Hard stops:**

1. A Codex pane is no longer classified as Codex (the wrapper must still `exec`), or adding the
   flags breaks a launch on the owner's installed Codex.
2. Reconciliation would move an existing `hooks.json` group or handler (Codex trusts by
   position: `<file>:<event>:<group>:<handler>`), invalidating a hook the user already trusted.
3. The RISK1 check shows the bypass doing something the spec's RISK1 does not already describe
   and accept (for example, running a hook the user explicitly *disabled*).
4. After the E2E switches Codex Signals off, `~/.codex/hooks.json` still holds a handler for the
   scratch script, or `diff` against the snapshots of `~/.codex/hooks.json`,
   `~/.codex/config.toml` and `~/.claude/settings.json` shows a change not attributable to
   Codex/Claude themselves or to the scratch install's own trust entries (which are removed).
5. The change would touch PTY ownership, the window coordinator, tab materialization, layout or
   close/quit coordination.
6. A red gate from this slice that cannot be fixed inside it (another session's red gate is
   attributed against pristine `origin/main`, not fixed).
7. Work that belongs to slice 4, or pushing.

## Approach

### DEF1 — ladder step 4

- `signal-adapter-choice.ts`: add `4 → codex`; `SIGNAL_ADAPTERS_REVISION` becomes 4;
  `DEFAULT_SETTINGS.agentSignalAdapters.codex` becomes `true`. Revision-3 files read Codex on
  once and keep their Claude and opencode values.

### CX1 — Superset's Codex set plus native approvals

Facts from `openai/codex` @ `rust-v0.162.0`, `codex-rs/hooks/src/schema.rs`:

- `PreToolUse`, `PermissionRequest`, `PostToolUse`, `UserPromptSubmit`, `Stop` and `Interrupt`
  inputs all carry a required `turn_id` (schema.rs:278-330, 567-632).
- `SessionStart` and `SessionEnd` inputs carry no `turn_id` (schema.rs:499-522).
- Turn-scoped inputs carry `agent_id` only inside a subagent (`SubagentCommandInputFields`,
  schema.rs:70-85); `SubagentStart`/`SubagentStop` are separate event names.

Changes:

- [codex-hooks.ts](../../electron/agent-hooks/codex-hooks.ts): `CODEX_HOOK_EVENTS` becomes
  SessionStart, SessionEnd, UserPromptSubmit, PreToolUse (matcher `^request_user_input$`),
  PostToolUse (matcher `*`), PermissionRequest, Stop, Interrupt — Superset's set
  (`agent-wrappers-claude-codex-opencode.ts:183-197` @ `desktop-v1.37.0`) minus its Subagent
  events, plus `PermissionRequest`. A per-event matcher table as in slice 2.
  - Reconciliation keeps every existing group exactly in place (today's rule) and appends a
    Deck group only to an event that lacks one. Existing installs keep the trust Codex already
    recorded for the four old entries; the four new ones are new hooks, which CX2's bypass runs.
- The Codex hook script (after slice 1's nesting guard): for every event except `Stop`, post a
  body it builds — `hook_event_name`, `session_id`, `turn_id`, `tool_name`, and `agent_id` when
  present — from **top-level** fields only, with slice 2's depth-aware scanner (a first-match
  regex would read an `agent_id` inside `tool_input` as a subagent and drop a root event).
  `Stop` keeps forwarding stdin (it carries `last_assistant_message`, the rail's sentence). It
  prints nothing on stdout, so `PermissionRequest` gets no decision.
  `CODEX_HOOK_MAX_BODY_BYTES` may drop once `UserPromptSubmit` no longer sends the prompt; keep
  it large enough for `Stop` and record the value chosen.
- [hook-request.ts](../../electron/agent-hooks/hook-request.ts) `parseHookBody` (codex): accept
  the eight events; require a safe `turn_id` for every event except `SessionStart` and
  `SessionEnd`; **drop any post that carries `agent_id`** (SUB1) before it reaches the
  generation check.
- [agent-signal-map.ts](../../src/lib/agent-signal-map.ts) `codexKind`: `PreToolUse`
  (`request_user_input`) and `PermissionRequest` → `requested`; `PostToolUse` → `working`;
  `SessionEnd` → no state (as Claude's). Slice 2's rule makes that `working` clear the
  `requested`. [codex-lifecycle.ts](../../src/terminal/codex-lifecycle.ts) keeps rejecting a
  retired turn; a `PostToolUse` of the current turn advances nothing but is accepted.
- `launch-augment.ts`: wherever CX2's bypass is applied, `-c tui.notification_condition=always`
  is no longer added.

### CX2 — the hook-trust bypass on every pane launch

- **Runtime switch.** Wrappers are written at boot, and panes outlive a Signals toggle. Main's
  Codex integration (`codex-integration.ts` `sync`) creates a marker file under
  `<userData>/agent-shell/` when Codex Signals is on and removes it when off; the wrapper reads
  it at exec time. Off → the wrapper is slice 1's plain pass-through.
- **Wrapper (on).** After resolving the real binary:
  1. probe `"$real" --help` once for `--dangerously-bypass-hook-trust` (12 ms on 0.162.1);
     cache the answer only if it is keyed to the binary's path and identity — otherwise probe
     every time;
  2. if accepted, `exec "$real" --enable hooks [--dangerously-bypass-hook-trust] "$@"`, the
     bypass omitted when an argument before `--` already is that flag (Superset,
     `codex-wrapper-exec.template.sh:126-144`); otherwise `exec "$real" "$@"`.
  - No exit report: the wrapper `exec`s (slice 1 hard stop 1), so Superset's wrapper-side
    `SessionEnd` (L156-158) is deliberately not adopted; Codex's native `SessionEnd` covers it.
  - Nested launches get the flags too (coverage is every invocation through the wrapper); their
    hooks are dropped by slice 1's guard.
- **Composed commands where no wrapper runs.** `agent_signal_config` gains two flat fields
  (R6; update `scripts/electron-ipc-contract.test.ts` and the renderer facade):
  - whether pane shells get the bootstrap (provision succeeded and `$SHELL` is zsh, bash or
    fish on a POSIX host);
  - whether the installed Codex accepts the bypass (main probes the discovered absolute
    `codex` once at boot and on each Codex Signals sync);
  - whether it lists `--no-daemon` (same probe).
  - The renderer reads `agent_signal_config` once at start today
    ([tab-manager.ts](../../src/terminal/tab-manager.ts), the `agent_signal_config` call).
    Since main re-probes on each Codex Signals sync, the renderer refetches the config after a
    Signals change (and before arming a composed Codex launch if the cached answer predates the
    last sync), so a Codex upgrade or downgrade inside one Deck session is honoured.
  - Every branch below also requires the host's existing `hooksSupported` (false on Windows,
    [register-agent-signals.ts](../../electron/ipc/register-agent-signals.ts)); on Windows
    `augmentLaunchCommand` keeps today's behaviour, with a test.
  - `augmentLaunchCommand`: Codex on, no bootstrap, bypass accepted → insert
    `--enable hooks --dangerously-bypass-hook-trust` right after the `codex` token (unless
    already typed) and add no `tui.notification_condition`. Bootstrap present → add nothing
    (the wrapper does it). Bypass not accepted → today's `-c tui.notification_condition=always`.
  - The flags are never written to a profile, the journal or the strip (today's augment rule).

### RISK1 check (task, not E2E)

Spec Evidence describes it. In a scratch repo, with env stripped of every `DECK_*`:

1. Add `.codex/hooks.json` with a `SessionStart` hook that touches a file in scratch.
2. Make the repo trusted for Codex without persisting it if possible
   (`-c 'projects."<path>".trust_level="trusted"'`); if Codex requires persisted trust, snapshot
   `~/.codex/config.toml` first and restore it after.
3. Run `codex --enable hooks exec --ephemeral "say hi"` without the bypass: the file must not
   appear (hook untrusted).
4. Run `codex --enable hooks --dangerously-bypass-hook-trust exec --ephemeral "say hi"`: record
   whether the file appears without a review. Both runs enable hooks, so only trust differs.
5. Optionally, mark the hook disabled in config and repeat step 4: a disabled hook must stay
   disabled (Superset's comment says the bypass skips only trust) — if it runs, hard stop 3.
6. Write the observed result into the spec's RISK1 (on `main`), replacing "has not been run
   yet".

### DOC1

- [terminal.md](../internals/terminal.md): Codex ships on; the eight events; bounded bodies;
  subagent drop; the wrapper's bypass and its runtime switch; the composed-command fallback;
  the RISK1 result in one sentence with a link to the spec. Rewrite "Codex lifecycle hooks own
  its turn state" and "Claude commands stay unchanged" in place.
- `CHANGELOG.md` at merge.

## Tasks

### 0. Re-baseline (no commit)

- Rebase on `main`; re-read slices 1–2 "Decided alone"; check names in this plan.

### 1. RISK1 check (no code commit; spec edit on `main`)

- As above. Record the commands and the observation in the handoff and the spec.

### 2. DEF1 step 4 — `feat(settings)`

- Ladder entry and default flip; tests: revision 3 with `codex: false` → on, Claude and opencode
  kept; revision 4 with `codex: false` → off; fresh → claude and codex on.

### 3. CX1 hooks, endpoint and map, tty guard — `feat(hooks)`

- The eight events, the bounded script body, the endpoint's allowlist and `agent_id` drop, the
  map entries, and the daemon tty guard (script `X-Deck-Tty`, `ttyFor` in main).
- Tests:
  - `codex-hooks.test.ts`: an existing file with Deck's four old groups and user groups gains
    the four new events with matchers; no existing group or handler index moves; off removes
    only Deck's handlers;
  - script tests: a `PostToolUse` with a 1 MiB `tool_response` posts a small body with event,
    session, turn and tool; a top-level `agent_id` is forwarded so main can drop it, while an
    `agent_id` nested in `tool_input` is not and the root event survives; `Stop` forwards
    stdin;
  - `hook-request.test.ts`: `PostToolUse` without `turn_id` refused; `SessionEnd` without
    `turn_id` accepted; any post with `agent_id` refused;
  - `agent-signal-map.test.ts` and `agent-attention.test.ts`: request_user_input and
    PermissionRequest → requested; PostToolUse clears it; a retired turn's PostToolUse is
    refused;
  - the tty guard tests listed under the daemon section above, including a chain whose host
    `comm` is a platform binary name (`codex-x86_64-unk`, truncated) and one with a full path.

### 4. CX2 wrapper and composed commands — `feat(shell)`

- Wrapper branch, runtime marker from `codex-integration.ts`, `agent_signal_config` fields,
  `launch-augment.ts` rules, `--no-daemon` on the interactive forms, and the env strip for
  daemon commands.
- Tests: wrapper against a fake `codex` whose `--help` does or does not list the flag — adds
  both flags, does not duplicate the bypass, ignores the flag after `--`, adds nothing when the
  marker is absent, adds nothing for an old Codex; `launch-augment.test.ts` for the same four
  cases on composed commands plus the bootstrap-present case; a tab-manager test where the
  config's bypass answer changes after a Signals sync and the next composed launch follows it;
  the IPC contract test; `--no-daemon` for bare, `resume` and `fork`, never for `agents`,
  `--remote`, `exec` or `review`, never doubled, absent for a Codex whose `--help` lacks it;
  the daemon-command env strip on both paths.

### 5. Living docs — `docs(terminal)`

## E2E gate

Required. Same harness as slices 1–2 (scratch `userData`, `playwright-core`, env stripped of the
parent pane's `DECK_*`/`TERM_PROGRAM*`, real `codex` and `claude`). Snapshot
`~/.claude/settings.json`, `~/.codex/hooks.json` and `~/.codex/config.toml` before. Flows:

1. **Fresh default.** Settings → Agents shows Claude and Codex on, opencode off;
   `~/.codex/hooks.json` holds the scratch script's eight handlers appended after every
   existing group, with no click.
2. **Typed codex, no review.** Type `codex` in a pane: no "Hooks need review"; `ps -o args` of
   the pane's foreground process shows `--no-daemon --enable hooks
   --dangerously-bypass-hook-trust` (in whatever order the wrapper uses); the pane's codex has
   no socket to the shared daemon (`lsof -U`); the rail classifies the pane as Codex.
Observe as in slice 2: a renderer capture of `hook:event` beside the pane's rail row
(`data-state`, `data-confidence`). `paneSignal` draws `requested` and an unacknowledged
`completed` both as `asked`.

3. **Turn states.** Submit a prompt: `UserPromptSubmit` captured, the row reads
   working/explicit; at `Stop`: `asked`; focus the pane to acknowledge: `done`.
4. **Approval without BEL.** Ask for a command outside the sandbox so Codex asks for approval:
   `PermissionRequest` captured and the row reads `asked`; approve: `PostToolUse` captured and
   the row reads working; at `Stop`: `asked`, then `done` once acknowledged. No standalone bell
   fires during the wait (the `tui.notification_condition` augmentation is gone): count xterm's
   `onBell` events for the pane ([pane.ts](../../src/terminal/pane.ts)), not raw `\x07` bytes —
   Codex ends its OSC 0 title updates with BEL while waiting
   (`codex-rs/tui/src/terminal_title.rs:103-108`). Keep the pane focused and make sure the
   tester's own `config.toml` does not set `tui.notification_condition = "always"`
   (`codex-rs/tui/src/tui.rs:116-120`), or Codex rings regardless of Deck.
5. **Nesting.** In a Claude pane, have Claude run `codex exec "say hi"` from its Bash tool: no
   false done and no session change on the Claude pane (NEST1 with Codex hooks now on by
   default).
6. **Off.** Switch Codex Signals off; type `codex` again: no added flags (neither the bypass nor
   `--no-daemon`) in `ps -o args`; the
   scratch handlers leave `~/.codex/hooks.json`.
7. **Cleanup.** Switch Claude Signals off too (flow 1 turned it on by default) and wait for
   both reconciliations; remove only the `hooks.state` entries and the project-trust entry the
   run added for scratch paths from `~/.codex/config.toml`; then `diff` all three files against
   the snapshots (hard stop 4).

## Verification

- Tests beside changed files and lint before each commit; `scripts/` and `src/styles/` before
  the merge; `npm run build` and `npm run electron:build` before the E2E; Codex CLI reviews the
  slice diff read-only and its blockers are fixed before the merge.

## Slice end

1. Rebase, check the diff's paths against peer sessions' uncommitted files, fast-forward `main`
   (`git -C <primary> merge --ff-only feat/agent-status`); a blocked ff is a hard stop.
2. `CHANGELOG.md` on `main` (`docs(changelog)`).
3. Mark slice 3 Done in the spec's table with the commits; RISK1 result already in the spec.
4. Keep the worktree for slice 4. Do not push.

## Risks

- **RISK1** — accepted by the owner; this slice records what the check showed.
- **The `--help` probe per launch** adds about 12 ms; a cached answer that is stale after a
  Codex upgrade would either fail the launch (flag removed) or skip the bypass (flag added).
- **Codex groups appended after the owner's** keep their own trust indices; a user who edits
  `hooks.json` above Deck's groups shifts them, and the bypass covers the review.

## Handoff

2026-10-12 — **paused at hard stop 0** (the shared-daemon precondition needs the owner's
choice). Slices 1 and 2 are on local `main` (`0af3ea6a`), not pushed. The worktree
`../../spacevibe-deck-worktrees/agent-status` and branch `feat/agent-status` stay open for
slices 3–4, so the queue runs past today; that is the reason it stays open overnight.

- **Task 0 (re-baseline) done.** Names unchanged: `electron/agent-shell/`, `DECK_AGENT_ID`,
  `DECK_AGENT_NESTED`, generation `<paneId>:<agent>`. Slice 2 left a reusable depth-aware
  scanner: `BOUNDED_BODY_AWK` in
  [claude-hooks-file.ts](../../electron/agent-hooks/claude-hooks-file.ts) (not exported yet;
  64 KiB prefix, `LC_ALL=C awk`, depth-1 strings) — export or move it rather than writing a
  second one; it must also return `turn_id`. The DEF1 ladder is a `revision → agent` table in
  [signal-adapter-choice.ts](../../src/settings/signal-adapter-choice.ts): add `4: "codex"`.
  Hook-script guard lines read variables as `${VAR-}` (an inherited `set -u` must not break
  them); new script code follows that.
- Codex review: READY on round 7, with the owner decision excluded by design.
- Next step once the owner picks (a), (b) or (c): record the choice and the alternatives
  turned down at the top of this plan and in the spec's parity table, then task 1.
- **2026-10-12, later: the owner chose (a).** Recorded in the daemon section above (with the
  options turned down) and in the spec's Decisions and parity table. The tty guard and the
  daemon-command env strip ship whatever the choice; they now sit in tasks 3 and 4. Spec
  decision 4 and parity row: `00aa575f`.
- **Task 1 (RISK1) done, no hard stop 3.** Result written into the spec's RISK1 (`8398d5d7`):
  trusted folder without the bypass skips the new hook; with the bypass it runs unreviewed; a
  hook disabled in `config.toml` stays disabled under the bypass; a never-trusted folder's
  hooks do not run under `sandbox_mode = "read-only"`; the owner's `danger-full-access` config
  makes the first `codex exec` auto-trust the folder, after which the bypass runs its hooks.
  `codex exec` needs stdin closed (`< /dev/null`) or it waits on "Reading additional input
  from stdin". `~/.codex/config.toml` restored byte-identical after each run.
- Plans 3 and 4 re-reviewed by Codex against the merged code: one blocker each (platform
  binary names for the tty guard; opencode signals need `agent: "opencode"`), both fixed.

- **Merged** to local `main` by fast-forward, 2026-10-12: `4c2eff1f` DEF1 rung 4, `c6ac3081`
  eight Codex hooks + bounded bodies + tty guard, `8ca3d770` empty-group disable, `13d23db0`
  wrapper flags/`--no-daemon`/marker/config/launch-augment, `d55f6ae6` docs, `f70af92d`,
  `6822e07a`, `ceb07976`, `cb1027d4`, `a6074a89` review fixes. Changelog `399c5ae8` (built
  from `HEAD:CHANGELOG.md` through the index, because a peer session holds an uncommitted
  CHANGELOG hunk — that hunk is still uncommitted in the working copy), Done mark `72ea87fa`.
  Not pushed. Local `main` and `origin/main` have diverged (74 / 38), as before this queue.
- **Gates:** oxlint and prettier clean; `scripts/` + `src/styles/` + tests beside the changed
  files: 48 files, 762 passed / 1 failed (`scripts/updater-smoke.test.ts`) on the final head at
  load average ~70–200 (other sessions' builds and an OBS recording). The failing test changes
  from run to run (`updater-smoke`, `electron-dev-build`, `verify-electron-monaco-smoke-package`),
  each passes alone, the branch touches nothing under `scripts/`, and a pristine copy of local
  `main` (`git archive`, no slice 3) failed the same two under the same load; a copy of
  `origin/main` `f03dc8ca` passed once. After the rebase: `scripts/` + `src/styles/` 299/300
  with one such flake. `npm run build` and `npm run electron:build` exit 0.
- A real flake found and fixed in this slice's tests: the owner's running Deck's dev-server
  scanner probes every loopback port with `HEAD /`, which landed in the script tests'
  listener (`6822e07a` counts only posts with a pane header).
- **E2E (Electron, scratch `userData`, real Codex 0.162.1 and Claude 2.1.296):** (1) fresh
  default: Claude and Codex signals on, OpenCode off; the scratch script's eight handlers
  appended after every existing group with matchers. (2) typed `codex`: process args
  `/Users/kyantran/.local/bin/codex --no-daemon --enable hooks --dangerously-bypass-hook-trust`,
  no "Hooks need review", no socket to the shared daemon (`lsof -U`), rail "Codex". (3)
  `SessionStart` → idle/explicit, `UserPromptSubmit` → working/explicit, `Stop` → asked,
  acknowledged → done (the tty guard accepted the pane's posts). (4) `codex -a on-request -s
  read-only`: `PermissionRequest (Bash)` → asked; approved → `PostToolUse` → working; `Stop` →
  asked → done; 0 standalone bells. (5) a Claude pane ran `codex exec`: only the outer Claude's
  hooks reached the pane, no "previous occupant" drop, ids kept. (6) Codex signals off via
  Settings: the marker and the scratch handlers are gone; a typed `codex` runs with no added
  flags. (7) Claude off; the three config files differed only by the scratch install's own
  changes (statusLine rewrite, a trailing newline, the scratch folder's trust) and were
  restored byte-identical. Final head re-checked: `codex --version` through the wrapper,
  flags present, hooks arrive.
- **Codex review:** 5 rounds — round 1 MEDIUM (disable shifting hook indices, pre-existing,
  now on the default path), round 2 four MEDIUMs (`queue` and other daemon commands, `env -u`
  for csh, re-probe after a Codex upgrade, marker removal order), round 3 one MEDIUM
  (notification fallback in wrapped panes), round 4 one MEDIUM (probe retry after a timeout);
  all fixed; round 5 SHIP.

Decided alone (from the commits, the code and the implementing agents' reports):

- One scanner for both CLIs in `electron/agent-hooks/bounded-body-awk.ts`; the Codex script
  forwards a top-level `agent_id` as a marker so main drops it, and only `Stop` forwards stdin.
- tty guard: at most four `ps` levels, host is `codex` or `codex-*` by basename; header
  `X-Deck-Tty`, compared in `validateHookHead` with `ttyFor(paneId)`.
- Disable keeps an emptied Deck group as `{"hooks": []}` unless it is the last group; a later
  enable refills it (Codex 0.162 accepts empty groups and still counts their index — checked
  in source and in a real run).
- Launch forms live in `src/lib/codex-launch-form.ts`: `--no-daemon` for bare/prompt, `resume`,
  `fork`; daemon group `agents`, `app-server`, `remote-control`, `queue`, `archive`,
  `unarchive`, `delete`, `--remote` (no flags, pane credentials cleared — `unset` in the
  wrapper, `env -u` in composed commands).
- The wrapper probes `"$real" --help` on every launch (about 12 ms) rather than caching; the
  runtime marker lives under `<userData>/agent-shell/` and is removed first on disable.
- Main's capability probe (`electron/agent-shell/codex-capabilities.ts`) re-probes when the
  binary changes on disk and retries a failed probe at most every 30 seconds.
- Marker file `<userData>/agent-shell/codex-signals-on`; `agent_signal_config` fields
  `shellBootstrap`, `codexBypassHookTrust`, `codexNoDaemon`; value-taking Codex options live in
  one constant `CODEX_VALUE_OPTIONS` in `src/lib/codex-launch-form.ts` (update it if Codex adds
  one, or the next word reads as a subcommand).
- `--enable hooks` is always added and never de-duplicated (`--enable` is repeatable).
- `archive`, `unarchive` and `delete` joined `queue` in the daemon group: they share
  `start_app_server_for_session_command`, which the bypass would push off the daemon.
- On re-enable Deck reuses the first `{"hooks": []}` group of an event, so it can refill a
  user's own empty group; harmless, and it empties again on the next disable.
- Binary identity for re-probing is `mtimeMs:size:ino` of the probed path.
- Behaviour change: a pane with the bootstrap running an old Codex (no bypass) no longer gets
  the `-c tui.notification_condition=always` bell fallback — `launch-augment` leaves wrapped
  panes to the wrapper, which adds nothing for that Codex.
- The script-test listener counts only POSTs with a pane header: the owner's running Deck's
  dev-server scanner probes every loopback port with `HEAD /`.

What the E2E did not walk (unit tests only): the composed-command path without a bootstrap,
`queue` and the other daemon commands, the `env -u` prefix, the probe retry and re-probe, and
the empty-group disable against a `hooks.json` with user groups after Deck's. The walked flows
ran on `b5f23af8`; the final head was sanity-checked (flags present, hooks arrive).
