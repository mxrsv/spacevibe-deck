# Claude Signals on by default (slice 2)

Started 2026-10-12. Status: done 2026-10-12 (merged to local main, not pushed).

- **Spec:** [Agent status from hooks, on by default](../specs/2026-10-11-agent-status-hooks-by-default.md),
  slice 2. Requirements: **DEF1** (claude), **CL1**, **INT1**, **DOC1**. This plan does not
  repeat them.
- **Builds on:** [slice 1](2026-10-11-shell-bootstrap-wrappers.md) — `electron/agent-shell/`,
  `DECK_AGENT_ID`, `DECK_AGENT_NESTED`, the nesting guard at the top of both hook scripts and
  generation keyed by pane and agent. Before code, re-read slice 1's "Decided alone" and the
  merged `main`; if a name or path moved, fix this plan first and record why under Handoff.
- **Host:** Electron on macOS and Linux. The renderer half (INT1, the map, the latch rule)
  reaches Tauri too, where no hook fires, so it is inert there. Windows stays inferred.
- **Plan location:** gitignored, primary checkout only. A session in the worktree edits it by
  absolute path.
- **Worktree:** `../../spacevibe-deck-worktrees/agent-status` on `feat/agent-status`, shared by
  slices 1–4 (owner, 2026-10-12). Rebase it on `main` before the first task.

## Operating contract

**Decided — do not re-ask.**

- The spec's decisions and requirements, approved by the owner on 2026-10-11, and the
  one-session queue decision of 2026-10-12.
