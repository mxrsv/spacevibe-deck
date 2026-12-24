# Agent orchestration: the Deck CLI and the orchestrate skill

Record: Active task plan — approved by the owner on 2026-11-03 ("run các subagent với model
sonnet 5.5 xhigh để dev plan đó đi, sau đó gọi Codex agent để review"): the spec's Decisions
6–14 as written, the expected forks below and the Operating contract. Build: Sonnet `xhigh`
subagents in waves, coordinated from the owner's session; Codex reviews at the end.
Started: 2026-11-03
Build checkout: `.claude/worktrees/agent-control` on `worktree-agent-control` from local `main`
`4ddd0ca7` (the spec commit); the primary checkout keeps another session's dock changes.
Base revision: local `main` `1657c55c` (27 commits ahead of `origin/main` `66e75f4e`, unpushed).
The primary checkout holds another session's uncommitted dock changes (`src/ui/agent-dock/*`,
`src/files/ui/tree-metrics.ts`, `src/styles/27-dock-stacked.css`); nothing here overlaps them.
Spec: [Agent orchestration](../specs/2026-11-03-agent-orchestration.md) (ORC1–25).
Vault: `deck-cli-agent-control` (Now) and `deck-orchestrate-skill` (Next) in the kanban vault.

## Requirements reference and delivery scope

ORC1–25 of the spec, in five slices plus the owner's walk. Out: everything under the spec's
Out of scope.

## Code facts the approach rests on (read 2026-11-03)

- Hook listener: `createHookServer` binds `127.0.0.1:0` (`electron/agent-hooks/hook-server.ts:163`);
  `validateHookHead` checks path, POST, `X-Deck-Pane`, `X-Deck-Token` (`timingSafeEqual`) and,
  for Codex, `X-Deck-Tty` against the pane's tty (`electron/agent-hooks/hook-request.ts:129-161`).
  Per-pane token: `randomBytes(16)` in `electron/pty/manager.ts:85`, read back by `hookTokenOf`
  (`:257`).
- Pane env: `buildEnv` sets `DECK_PANE_ID`, `DECK_HOOK_TOKEN`, `DECK_HOOK_PORT`
  (`electron/pty/spawn.ts:160-176`). Wrappers export `DECK_AGENT_ID` / `DECK_AGENT_PID`; the Codex
  wrapper unsets the three pane variables for daemon subcommands and `--remote`
  (`electron/agent-shell/codex-wrapper-branch.ts:72-75`), the opencode wrapper when it cannot
  confirm a supported local run (`opencode-wrapper-branch.ts:81-88`).
- Bin dir and provisioning: `<userData>/agent-shell/bin` (`electron/agent-shell/shell-bootstrap.ts:60-67`),
  written by `provisionAgentShell` with `SCRIPT_MODE` (`electron/agent-shell/provision.ts:85-108`);
  zsh, bash and fish keep it first on PATH; Windows has no bin dir (`electron/pty/spawn.ts:200-203`).
- Phase is renderer-only: `AgentPhase` (`src/terminal/agent-activity.ts:53`),
  `PaneAttentionSnapshot` and the tracker (`src/terminal/agent-attention.ts:59`, `:530`), created
  in `src/terminal/tab-manager.ts:252`; "needs you" = `needs-input` / `failed`
  (`src/ui/project-rail/project-rail-attention.ts:15`). Main has only processes and cwds.
- Typing: `injectIntoPane(paneId, text, { autoSend, expectedAgent })` (`src/terminal/tab-manager.ts:2120`),
  outcomes in `src/prompts/inject.ts:20`; `waitForPromptReady` (`tab-manager.ts:1620`); serializer
  `serializePane` (`:2012`). `write_pty` is renderer → main only (`electron/main.ts:449`).
- Opening: `openQuickAgent` (`tab-manager.ts:1332`) → `materialize` (`:1293`) →
  `launchAgentAtTarget` (`:1498`); no main → renderer command with arguments exists
  (`menu:action` carries a bare id). Main routes to a pane's window with
  `coordinator.deliver(paneId, event, payload)` (`electron/main.ts:234`).
