# Settings expansion: plan

Status: **approved by the owner 2026-11-07** ("ok cả": A1–A4 as recommended); the spec is approved
(commit `7d779ddd`). The Operating contract is in force.
Spec: [settings expansion](../specs/2026-11-06-settings-expansion.md) (`SR-n`).
Ledger: [decisions](../specs/2026-11-06-settings-expansion-decisions.md) (`SE-n`), the source of
truth for every owner decision. Requirements live there; this plan owns approach, tasks, gates
and handoff.

Canonical path (gitignored, primary checkout only):
`/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck/docs/plans/2026-11-06-settings-expansion.md`.
A session in the worktree reads and updates it here by absolute path.

**Checkout.** Work happens in a worktree, not on `main` in the primary checkout. While this plan was
being written, the primary checkout's `HEAD` moved from `69591802` to `9f658d5d` because a peer
session was committing. Slice 1 is about 15 commits. AGENTS.md "Sessions and checkouts" sends
multi-commit parallel work to its own worktree:
`git worktree add .claude/worktrees/settings-expansion -b worktree-settings-expansion origin/main`.
Then copy the files `.worktreeinclude` lists and run `npm install`. Merge to `main` the same day
each batch of green tasks lands. That is safe because the whole slice sits behind the off-in-release
switch `repoConfig` (T1). If the work stays open overnight, record why in the Handoff.

## Slice queue

The first row that is not `Done` is the next work (SR-12, SE-19).

| Slice | Scope                                                    | Requirements          | Status      |
| ----- | -------------------------------------------------------- | --------------------- | ----------- |
| 1     | Repo config, setup on worktree create, trust, Projects page | SR-1…SR-7, SR-13…SR-16 | Not started |
| 2     | Terminal options                                         | SR-8                  | Not started |
| 3     | Configuration actions (test notification, agent install, hooks) | SR-9, SR-17     | Not started |
| 4     | Usage meters on the status bar                           | SR-10, SR-19          | Not started |
| 5     | On launch: Ask / Resume / Start fresh                     | SR-11, SR-18          | Not started |

Only slice 1 is detailed below. Slices 2–5 each get their own plan section when slice 1 is `Done`.

## Operating contract

Once the owner approves this plan, plus the approval items in the next section, T0–T13 and their
gates run without asking again. Pre-authorized:

- the task order and commit split below;
- the expected forks below, each with its chosen option;
- the names of new files and components, test shape, and CSS structure within the DL scales;
- deleting code this slice leaves without callers;
- merging green batches to `main` with a fast-forward push. The owner standing rule for worktrees
  ("merge the same day") covers this, and the switch keeps release builds unchanged. If the owner
  prefers to approve each push, tick A3 "no".

Decide alone, then record each choice in the Handoff under "Decided alone" with a one-line reason.

**Hard stops.** On a hard stop, commit what is green, write the blocker and two or three options
in the Handoff, and end the run.

1. A fork not listed under "Expected forks", or a listed fork that needs a different option than
   the one chosen.
2. A failing security test (any T3/T4/T5/T10 case marked **[sec]**) that cannot be fixed inside
   its task. Never weaken or skip the test.
3. Anything touching updater, signing, bundle, dependencies (a new npm package included), release
   channel or version. Flipping `repoConfig` to `true` (activation) is T15 and needs the owner.
4. Any sibling repo, or a workspace-level file.
5. A DL invariant (§1–4, §7, §20, §21) would have to change.
6. A red gate this slice caused that cannot be fixed inside it. A red gate from a peer session is
   attributed in the Handoff, not fixed (memory "leave peer-session work alone").
7. Launching the Deck app through Playwright, or for the E2E gate. T14 waits for the owner's
   explicit go in that session.

### Expected forks (pre-authorized on approval)

- **F1, R4: how setup runs in a visible pane (PTY ownership and tab materialization).**
  **Chosen option: main spawns the setup PTY with an argv main chooses, in its own single-pane
  tab.** The flow:
  - The renderer passes one opaque, single-use run token as a new flat key `setupRun` on
    `spawn_shell`. Today that call is `src/terminal/pty-client.ts:127-128`, validated in
    `electron/pty/spawn.ts:44` `validateSpawnOptions`.
  - Main looks the token up and spawns
    `[$SHELL, "-ilc", 'exec /bin/sh "$0"', <runFile>]` in the worktree. Paths travel as argv,
    never as shell text.
  - `<runFile>` is the hashed snapshot of the setup commands that T3 wrote under userData.
  - The PTY's own exit code, already carried on `pty:exit`
    (`electron/pty/manager.ts:273-297`), is setup's exit code. Main records it and broadcasts
    `repo-setup:finished`.
  - A single-pane tab keeps the log after exit: `src/terminal/terminal-manager.ts:189-201` writes
    "Session ended — press Enter" instead of closing. Enter respawns a plain shell, because the
    token is spent.
  - `MaterializeIntent` (`src/terminal/tab-materialize.ts:120`) gains `setupRun?: string` for its
    one leaf. It is never journaled, never counted as an agent launch, and not adapter-augmented,
    which mirrors the install override at `src/terminal/tab-manager.ts:1580-1585`.

  **Turned down:**
  - **Typing `sh <file>` into the pane's interactive shell, the install-override route.** The shell
    outlives the command, so no exit status comes back without a side channel such as a status
    file or a hook post. User aliases and rc functions can change what runs, and `commandProblem`
    (`src/lib/launch-profile.ts`) refuses quotes and separators.
  - **A headless `execFile` in main.** It breaks SE-15's "visible pane" and interactive setup
    steps.

  **Risks accepted:**
  - `-ilc` sources the user's rc files before the script, so `PATH` matches a pane. The rc files
    themselves are not covered by the hash; they are the user's own, not the repo's.
  - The script runs under `/bin/sh` with `set -e`, not the user's shell, so a bash-only or
    zsh-only line fails. The Projects page says "Runs with sh".
  - The argv passes the run file as `$0` to `$SHELL -ilc`. That holds for sh, bash and zsh, but not
    fish. With fish as `$SHELL`, T5 falls back to `/bin/sh -lc` and records that in the Handoff.
    `macos.shellLaunch` (`electron/platform/macos.ts:42`) already routes fish separately.
  - If the user splits the setup tab before setup exits, the exit auto-closes that pane
    (`terminal-manager.ts:194-197`) and the log goes with it. The outcome is still recorded.

  **Verification:** `electron/pty/manager.test.ts` and `spawn.test.ts` cases for the token path,
  `scripts/electron-ipc-contract.test.ts` for the new key, and a TabManager test that the setup
  leaf is not journaled.
