# Shell bootstrap, agent wrappers, nesting filter (slice 1)

Started 2026-10-11. Status: done 2026-10-12 (merged to local main, not pushed).

Reviewed 2026-10-11 by Claude and by Codex CLI (two read-only passes).
- First pass: 4 blockers, all fixed.
- Second pass: 2 more, both fixed in the wording Codex suggested; no third pass was run.
- The Claude-side review added these fixes:
  - XDG `ZDOTDIR`;
  - hard stop 4's attribution;
  - CI shell skips;
  - task 0 in the worktree;
  - `forgetPane`;
  - the `command -v` trap.

- **Spec:** [Agent status from hooks, on by default](../specs/2026-10-11-agent-status-hooks-by-default.md),
  slice 1. Requirements: **WRAP1** and **NEST1**. This plan does not repeat them.
- **Host:** Electron on macOS and Linux. Windows and Tauri are unchanged.
- **Plan location:** this plan is gitignored and lives only in the primary checkout. A session in
  the worktree reads and updates it by absolute path.
- **Worktree:** `../../spacevibe-deck-worktrees/agent-status` on `feat/agent-status` from
  `main`.
  - Slices 1–4 share this worktree; one session runs the whole queue (owner, 2026-10-12).
  - Created 2026-10-12 from `main` at `b4321751`. `voice-mvp` had already been removed, so with
    `comprehensive-review-remediation` and `settings-polish` this makes three, AGENTS.md's cap;
    nothing needed closing.

## Operating contract

**Decided — do not re-ask.**

- The spec's decisions and requirements, approved by the owner on 2026-10-11.
- Every approach choice in this plan once its review passes.

**Decide alone, then record.** Record each one under "Decided alone" in the handoff, with one
line of reason. Never write "Needs owner decision" for these:

- file and function names under `electron/agent-shell/`;
- the wording of scripts and comments;
- test shape;
- which existing helper to reuse;
- the order of commits inside a task;
- the private env var names (`DECK_AGENT_ID`, `DECK_AGENT_NESTED`, `DECK_ORIG_ZDOTDIR`).

**Hard stops — the only reasons to stop and ask:**

1. A pane running an agent is no longer classified as that agent. Or Claude's registry join on
   the pane's foreground pid breaks. The wrapper must `exec`, so neither may change. This is the
   "process classification" fork in AGENTS.md.
2. The change would touch PTY ownership, the window coordinator, tab materialization, layout or
   close/quit coordination.
3. The owner's real shell startup misbehaves in the E2E (missing prompt, rc errors, lost
   aliases or PATH entries), and the fix needs behaviour beyond Superset's bootstrap.
4. After the E2E switches Signals off, either of these holds for `~/.claude/settings.json`,
   `~/.codex/hooks.json` or `~/.codex/config.toml`:
   - a hook command pointing at the scratch install's script path remains;
   - `diff` against the snapshot shows a change that cannot be attributed to Claude Code itself
     (for example an "always allow") or to Superset's startup rewrite.
5. A red gate from this slice that cannot be fixed inside the slice. A red gate from another
   session is attributed in the handoff against a pristine `origin/main` run, and not fixed.
6. Work that belongs to slices 2–4: defaults, new hook events, Codex flags, the opencode plugin.
7. Pushing. This plan ends with local `main` fast-forwarded; the owner's release flow decides
   the push.

## Approach

Superset's model ([spec, "How Superset does it"](../specs/2026-10-11-agent-status-hooks-by-default.md#how-superset-does-it-desktop-v1370-the-build-installed-on-the-owners-machine)),
with three Deck-specific constraints.

- **Wrappers `exec`.**
  - Classification reads `ps args` joined by tty → tpgid → pgid
    ([macos.ts](../../electron/platform/macos.ts)), and Claude's registry joins on the
    foreground pid.
  - A wrapper that stays alive as a parent changes both. Superset's Codex wrapper does not
    `exec`; Deck's never skips it.
- **The pane env drops inherited identity.** `buildEnv` deletes `DECK_AGENT_ID` and
  `DECK_AGENT_NESTED` from the base env. A Deck started from an agent's tool call, such as
  `electron:dev` run by Claude, would otherwise mark every pane's agent as nested. Superset
  strips its own variables the same way.
- **Generation is per pane and agent.** Main's `nextPaneSession` map is keyed by pane only
  ([hook-server.ts](../../electron/agent-hooks/hook-server.ts)). So a nested Codex
  `SessionStart` evicts the pane's Claude occupant, and Claude's next `Stop` is then dropped as
  "a previous occupant". Keying by pane and agent closes that.