- Worktree: `addWorktree({ repoPath, branch, destPath })` (`electron/git/worktree.ts:167`):
  `git worktree add <dest> -b <branch>`, 60 s, no base ref, no setup step.
- Contract: `CHANNELS` (`electron/ipc/channels.ts:12`) feeds `INVOKABLE_CHANNELS`;
  `scripts/electron-ipc-contract.test.ts:224` pins payloads; `electron/wire-contract.test.ts:96-105`
  pins a main → renderer event's shape. Main may import pure `src/lib` modules (built to
  `dist-electron/src/**/*.cjs`); the renderer never imports `electron/` (R8).
- No `bin`, `files` or `extraResources` in packaging; a shim written to userData at boot needs
  none.

## Approach

Three layers, no new dependency:

1. **Main: `electron/control/`.** `control-routes.ts` mounts `/control/v1/<command>` on the hook
   listener (a second handler passed to `createHookServer`); `control-auth.ts` reuses
   `validateHookHead`'s pieces for pane + token + tty and adds the ORC6 scope table
   (`openedBy: Map<paneId, paneId>`); `pane-mirror.ts` holds the ORC17 snapshots;
   `envelope.ts` parses ORC21; `orchestrate-skill.ts` exports the ORC19 text as a string (the
   `claude-hooks-file.ts` pattern). `status` and `worktree create` answer in main; `open`,
   `send`, `read` and `close` are forwarded to the owning window as one `control:command` event
   with a `requestId`, and the renderer answers through one `control_reply` command. `wait` is a
   promise on the mirror with a 60 s cap per HTTP call (ORC14) and the post-send rule (ORC15: the
   mirror stamps a revision per snapshot, `send` records it, `wait --for idle` requires a
   `working` snapshot after it or answers "no turn" after 5 s without change).
2. **The shim: `electron/agent-shell/deck-cli.ts`.** Exports the `sh` source that
   `provisionAgentShell` writes as `<bin>/deck` when `agentControl` is on. It parses argv into a
   JSON body, posts with `curl -s -q --noproxy '*' -m 65 -X POST` and the headers `X-Deck-Pane`,
   `X-Deck-Token`, `X-Deck-Tty` (`ps -o tty= -p "${DECK_AGENT_PID:-$PPID}"`), prints the body, maps
   the HTTP status to the exit codes (ORC2–3, 124), and loops `wait`. `--json` is passed through;
   main renders text otherwise.
3. **Renderer: `src/terminal/control-commands.ts` + `src/host/control-host.ts`.** Listens to
   `control:command`. `open` → `materialize` with a new-tab intent at `cwd` + agent, then
   `waitForPromptReady`, then the optional `injectIntoPane(prompt)`; `send` → `injectIntoPane`
   with `expectedAgent` and the 500 ms gate (the diff-comment delivery, DLC8–11); `read` →
   `serializePane` + `stripAnsiSequences`, last `n` lines; `close` → the pane's close action with
   the ORC16 refusal computed from the tracker. The tracker's subscriber in `tab-manager.ts` also
   invokes `pane_attention_report` on every snapshot change (ORC17). Everything stays under
   `src/`, reaching main only through `src/host/`.

