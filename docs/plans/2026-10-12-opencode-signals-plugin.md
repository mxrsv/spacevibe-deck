# opencode Signals through a plugin, on by default (slice 4)

Started 2026-10-12. Status: done 2026-10-12 (merged to local main, not pushed).

- **Spec:** [Agent status from hooks, on by default](../specs/2026-10-11-agent-status-hooks-by-default.md),
  slice 4. Requirements: **DEF1** (opencode), **OC1**, **SUB1** (opencode), **DOC1**. This plan
  does not repeat them.
- **Builds on:** [slice 1](2026-10-11-shell-bootstrap-wrappers.md) (the opencode wrapper under
  `electron/agent-shell/`, `DECK_AGENT_ID`, `DECK_AGENT_NESTED`, generation per pane and agent),
  [slice 2](2026-10-12-claude-signals-default.md) (the DEF1 ladder) and
  [slice 3](2026-10-12-codex-signals-default.md) (the wrapper's runtime Signals marker and the
  `agent_signal_config` fields). Before code, re-read their "Decided alone" lists and the merged
  `main`; fix this plan first if a name moved, and record why.
- **Host:** Electron on macOS and Linux. Windows, shells without a bootstrap and a typed
  absolute path stay inferred (OC1 accepts the coverage loss). Tauri gets no new host command.
- **Plan location:** gitignored, primary checkout only; edit by absolute path from the worktree.
- **Worktree:** `../../spacevibe-deck-worktrees/agent-status` on `feat/agent-status`; this slice
  ends by removing it and deleting the branch.

## Operating contract

**Decided — do not re-ask.**

- The spec's decision 3 (Superset's plugin route, not a port), OC1's accepted coverage loss and
  RISK4/RISK5, approved 2026-10-11; the one-session queue decision of 2026-10-12.
- Every approach choice in this plan once its Codex review passes.

**Decide alone, then record** (one line of reason each, under Handoff):

- the plugin's file name, export name and the wire event names it posts;
- where the plugin directory lives under `<userData>/agent-shell/`;
- the new endpoint path's name;
- whether the `server` source value survives as a type once nothing produces it;
- test shape, commit order, comment and doc wording.

**Hard stops:**