- **F2, worktree creation (`electron/git/worktree.ts`; a trap in traps.md "Data and contracts").**
  **Chosen option:** add `--` before the destination path in every `worktree add` argv
  (`worktree.ts:241,247`). Leave everything else in the create, interrupt and inspect path
  untouched. A `git worktree add -q -b feat/p -- ../wt1 HEAD` probe on 2026-11-06 succeeded.
  **Turned down:** validating the prefix inside `addWorktree`. The prefix check belongs to config
  read (T1), and `addWorktree` already refuses a leading `-` (`worktree.ts:195-199`).
- **F3, two shipping surfaces for each entry point.** Release builds mount `SettingsScreen`
  (`src/ui/command-settings/settings-surface.tsx:19`, `commandSettings` off) and the legacy rail,
  whose checkout menu is `actionGroups` (`src/ui/worktree-card-menus.tsx:472`). Dev builds, the
  ones the owner looks at under W22, mount Command Settings and the project rail.
  **Chosen option: each slice-1 entry point lands on both surfaces.**
  - Settings: one `projects` category in `SETTINGS_CATEGORIES`
    (`src/ui/settings/settings-categories.ts:61`). It feeds the old screen's nav and Command
    Settings' areas (`command-settings-view.ts:27-35`). Command Settings mounts it as a new
    `LegacyPiece` `"projects"` (`command-settings-view.ts:37-47`).
  - Rail: menu rows in `project-rail-header-actions.tsx:98-124` (repo header) and
    `project-rail-row-actions.tsx` (checkout row), plus two rows in the legacy `actionGroups`.
    The three worktree forms get the setup hook through their shared `useWorktreeForm`
    (agent-rail.md "Worktrees in the launcher bar": "a fix to worktree creation lands in all
    three").

  **Turned down:** project rail and Command Settings only. That leaves release users with a
  Projects page but no rail entry and no Re-run once `repoConfig` is activated while
  `projectRail` and `commandSettings` are still off.
- **F4, new release switch `repoConfig`** (`src/lib/release-switches.ts:15-28`,
  createdOn `2026-11-06`). It is a new temporary feature gate under the traps.md "Release switch
  convention", not a fork of a DL invariant. Listed here so adding it needs no extra approval.

## Approve with this plan

- [x] **A1. Windows.** The spec does not say what `setup` does on Windows. Panes there run
  `pwsh`, and `/bin/sh` does not exist. **Recommended:** setup is not run on Windows in slice 1.
  `repo_setup_prepare` answers `unsupported-platform`; the worktree is created, any agent still
  starts, and the Projects page shows "Setup runs on macOS and Linux". `sharedFiles` and
  `branchPrefix` work on every platform. This narrows SE-15 for one platform, so it needs the
  owner's yes (W20).
- [x] **A2. SR-7 (reference-app import).** **Recommended:** keep it as the last build task (T10)
  and drop it if it costs more than one commit. The spec allows dropping it and reporting in the
  Handoff. Its SR-16 test case lives in T10.
- [x] **A4. Screenshot capture for T12.** The owner's 2026-10-24 rule bans opening Deck through
  Playwright, screenshots included. **Recommended:** the component eye harness (scratch Vite plus
  headless Chrome rendering the real components, memory "component eye harness"), which launches
  no app. The alternative is headless `playwright-core` against the `prototype:gallery` URL, which
  is a browser page, not the app. Pick one.
- [x] **A3. Same-day merges of green batches to `main` without asking per push.** Recommended:
  yes, behind `repoConfig`. Activation (T15) always asks.

## Findings that shaped the tasks

- **Two create paths, and only one launches agents.**
  - The four worktree forms share `useWorktreeForm.submit` (`src/open-board/use-worktree-form.ts:89-120`,
    `addWorktree` at `:103`). Callers: `open-board.tsx:567`, `rail-worktree-form.tsx:90`,
    `project-rail-worktree-form.tsx:59`, `stage-launcher-form.tsx:71`. None starts an agent
    ("Nothing was started").
  - The launcher bar's `execute` (`src/launcher/use-bar-destination.ts:84-136`) creates at `:99`,
    then launches with `args.onRun(agentIds)` at `:135`. That is the SR-3 gate point. Its
    stale-aim guard (`:118-126`) must also hold while setup is pending.
- **Host path.**
  - Renderer facade: `src/host/worktree-host.ts:57-71` (`worktree_add`, flat keys).
  - Channel: `electron/ipc/channels.ts:39`.
  - Handler: `electron/ipc/register-services.ts:49-59`.
  - Git: `electron/git/worktree.ts:224-271`, with argv `["worktree","add",destPath,"-b",branch]`
    at `:241`.
  - Destination suggestion: `src/lib/worktree-path.ts:23`.
- **Deck proposes no branch name today** (SR-4 gap). The forms leave the branch field empty for the
  user to type. The bar's create row uses the typed query as the name
  (`src/launcher/bar-results.ts:172-179`). Slice 1 therefore defines "proposed" as two places: the
  forms' branch prefill when a repo is picked, and the bar's create-row name. An existing-branch
  checkout (`checkoutExisting`, `bar-destination.ts:37-47`) never gets the prefix.
- **SR-15 cannot hold literally.** `git check-ref-format --branch -- feat/x` exits 129 with a usage
  error (probed 2026-11-06), so `check-ref-format` takes no `--`. The guards are:
  - argv only, with no shell;
  - refusing a leading `-` (already at `worktree.ts:195-199`);
  - `check-ref-format --branch <prefix>probe` with its stdout compared to the input, because
    `--branch` expands `@{-N}`;
  - `--` before the path in `worktree add` (F2).
- **Pane exit keeps a single-pane log.** Multi-pane tabs auto-close an exited pane
  (`terminal-manager.ts:189-201`). That is why F1 opens setup in a new single-pane tab.
- **Settings.**
  - Both surfaces derive their areas from `SETTINGS_CATEGORIES`.
  - Search is keyed on registry entries only: `searchSettings` (`src/settings/settings-search.ts:17-40`)
    and `buildCommandItems` (`src/settings/command-search.ts`). Project fields are not
    `Settings` keys, so they need their own search source.
  - `openSettingsAt(page, key?)` (`src/ui/settings/settings-focus-store.ts:20-26`) takes a
    settings key, so "open on this repo" needs a window-scoped `selectedProject` signal beside
    `activeCategory` (`active-category-store.ts:25`).
- **Rail.**
  - The commits named in the brief, `073bc5d8` and `a1960757`, are about the remembered agent-pane
    row (`src/ui/project-rail/remembered-row.tsx`), not a repo row.
  - The repo row menu is the project header's More menu (`project-rail-header-actions.tsx:98-124`,
    with commands in `project-rail-project-commands.ts`).
  - The checkout row menu is `project-rail-row-actions.tsx:113-150`.
  - The failed mark goes on the checkout row (`project-rail-checkout.tsx`) and the legacy card row
    (`src/ui/worktree-card-row.tsx`).
