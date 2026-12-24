# Settings expansion: decision ledger (2026-11-06)

Source: grilling session with the owner, opened by "why does our Settings have so few features and actions while other ADEs have many". Facts behind the rounds:

- Deck today: about 31 keys in `src/settings/settings-registry.ts`, about 19 shown on Settings pages (agents 8, appearance 6, terminal, browser, notifications, shortcuts, links 1 each). No repo-level config file, no setup script.
- Reference app O (source read 2026-11-06): about 275 settings entries over ~37 panes. Reference app P (source read 2026-11-05): about 94 rows plus 7 integrations. Most of the gap is in groups Deck does not own: remote hosts, accounts/billing/org, integrations, and (for O) terminal depth. Both keep per-repo config in a file (`setup`/`teardown`/`run` scripts) with a per-machine override.

The owner approved every round as recommended ("approve 1-5", "approve, nhưng cấu hình kia chưa làm có thể vào list roadmap để làm sau cũng được mà", "approve").

| ID | Decision | Owner words / status |
|----|----------|----------------------|
| SE-1 | Settings grows to close **capability** gaps first; looking more complete is secondary. A new setting must name who needs to change it and when; no parity-checklist additions | "approve 1-5" (Q1) |
| SE-2 | Deck stays opinionated (few settings, good defaults). The power-user escape hatch is a **repo-level config file**, not a global `settings.json` | "approve 1-5" (Q2, as revised after the inventory) |
| SE-3 | Add per-project (per-repo) settings; this is the first priority | "approve 1-5" (Q3) |
| SE-4 | Settings may hold **configuration actions** (install/update agents, hooks, test notification). Day-to-day operational actions (e.g. cleaning worktrees) stay on the rail or menus | "approve 1-5" (Q4) |
| SE-5 | Output: this ledger, then a spec whose slices run as a queue | "approve 1-5" (Q5) |
| SE-6 | Repo config lives in `.deck/config.json` (committed, shared) plus `.deck/config.local.json` (gitignored, per-machine override). Reading the reference apps' `setup` scripts read-only is in scope if cheap | "approve" (Q6) |
| SE-7 | Repo config slice 1: `setup` (runs on worktree create), `sharedFiles` (copied into a new worktree, e.g. `.env`), `branchPrefix` | "approve" (Q7) |
| SE-8 | Repo config slice 2 (roadmap): `run` command with a Run button, `teardown`, `worktreeLocation`, per-repo default agent | "approve … vào list roadmap" (Q7) |
| SE-9 | Agent behaviour added: resume after restart (SE-15) and per-provider usage on the status bar (SE-16) | "approve" (Q8 a, b) |
| SE-10 | Terminal adds: Option as Alt, copy on select, cursor style and blink, line height | "approve" (Q9) |
| SE-11 | Settings actions added: send test notification; per-agent CLI install/update status and button; install/remove agent hooks | "approve" (Q10 a, b, d) |
| SE-12 | Roadmap, not dropped: account/billing/org, remote SSH/WSL, integrations (Jira/Linear/Slack), MCP config, voice; stop idle agents; continue when a usage limit resets; terminal theme import (Ghostty/Kitty); settings export/import; SE-8 | "cấu hình kia chưa làm có thể vào list roadmap để làm sau" (Q8 c, d; Q9; Q10 c; Q11) |
| SE-13 | Roadmap items are recorded twice: the spec's `Deferred` section with ledger IDs, and a card per group in the owner's task vault, linked from its `deck-roadmap` note (an existing idea card is extended, not duplicated) | "approve" (Q12 c) |
| SE-14 | Settings gets a **Projects** page listing repos; a rail repo row's menu has "Project settings…" jumping there. The UI writes `.deck/config.json` directly (one source); a value overridden in `config.local.json` is labelled as overridden on this machine | "approve" (Q13 a) |
| SE-15 | `setup` runs in a visible pane/tab; the agent starts only after `setup` exits 0; on failure the worktree is kept, the rail marks it failed, and a Re-run action is offered | "approve" (Q14) |
| SE-16 | Trust: before a repo script first runs, and whenever its content hash changes, Deck shows the command with Allow/Deny; the choice is remembered per repo + hash | "approve" (Q15) |
| SE-17 | New setting "On launch": `Ask` / `Resume` / `Start fresh`, default `Ask` (today's behaviour). Resume reopens agent sessions and never sends a prompt | "approve" (Q16) |
| SE-18 | Status bar shows one small meter per provider (Claude, Codex) with the **remaining** share of the 5-hour window (W23 direction), tooltip = reset time; a per-provider toggle in Settings, default on when Deck can read the data | "approve" (Q17) |
| SE-20 | Security requirements carry SE-16 and the new actions: trust kept in Deck's userData (never in the repo); the hash covers exactly the bytes that run (read once, hash, run that copy); a changed script after `git pull` asks again; `sharedFiles` resolve (symlinks included) inside the repo root or are refused, with a warning when the copy is not ignored in the worktree; `branchPrefix` validated with `git check-ref-format`, git called by argv with `--`; agent install runs only pinned commands from Deck's code and shows the command first; hooks never honour proxy variables; `Resume` still asks for a session whose profile skips permissions; copy on select defaults off; usage data never enters telemetry; reading a reference app's config goes through the same trust prompt | "ok approve" (security round) |
| SE-21 | Slice 1 does not run `setup` on Windows (no `/bin/sh`; panes run `pwsh`): the worktree is still created, any agent still starts, the Projects page says setup runs on macOS and Linux; `sharedFiles` and `branchPrefix` work everywhere. Narrows SE-15 for Windows only | "ok cả" (plan approval A1, 2026-11-07) |
| SE-19 | Slice order: (1) repo config slice 1 + trust prompt + Projects page (SE-6, 7, 14, 15, 16); (2) terminal options (SE-10); (3) configuration actions (SE-11); (4) usage meters (SE-18); (5) On launch (SE-17) | "approve" (Q18) |

## Forks the spec must carry

- SE-15 touches worktree creation and pane launch, which are R4 seams (PTY ownership, tab materialization): the spec's plan names this fork up front.
- SE-16 runs repo-supplied commands: security review before the slice ships.

Every row above must map to a requirement and an acceptance check in the spec before it is committed (W20).