### Files

All new code goes in a feature folder, `electron/agent-shell/`, beside `electron/agent-hooks/`.

| File | Responsibility |
| --- | --- |
| `agent-wrappers.ts` | Render the wrapper script for `claude`, `codex`, `opencode` |
| `shell-bootstrap.ts` | Render zsh dotfiles and bash rcfile; `bootstrapLaunch(shell, paths)` returns executable, args and env additions per shell |
| `provision.ts` | Write wrappers and bootstrap under `<userData>/agent-shell/` atomically at boot; return the paths, or `null` with a log on failure |

Each file gets a test beside it. Existing files touched:

- [main.ts](../../electron/main.ts): provision before the first window, beside `hookServer.listen()`.
- [manager.ts](../../electron/pty/manager.ts) and [spawn.ts](../../electron/pty/spawn.ts):
  pass the bootstrap paths through, merge the env additions, and strip inherited identity.
- [macos.ts](../../electron/platform/macos.ts): `shellLaunch` takes the bootstrap.
- [claude-hooks-file.ts](../../electron/agent-hooks/claude-hooks-file.ts) and
  [codex-integration.ts](../../electron/agent-hooks/codex-integration.ts): the nesting guard in
  both scripts.
- [hook-request.ts](../../electron/agent-hooks/hook-request.ts) and
  [hook-server.ts](../../electron/agent-hooks/hook-server.ts): generation keyed by pane and agent.
- [agent-attention.ts](../../src/terminal/agent-attention.ts): drop a Claude contract signal on a
  pane whose agent label is not `claude`, mirroring the existing Codex check.

### Wrapper script (POSIX `sh`)

1. Walk `PATH`, skipping every directory that ends in `/agent-shell/bin`, so both a dev and a
   release install are skipped. The first executable, non-directory `<agent>` is the real
   binary.
2. If there is none, print `deck: <agent> not found on PATH` to stderr and `exit 127`.
3. Set identity: if `DECK_AGENT_ID` is empty, export it as `<agent>` and unset
   `DECK_AGENT_NESTED`. Otherwise export `DECK_AGENT_NESTED=1` and leave the identity alone
   (first-wins).
4. `exec "$real" "$@"`.

### Shell bootstrap (Superset's, `DECK_*` instead of `SUPERSET_*`)

- **zsh:** `-l` with `ZDOTDIR=<userData>/agent-shell/zsh` and
  `DECK_ORIG_ZDOTDIR=${ZDOTDIR:-$HOME}`.
  - `.zshenv`, `.zprofile`, `.zshrc` and `.zlogin` each:
    1. save the `DECK_*` vars;
    2. point `ZDOTDIR` back at the user's directory and source the user's file;
    3. restore the `DECK_*` vars;
    4. point `ZDOTDIR` at Deck's directory again.
  - **Stronger than Superset:** after each user file is sourced, Deck saves the `ZDOTDIR` it
    left behind into `DECK_ORIG_ZDOTDIR`. The next stage sources from that value, and the final
    restore in `.zlogin` uses it too. A `.zshenv` that relocates the dotfiles (the XDG
    `~/.config/zsh` layout) therefore reaches the user's real `.zprofile`, `.zshrc` and
    `.zlogin`.
    - Superset's `.zshenv` keeps the original value (`shell-wrappers.ts:146-151` @
      `desktop-v1.37.0`), which skips that `.zshrc`.
    - The owner's `~/.zshenv` does not set `ZDOTDIR` (checked 2026-10-11).
  - `.zshrc` then adds the bin directory if it is absent, registers a `precmd` repair kept last,
    and runs `rehash`.
  - `.zlogin` sources the user's `.zlogin` only when interactive, repeats the repair, and finally
    restores the user's `ZDOTDIR`.
- **bash:** `--rcfile <userData>/agent-shell/bash/rcfile`.
  - The rcfile sources `/etc/profile`, then the first of `.bash_profile`, `.bash_login` and
    `.profile`, then `.bashrc`.
  - It saves and restores the `DECK_*` vars around those, adds the bin directory if it is
    absent, and runs `hash -r`.
- **fish:** `-l --init-command` with a list-aware conditional prepend.
- **Any other shell, or a failed provision:** `$SHELL -l` exactly as today.

## Tasks

### 0. Reproduce NEST1 on today's code (no commit)

- Run this in the new worktree before any edit, since it is still pristine `main`. Building
  there leaves the primary checkout's `dist-electron` alone, which peer sessions share.