- Every approach choice in this plan once its Codex review passes (no separate owner approval,
  per the spec's operating contract).

**Decide alone, then record.** Record each under "Decided alone" in the handoff, with one line
of reason. Never write "Needs owner decision" for these:

- the revision-ladder data shape and function names in `signal-adapter-choice.ts`;
- the bounded-payload extraction details in the hook script (prefix size, field regex);
- the tool-name cap;
- the name of the interrupt callback between `pane.ts` and `tab-manager.ts`;
- test shape, commit order inside a task, wording of comments and docs.

**Hard stops — the only reasons to stop and ask:**

1. The revision rule cannot switch Claude on for an existing install without also changing a
   stored Codex or opencode value (DEF1 says every other agent keeps its stored value).
2. A Claude pane is no longer classified as Claude, or Claude's registry join breaks
   (AGENTS.md "process classification" fork).
3. The change would touch PTY ownership, the window coordinator, tab materialization, layout or
   close/quit coordination. INT1 reads a key in `pane.ts`; it must not change what the key
   writes to the PTY.
4. After the E2E switches Claude Signals off, `~/.claude/settings.json` still holds a command
   pointing at the scratch install's script, or `diff` against the snapshot shows a change not
   attributable to Claude Code itself or to the release Deck/Superset rewriting its own entries.
5. A red gate from this slice that cannot be fixed inside the slice. A red gate from another
   session is attributed in the handoff against a pristine `origin/main` run, and not fixed.
6. Work that belongs to slices 3–4 (Codex events or flags, the opencode plugin, their
   defaults).
7. Pushing.

## Approach

### DEF1 — a revision ladder, not a reset

Today `validateSignalAdapters` in [settings-schema.ts](../../src/settings/settings-schema.ts)
returns **all defaults** when the stored revision is not current, and `storedSignalAdapterOn`
in [signal-adapter-choice.ts](../../src/settings/signal-adapter-choice.ts) returns `false` for
anything that is not a current-revision object. A naive bump from 2 to 3 would therefore wipe
a stored `codex: true`, and main would register nothing on a fresh install (no settings file
yet) until the renderer saves.

- `signal-adapter-choice.ts` owns one pure resolver, used by both the renderer validator and
  main's `storedSignalAdapterOn`: `resolveSignalAdapters(settings: unknown): SignalAdapters`.
  - A ladder maps each revision above 2 to the one agent its slice switches on:
    `3 → claude` here; slice 3 adds `4 → codex`, slice 4 adds `5 → opencode`.
    `SIGNAL_ADAPTERS_REVISION` becomes the ladder's top (3 after this slice).
  - Stored revision `r` is a number with `2 <= r < current`: start from the stored booleans
    (a missing or non-boolean key takes the default) and force on each ladder agent for every
    revision in `(r, current]`. Nothing else changes.
  - `r === current` (or a larger number, from a newer build): the stored booleans are the
    user's choice.
  - Anything else — no settings file, no revision, revision 1 (the 1.1.x files DECK-102
    distrusts), a non-object: the defaults.
- `DEFAULT_SETTINGS.agentSignalAdapters` becomes `{ claude: true, codex: false, opencode: false }`
  in this slice. Slices 3 and 4 flip their own key.
- `storedSignalAdapterOn(settings, agent)` returns `resolveSignalAdapters(settings)[agent]`.
  Main's boot sync then registers Claude's hooks on a fresh install with no settings file.
- `signalAdaptersPatch` keeps stamping the current revision, so a switch flipped after the
  upgrade is stored as the user's choice.
- `signalChoicesAreCurrent` keeps its meaning (exactly current) for any caller still using it;
  remove it only if no caller remains.

### CL1 — three more Claude hooks, bounded

- [claude-hooks-file.ts](../../electron/agent-hooks/claude-hooks-file.ts): `CLAUDE_HOOK_EVENTS`
  gains `UserPromptSubmit`, `PostToolUse` and `PostToolUseFailure`. A per-event matcher table
  replaces the `Notification`-only special case: `Notification` keeps
  `permission_prompt|idle_prompt`; `PostToolUse` and `PostToolUseFailure` use `*`.
  [claude-user-settings.ts](../../electron/agent-hooks/claude-user-settings.ts) reads the same
  table, so the `--settings` document and the user-settings registration cannot drift.
- The hook script (after slice 1's nesting guard) keeps forwarding stdin untouched for the
  events it forwards today. For `UserPromptSubmit`, `PostToolUse` and `PostToolUseFailure` it
  posts a body it builds itself from **top-level** fields only: `hook_event_name`,
  `session_id`, `tool_name` (absent on `UserPromptSubmit`; optional) and, when present,
  `agent_id`.
  - Superset's first-match `json_field` (`notify-hook.template.sh:58` @ `desktop-v1.37.0`)
    also matches keys nested in `tool_input`/`tool_response`, so a tool argument named
    `agent_id` would read as a subagent. Deck uses a depth-aware scanner instead: a POSIX
    `awk` program that tracks string and nesting state and reads only depth-1 string values.
    It reads stdin to the end (Claude never sees a broken pipe); measure it on a 5 MiB
    payload and keep it under 300 ms, or bound it to a prefix if task 0 shows every needed
    key precedes the first nested value.
  - Required: event and session id. A missing required field posts nothing (never guess).
  - **Subagent events are dropped in the script** (SUB1): a top-level `agent_id` means the
    hook fired inside a subagent (Superset `notify-hook.template.sh:45-62`), and a background
    subagent's `PostToolUse` would otherwise flip a finished pane back to working.
  - The tool name is capped; the body stays well under `HOOK_MAX_BODY_BYTES`.
- [agent-signal-map.ts](../../src/lib/agent-signal-map.ts) `claudeKind`: `UserPromptSubmit`,
  `PostToolUse` and `PostToolUseFailure` → `working`.
- [agent-attention.ts](../../src/terminal/agent-attention.ts) `reduceContract`, `case
  "working"`: besides clearing `completed`, a `requested` whose `source` equals the signal's
  source is cleared (Superset's Start replaces its PermissionRequest). `warning` and `error`
  keep precedence. Registry-raised `requested` (source `registry`) is untouched — the registry
  poll clears its own.
- **A fresh hook phase outranks the output heuristic.** Today `gateAccepts` lets an
  `output-heuristic` transition rewrite a hook-set phase, and tab-manager's 3.2-second
  silence resync (`activityResync`) then latches an inferred `completed` mid-turn — the
  sequence `working/explicit → working/inferred → idle/completed` (Codex review,
  2026-10-12). Rule: while `phaseFromContract` is true and `phaseConfidence` is `explicit`,
  `gateAccepts` refuses `output-heuristic` transitions. `tick`'s 120-second freshness rule
  still hollows a silent contract phase, after which the heuristic resumes. OSC 9;4 is
  unaffected. Codex panes already skip the heuristic through `codexLifecycle`.

### INT1 — interrupt clears explicit work

- [pane.ts](../../src/terminal/pane.ts) already subscribes `term.onKey`. It reports an
  interrupt to its owner when `domEvent.key === "Escape"`, or `domEvent.ctrlKey` and
  `domEvent.key` is `c`, mirroring Superset's `useTerminalInterruptClear.ts:67`. It changes
  nothing about what is written to the PTY.
- The callback travels the existing pane-event path:
  [pane-lifecycle.ts](../../src/terminal/pane-lifecycle.ts) →
  [terminal-manager.ts](../../src/terminal/terminal-manager.ts) and its `ManagerCallbacks` in
  [terminal-manager-types.ts](../../src/terminal/terminal-manager-types.ts) →
  [tab-manager.ts](../../src/terminal/tab-manager.ts), which calls a new tracker method,
  `noteInterrupt(id)`.
- `noteInterrupt` acts only when the pane is hook-backed, judged by the **last contract
  signal**, not by whichever source set the phase last: an OSC 9;4 `working` after a hook
  `working` sets `phaseFromContract` to false while the turn is still the hook's (Codex review
  round 2). So the tracker keeps the kind of the last accepted contract signal for the pane's
  current session (`working` or `requested` arms the interrupt; `completed`, `interrupted`,
  `error` and a new `session` disarm it) — Superset's rule of "last event was Start or
  PermissionRequest". Armed and phase `working`, or attention `requested` from a contract
  source (`hook` or `server`; not `registry`, not the output heuristic): it sets phase `idle` with `hasRun: false` (as the
  existing `interrupted` reducer does — otherwise `paneSignal` in
  [agent-rail-model.ts](../../src/ui/agent-rail-model.ts) draws an idle pane with `hasRun` as
  `done`), clears that `requested`, raises no `completed`, and keeps `warning`/`error`. It
  leaves `sessionId`, the generation and `codexLifecycle` alone, so the next hook — a
  `PostToolUse`, or Codex's own `Interrupt` — overwrites the cleared state normally.

### DOC1

- [terminal.md](../internals/terminal.md) "The contract layer": "Every adapter ships off" goes.
  Claude ships on through DEF1's revision ladder; Codex and opencode stay off until slices 3
  and 4. Describe the bounded `UserPromptSubmit`/`PostToolUse*` posts, the working-clears-
  requested exception and the interrupt clear. Rewrite in place; no appended history.
- `CHANGELOG.md` entry at merge, on `main`.

## Tasks

### 0. Re-baseline (no commit)

- `git -C <worktree> rebase main`. Re-read the merged slice 1 code and its plan's "Decided
  alone"; adjust names here if they moved.
- Confirm `src/settings/settings-schema.ts`'s tests and `signal-adapter-choice` callers
  (`grep -rn "signalChoicesAreCurrent\|storedSignalAdapterOn" src electron`).
- Record real payloads, env stripped of every parent `DECK_*`: a scratch `--settings` file
  whose `PostToolUse` and `UserPromptSubmit` hooks `cat > <scratch>/<event>-$$.json`, run
  `claude -p` once with a plain tool call and once with a Task-tool subagent that calls a tool.
  Note where `session_id`, `hook_event_name`, `tool_name` and `agent_id` sit relative to the
  first nested value; the scanner's tests use these files (trimmed) as fixtures.

### 1. DEF1 ladder — `feat(settings)`

- Resolver, ladder, default flip, main's `storedSignalAdapterOn` on the resolver.
- Tests beside `signal-adapter-choice.ts` and `settings-schema.ts`:
  - fresh (`undefined`, `{}`) → claude on, codex off, opencode off;
  - revision 2 with `claude: false, codex: true` → claude on, codex stays true;
  - revision 2 with `opencode: true` → opencode stays true;
  - revision 3 with `claude: false` → claude off (the user's later choice);
  - revision 1 / missing revision with all `true` → defaults (DECK-102's rule still holds);
  - a newer revision (e.g. 9) → stored values as-is;
  - `storedSignalAdapterOn(undefined, "claude")` is true.
- Integration tests in `claude-integration.test.ts` / `codex-integration.test.ts` that encode
  "off by default" are updated in the same commit.

### 2. CL1 hooks and map — `feat(hooks)`

- Event list, matcher table, script branch for the three bounded events (depth-aware scanner,
  subagent drop), map entries, the working-clears-requested rule and the gate rule.
- Tests:
  - `claude-hooks-file.test.ts`: the document carries `UserPromptSubmit` without a matcher
    and `PostToolUse`/`PostToolUseFailure` with `*`;
  - `claude-user-settings.test.ts`: reconciliation adds and removes the new entries and keeps
    user groups in place;
  - script tests against a local listener (the shape slice 1 added): a `PostToolUse` stdin
    with a 1 MiB `tool_response` posts one body under 1 KiB holding the event, session id and
    tool name, and no `tool_response`; `{"hook_event_name":"UserPromptSubmit",
    "session_id":"s","prompt":"<200 KiB>"}` posts event and session, no prompt text and no
    tool name; a payload with no `session_id` posts nothing; a top-level `agent_id` posts
    nothing; a root `PostToolUse` whose `tool_input` holds `{"agent_id":"x"}` still posts; a
    `Stop` still forwards stdin;
  - `agent-signal-map.test.ts`: the three events map to `working`;
  - `agent-attention.test.ts`: working clears a hook `requested`, keeps a registry
    `requested`, keeps `warning`/`error`; an `output-heuristic` idle (and the silence resync's
    idle) between two hook `working` signals leaves the phase working/explicit and latches no
    `completed`; after `tick` hollows the phase the heuristic applies again.

### 3. INT1 — `feat(terminal)`

- `pane.ts` callback, `tab-manager.ts` wiring, `noteInterrupt`.
- Tests: `agent-attention.test.ts` — interrupt clears hook-backed working and `requested`,
  raises no `completed`, ignores inferred working on a pane with no contract signal, keeps
  error; a later `working` signal re-applies; hook `working` → OSC `working` → interrupt
  still clears (the arm survives a phase set by OSC); after `Stop` the interrupt does nothing. `agent-rail-model.test.ts` — the interrupted pane's `paneSignal` is `idle`, not
  `done`. A `pane` or `tab-manager` test that Escape and Ctrl+C reach the tracker and
  Cmd+C does not; extend `tab-manager.fixtures.ts` if the pane events interface grows.

### 4. Living docs — `docs(terminal)`

- DOC1 above. If `docs/user/` describes Signals as off by default, reword it in the shipped
  product's voice.

## E2E gate

Required (user-facing default change). Follow AGENTS.md: `playwright-core`, a scratch wrapper
that sets `userData` before requiring `dist-electron/electron/main.cjs`, a fresh scratch
`userData`, real `claude`. Launch Electron with the parent pane's `DECK_*` variables and
`TERM_PROGRAM*` stripped (`env -u …`), since this session itself runs inside a Deck pane.
Build first: `npm run build` and `npm run electron:build` in the worktree.

Before the run, copy `~/.claude/settings.json`, `~/.codex/hooks.json` and
`~/.codex/config.toml` to scratch. Flows:

1. **Fresh default.** No switch touched: Settings → Agents shows Claude Signals on, Codex and
   opencode off; `~/.claude/settings.json` holds this scratch install's nine guarded commands.
Observe with a renderer-side capture of `hook:event` (`window.__deckHost.listen`) beside the
pane's rail row (`data-state`, `data-confidence`). `paneSignal` draws both
`requested` and an unacknowledged `completed` as `asked`; tell them apart by the captured
event and by acknowledging the pane, after which a completion reads `done`.

2. **Explicit working.** Launch `claude` in a pane (an already-trusted cwd, or accept the trust
   dialog explicitly), submit a prompt: `UserPromptSubmit` is captured and the mark reads
   `data-state="working"` with `data-confidence="explicit"` within a second of submit, and
   stays explicit through a quiet stretch longer than 3.2 seconds.
3. **Asked → working → asked → done.** Ask for a tool call that needs permission: the mark
   reads `asked` (`PermissionRequest` captured); approve it: back to working (`PostToolUse`
   captured, CL1's clear); at `Stop`: `asked`; focus the pane to acknowledge: `done`.
4. **Large tool output.** Have Claude run a command printing more than 64 KiB (`seq 1 30000`):
   the `PostToolUse` for that call is captured, and working stays explicit.
5. **Interrupt (INT1).** During a long turn press Escape: the mark leaves working within one
   second and reads `idle`, not `done` or `asked`.
6. **Off.** Switch Claude Signals off: the scratch commands leave `~/.claude/settings.json`;
   `diff` against the snapshot passes hard stop 4. Restore the snapshot only when every
   remaining difference is attributable to the scratch install; never clobber a change made
   meanwhile by Claude Code or the release Deck.

Screenshots and logs stay in scratch. Report each flow and its result; the gate covers Electron
only.

## Verification

- Before each commit: the tests beside the changed files, and lint on them.
- Before the merge: the `pre-push` set — `scripts/` and `src/styles/` — run in the worktree.
- `npm run build` and `npm run electron:build` before the E2E (the owner's queue prompt asks for
  both on every slice).
- Codex CLI reviews the slice diff read-only (`git diff main...feat/agent-status`); blockers are
  fixed before the merge.

## Slice end

1. Rebase on `main`; check `git diff --name-only main...feat/agent-status` against the files
   peer sessions hold uncommitted in the primary checkout; fast-forward `main`
   (`git -C <primary> merge --ff-only feat/agent-status`). An ff blocked by another session's
   uncommitted file is a hard stop.
2. `CHANGELOG.md` entry on `main` (`docs(changelog)`).
3. Mark slice 2 Done in the spec's slice table with the commits (spec edits happen on `main`).
4. Keep the worktree for slice 3. Do not push.

## Risks

- **`PostToolUse *` fires per tool call** (RISK3): one loopback `curl`, 2-second cap, exit 0 on
  every path; the body is bounded so its size never decides delivery.
- **An Escape that does not interrupt** (closing a Claude menu) clears working until the next
  hook. Superset accepts the same; `PostToolUse` re-asserts working on the next tool call.
- **A user who switched Claude off under revision 2 gets it back on once** — DEF1 accepts it.

## Handoff

2026-10-12 — worktree `../../spacevibe-deck-worktrees/agent-status`, `feat/agent-status`
rebased on `main` `bf93d602` (slice 1 merged).

- **Task 0 done.** Slice 1's names are unchanged (`electron/agent-shell/`, `DECK_AGENT_ID`,
  `DECK_AGENT_NESTED`, generation `<paneId>:<agent>`); its hook-script guards read variables as
  `${VAR-}` so an inherited `set -u` cannot break them — the new script code follows that.
  Real payloads recorded with Claude 2.1.296 (`claude -p --settings`, Bash, a Task subagent and
  a failing command): key order `session_id, transcript_path, cwd, prompt_id,
  permission_mode, [agent_id, agent_type,] effort, hook_event_name, tool_name, tool_input,
  tool_response, …`. Every key the script needs precedes the first nested value, so the
  depth-aware scanner may read a bounded prefix. The subagent's `PostToolUse` carries
  top-level `agent_id`; the parent's `Agent` tool call does not.
- Tasks 1–3 by one Sonnet agent (they share `agent-attention.ts`), task 4 docs by another.
  Merged to local `main` by fast-forward on 2026-10-12: `a2b10179` DEF1 ladder, `a1ea1834`
  Claude turn hooks, `542c1933` INT1, `6521e7e5` docs, `fa9706d5` review fix, `db78fdb7` docs
  wording. Changelog `b60dd998`, spec Done mark `0af3ea6a`. Not pushed.
- **Gates:** oxlint and prettier clean; `scripts/` + `src/styles/` + tests beside the changed
  files: 38 files, 738 passed on the code commits; on the final head one run failed
  `scripts/electron-dev-build.test.ts` "recovers when a missing dependency…" by timeout at
  load average 29 (a Codex review and both builds running) — passes alone 3/3, and the branch
  touches nothing under `scripts/` or the dev build (same load-flake class as slice 1's).
  `npm run build` and `npm run electron:build` exit 0.
- **E2E (Electron, scratch `userData`, real Claude 2.1.296):** (1) fresh install, no click:
  Settings → Agents reads Claude Code signals on, Codex and OpenCode off; nine guarded
  commands for the scratch script in `~/.claude/settings.json`. (2) `UserPromptSubmit`
  captured and the row working/explicit in the same 100 ms sample; stayed working/explicit
  through a 6 s quiet `sleep`. (3) Write outside the cwd: `PermissionRequest (Write)` → row
  `asked`; approved → `PostToolUse (Write)` → working; `Stop` → `asked`; clicking the row →
  `done`/explicit. (4) `seq 1 30000`: `PostToolUse (Bash)` captured. (5) Escape while Claude
  streamed a long reply: row idle/explicit in the same sample as the key (twice: 11.5 s and
  10.5 s), no `Stop`, no `asked`. (6) Settings → Agents → Claude Code → signals off: the
  scratch commands left `~/.claude/settings.json`; the three files matched the snapshots
  except the scratch install's statusLine rewrite, which was restored.
- **Observed, not a defect of this slice:** a row can read `asked` after an interrupt when
  Claude itself emits an OSC 9;4 working→clear pair afterwards (seen once, with two queued
  prompts); that latch comes from the OSC source, as before this slice.
- **Codex review:** round 1 one MEDIUM (an interrupt on a stale phase left the heuristic
  gate closed with no clock) and one LOW (Ctrl+C under Caps Lock), both fixed in `fa9706d5`;
  round 2 SHIP. Codex measured the scanner: 5 MiB stdin → 77-byte body in 223 ms.

Decided alone:

- Ladder as a `revision → agent` table with `SIGNAL_ADAPTERS_REVISION` derived from its top;
  `resolveSignalAdapters` is the single resolver for renderer and main.
- Scanner reads a 64 KiB prefix (`head -c`), `LC_ALL=C awk`, depth-1 string values only;
  the recorded payloads put every needed key before the first nested value.
- Tool name accepted only if it matches `[A-Za-z0-9_.:-]` and is at most 64 characters;
  otherwise omitted rather than truncated.
- The interrupt path is `onInterruptKey` (pane) → `onPaneInterrupt` (manager) →
  `tracker.noteInterrupt`; the arm is an `interruptible` flag set by `working`/`requested`
  contract signals and cleared by `completed`/`interrupted`/`error`/`session`.
- An interrupt stamps `contractAt` so the explicit idle it sets ages like any contract phase.
- New tests live in `agent-attention.hook-turns.test.ts` and `tab-manager.interrupt.test.ts`
  to keep the existing test files under the size limit.
- From the implementing agent's report (arrived after the merge):
  - `signalChoicesAreCurrent` and `validateSignalAdapters` had no caller left and were
    removed; `DEFAULT_SIGNAL_ADAPTERS` lives in `signal-adapter-choice.ts` so main and the
    schema share it without a circular import;
  - the scanner reads any string value with an escape or longer than 200 bytes as `?`, which
    fails every check (closed by default); event and session id are whitelisted; any non-empty
    top-level `agent_id` drops the post; its own timing was about 0.10 s for 5 MiB;
  - a shared `hook-script-harness.ts` (script runner and local listener) now serves the
    nesting and bounded-body script tests.
- Pre-existing, not this slice: `scripts/ipc-contract.test.ts` fails on untouched `main`
  `bf93d602` ("update_report_error: no #[tauri::command]"); `npm test` excludes it.
