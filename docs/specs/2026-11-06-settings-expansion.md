# Settings expansion

Status: approved by the owner on 2026-11-06 ("ok viết plan"); slice 1 plan in `docs/plans/2026-11-06-settings-expansion.md` (local). Decisions: [decision ledger](2026-11-06-settings-expansion-decisions.md) (`SE-n`).

## Problem

Deck's Settings shows about 19 settings, against about 94 and about 275 in the two reference apps. Most of that gap is in groups Deck does not own (remote hosts, accounts, integrations), but one gap is real: Deck has no per-repo configuration, so a new worktree cannot run until the user installs dependencies and copies env files by hand, and the agent starts on a checkout that is not ready. A few preferences and configuration actions that users reach for (terminal input, agent install and hooks, usage left, what happens on launch) are also missing. Deck stays opinionated: each addition names who changes it and when (SE-1, SE-2).

## Requirements

Slices run as a queue in the order of SR-12; the first slice not `Done` is the next work (SE-5, SE-19).

### Slice 1 — repo config, trust and the Projects page

- **SR-1 Repo config file.** Deck reads `.deck/config.json` at a repo's root (committed, shared) and `.deck/config.local.json` (per machine; Deck adds it to `.deck/.gitignore` when it creates the folder). A key in the local file overrides the shared one. Unknown keys are kept on write. A malformed file shows its parse error on the Projects page and runs nothing. (SE-2, SE-3, SE-6)
- **SR-2 Slice-1 keys.** `setup` (array of shell commands), `sharedFiles` (array of repo-relative paths or globs), `branchPrefix` (string). (SE-7)
- **SR-3 Setup on worktree create.** When Deck creates a worktree for a repo whose config has `setup`: it copies `sharedFiles` into the worktree, then runs `setup` in a visible pane in the worktree, with env vars for the root path, worktree name and worktree path. An agent requested with the worktree starts only after `setup` exits 0. On a non-zero exit the worktree is kept, the rail row shows a failed state, and a Re-run setup action is offered on the row's menu. On Windows slice 1 does not run `setup`: the worktree is created, any agent starts, and the Projects page says setup runs on macOS and Linux. (SE-7, SE-15, SE-21)
- **SR-4 Branch prefix.** The branch name Deck proposes for a new worktree starts with `branchPrefix`. Deck proposes none today, so "proposes" means the two places a new branch name is filled in: the create-worktree forms' branch field (prefilled with the prefix) and the launcher bar's "New worktree" row (prefix prepended to the typed name). (SE-7)
- **SR-5 Trust prompt.** Before a repo's `setup` runs for the first time, and whenever its content hash changes, Deck shows the exact commands and the repo path with Allow and Deny. Allow is remembered per repo + hash; Deny skips setup for that worktree (the worktree is still created) and offers Re-run. (SE-16)
- **SR-6 Projects page.** Settings gets a **Projects** page listing the repos Deck knows (the rail's projects). Choosing one shows its config as editable fields for the SR-2 keys; edits write `.deck/config.json` directly. A value coming from `config.local.json` is labelled as overridden on this machine. A rail repo row's menu has **Project settings…**, which opens this page on that repo. Settings search finds the page and its fields. (SE-4, SE-14)
- **SR-7 Reference-app config (optional).** If cheap, when a repo has no `.deck/config.json`, Deck reads a reference app's setup-script file read-only as the `setup` source, shown on the Projects page as imported; it never writes that file and it passes through SR-5 like any other script. Dropping this requirement is allowed and is reported in the slice's handoff. (SE-6)

### Later slices

- **SR-8 Terminal options (slice 2).** Terminal page adds: Option as Alt (macOS), copy on select (default off), cursor style (block, bar, underline) and blink, line height. Each applies to open terminals without a restart. (SE-10, SE-20)
- **SR-9 Configuration actions (slice 3).** Notifications page: **Send test notification**. Agents page: per agent CLI, installed version or "not installed", with Install/Update; per agent with hook support, hook status with Install/Remove. (SE-4, SE-11)
- **SR-10 Usage meters (slice 4).** The status bar shows one small meter per provider (Claude, Codex) for the **remaining** share of the current 5-hour window; tooltip shows the reset time. Each provider has a toggle in Settings, default on when Deck can read that provider's data; no data → no meter. (SE-9, SE-18)
- **SR-11 On launch (slice 5).** A setting **On launch**: `Ask` / `Resume` / `Start fresh`, default `Ask` (today's last-session offer). `Resume` reopens the previous session's agents with their resume flags and never sends a prompt; `Start fresh` discards the offer. (SE-9, SE-17)
- **SR-12 Order.** Slice 1 (SR-1…SR-7, SR-13…SR-16), slice 2 (SR-8), slice 3 (SR-9), slice 4 (SR-10), slice 5 (SR-11). (SE-19)

### Security (applies to every slice it names)

- **SR-13 Trust storage and hashing (slice 1).** Trust records live in Deck's userData, never in the repo, so a repo cannot pre-approve itself. The hash covers exactly the bytes that run: the file is read once, hashed, and that copy runs. A script changed by `git pull` asks again. (SE-16, SE-20)
- **SR-14 sharedFiles confinement (slice 1).** Each entry, after resolving symlinks, must lie inside the repo root; absolute paths, `..` escapes and symlinks pointing out are refused and listed as errors. A copied file that the worktree's git does not ignore shows a warning. (SE-20)
- **SR-15 Branch prefix validation (slice 1).** The prefix plus name must pass `git check-ref-format --branch` (that command rejects `--`, exit 129, so its output must equal its input instead); a prefix starting with `-` is refused. Git is always called with an argv array, never a shell, and `git worktree add` gets `--` before its path. (SE-20)
- **SR-16 Same gate for imports (slice 1).** SR-7's imported scripts go through SR-5 and SR-13 unchanged. (SE-20)
- **SR-17 Install and hooks (slice 3).** Install/Update runs only a pinned command defined in Deck's code (never from the repo or the network), shown before it runs. Hook posts never honour proxy variables. (SE-20)
- **SR-18 Resume and permissions (slice 5).** With `Resume`, a session whose launch profile skips the agent's permission prompts is not resumed silently: Deck asks for that session. (SE-20)
- **SR-19 Telemetry (slice 4).** Usage values shown by SR-10 never enter the telemetry payload. (SE-20)

## Out of scope / Deferred

Not dropped: each is on the roadmap with a card in the owner's task vault (SE-12, SE-13).

- Repo config slice 2: `run` with a Run button, `teardown`, `worktreeLocation`, per-repo default agent (SE-8).
- Stop idle agents; continue when a usage limit resets (SE-12).
- Terminal theme import from other terminals; settings export/import (SE-12).
- Accounts, billing and organisations; remote hosts (SSH/WSL); integrations (issue trackers, chat); MCP configuration; voice (SE-12).
- A global user-edited `settings.json` (SE-2).

## Forks

- SR-3 touches worktree creation, pane launch and tab materialization (R4 seams). The plan names this fork and its verification up front.
- SR-5, SR-13–SR-18 run or install commands: a security review runs before slices 1 and 3 ship.
- Settings page structure is a DL pattern, not an invariant; new pages follow the existing page pattern unless a redesign is reviewed by eye.

## Traceability

| Decision (ledger ID, quoted) | Requirement | Acceptance check |
|---|---|---|
| SE-1 capability first, no checklist adds | Problem, every SR | Each SR names its user and moment in the plan; no SR exists only for parity |
| SE-2 opinionated; escape hatch = repo file, no global `settings.json` | SR-1, Deferred | No global settings file ships; repo file read and written as SR-1 says |
| SE-3 per-project settings first | SR-1, SR-12 | Slice 1 is repo config |
| SE-4 config actions in Settings, operational ones stay on rail/menus | SR-6, SR-9 | Settings shows install/hook/test actions; worktree cleanup is not added to Settings |
| SE-5 ledger then queued spec | SR-12 | This spec's slices carry a status in the plan; first not `Done` is next |
| SE-6 `.deck/config.json` + `.deck/config.local.json`; reference file read-only if cheap | SR-1, SR-7 | Test: local key overrides shared; malformed file → error shown, nothing runs; imported file never written |
| SE-7 slice 1 = `setup`, `sharedFiles`, `branchPrefix` | SR-2, SR-3, SR-4 | Create a worktree on a fixture repo: files copied, setup ran, proposed branch has the prefix |
| SE-8 slice 2 keys to roadmap | Deferred | Listed in Deferred; vault card exists |
| SE-9 resume + usage on status bar | SR-10, SR-11 | See SE-17, SE-18 rows |
| SE-10 Option as Alt, copy on select, cursor, line height | SR-8 | Each setting changes an open terminal without restart (test on the xterm options) |
| SE-11 test notification, agent install/update, hooks install/remove | SR-9 | Each action works from Settings; status updates after it runs |
| SE-12 deferred groups on the roadmap | Deferred | Each item listed; a vault card per group |
| SE-13 Deferred section + vault cards | Deferred | Both exist and link to this spec |
| SE-14 Projects page, rail "Project settings…", UI writes the file, local override labelled | SR-6 | Dev app (W22): menu item opens the page on that repo; edit lands in `.deck/config.json`; overridden value shows its label |
| SE-15 visible setup pane, agent after exit 0, failure keeps worktree + mark + Re-run | SR-3 | Fixture with `exit 1`: worktree kept, row failed, agent not started, Re-run works; `exit 0`: agent starts after |
| SE-16 Allow/Deny per repo + hash | SR-5, SR-13 | First run prompts; second run silent; edit the script → prompts again; Deny → no command runs |
| SE-17 On launch Ask/Resume/Start fresh, default Ask, no prompt sent | SR-11, SR-18 | Each value tested against the last-session offer; no keystrokes written to a resumed pane |
| SE-18 remaining share of 5h, tooltip reset, toggle per provider | SR-10 | Meter value = 100 − used% from the reader on real data (W23); toggle hides it; no data → no meter |
| SE-19 slice order | SR-12 | Plan tasks follow the order |
| SE-21 no `setup` on Windows in slice 1 | SR-3 | Platform test: `win32` → prepare answers unsupported, worktree created, agent starts, nothing runs |
| SE-20 security requirements | SR-13…SR-19, SR-8 | Tests: a repo-written trust file is ignored; bytes changed after hash do not run; `../` and outward symlink refused; prefix `-x` and invalid ref refused; install command comes from code; hook post ignores `HTTPS_PROXY`; skip-permissions session asks on Resume; telemetry payload has no usage field; copy on select default off |

## Open before build

None from the owner. The plan for slice 1 resolves internally: where trust records live in userData, how the setup pane appears in the tab model (R4 fork), and the env var names.