- Run no `electron:dev` while another session's is running.
- Follow the AGENTS.md E2E recipe with a scratch `userData`. First copy
  `~/.claude/settings.json` to scratch.
- Build first in the worktree: `npm run build` (the renderer is loaded from `dist/index.html`)
  and `npm run electron:build`.
- Snapshot `~/.codex/hooks.json` and `~/.codex/config.toml` as well.
- Switch Claude Signals and Codex Signals on in the scratch instance.
- Prove the Codex hooks run before testing nesting:
  - launch one top-level `codex` in a pane;
  - answer Codex's "Hooks need review" with Trust;
  - confirm its `SessionStart` reaches the endpoint (main's log, or a `session` signal in the
    renderer).

  Without this step, a nested `codex exec` fires nothing and the case proves nothing.
- In a Claude pane, have Claude run `claude -p "say hi"`, then `codex exec "say hi"`, from its
  Bash tool.
- Record each time:
  - the rail mark during the outer turn;
  - the pane's `sessionId` in `<scratch userData>/session.json`, read after the journal's
    debounce, against `claude agents --json` for the pane's foreground pid. The rail tooltip
    shows no session id.
  - main's "dropped … previous occupant" log lines.
- Switch both Signals off, then check the snapshots (hard stop 4).
  - In `~/.codex/config.toml`, remove only the `hooks.state` entries that trusting added for the
    scratch install's script path.
  - Any other difference is attributed, or it is a hard stop.
- Write the observed result into the spec's Evidence. NEST1's fix stays in scope even if the
  false `completed` does not reproduce: the occupant eviction in main is provable from the code
  path alone. Name which of the two you observed.

### 1. Wrappers and provisioning — `feat(shell)`

- `agent-wrappers.ts` and `provision.ts`, with tests that run the rendered script against a
  scratch `PATH`:
  - a fake `claude` prints `$$`, `DECK_AGENT_ID` and `DECK_AGENT_NESTED`;
  - `$$` equals the spawned wrapper's pid (proves `exec`);
  - a nested call prints `nested=1`;
  - a missing binary exits 127;
  - both `…/agent-shell/bin` directories are skipped.
- Boot provisioning runs in `main.ts` before the first window. A failure logs and leaves
  `$SHELL -l`.

### 2. Shell bootstrap — `feat(shell)`

- `shell-bootstrap.ts` and the `macos.ts`, `spawn.ts`, `manager.ts` wiring.
- `buildEnv` strips inherited identity.
- Tests run real zsh, bash and fish.
  - Each one skips when its shell binary is missing, and all of them skip on `win32`. CI runs
    on `ubuntu-latest` and `windows-latest` (`.github/workflows/ci.yml`), and fish is not
    installed on the owner's machine.
  - Each test uses a scratch `HOME` holding user startup files that:
    - prepend their own PATH entry;
    - define an alias;
    - set their own `ZDOTDIR`, both inherited and set inside `.zshenv`. Assert that the
      `~/.config/zsh/.zshrc` case actually ran.
    - (zsh) add a `precmd` that rewrites PATH.
- Assert:
  - `command -v claude` names Deck's wrapper;
  - the user's PATH entries keep their relative order;
  - the alias works;
  - (zsh) `$ZDOTDIR` after startup is the user's;
  - (zsh and bash) the `DECK_*` vars survive an rc file that unsets them. fish restores
    nothing, as in Superset (`shell-wrappers.ts:299-315`).
- `shellLaunch` args per shell are unit-tested, fish included.

### 3. Nesting filter — `fix(hooks)`

- Both hook scripts begin with `[ -n "$DECK_AGENT_NESTED" ] && exit 0`.
- The Claude script adds `[ -n "$DECK_AGENT_ID" ] && [ "$DECK_AGENT_ID" != claude ] && exit 0`.
  The Codex script adds the same check for `codex`.
- Main's generation map is keyed by pane and agent. `forgetPane(paneId)` clears every agent's
  key for that pane.
- The renderer drops a Claude signal on a non-Claude pane.
- Tests:
  - script runs against a local listener: nested sends nothing, foreign identity sends nothing,
    plain sends one post;
  - `hook-server` tests: a Codex `SessionStart` does not evict the Claude occupant;
  - an `agent-attention` test for the label check.

### 4. Living docs — `docs(terminal)`

- [terminal.md](../internals/terminal.md): a "Shell bootstrap and agent wrappers" section
  covering why `exec`, the per-shell bootstrap, identity, and generation per pane and agent.