Rejected: a Unix socket (a second transport); a Node CLI run by Electron's node
(`ELECTRON_RUN_AS_NODE`, a bundling change); reading transcripts for `read` (agent-specific and
needs the renderer's session pin); phase classification in main (duplicates the tracker).

## Expected forks (authorized when the owner approves this plan)

| #   | Fork in `AGENTS.md`                          | Where this plan touches it                                                                     | Option taken                                                                                                       |
| --- | -------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| F1  | Tab materialization                          | `open` creates a tab through `materialize` with a `MaterializeIntent`                          | reuse the intent the Open board builds; no new intent kind; the renderer, not main, decides the window's active tab |
| F2  | PTY ownership                                | main answers `list` and `wait` from the mirror; `send` stays the renderer's `write_pty`         | no new write path; the mirror is read-only data in main                                                            |
| F3  | Close coordination                           | `close` runs the pane's normal close action; `--force` skips the busy census for that pane only | the census code is not changed; the refusal is computed before the action                                          |
| F4  | New IPC channels and events                  | `pane_attention_report`, `control_reply` (commands), `control:command` (event)                 | pinned in both contract tests in the same PR                                                                       |
| F5  | A new loopback route set on the hook listener | `/control/v1/*`                                                                                | the hooks' auth plus the tty check for every caller; no new port                                                   |

A fork this table does not name stops the run.

## Checkout contract

Each slice is one PR from a worktree made with `git worktree add .claude/worktrees/<slug> -b
worktree-<slug> main` (local `main` is ahead of origin), `npm install` inside, merged the same
day: rebase on `main`, fast-forward, remove the worktree. The plan lives only in the primary
checkout; update it there by absolute path
(`/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck/docs/plans/2026-11-03-agent-orchestration.md`).
Push from a clean worktree; under machine load use `VITEST_MAX_WORKERS=3 git push` first.

## Tasks

- [x] **T0: Record** — spec committed as `4ddd0ca7` on local `main`, vault cards linked, this
  plan written; links resolve both ways (checked 2026-11-03).
- [x] **T1: Switch, routes, auth, status, worktree, shim** — `f6e70a58` on `worktree-agent-control`
  (Sonnet xhigh, 2026-11-03). Decisions taken: arguments travel form-encoded (`63a9448b`); a
  malformed pane header is 403 not 400; tty is one `ps -o tty=` on `${DECK_AGENT_PID:-$PPID}`;
  `--help` exits 0; curl exit 28 maps to 124; relative paths are made absolute by the shim;
  main also gates on `hooksSupported()`. Open: `canOpen` in `status` waits for T2's mirror.
  - (original brief follows)
  - Files: `src/lib/release-switches.ts` (+`agentControl`, `createdOn: "2026-11-03"`),
    `electron/control/control-routes.ts`, `control-auth.ts`, `control-routes.test.ts`,
    `control-auth.test.ts`, `electron/agent-hooks/hook-server.ts` (second handler),
    `electron/agent-shell/deck-cli.ts` + `deck-cli.test.ts` (runs the shim under `sh` with a stub
    `curl` on PATH), `provision.ts` (write the shim when on), `electron/main.ts` (wire).
  - Verify: ORC1–5, ORC8–9 tests; `deck status` and `deck worktree create` from a zsh pane in
    `electron:dev`; `scripts/check-changed.sh`; the `scripts/` + `src/styles/` suites.
- [x] **T2: Phase mirror and `wait`** — `568b023a` (Sonnet xhigh, 2026-11-03; 349 tests in the
  touched suites, policy suites 511, `electron:build` OK). Decisions taken: the renderer re-sends an
  unchanged `working` every 45 s so a long turn is not hollowed by ORC18; `confidence` is the
  tracker's phase confidence; a pane already `working` at the send counts as a started turn;
  `exited` or a blocking attention after the send ends the wait without a `working` report; the
  router gained `recordOpened` and `markSent` for T3; a hung-up shim aborts the wait. Not run:
  `deck pane wait` in `electron:dev` (the owner's walk, T6).
  - (original brief follows)
  - Files: `electron/ipc/channels.ts` (+`paneAttentionReport`), `electron/ipc/register-control.ts`,
    `electron/control/pane-mirror.ts` + test, `src/host/control-host.ts`, the tracker subscriber in
    `src/terminal/tab-manager.ts` (+ test), the pin in `scripts/electron-ipc-contract.test.ts`,
    `control-routes.ts` (`list` gains phase; `wait`).
  - Depends on: T1
  - Verify: ORC10, ORC14–15, ORC17–18 tests; in `electron:dev`, `deck pane wait <id> --for idle`
    returns when a Claude pane finishes a turn.
- [x] **T3: Open, send, read, close** (slice C, forks F1–F4) — `30837558`
  (Sonnet xhigh, 2026-11-03; 1033 tests in the touched suites, check-changed 305, `electron:build`
  OK; policy suites 511/512 with `verify-electron-monaco-smoke-package` failing `kill EPERM` under
  load 23–29 and passing alone, file untouched). Decisions taken: `open` runs under one 90 s
  budget and selects the new tab; `close` without `--force` holds up to 80 s for the user's
  dialog; `status.canOpen` = the caller's window exists; `stale` means the text was pasted but
  the agent process changed before Enter; `skill/orchestrate` and `read --envelope` wired here
  (T4 done). Known: a first-run dialog reads idle, so `open --prompt` can answer it (trap; the
  guide's two-step flow is the mitigation, T5).
  - (original brief follows)
  - Files: `electron/ipc/channels.ts` (+`controlReply`, event `control:command`),
    `register-control.ts`, `control-routes.ts` (forwarding, the `requestId` table, timeouts),
    `src/terminal/control-commands.ts` + test, `src/host/control-host.ts`,
    `src/terminal/tab-manager.ts` (expose what the handler needs, nothing else),
    the pin in `electron/wire-contract.test.ts`.
  - Depends on: T2
  - Verify: ORC6–7, ORC11–13, ORC16, ORC23 tests; in `electron:dev`, from a Claude pane: open a
    Codex pane in a worktree with `--prompt`, `send` a follow-up, `read`, `close --force`.
- [~] **T4: Envelope parser and the guide** (slice D) — parser and guide landed early as
  `4bbb0247` (Sonnet xhigh, 2026-11-03; 50 tests); route wiring (`read --envelope`,
  `skill orchestrate`) waits for T3. Spec amended on the way (`7a8bbeb2`): `wait --for turn`, gutter
  tolerance and placeholder skipping in ORC14/ORC19/ORC21.
  - Files: `electron/control/envelope.ts` + test, `orchestrate-skill.ts` (the ORC19–20 text; a
    test asserts the nine sections and both envelope names appear), `control-routes.ts`
    (`read --envelope`, `skill orchestrate`).
  - Depends on: T1 (parser, guide), T3 (`read --envelope`)
  - Verify: ORC19–21 tests; `deck skill orchestrate | head` in a pane.
- [~] **T5: Docs, switch flip, CHANGELOG** (slice E) — docs landed as `84de8e1a` (user guide +
  `vi`, README index, `terminal.md` control layer, trap, glossary, guide text). Left for the
  owner: the `agentControl` flip (`enabled: true`, `enabledOn`), the `CHANGELOG.md` entry, and
  removing the guide's "not in release builds yet" sentence in `en` + `vi` (then
  `npm run docs:translations -- --stamp vi/orchestration`).
  - (original brief follows)
  - Files: `docs/user/orchestration.md`,
    `marketing/landing-prototype/docs/translations/vi/orchestration.md`
    (then `npm run docs:translations -- --stamp vi/orchestration`), `docs/README.md` (user list),
    `docs/internals/terminal.md` (control layer paragraph), `docs/internals/glossary.md`
    (coordinator, worker, envelope), `src/lib/release-switches.ts` (`enabled: true`,
    `enabledOn` at the first stable publication), `CHANGELOG.md` (`## Unreleased`).
  - Depends on: T1–T4
  - Verify: `npm run build:landing` resolves guide links; ORC25.
- [ ] **T6: Owner's walk** — the spec's Acceptance walk in the running app, by the owner, after
  T5; findings go back into T1–T5 as fixes. No Playwright run unless asked.

## Operating contract

Once the owner approves this plan: run T1 → T6 in order without asking again; stop only for a
fork the table above does not name, a DL invariant, a new dependency, a sibling repository, or a
spec requirement that turns out impossible as written (then post the question here and in
chat). A task is done when its tests, lint, `scripts/check-changed.sh` and the `scripts/` +
`src/styles/` suites pass; `npm test`, `npm run build` and `electron:build` stay CI's. Merging
each slice into local `main` is part of the task; push, release and the switch flip in T5 need
the owner. Implementation sessions run Sonnet (owner rule 2026-10-07).

## Verification

Per task above; evidence lands here with the command and the observed result.

- T5 (docs) — `84de8e1a` (Sonnet xhigh, 2026-11-03): `orchestrate-skill.test.ts` 23 pass;
  `npm run build:landing` exit 0 with the link check for `en` and `vi`; `npm run docs:translations`
  shows `vi/orchestration` current (`getting-started`, `keyboard-shortcuts`, `settings` were stale
  before this work and are untouched). Policy suites under load 45–52: 501 pass, 11 timing failures
  in `release-cut`, `updater-smoke`, `electron-dev-build` ("timed out in 5000ms"), files untouched.
- Codex review (`gpt-6-astra`, high, read-only, 2026-11-03, report
  `~/scratch/spacevibe-deck/codex-review-agent-control.md`): 9 findings. Accepted as decisions, no
  code change: (1) the self-reported tty is defence in depth, not proof of the caller — spec ORC4
  and `terminal.md` now say so; (8) `status.canOpen` = live window — spec ORC8 amended. Being
  fixed by a Sonnet pass: (2) pre-paste process check, (3) re-check the pane after the body,
  (4) a `deadline` on forwarded commands so a timed-out send never types, (5) serialize
  `markSent → forward → reply` per pane, (6) no-turn clocked from the send and ignoring
  attention-only reports, (7) no-turn only for `idle`/`turn`, (9) `--help` only in command
  position.

## Handoff

2026-11-03 (build session, Sonnet xhigh subagents in four waves, Codex `gpt-6-astra` review):
T1–T5 built and reviewed. While the build ran, another session moved local `main` by 8 commits
and pushed it (`origin/main` `acebcd09`), so the branch was rebased onto `main` `4c26a6d5` (clean,
the four shared docs files merged without conflict), every check re-run on the rebased tree,
and `main` fast-forwarded to it: the merged commits are `0f880b8a..4b082e99` (11, the spec
amendments included; the task shas quoted above are the pre-rebase ones). Local `main` is 12
commits ahead of `origin/main`, unpushed. The `agent-control` worktree and branch are removed. Codex's first pass found 9
findings (no blocker): 1 and 8 accepted as decisions and written into the spec and
`terminal.md`; 2–7 and 9 fixed in `838a6ba8` and `44e56c1f`; Codex's two verification passes
end "mergeable" (reports in `~/scratch/spacevibe-deck/codex-review-agent-control*.md`).
Last checks on the merged tree: touched suites 2289 pass (130 files), policy suites 512/512,
`electron:build` OK, `check-changed.sh` 216 pass, `build:landing` OK, `vi/orchestration`
current. Not run: the full `npm test`, `npm run build`, anything in the running app.

Left for the owner:
- **T6, the walk** in `electron:dev` from the primary checkout (dev builds turn `agentControl`
  on): in a Claude Code pane run `deck status`, then `deck skill orchestrate`; expect the
  first-run trust question on a fresh worktree (trap) and answer it yourself before the
  coordinator sends the brief. Findings go back into this plan.
- **T5's tail**: `agentControl` `enabled: true` + `enabledOn` on the first stable publication,
  the `CHANGELOG.md` entry under `## Unreleased`, and the guide's "not in release builds yet"
  sentence removed in `en` + `vi` (then `npm run docs:translations -- --stamp vi/orchestration`).
- **Push** of local `main` (the landing deploys the new guide on that push).
- Vault: propose `Done` for `deck-cli-agent-control` after the walk; `deck-orchestrate-skill`
  gets its Prompt now that `deck skill orchestrate` exists.

/goal Agent orchestration (docs/specs/2026-11-03-agent-orchestration.md): inside a Deck pane, `deck` (an sh+curl shim on the agent-shell bin dir, behind `agentControl`) reaches `/control/v1/*` on the hook listener with pane id + token + tty; `status`, `worktree create`, `pane list|open|send|read|wait|close` and `skill orchestrate` behave as ORC1–24 state, with the phase mirrored from the renderer, the diff-comment typing gate reused for send, scope limited to the caller and the panes it opened, and DECK_WORKER_DONE/BLOCKED parsed by `read --envelope`; unit, contract, renderer and provisioning tests pass with check-changed and the scripts/ + src/styles/ suites; the user guide, its vi translation, CHANGELOG and the terminal.md paragraph land; the owner's walk from a Claude pane opening two Codex workers succeeds.