- **Persistence.**
  - `JsonStore` (`electron/store.ts:36`) already write-locks an unreadable file.
  - Atomic writes go through `electron/fs/write.ts:52,95`.
  - The renderer's store allowlist is listed in `docs/internals/overview.md:119-122`. The trust
    store stays out of it, as `telemetry.json` does.
- **Reuse, no new dependency.**
  - Confinement: `resolveInsideRoot` and `assertWritableInsideRoot` (`electron/fs/path-guard.ts:96,146`).
  - Ignore check: `sharedIgnoreClassifier` (`electron/git/ignore-classifier.ts:32,350`).
  - Globs: `fs.promises.glob`, which exists on Electron 43's Node 24.21 (checked 2026-11-06).
  - Hashing: `node:crypto` sha256.
  - IPC guard: `guardReleaseSwitchHandler` (`electron/ipc/release-switch-guard.ts`).
  - Dialog: `src/ui/controls/dialog.tsx`.
  - No file watcher: the Projects page re-reads on open and on window focus.
- **Where config is read.** The repo's main checkout root (the `repoPath` passed to
  `worktree_add`). `config.local.json` is gitignored, so only the root has it. `sharedFiles` sources
  are relative to that root. Env vars: `DECK_ROOT_PATH`, `DECK_WORKTREE_NAME` (the worktree
  folder's basename) and `DECK_WORKTREE_PATH`. This resolves the spec's "Open before build" item.

## Design in one screen

```
renderer: create worktree (form or bar) ─▶ runWorktreeSetup(repoPath, worktreePath)
  └▶ repo_setup_prepare {repoPath, worktreePath, copyShared}       (main)
       read .deck/config.json + config.local.json ONCE → merge → validate
       copy sharedFiles (confined, never overwrite) → report copied / refused / not-ignored
       snapshot = "set -e\n" + setup.join("\n") + "\n"; hash = sha256(snapshot)
       write <userData>/repo-setup/runs/<runId>.sh (0600); trust = store[realRoot][hash]
     ◀ {kind: none | invalid | unsupported-platform | needs-trust{runId, commands, root} | ready{runId}}
  needs-trust → trust dialog → repo_setup_decide {runId, allow}   (main records trust from ITS run)
  ready / allowed → materialize {workspacePath: worktree, setupRun: runId}
       → spawn_shell {cols, rows, cwd, setupRun} → main spawns argv on <runFile>, single use
  pty exit → main records outcome {worktreePath, exitCode} → repo-setup:finished
  bar: exit 0 (or none) → onPickProject + onRun; otherwise no launch, row marked failed, Re-run
```

Trust store: a main-only `JsonStore` at `<userData>/repo-setup.json` with
`{ trust: { [realRoot]: { [hash]: { source, at } } }, outcomes: { [worktreePath]: {...} } }`.
The key is the realpath'd repo root plus a sha256 of the snapshot bytes. It hashes the setup
snapshot only, so editing `branchPrefix` does not re-prompt. `source` (`shared`, `local` or
`imported`) is part of the record. If the store is unreadable it is write-locked: Allow still
applies to that one run, nothing is persisted, and the dialog says the choice was not remembered.

Run data lives in IPC-visible module state in main. The renderer never sends commands or hashes
back: `repo_setup_decide` names a `runId` main issued.

## Tasks

Each task is one commit (`type(scope): …`). Write the listed tests first (R10: drive the store or
the IPC handler the way the renderer or user would, and assert what they observe). Every new IPC
handler is wrapped in `guardReleaseSwitchHandler("repoConfig", …)`. Every new renderer entry
point checks `isReleaseSwitchEnabled("repoConfig", rendererReleaseSwitches())` at render or press
time, and tests cover both switch states.

Per-task gate: `scripts/check-changed.sh <files>`. Before every push:
`npx vitest run scripts/ src/styles/ --exclude '.claude/**'`, which the pre-push hook also runs.
The full suite, `npm run build` and `electron:build` are CI's job; a report says when they were not
run.

| #   | Task | Status |
| --- | ---- | ------ |
| T0  | Worktree, `npm install`, baseline | todo |
| T1  | Switch + config read/merge/validate (main) | todo |
| T2  | Config write + IPC + facade | todo |
| T3  | Trust store, snapshot/hash, sharedFiles copy, prepare/decide | todo |
| T4  | `--` in `worktree add` (F2) | todo |
| T5  | Setup PTY spawn + materialize field (F1, R4) | todo |
| T6  | Renderer setup orchestration + trust dialog + agent gate | todo |
| T7  | Branch prefix in bar and forms | todo |
| T8  | Rail: failed mark, Re-run setup, Project settings… | todo |
| T9  | Settings → Projects page + search | todo |
| T10 | SR-7 reference-app import (droppable, A2) | todo |
| T11 | Docs | todo |
| T12 | Gallery specimens + screenshots, both themes | todo |
| T13 | Security review + fixes | todo |
| T14 | E2E gate (waits for the owner's go) | todo |
| T15 | Owner eye approval, then activation | todo |

### T0 — Checkout and baseline

- Create the worktree (see Checkout), then run `npm install`.
- Run `npx vitest run scripts/ src/styles/` and record the pre-existing failures as the baseline.
  Known flakes are listed in memory: `search-bar`, `prompt-popover` and the `codex-integration`
  EPIPE.
- Record the base SHA in the Handoff. No commit.

### T1 — `feat(repo-config): read and validate .deck/config.json`

Satisfies SR-1, SR-2, SR-15 (SE-2, SE-6, SE-7, SE-20).

- **Files:**
  - `src/lib/release-switches.ts`: add `repoConfig`.
  - new `electron/repo-config/repo-config-file.ts`: `readRepoConfig(root)` returns
    `{ shared, local, effective, origin: Record<key, "shared"|"local">, errors[] }`, using a
    pure merge plus git validation of the prefix.
  - new `electron/repo-config/branch-prefix.ts`: `check-ref-format` via `execFile` argv.
- **Tests first** (`repo-config-file.test.ts` on temp-dir fixtures):
  - a local key overrides the shared one, and `origin` says `local`;
  - a missing file means an empty config with no error;
  - malformed JSON surfaces its parse error and `effective` is `null`, so nothing can run;
  - a wrong type (`setup: "x"`) is an error and that key is ignored;
  - unknown keys come through untouched in `shared`;
  - **[sec]** `.deck/` or `config.json` symlinked outside the root is refused through
    `resolveInsideRoot`;
  - **[sec]** prefix `-x` is refused;
  - **[sec]** prefix `feat..` is refused (invalid ref);
  - **[sec]** `@{-1}` is refused, because `check-ref-format` output differs from the input;
  - `feat/` is accepted.
- **Acceptance:** spec Traceability row SE-6, "local key overrides shared; malformed file → error
  shown, nothing runs".

### T2 — `feat(repo-config): write the shared config from the app`

Satisfies SR-1 and SR-6's write half (SE-14).

- **Files:**
  - new `electron/repo-config/repo-config-write.ts`: merge a patch of slice-1 keys into the parsed
    shared file, keeping unknown keys and key order, then write through `writeTextFile`. When it
    creates `.deck/`, it also writes `.deck/.gitignore` containing `config.local.json`.
  - `electron/ipc/channels.ts`: `repoConfigRead: "repo_config_read"`,
    `repoConfigWrite: "repo_config_write"`.
  - new `electron/ipc/register-repo-config.ts`.
  - new `src/host/repo-config-host.ts`, using flat keys `{ repoPath }` and
    `{ repoPath, setup, sharedFiles, branchPrefix }`.
- **Tests first:**
  - a write keeps an unknown key;
  - a write never touches `config.local.json`;
  - **[sec]** a write is refused over a malformed `config.json`, leaving the bytes unchanged;
  - **[sec]** a write is refused when `repoPath` is not a git toplevel, with
    `git rev-parse --show-toplevel` compared to its realpath;
  - **[sec]** a write is refused when `.deck` is an outward symlink (`assertWritableInsideRoot`);
  - first creation adds `.deck/.gitignore`;
  - `scripts/electron-ipc-contract.test.ts` stays green with the new channels;
  - the handler throws while the switch is off.
- **Acceptance:** the SE-14 row's "edit lands in `.deck/config.json`" at handler level. The dev-app
  half is T14/T15.

### T3 — `feat(repo-setup): trust store, read-once snapshot and shared files`

Satisfies SR-3 (copy half), SR-5 (data half), SR-13 and SR-14 (SE-15, SE-16, SE-20).

- **Files** (new, under `electron/repo-setup/`):
  - `setup-trust-store.ts`: a `JsonStore` at `<userData>/repo-setup.json`, main-only;
  - `setup-snapshot.ts`: builds the snapshot, sha256, writes the run file with mode 0600, and
    holds the pending-run registry;
  - `shared-files-copy.ts`: expands each entry with `fs.promises.glob` (cwd = root, `.git`
    excluded), passes every match through `resolveInsideRoot`, copies with `COPYFILE_EXCL`
    (never overwrite), then asks `sharedIgnoreClassifier` whether each copy is ignored in the
    worktree;
  - `repo-setup-service.ts`: `prepare`, `decide` and `outcomes`.
- **Channels:** `repo_setup_prepare {repoPath, worktreePath, copyShared}`,
  `repo_setup_decide {runId, allow}`, `repo_setup_outcomes {}`, and the event
  `repo-setup:finished`. Register them in `register-repo-config.ts`.
- **Tests first** (service-level, driven the way the renderer would call it):
  - first prepare → `needs-trust` with the exact commands and the root path;
  - after `decide(allow)` → `ready`, and the second prepare of the same script is `ready`
    without a prompt;
  - editing a setup line → `needs-trust` again (the after-`git pull` case);
  - changing only `branchPrefix` → no new prompt;
  - `decide(deny)` → no run file remains and the outcome is `denied`;
  - **[sec]** a repo-written trust file is ignored: a fixture that commits `.deck/trust.json` or
    `.deck/repo-setup.json` with the right hash still yields `needs-trust`, and
    `repo-setup.json` is not in the renderer store allowlist
    (`electron/ipc/register-store.ts` test);
  - **[sec]** bytes changed after hashing do not run: prepare, then rewrite `config.json`, then
    the run file still holds the old snapshot and its sha256 equals the trusted hash;
  - **[sec]** `decide` with an unknown or reused `runId` is refused;
  - **[sec]** the unreadable store is write-locked: Allow works for that run and the file bytes
    are unchanged;
  - **[sec]** `../x`, `/etc/hosts`, and a symlink inside the root that points out are all refused
    and listed as errors, with nothing copied;
  - a glob such as `.env*` copies each match;
  - an existing destination is not overwritten;
  - a copy that the worktree's git does not ignore comes back as a warning;
  - a malformed config → `invalid` and nothing is copied or run;
  - on Windows → `unsupported-platform` (subject to A1), with the platform injected.
- **Acceptance:** the SE-16 row's "first run prompts; second run silent; edit the script →
  prompts again; Deny → no command runs" at service level, and the SE-20 row's
  "repo-written trust file ignored; bytes changed after hash do not run; `../` and outward symlink
  refused".

### T4 — `fix(worktree): end options before the destination path`

Satisfies SR-15 (SE-20), fork F2.

- **Files:** `electron/git/worktree.ts`, at `:241` and `:247`.
- **Tests first** (`worktree.test.ts`): the argv has `--` right before `destPath` in all three
  shapes (new branch, with base, `checkoutExisting`). The existing interrupted-run cases stay
  green.
- **Acceptance:** "git called by argv with `--`" (SE-20), as far as git allows. See the finding on
  `check-ref-format`.

### T5 — `feat(terminal): run repo setup in its own pane (R4)`

Satisfies SR-3 (visible pane, exit status) (SE-15), fork F1.

- **Files:**
  - `electron/pty/spawn.ts`: `validateSpawnOptions` accepts an optional string `setupRun`;
    `spawnShell` takes a resolved `{ executable, args, env }` override.
  - `electron/pty/manager.ts`: an exit hook for setup panes.
  - `electron/ipc/register-shell.ts`: resolve the token through the T3 registry (single use)
    before spawning.
  - `src/terminal/pty-client.ts:19,127`: flat `setupRun`.
  - `src/terminal/tab-materialize.ts:120`: `setupRun?: string`.
  - `src/terminal/tab-manager.ts` and `terminal-manager.ts`: pass `setupRun` to the one leaf's
    first spawn only. Never journal it and never count it.
- **Tests first:**
  - spawn with a valid token runs the run file with `DECK_ROOT_PATH`, `DECK_WORKTREE_NAME` and
    `DECK_WORKTREE_PATH` set, using an injected `pty.spawn` that asserts argv and env;
  - **[sec]** a reused or unknown token is refused and no PTY spawns;
  - **[sec]** argv carries the run file as `$0` and never interpolates it into the `-c` text;
  - the exit code reaches the outcome store and `repo-setup:finished`;
  - Enter-respawn after exit spawns a plain shell (`terminal-manager` test);
  - the materialized setup tab is absent from the session journal payload and from the agent
    launch count;
  - `scripts/electron-ipc-contract.test.ts` sees `setupRun` on both sides.
- **Acceptance:** the SE-15 row's "`exit 0`: agent starts after" and "`exit 1`: … agent not
  started" at the plumbing level. T6 closes it end to end.

### T6 — `feat(repo-setup): run setup after worktree create and gate the agent`

Satisfies SR-3 and SR-5 (SE-15, SE-16).

- **Files:**
  - new `src/repo-config/worktree-setup.ts`: `runWorktreeSetup({ repoPath, worktreePath, copyShared })`
    resolves `none | ok | failed | denied | invalid | unsupported`, using injected
    `materializeSetupTab` and `confirmTrust`.
  - new `src/repo-config/setup-outcomes-store.ts`: a window-scoped signal (R5), seeded from
    `repo_setup_outcomes` and updated by `repo-setup:finished`.
  - new `src/repo-config/setup-trust-dialog.tsx`: `Dialog` and `Button` from `src/ui/controls`
    (R12), type-scale steps only (R11). It shows the repo path, the exact commands in mono and
    scrollable, a one-line source tag ("from .deck/config.json", "…config.local.json" or
    "imported"), and Allow and Deny.
  - `src/open-board/use-worktree-form.ts:119`: call `onSuccess` first, then start setup without
    awaiting it. The forms launch no agent, so there is nothing to gate. Awaiting would hold the
    form in `creating` through the trust dialog and the whole run, and would delay
    `rememberOnRail` and the Open board's `selectWorkspace`.
  - `src/launcher/use-bar-destination.ts:114-135`, in this order:
    1. `onPickProject(path)`;
    2. run setup and await it;
    3. re-check the aim against the new worktree path, not against `startedFor`;
    4. `onRun`.

    The order matters because `currentPath` is a prop (`command-bar.tsx:170-172`). The setup tab
    materializes on stage by default (`tab-materialize.ts:156-160`), so it can move the aim, and
    the stale-aim guard at `:118` would then cancel an agent after `exit 0`. If the re-check finds
    the aim moved elsewhere, show "Setup finished; the agent was not started" instead of skipping
    silently.
  - `src/ui/app.tsx`: wire `materializeSetupTab` to `TabManager.materialize` (one function; no
    edits elsewhere in the file).
- **Tests first** (bar and form tests through their hooks; fake host and fake materialize):
  - setup exits 1 → `onRun` is never called, the worktree path stays, the outcome is `failed`,
    and the bar shows "Setup failed — see the setup tab";
  - setup exits 0 → `onRun` is called after the finished event and never before;
  - the aim follows the setup tab onto the new worktree and setup exits 0 → the agent still runs;
  - a form submit calls `onSuccess` before setup finishes, and setup still runs;
  - no `setup` → `onRun` runs with no setup tab materialized;
  - Deny → no tab materialized, the worktree stays, the outcome is `denied` with Re-run offered;
  - the trust dialog shows exactly the commands main returned, and pressing Deny or Allow calls
    `repo_setup_decide` with the `runId`;
  - an aim change while setup runs → no launch;
  - switch off → behaves exactly like today.
- **Acceptance:** the full SE-15 and SE-16 rows on a fixture repo, at hook level.

### T7 — `feat(launcher): propose branch names with the repo's branchPrefix`

Satisfies SR-4 (SE-7).

- **Files:**
  - new `src/repo-config/repo-config-store.ts`: a window-scoped cache of `repo_config_read` per
    repo, refreshed on window focus and after a Projects edit;
  - `src/launcher/bar-results.ts:172-179`: the create row's `name` = prefix + query, unless the
    query already starts with the prefix; the label shows the full name;
  - `src/open-board/use-worktree-form.ts:60-64`: `setRepo` prefills an empty branch with the
    prefix.
- **Tests first:**
  - query `login`, prefix `kt/` → create row `kt/login`;
  - query `kt/login` → unchanged;
  - an existing-branch row is never prefixed;
  - an invalid prefix (T1 error) → no prefix;
  - the form's branch field shows `kt/` after picking the repo, and a typed branch is never
    overwritten.
- **Acceptance:** the SE-7 row's "proposed branch has the prefix".

### T8 — `feat(rail): failed setup mark, Re-run setup and Project settings…`

Satisfies SR-3 (mark, Re-run) and SR-6 (menu entry) (SE-14, SE-15), fork F3.

- **Files:**
  - `src/ui/project-rail/project-rail-header-actions.tsx:98-124` and
    `project-rail-project-commands.ts`: **Project settings…**;
  - `project-rail-row-actions.tsx` and `project-rail-checkout.tsx`: **Re-run setup** on a
    worktree row, and the failed mark using the existing `rail-status-mark` control in the
    error colour role, tooltip "Setup failed";
  - `src/ui/worktree-card-menus.tsx:472` `actionGroups` and `src/ui/worktree-card-row.tsx`: the
    same two rows and the mark on the legacy rail;
  - `src/ui/settings/settings-focus-store.ts`: `openSettingsAt("projects")` plus a
    `selectedProject` signal.
- **Tests first:**
  - a `failed` outcome for a checkout path shows the mark, and `ok` or none shows nothing;
  - Re-run calls `runWorktreeSetup` with `copyShared: false`, and the mark clears on `ok`;
  - Project settings… opens Settings on `projects` with that repo selected;
  - the rows are absent while the switch is off and on a non-git folder;
  - Re-run appears only on a worktree row whose repo has `setup`.
- **Acceptance:** the SE-14 row's "menu item opens the page on that repo" and the SE-15 row's
  "row failed …, Re-run works", at component level. The dev app is covered in T14/T15.

### T9 — `feat(settings): Projects page`

Satisfies SR-6 (SE-4, SE-14).

- **Files:**
  - `src/ui/settings/active-category-store.ts` (`"projects"`), `settings-categories.ts` (entry,
    filtered by the switch where the list is read), and `src/settings/settings-registry.ts`
    `SETTINGS_PAGES` if the page union needs it;
  - new `src/ui/settings/sections/projects-section.tsx`: a repo list from the rail's projects
    (`repositoryScans`, `src/repositories/repositories-store.ts:29`, repositories only). It shows
    editable fields for `setup` (one command per line), `sharedFiles` (one per line) and
    `branchPrefix`, using the `Field`, `Input` and `CommitTextarea` controls. An "Overridden on
    this machine" `Badge` marks a value from `config.local.json`, and that field is read-only.
    The parse error is shown with no save. Also shown: "Runs with sh", and A1's Windows line.
  - `src/ui/command-settings/command-settings-view.ts` (`LegacyPiece` `"projects"`) and the
    piece mount;
  - new `src/settings/project-search.ts`: static hits for the page and its three field labels,
    merged into `searchSettings` results and `buildCommandItems`.
- **Tests first:**
  - picking a repo shows its effective values;
  - editing and committing a field calls `repo_config_write` with flat keys, and the file gains
    the key (integration with T2 on a temp repo);
  - a local-override value shows the label and is not editable;
  - a malformed file shows its error and no field can save;
  - searching "branch prefix" or "projects" lists the page on both surfaces;
  - the category is hidden with the switch off.
- **Acceptance:** the SE-14 row except the dev-app walk, and the SE-4 row's "worktree cleanup is
  not added to Settings" (no such row; asserted by a test that lists the page's controls).

### T10 — `feat(repo-config): read a reference app's setup file as imported` (droppable, A2)

Satisfies SR-7 and SR-16 (SE-6, SE-20).

- **Files:** `electron/repo-config/repo-config-file.ts`, which reads the reference app's setup
  file read-only when `.deck/config.json` is absent. The path and format come from the ledger's
  2026-11-06 source read; never write it, and never name the app in code or UI ("imported").
- **Tests first:**
  - **[sec]** the imported script prompts: the first prepare is `needs-trust` with
    `source: imported`;
  - **[sec]** its bytes are hashed the same way;
  - **[sec]** the imported file's mtime and bytes are unchanged after read, prepare, run, and
    after a Projects page save (which writes `.deck/config.json` instead);
  - the Projects page shows "imported".
- **Drop rule:** more than one commit, or the format needs anything beyond a JSON or line list.
  Then drop it and record in the Handoff "SR-7 dropped: <reason>".

### T11 — `docs: repo config, setup and the Projects page`

- **`docs/user/settings.md`:** new `## Projects` section covering what the page edits, the two
  files, the override label, Runs with sh, trust (Allow/Deny, asks again when the script changes),
  and the failed mark with Re-run.
- **`docs/user/agents.md`:** one paragraph where worktrees are described, saying that a new
  worktree runs the repo's setup first and the agent starts after it.
- **vi translations:** update `marketing/landing-prototype/docs/translations/vi/settings.md` and
  `agents.md` in the same commit, then run `npm run docs:translations -- --stamp vi/settings`
  (and `vi/agents`). Every guide link must name a real heading, or the landing build fails.
- **`docs/internals/terminal.md`** "Materialization and agent launch": a short paragraph for
  setup runs. Main chooses the argv, the token is single use, the run is never journaled, and the
  exit code is setup's.
- **`docs/internals/traps.md`** "Data and contracts":
  - trust lives in userData and is keyed on root + snapshot hash;
  - read once and run the copy;
  - an unreadable trust store is write-locked;
  - a split setup tab loses its log.
- **`docs/internals/overview.md:119-122`:** add `repo-setup.json` to the main-only stores.
- **`docs/internals/agent-rail.md`:** the two menu rows and the failed mark.
- **Timing:** the user guides land now but describe switch-gated behaviour. Alternatively, keep
  them on the branch until activation. **Decided:** user-guide edits ride the T15 activation
  commit. Internals land now.
- **Check:** `bash ~/.claude/scripts/docs-anchors.sh` passes.

### T12 — `feat(gallery): repo config specimens` (no app launch)

- **Files:** new `src/gallery/sections/repo-config-section.tsx`, rendering the real components
  with fixture data:
  - the trust dialog for a shared, a local and an imported script;
  - the Projects page with clean, overridden and malformed states;
  - the project-rail checkout row with the failed mark;
  - both rail menus open with the new rows;
  - the legacy card menu rows.
- **Screenshots:** take them with the capture method A4 picks, in the dark and light themes, into
  the session scratch dir, never the repo. The Deck app is never launched.
- **Tests:** `gallery-entry.test.ts` stays green, and no shipping module imports the gallery (R7).

### T13 — Security review before the slice ships (spec "Forks", line 54)

- A read-only `security-reviewer` subagent reviews the slice diff (`<base>..HEAD`). It is given
  the code and SR-13…SR-16, not this plan's conclusions.
- Spot-check every finding before it enters the Handoff (memory "verify subagent review
  evidence").
- Fix CRITICAL and HIGH findings as `fix(repo-setup): …` commits with a test each. Record the rest
  in the Handoff.

### T14 — E2E gate (AGENTS.md): **waits for the owner's explicit go**

Slice 1 is a new user-facing flow, so the gate applies. The owner forbade Playwright launches of
Deck unless asked in that task (memory, 2026-10-24). When the owner says go, run the
`test-deck-app` skill with an isolated `userData` and walk:

1. A fixture repo with `setup: ["exit 1"]`: create a worktree with an agent from the bar. Expect
   the trust prompt, Allow, the setup tab showing the failure, the worktree kept, the row marked,
   and no agent pane. Then Re-run.
2. The same repo with `exit 0`: no prompt the second time, and the agent starts after setup.
3. Edit the script, create again, and expect the prompt to return. Deny: no command runs, the
   worktree stays.
4. `sharedFiles: [".env"]` is copied, and `"../x"` is listed as refused.
5. `branchPrefix: "kt/"`: the bar's create row proposes `kt/<name>`.
6. Rail Project settings… opens the page on that repo. An edit lands in `.deck/config.json`, and a
   `config.local.json` value shows its label.

Report each flow with its result. Afterwards, remove any hook groups an isolated run added to the
real `~/.codex/hooks.json` (memory "isolated runs pollute Codex hooks").

### T15 — Owner eye approval, then activation (one batch, after the last build task)

1. Show the owner the T12 screenshots: the trust prompt, the Projects page, the rail failed mark,
   and the menu items, in both themes. Also show the T14 flow report if it ran.
2. On approval, write one commit on `main`:
   `feat(repo-config): turn on repo config and setup`. It flips `repoConfig.enabled` to `true`,
   adds the `CHANGELOG.md` `## Unreleased` entry, and adds the T11 user-guide edits. Per the
   traps.md release-switch convention, that entry rides the activation commit, not each merge.
3. Push only with the owner's approval. Mark slice 1 `Done` in the Slice queue with the date and
   commits.
4. Then file the SE-13 vault cards if they do not exist yet (spec Traceability SE-12/SE-13 rows).

## Traceability (slice 1)

| Requirement | Decision | Task(s) | Acceptance check (spec Traceability) |
| ----------- | -------- | ------- | ------------------------------------ |
| SR-1 | SE-2, SE-3, SE-6 | T1, T2 | local overrides shared; malformed → error, nothing runs |
| SR-2 | SE-7 | T1 | the three keys validated |
| SR-3 | SE-7, SE-15 | T3, T5, T6, T8, T14 | `exit 1`: kept, marked, no agent, Re-run; `exit 0`: agent after; files copied |
| SR-4 | SE-7 | T7, T14 | proposed branch has the prefix |
| SR-5 | SE-16 | T3, T6, T14 | first prompts, second silent, edit prompts, Deny runs nothing |
| SR-6 | SE-4, SE-14 | T2, T8, T9, T14, T15 | menu opens the page on the repo; edit lands; override labelled |
| SR-7 | SE-6 | T10 (droppable) | imported file never written |
| SR-13 | SE-16, SE-20 | T3 | repo-written trust ignored; changed bytes do not run |
| SR-14 | SE-20 | T3 | `../` and outward symlink refused; not-ignored warning |
| SR-15 | SE-20 | T1, T4 | `-x` and invalid ref refused; argv with `--` where git accepts it |
| SR-16 | SE-20 | T10 | imported script prompts |
| SE-1 | each SR names its user and moment | this plan | Setup: whoever creates a worktree, at create. Prefix: at naming. Projects page: the repo owner, when onboarding a repo |

## Handoff

Progress: T0-T9, T11 (internals), T12, T13 done and fast-forwarded into local `main` on 2026-11-07. T10 dropped. T14 and T15 wait for the owner. Nothing pushed.

- Checkout / branch: worktree `.claude/worktrees/settings-expansion`, branch `worktree-settings-expansion`, from local `main` `c72e06e9`; last merge head `3690ae48`. Worktree and branch still exist (clean, deletable after the owner's walk).
- Commits on `main`: T1 `e3d69654`; T2 `e5b53a29`; T4 `ba09ae8d`; T3 `be34830c`; T5 `3f05d7b1`; T6 `333e3cc6`; T7 `a389dce6`; T9 `44a7e251` (done before T8); T8 `072d53c1`; style fix `7f13b75e`; T11 `ecf5f70d`; T12 `fc435b02`; T13 fixes `3690ae48`.
- Gates observed: per-task `scripts/check-changed.sh` exit 0; `tsc --noEmit` clean at each merge; `vitest run scripts/ src/styles/` = 4 failed, 539 passed. Those 4 fail on pristine `c72e06e9` too (peer work: `ui-preset-boundary` x2, `ui-raw-controls`, `composition-rules`); compared output with a pristine checkout, the new-name list is identical after `7f13b75e`. Full `vitest run src` also fails: `dock-changes*.test.tsx` (2) and `browser-panel.test.tsx` (1), all red on pristine too. `electron/pty/spawn.test.ts` "no bootstrap env on Windows" fails inside a Deck pane (inherited `ZDOTDIR`), passes under `env -i`.
- Not run: T14 E2E, T15 eye approval and activation, full suite/build/electron:build (CI). Windows paths are unit-tested only.
- Dropped: **SR-7 / T10.** The ledger records no path or format for the reference app's setup file ("scripts with a per-machine override" only), and building a trust-gated execution path from memory would be a guess. SR-16 therefore has no extra code: imported scripts would use the same `needs-trust` gate (`source: "imported"` is already carried end to end). Reopen with the real path and format.
- Decided alone: (1) unreadable/malformed file -> `effective: null`; (2) `.deck/.gitignore` written whenever absent, never overwritten; (3) `prepare` throws unless the worktree is a checkout of the same repo (same git common dir); (4) Deny records outcome `denied`; (5) run file re-hashed in `runs.take` just before spawn; (6) setup pane cwd forced to the worktree in main; (7) shared files: files only, max 64 entries, 500 matches per entry, 5 MB each, `node_modules` and `.git` skipped, confinement checked before `mkdir`; (8) bar aim re-check after setup accepts the new path or the starting project; (9) Windows: `unsupported-platform`, agent still starts (SE-21); (10) trust dialog is a global signal dialog mounted by `RepoConfigShell` (one JSX line in `app.tsx`); (11) T9 built before T8 (T8 needs the `projects` category); (12) Re-run and Project settings rows live in the shared `actionGroups`, so the project rail checkout menu also shows Project settings… (plan listed Re-run only there); (13) gallery `main.tsx` now sets `isDevelopment: true` (it draws the owner's dev build; without it gated specimens vanish) and screenshots come from the repo's gallery page in headless Chrome, not a scratch harness (no app launched either way); (14) locked Projects fields (local override, malformed file) are `inert` and dimmed; (15) new markup uses chrome classes, not Tailwind utilities, to keep `ui-preset-boundary` from growing; (16) `rendererReleaseSwitches` is on in dev, so existing rail tests pin the switch off.
- Forks resolved: F1 as planned (fish falls back to `/bin/sh -lc`); F2 with option args moved before `--`; F3; F4. No unlisted fork.
- T13 security review (subagent, findings spot-checked against code): F2 MEDIUM (unbounded glob), F4 LOW (mkdir before confinement), F7 LOW (stat race), F6 spawn-error half: FIXED in `3690ae48` with tests. Accepted, not fixed: **F1 (reported HIGH)**: the renderer can call `repo_setup_decide(allow)` itself; no new capability, because the same renderer already has `spawn_shell` + `write_pty` and can type any command in a pane, so Allow is a UI consent gate, not a boundary against a compromised renderer. A native main-process confirm is an option if the owner wants one. F5 (run file reopened by the shell after the hash check; needs a same-user process in a 0600 userData dir), F6 TTL/cleanup of unspent run records and files, and F3 (hypothesis: copied dotfiles such as `.envrc` execute later) stay open as LOW and unverified.
- Screenshots (headless Chrome on the repo gallery page, section `repo config`; both themes): `~/scratch/spacevibe-deck/settings-slice1/{graphite,deck-light}-{trust-a,trust-b,trust-c,page-clean,page-local,page-broken,rail}.png`.
- Blockers: none.
- **T14 E2E (owner's go 2026-11-07), real Electron app, isolated userData, stub agents.** Instance: worktree `.claude/worktrees/settings-expansion`, commit `4e892613` (merged to local main), userData in a scratch dir (deleted after), last run Electron pid 38592; stubs for claude/codex/gemini only `touch agent-started.marker`; demo repo copy (setup echo/sleep 2/ls -la/echo, sharedFiles [".env"], branchPrefix "demo/"). Result: 28 of 28 checks pass on the final run, `errors` empty. Evidence in `~/scratch/spacevibe-deck/settings-slice1/e2e/`: 17 screenshots, `run.log` (every check), `e2e-walk.mp4`.
  - Flows (real `page.click`/`fill`/`keyboard` input; synthetic only for `capturePage` screenshots and reading files on disk): 1 Settings -> Projects shows the three values, and the header menu "Project settings…" opens the page on that repo. 2 the bar's create row proposes `demo/feat1`. 3 the trust prompt shows exactly the 4 commands; Allow; the setup tab ("sh") lists `.env` in `ls -la` (by eye, shot 07); `.env` exists in the worktree; `repo-setup.json` holds root + hash; the agent stub marker appears after setup. 4 second worktree: no prompt, `.env` copied, agent marker. 5 Projects-page edit to `exit 1` landed in `.deck/config.json`; next create re-prompted; Allow; bar "Setup failed. See the setup tab."; red mark on the row; worktree kept; no agent marker; row menu has Re-run setup; script fixed to `touch ran.marker`, Re-run re-prompted (new hash), Allow, `ran.marker` exists, mark cleared. 6 new script, Deny: worktree created, `ran2.marker` absent, no agent marker. 7 no console or page errors.
  - Baseline: `01-baseline.png` (demo repo on the rail, no worktrees, no `repo-setup.json`). Repetition: four creates (feat1..feat4) through Allow, silent reuse, changed-hash re-prompt, failure then Re-run, and Deny.
  - **Defect found and fixed (`4e892613`, its test fails without the fix):** with linked worktrees on the rail, the Projects page listed each checkout as a repository and the first in map order was a worktree, so an edit was written to that worktree's `.deck/config.json` (run 3 wrote to `feat2`). It now lists one entry per repository (by git directory) and uses the primary checkout.
  - Observations, not fixed: (a) the bar keeps "Setup failed" + Retry after a later Re-run succeeds; (b) Re-run through the rail row's "New here" submenu does nothing under a Playwright mouse click, and neither does the existing "Open shell" item in that submenu (no IPC fired), so it looks like harness or submenu pointer behaviour; keyboard (ArrowRight, ArrowDown, Enter) and the checkout-line right-click menu work; a real-mouse check is worth doing; (c) a Re-run whose `prepare` rejects shows nothing on screen.
  - Deviations: `recordVideo` closes this Electron window and times out `page.screenshot`, so the video is `capturePage` frames every ~250 ms stitched at 3 fps (ffmpeg). The worktree's `node_modules` vanished mid-session (cause unknown, git unchanged) and was restored with `npm install` + `node node_modules/electron/install.js`. `npm run build` and `electron:build` ran in the worktree only.
  - Not checked: real claude/codex (stubs only), Windows, light theme in the running app, the legacy rail, relaunch persistence of failed marks, splitting the setup tab, a real-mouse click through the "New here" submenu.
  - Skill gaps: warn that `recordVideo` can break Electron windows (use `capturePage`); a killed driver leaves an Electron holding the userData lock and the next launch hangs; note `ipcMain._invokeHandlers` wrapping for IPC tracing; stub agents should leave a marker file (agent rows revert to Shell when the stub exits).
- Next: T15 eye review of the screenshots in `e2e/` and in `settings-slice1/`, then the activation commit.

/goal Ship Deck settings-expansion slice 1 (docs/specs/2026-11-06-settings-expansion.md SR-1…SR-7, SR-13…SR-16) behind the `repoConfig` switch in worktree `.claude/worktrees/settings-expansion`, following docs/plans/2026-11-06-settings-expansion.md T1–T13. Done when: a local config key overrides the shared one and a malformed file shows its error and runs nothing; creating a worktree copies sharedFiles (refusing `../` and outward symlinks), proposes a branch with branchPrefix (refusing `-x` and invalid refs), and runs setup in a visible tab after an Allow/Deny prompt remembered per repo + hash in userData (a repo-written trust file is ignored, changed bytes re-prompt and never run); `exit 1` keeps the worktree, marks the rail row failed, starts no agent and offers Re-run; `exit 0` starts the agent after; Settings → Projects edits `.deck/config.json` and labels local overrides, reachable from the rail's Project settings…; all verified by the tests beside each file, `scripts/check-changed.sh`, and `npx vitest run scripts/ src/styles/ --exclude '.claude/**'`. Stop before the E2E app launch (owner's go), the eye approval, activation, and any push the contract does not cover.