- [traps.md](../internals/traps.md):
  - bash double-sources `.bashrc` when the user's profile already sources it (Superset does
    the same);
  - a wrapper must never stay a parent;
  - inside a pane, `command -v codex` succeeds even when Codex is not installed (the wrapper
    exits 127 at run time). Agents running in that pane see the same. This is Superset parity.
- Landing copy (`marketing/landing-prototype/src/copy.js`, the EN and VI `proofPtyBody` strings,
  lines 109 and 251): reword `$SHELL -l` so it stays true for bash ("loads your login files").

### 5. E2E gate (no commit)

Scratch `userData` and screenshots in scratch, per AGENTS.md. Report each flow:

1. A fresh pane: `command -v claude codex opencode` names Deck's wrappers, and
   `claude --version` and `codex --version` print the real versions.
2. Launch `claude` from the launcher and type `codex`.
   - The rail shows each as its agent (hard stop 1).
   - The Claude pane's `sessionId` in `<scratch userData>/session.json` equals the
     `claude agents --json` entry for its foreground pid. That proves the registry join survives
     the wrapper. The row itself shows no session id.
3. The owner's real zsh startup: the prompt appears, the owner's aliases work, and PATH holds the
   owner's entries in the same order (`print -l $path` against a plain `zsh -l`).
4. Task 0's scenario on this branch, after a fresh `npm run build` and `npm run electron:build`:
   - no `completed` mark during the outer turn;
   - `session.json` keeps the outer agent's session id;
   - no "previous occupant" drop for the outer agent;
   - the three config files pass hard stop 4.

## Verification

- Before each commit: run the tests beside the changed files and lint them.
- Before the merge, run the `pre-push` hook's set: `scripts/` and `src/styles/`.
- Run `npm run build` and `npm run electron:build` before each E2E run (tasks 0 and 5). The
  Electron launch loads the renderer from `dist/` and main from `dist-electron/`, and this
  slice changes both. The full test suite stays CI's.
- The E2E gate (task 5) is required: this is a user-facing change to how every pane starts.

## Slice end

1. Rebase on `main` and fast-forward `main`. Keep the worktree and branch for slice 2; slice 4's
   end removes them. If the queue stays open overnight, the handoff records why.
2. Write the `CHANGELOG.md` entry on `main` (`docs(changelog)`).
3. Mark slice 1 Done in the spec's slice table with the commits.
4. Do not push (hard stop 7).

## Risks

- **An rc file that inspects `ZDOTDIR` or `$0`.** Superset ships the same bootstrap; task 2's
  scratch-`HOME` cases and task 5's real-rc walk are the check.
- **A user `precmd` that puts another `claude` ahead of Deck's.** It is covered only when Deck's
  directory is absent; an entry moved later is not repaired. This is Superset's documented
  limit and the spec's WRAP1 exclusion.

## Handoff

2026-10-12 — checkout `../../spacevibe-deck-worktrees/agent-status`, branch `feat/agent-status`
from `b4321751`.

- **Task 0 done.** Built in the worktree, E2E with scratch `userData`
  `/tmp/agent-status/ud-task0`, driver `/tmp/agent-status/e2e/`. Result recorded in the spec's
  Evidence: the occupant eviction reproduced (main dropped the outer Claude's `Stop` and
  `Notification` as "previous occupant" after a nested `codex exec` `SessionStart`); a false
  `completed` did not. Config snapshots restored byte-identical after Signals off (the only
  differences were the scratch install's own: its statusLine rewrite, the trailing newline it
  adds to `hooks.json`, the trust entries for its hooks and the `/private/tmp/agent-status/ws`
  project trust). `~/.claude.json` also gained a project-trust entry for that scratch folder.
- **Found in task 0, for slice 3:** Codex 0.162's shared app-server daemon hosts interactive
  sessions, so Codex hooks run with the daemon's env and never reach the pane;
  `codex --no-daemon` fixes it. Recorded as an open precondition in the slice 3 plan.
- **Harness notes:** the parent pane's `DECK_*`, `TERM_PROGRAM*` and Claude session variables
  (`CLAUDECODE`, `CLAUDE_CODE_CHILD_SESSION`, …) are stripped before launching Electron
  (`/tmp/agent-status/e2e/start.sh`). A workspace recorded under `/tmp/…` (a symlink to
  `/private/tmp`) shows no rail rows; the harness uses the real path.
- Tasks 1–4 done by Sonnet agents; merged to local `main` by fast-forward on 2026-10-12:
  `8aeb71fc` fix(hooks) nesting filter, `e9fb096c` wrappers, `2ae3a013` bootstrap,
  `b6c4fabe` docs, then review fixes `6fb656ef`, `30f75479`, `4eaa96c1`, `3f3df0b1`,
  `b4ab0600`, `47841c81`. Changelog `04167317`, spec Done mark `bf93d602`. Not pushed.