1. opencode 1.18 on the owner's machine does not load a plugin from `OPENCODE_CONFIG_DIR`, or
   needs a dependency install to load it (Superset's route would not work as the spec assumes).
2. An opencode pane is no longer classified as opencode, or the wrapper stops `exec`ing.
3. The plugin would need to post anywhere but `127.0.0.1` or carry more than the bounded fields
   below (RISK4).
4. Removing the `--port` route would remove something other than the Signals attachment (for
   example, a resume or session-history path that reads opencode's server).
5. The change would touch PTY ownership, the window coordinator, tab materialization, layout or
   close/quit coordination.
6. A red gate from this slice that cannot be fixed inside it (another session's red gate is
   attributed against pristine `origin/main`, not fixed).
7. Pushing.

## Approach

### DEF1 — ladder step 5

- `signal-adapter-choice.ts`: add `5 → opencode`; `SIGNAL_ADAPTERS_REVISION` becomes 5;
  `DEFAULT_SETTINGS.agentSignalAdapters.opencode` becomes `true`.

### OC1 — the plugin

- **Files.** Provisioning (slice 1's `provision.ts`) also writes
  `<userData>/agent-shell/opencode/plugin/<deck plugin>.js`, Superset's layout
  (`OPENCODE_CONFIG_DIR` → a directory with `plugin/`). The plugin is a template string
  rendered in `electron/agent-shell/`, beside the wrappers, with a test.
- **Wrapper.** When the runtime marker for opencode is present (slice 3's mechanism,
  maintained by a small opencode integration in `electron/agent-hooks/` whose `sync` follows the
  Signals switch), export `OPENCODE_CONFIG_DIR=<userData>/agent-shell/opencode`, overwriting an
  inherited value as Superset does (`agent-wrappers-claude-codex-opencode.ts:379-384` @
  `desktop-v1.37.0`; RISK5), then `exec`. Marker absent → slice 1's plain pass-through.
- **Plugin behaviour** — Superset's `opencode-plugin.template.js` @ `desktop-v1.37.0`, with
  these differences:
  - **Guard.** Return `{}` unless `DECK_PANE_ID`, `DECK_HOOK_TOKEN` and `DECK_HOOK_PORT` are
    set, `DECK_AGENT_NESTED` is empty and `DECK_AGENT_ID` is `opencode`. A nested opencode
    (slice 1 marks it) never speaks for the pane.
  - **Transport.** `fetch("http://127.0.0.1:<port>/hook/opencode")` with the `X-Deck-Pane` and
    `X-Deck-Token` headers and a 2-second abort; every failure swallowed. No shell-out, no
    other host.
  - **Body.** `hook_event_name`, `session_id`, and for an error a capped message — nothing
    else.
  - **Events** (root session only; Superset's child filter: `parentID` on `session.created`,
    `client.session.list()` lookup otherwise, unknown → child):
    - `session.created` (root) → `SessionStart`; `session.deleted` (root) → `SessionEnd`;
    - `session.status` busy (and legacy `session.busy`) on idle→busy → `Start`;
    - `session.status` idle / `session.idle` on busy→idle → `Stop`;
    - `session.error` → `Failed` with the message;
    - `permission.asked`, `question.asked` and the legacy `permission.ask` callback →
      `PermissionRequest`;
    - `permission.replied` → `PermissionReplied` (Deck addition: OC1 lists "permission
      replied").
  - Events are queued in arrival order (Superset's `enqueue`).
  - **Root switch.** Superset lets a new busy root B replace an idle root A
    (`opencode-plugin.template.js:109-127`). Deck's generation check refuses a non-`session`
    signal for a session other than the pane's current one (main's `nextPaneSession` in
    [hook-request.ts](../../electron/agent-hooks/hook-request.ts); the renderer's
    `noteContract` in [agent-attention.ts](../../src/terminal/agent-attention.ts)), so
    `Start(B)` alone would be dropped and B would never be the pane's session. When the plugin
    adopts a new root, it posts `SessionStart(B)` before `Start(B)`.
- **Endpoint.** [hook-request.ts](../../electron/agent-hooks/hook-request.ts) accepts a third
  path for opencode with the same head checks and the 64 KiB cap; `parseHookBody` for opencode
  accepts only the seven names above and a safe `session_id`. [hook-server.ts](../../electron/agent-hooks/hook-server.ts)
  emits `agent: "opencode"`, `source: "hook"`; generation per pane and agent (slice 1) applies.
  [main.ts](../../electron/main.ts)'s delivery gate adds the opencode integration's `enabled()`.
- **Map.** [agent-signal-map.ts](../../src/lib/agent-signal-map.ts): opencode hook events —
  `SessionStart` → `session`; `Start` → `working`; `Stop` → `completed`; `Failed` → `error`;
  `PermissionRequest` → `requested`; `PermissionReplied` → `answered`; `SessionEnd` → nothing.
  The session id each carries is what
  [live-session-state.ts](../../src/ui/sessions/live-session-state.ts) reads.
  `contractSignalOf` today keeps `agent` only for Codex, and slice 1's `noteContract` drops a
  hook signal with no `agent` on a pane whose label is not `claude` — so an opencode hook
  signal must carry `agent: "opencode"`, and `noteContract` drops it on a pane whose label is
  known and not `opencode` (mirroring the Claude and Codex checks). Test map → tracker: an
  opencode `Start` on an opencode pane is accepted (phase working, session set); on a Claude
  pane it is dropped.
- **SUB1.** The plugin's root filter is the only producer; child sessions post nothing.
  `hook-server`/`hook-request` and `agent-attention` tests (where the generation lives; the
  map holds no current session) assert that an opencode event for a non-current session is
  dropped, and that A → `Stop(A)` → `SessionStart(B)` → `Start(B)` → … → back to A is
  accepted end to end.

### Removing the `--port`/SSE route

All of it, in one commit, with D8 doc anchors:

- `electron/agent-hooks/opencode-client.ts` and `opencode-events.ts` (with their tests);
- the `opencode_attach` channel in [channels.ts](../../electron/ipc/channels.ts) and its
  handler in [register-agent-signals.ts](../../electron/ipc/register-agent-signals.ts) (with its
  test), and the preload allowlist entry if one exists;
- `opencodeAttach` in [agent-signals-host.ts](../../src/host/agent-signals-host.ts) and its
  test;
- `needsOpencodePort`, `AugmentContext.opencodePort` and the opencode branch of
  [launch-augment.ts](../../src/lib/launch-augment.ts) (augment adds nothing for opencode);
- the attach path in [tab-manager.ts](../../src/terminal/tab-manager.ts),
  `tab-manager-types.ts` and the two tab-manager tests that cover it;
- `opencodeClients` in `main.ts` (construction and `detach` on unregister);
- `scripts/electron-ipc-contract.test.ts` expectations;
- the `--port` comment in [opencode.ts](../../src/lib/agents/opencode.ts);
- every doc mention (`grep -rn "opencode-client\|opencode-events\|opencode_attach\|--port"
  docs AGENTS.md README.md`).

`electron/resume/opencode*.ts` (session history and resume) reads opencode's database, not its
server, and stays.

### DOC1

- [terminal.md](../internals/terminal.md): all three adapters ship on; opencode reports through
  Deck's plugin loaded via `OPENCODE_CONFIG_DIR`; what stays inferred; RISK5 in one line.
  Rewrite the opencode passages in place.
- [traps.md](../internals/traps.md): inside a Deck pane a user's own `OPENCODE_CONFIG_DIR` is
  replaced while opencode Signals is on.
- `CHANGELOG.md` at merge.

## Tasks

### 0. Re-baseline and prove plugin loading (no commit)

- Rebase on `main`; re-read slices 1–3 "Decided alone".
- Hard stop 1 check, before any code: in scratch, write a one-file plugin that appends a line to
  a scratch file on `session.created`, point `OPENCODE_CONFIG_DIR` at its parent, run
  `opencode run "say hi"` with every `DECK_*` stripped, and confirm the line. Also print the
  event types it sees for a short session with one tool call, to fix the wire names against
  1.18.34 rather than against Superset's comments.

### 1. DEF1 step 5 — `feat(settings)`

- Tests: revision 4 with `claude: false, codex: false, opencode: false` → opencode on, Claude
  and Codex stay off; revision 5 with `opencode: false` → off; fresh → all three on.

### 2. Plugin, wrapper and endpoint — `feat(hooks)`

- Tests:
  - the plugin under Node with a fake `client` and a local listener, fed a recorded event
    sequence: root busy → idle posts `Start` then `Stop`; a child session's events post
    nothing; `permission.asked` and `question.asked` post `PermissionRequest`; a nested env
    posts nothing; no post leaves `127.0.0.1`;
  - wrapper: marker present exports `OPENCODE_CONFIG_DIR` (overwriting one set by the caller),
    marker absent leaves the environment alone;
  - `hook-request.test.ts` for the new path and its event allowlist;
  - `agent-signal-map.test.ts` for the seven names.

### 3. Remove the port route — `refactor(hooks)`

### 4. Living docs — `docs(terminal)`

## E2E gate

Required. Same harness as slices 1–3 (scratch `userData`, `playwright-core`, env stripped of the
parent pane's `DECK_*`/`TERM_PROGRAM*`, real `opencode`). Snapshot `~/.claude/settings.json`,
`~/.codex/hooks.json` and `~/.codex/config.toml` before (opencode writes none of them; the
Claude and Codex defaults do, and flow 6 removes those). Flows:

1. **Fresh default.** Settings → Agents shows all three Signals on.
2. **Typed opencode.** Type `opencode` in a pane: the rail classifies it as opencode; submit a
   prompt: the captured `hook:event` shows `Start`, the pane's rail row reads working/explicit,
   then `asked` at `Stop` and `done` once the pane is acknowledged.
3. **Requested.** In a scratch workspace whose `opencode.json` sets `"permission": { "bash":
   "ask" }`, ask for a shell command: requested; approve: back to working, then done.
4. **Focus, not Resume.** With that session live, the session list / launch page offers Focus
   for it, not Resume.
5. **Off.** Switch opencode Signals off and type `opencode` in a new pane: no state beyond the
   inferred floor; `OPENCODE_CONFIG_DIR` is not Deck's inside it.
6. **Cleanup and config check.** Flow 1 turned Claude and Codex on by default, so switch both
   off too and wait for their reconciliations; remove only scratch-path `hooks.state` and
   project-trust entries from `~/.codex/config.toml`; then the three files match their
   snapshots except for changes attributable to Claude Code or Codex themselves.

## Verification

- Tests beside changed files and lint before each commit; `scripts/` and `src/styles/` before
  the merge; `npm run build` and `npm run electron:build` before the E2E; Codex CLI reviews the
  slice diff read-only and its blockers are fixed before the merge.

## Slice end

1. Rebase, check the diff's paths against peer sessions' uncommitted files, fast-forward `main`
   (`git -C <primary> merge --ff-only feat/agent-status`); a blocked ff is a hard stop.
2. `CHANGELOG.md` on `main` (`docs(changelog)`).
3. Mark slice 4 Done in the spec's table with the commits; mark the spec's status accordingly.
4. `git worktree remove ../../spacevibe-deck-worktrees/agent-status` and
   `git branch -d feat/agent-status`. Do not push.

## Risks

- **RISK4** — Deck code runs inside opencode: guard first, loopback only, no shell-out.
- **RISK5** — the user's `OPENCODE_CONFIG_DIR` is replaced inside Deck panes while Signals is on.
- **Coverage loss** — a composed opencode on Windows or in a shell without a bootstrap no longer
  attaches through a port; it stays inferred (accepted in OC1).

## Handoff

2026-10-12 — worktree `../../spacevibe-deck-worktrees/agent-status`, `feat/agent-status`;
slices 1–3 merged to local `main` (`72ea87fa`).

- **Task 0 done, no hard stop 1.** Re-review against the merged code (Codex): READY after one
  fix (`agent: "opencode"` must survive `contractSignalOf`). Slice 3 left the pattern to copy: a
  runtime marker under `<userData>/agent-shell/`, created on enable and removed first on
  disable (`codex-integration.ts`), and a wrapper branch gated on it
  (`electron/agent-shell/codex-wrapper-branch.ts`). The DEF1 ladder takes `5: "opencode"`.
- **Plugin loading proven** on opencode 1.18.34 with every `DECK_*` stripped: a one-file
  plugin in `<dir>/plugin/probe.js` with `OPENCODE_CONFIG_DIR=<dir>` loaded with no dependency
  install. `opencode run` with a Bash call showed `session.created` (root: empty
  `info.parentID`), `session.status` busy/idle, `session.idle`; a folder whose
  `opencode.json` sets `"permission": { "bash": "ask" }` showed `permission.asked` and
  `permission.replied` (`opencode run` auto-rejects). The legacy `permission.ask` callback
  did not fire. Probe at `/tmp/agent-status/oc-probe/`.
- Tasks 1–3 by one Sonnet agent: `a2725d63` DEF1 rung 5, `c5a1332b` plugin + wrapper +
  endpoint + map + tracker, `d09ae32c` port route removed (−960 lines). Task 4 docs
  `ba837358`. A side fix in the same branch: `2fd0c325` gives the Claude hook's curl
  `--noproxy '*'` (the slice found that a proxy variable routes a loopback post, and the pane
  token with it, through the proxy; the Codex script already had the flag).
- **Gates (head `d09ae32c`):** oxlint and prettier clean; `scripts/` + `src/styles/` + tests
  beside the changed files: 42 files, 713 passed / 1 skipped; `npm run build` and
  `npm run electron:build` exit 0.
- **E2E (Electron, scratch `userData`, real opencode 1.18.34):** (1) fresh install: all three
  signals on; `<userData>/agent-shell/opencode/plugin/deck-signals.js` and the
  `opencode-signals-on` marker present. (2) typed `opencode`: the process is the exec'd real
  binary with `OPENCODE_CONFIG_DIR=<userData>/agent-shell/opencode` and
  `DECK_AGENT_ID=opencode`; a prompt gave `SessionStart` + `Start` → working/explicit, `Stop`
  → asked → done after acknowledging. (3) the workspace's `opencode.json` sets bash to ask:
  `PermissionRequest` → asked; approved → `PermissionReplied` → working; `Stop` → asked →
  done. (4) Focus instead of Resume: Session history lists Claude and Codex only
  (`SessionAgent` in `electron/sessions/model.ts`), so there is no opencode entry to focus;
  what the check stands for holds — the pane's journal `sessionId` is the plugin's root
  session (`ses_ecff1ac1…`), the id `live-session-state.ts` matches on. (5) opencode signals
  off in Settings: marker gone; a new `opencode` has no `OPENCODE_CONFIG_DIR` and posts
  nothing; the row stays inferred. (6) Claude and Codex off too; the three config files
  differed only by the scratch install's statusLine rewrite and a trailing newline, and were
  restored byte-identical.

- **Codex review:** the first two whole-slice runs stalled (no output for 30–40 minutes) and
  were stopped; split into two medium-effort runs: one MEDIUM in the settings UI (OpenCode's
  switch still live on Windows) and two in the plugin (a root switch after Signals was off
  left the session stuck; `question.replied`/`question.rejected` were ignored), plus a docs
  path. All fixed in `48216194`; round 2 SHIP. The spec's OC1 still names
  `needsOpencodePort` in its "Today …" sentence, which records the state when it was written.
- **Final gates (`48216194`):** oxlint and prettier clean; `scripts/` + `src/styles/` + tests
  beside the changed files: 44 files, 763 passed / 1 skipped; `npm run build` and
  `npm run electron:build` exit 0; a final E2E on that build: `SessionStart`, `Start`, `Stop`
  reach the pane; config files restored byte-identical.
- **Closed 2026-10-12:** fast-forwarded `main` to `48216194`; changelog `8037e8e1` (written
  through the index, because a peer session still holds an uncommitted CHANGELOG hunk); spec
  Done mark `44a3f680`. Worktree removed and `feat/agent-status` deleted. Not pushed.

Decided alone (from the implementing agent's report):

- Plugin `deck-signals.js` (export `DeckSignalsPlugin`) under
  `<userData>/agent-shell/opencode/plugin/`, written by provisioning at boot; marker
  `agent-shell/opencode-signals-on` owned by `opencode-integration.ts` with the delivery gate;
  endpoint `/hook/opencode`; wire names `SessionStart`, `SessionEnd`, `Start`, `Stop`,
  `Failed`, `PermissionRequest`, `PermissionReplied`.
- Transport is a raw `node:net` socket to `127.0.0.1`, not the plan's `fetch`: inside opencode
  `fetch` and `node:http` both honour `HTTP_PROXY` (checked: nothing arrived, and the pane token
  would go to the proxy). The load-time guard also requires header-safe pane and token values.
- The event hook returns before the post completes, so opencode never waits on Deck.
- The wrapper does not export `OPENCODE_CONFIG_DIR` for a nested run (`DECK_AGENT_NESTED`
  set), so an inner opencode keeps what the outer one had — narrower than the plan's
  "overwrite an inherited one".
- The `server` contract source is removed everywhere (map, tracker, `HookEventPayload`,
  `parseHookEvent`), since nothing produces it any more.
- Two tab-manager tests that held arming with a delayed `opencodeAttach` now hold it with a
  delayed Codex `signalConfig`.