- **Gates (final commit):** oxlint and prettier on changed files clean; `scripts/` +
  `src/styles/` + tests beside the changed files 32 files, 494 passed / 1 skipped (fish not
  installed) in the run before the last; one run hit
  `scripts/verify-electron-monaco-smoke-package.test.ts` "kill EPERM" — passes alone 3/3,
  and fails the same way once in 5 runs on `main` `c5187c85` under CPU load, so it is a
  pre-existing load flake, not this slice. After the rebase: `scripts/` + `src/styles/` 22
  files, 300 passed. `npm run build` and `npm run electron:build` exit 0.
- **E2E (task 5), scratch `userData`, real CLIs:** (1) `command -v` names the three wrappers;
  `claude 2.1.296`, `codex-cli 0.162.1`, `opencode 1.18.34` print. (2) Launcher Claude and a
  typed `codex` classify as their agents; the Claude pane's process is the exec'd
  `/Users/kyantran/.local/bin/claude` and `session.json`'s id equals `claude agents --json`
  for its pid. (3) The owner's zsh: prompt, no rc errors, 250 aliases (Oh My Zsh), PATH order
  identical to a plain login zsh with Deck's bin dir first. (4) NEST1: Claude ran `claude -p`
  and `codex exec`; only the outer Claude's `SessionStart`/`Stop`/`Notification` reached the
  pane, no "previous occupant" drop, the row stayed working/explicit until the outer turn
  ended, journal id kept. Config files restored byte-identical after each run (the scratch
  install rewrites the owner's statusLine command to its own Electron path; restored).
- **Codex review of the slice diff:** 6 rounds, all findings fixed (bash `eval` of exported
  text, wrapper self-loop via `bin/.` and via two installs, `command -p`, inherited `set -u`,
  leaked `noglob`, Windows-only test failures); round 6: SHIP.

Decided alone:

- Wrapper skips empty `PATH` entries and normalises trailing `/` and `/.` before the
  `*/agent-shell/bin` check; a candidate that is the running script (`-ef "$0"`) or any Deck
  wrapper (marker in its first 120 bytes, read with `command -p head | grep`) is skipped — the
  only way two installs cannot ping-pong whatever the spelling.
- Bootstrap saves and restores `DECK_*` by explicit name, never by eval'ing `export -p` —
  multi-line values could inject code.
- `shellLaunch(bootstrap?)` takes the paths optionally; only `spawnShell` passes them, so
  agent discovery, links and `gh` keep a plain `$SHELL -l`.
- After startup an originally unset `ZDOTDIR` reads as `$HOME` (exported) — same files for
  zsh, simplest restore.
- The renderer drops a Claude hook signal only when the pane's label is known and not
  `claude`; an unclassified pane passes, as the generation check already guards it.
- Main's generation key is `<paneId>:<agent>` with `forgetPane` clearing every agent.
- Docs: bash's double `.bashrc`, wrappers never staying a parent, and `command -v` always
  succeeding went to `traps.md`; the landing copy now says "loads your login files".
- From the implementing agents' reports (arrived after the merge):
  - departures from Superset's bootstrap: no OSC 777/133 readiness markers, no PS1 or
    `PROMPT_COMMAND` changes (Deck reads its own prompt markers), no managed-command prelude
    (Superset uses it only for `-c` runs);
  - `set -f` while the wrapper reads `PATH`, undone before `exec` unless the caller had it on;
    a stale `DECK_AGENT_NESTED` is unset when no identity is set; `${VAR-}` everywhere a
    variable may be unset, including `EVENT="${1-}"` in the Claude hook script;
  - provisioning writes a per-pid temp file and renames it, so a running wrapper keeps its
    inode;
  - bootstrap tests drive zsh and bash through an interactive stdin session (bash ignores
    `--rcfile` with `-c`); the Windows spawn test overrides `process.platform`;
  - `shell-bootstrap.ts` imports `shellQuote` from `agent-hooks/claude-hooks-file.ts`.

Still owed: the fish bootstrap has never run for real — fish is not installed here, its test
skips, and CI's runners probably lack it too. `electron/platform/macos.ts`'s `shellLaunch`
comment still calls the pane shell "a LOGIN shell … a public promise on the landing page"; true
for the no-bootstrap path only. A Sonnet agent briefly ran a pathspec `git stash push/pop` in
the shared worktree during task 2; it restored cleanly and the stash list is unchanged.
