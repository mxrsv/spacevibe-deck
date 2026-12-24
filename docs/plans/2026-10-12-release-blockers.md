# Release blockers before 2.11 (2026-10-12)

Status: in progress. Owner asked on 2026-10-12 to fix the release-blocking, High and Medium
findings from the pre-2.11 review, with Opus subagents.

- **Requirements:** the conversation's severity summary. Scratch reports are in
  `/tmp/deck-rel-logs/review-*.md`. No spec.
- **Checkout:** `../../spacevibe-deck-worktrees/release-blockers` on `fix/release-blockers`,
  from `main` 72ea87fa. The primary checkout holds a peer session's 36 dirty paths, so do not
  touch them. Its `CHANGELOG.md` overlaps.

## Tasks

| #   | Finding                                                                                | Owner         | Files                                                                                       |
| --- | -------------------------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------- |
| 1   | zsh `HISTFILE` lands in Deck's ZDOTDIR (macOS `/etc/zshrc:16`)                         | A             | `electron/agent-shell/shell-bootstrap.ts`                                                   |
| 7   | wrapper dir only tested for presence on PATH, not position                             | A             | `shell-bootstrap.ts`                                                                        |
| 8   | same-name shim re-entry marks the pane's own agent nested                              | A             | `electron/agent-shell/agent-wrappers.ts`, `electron/pty/spawn.ts`                           |
| 9   | nested `claude -p` claims the pane when the outer or inner agent bypasses the wrapper   | A             | wrappers, `electron/agent-hooks/claude-hooks-file.ts`                                       |
| 4   | Claude hook `curl` lacks `-q --noproxy '*'`                                            | A             | `claude-hooks-file.ts`                                                                      |
| 2   | folded diff column covers a focused document; typing + ⌘S writes it                    | B             | `src/files/ui/diff-column.tsx`, `src/ui/app.tsx`                                            |
| 11  | codicon import can reject the shared `loadMonaco`                                      | B             | `src/files/editor-host.ts`                                                                  |
| 10  | Esc/Ctrl+C sets `hasRun:false` → session-tail-store reads a new occupant               | C             | `src/terminal/agent-attention.ts`, `src/terminal/session-tail-store.ts`                     |
| 6   | Codex Signals slice (8398d5d7..72ea87fa) unreviewed                                    | D (read-only) | none                                                                                        |
| 3,5 | CHANGELOG: drop 6 entries shipped in 2.10.0, add diff column, disclose the `~/.claude/settings.json` write | lead | `CHANGELOG.md` (last commit) |

Agents do not commit, and do not touch `docs/internals/file-surface.md`,
`docs/DESIGN-LANGUAGE.md` or `docs/specs/2026-10-11-agent-status-hooks-by-default.md`, which are
peer-dirty. The lead reads every diff and commits once per finding with `git commit -- <paths>`.

## Traps

- Cherry-picking `88a2f904` onto `origin/main` applies cleanly but writes its CHANGELOG line into
  the frozen `## 2.10.0` section. When shipping, resolve CHANGELOG by hand.
- No `## 2.11.0` heading here. It belongs to the version commit, which is the owner's fork.

## Verification

- Tests beside the changed files; typecheck of both tsconfigs; lint on the changed files;
  `scripts/` and `src/styles/` suites; build and `electron:build`.
- Isolated-HOME Electron reruns:
  - HISTFILE: `HISTFILE` is `$HOME/.zsh_history`, and a seeded entry shows in `fc -l`.
  - Fold: after narrowing, typing and ⌘S, the column has closed and `a.txt` is unchanged.

## Out of scope

The Low-tier findings and the pre-existing crash-class bugs (review 2026-09-30).

## Handoff

2026-10-13. Owner approved all four open points ("làm theo khuyến nghị"): keep the
`CLAUDE_PID` hook check, fix the Codex `--enable hooks` test, keep Codex Signals default-on
with a CHANGELOG trust sentence, ship by cherry-pick onto `origin/main`.

- **Branch:** `fix/release-blockers` rebased on `main` f22d49f6 (main gained the opencode
  Signals slice and the Tauri removal after the cut). Commits: `7a782822` interrupt tail,
  `63201388` folded diff column, `4058c939` codicon load, `9fb31295` zsh HISTFILE + PATH
  position, `bc05b0af` nested identity (shim re-entry, bypassed outer/inner, buildEnv),
  `f1b6c2e0` hook curl `-q` (the peer's `2fd0c325` had already added `--noproxy`),
  `4e691089` Codex `--enable hooks` removed (spec CX2 + Superset parity row), `605f9ce1`
  Codex probe off the window-init path, `7c43c777` CHANGELOG.
- **4b check:** Claude Code 2.1.296 (native binary) puts the exec'd wrapper's pid in a hook's
  `CLAUDE_PID` (SessionStart and Stop both 95130 = wrapper `$$`).
- **Ship tree:** the worktree is detached on `origin/main` + 71 commits (the `git cherry`
  `+` set minus `ca3ef483`, `d6f48c6b`, `f22d49f6` and the CHANGELOG-only commits; mixed
  commits picked without their CHANGELOG hunk), then `f937ce8f` terminal.md Tauri line and
  `9aff1502` hand-built CHANGELOG. Conflicts: `06-stage-panes.css` (kept the banner removal),
  `terminal.md` twice (kept the slice text, re-applied the Electron-only line). Final tree
  equals the branch except origin-only commits (`b947db8c` perf, `7548207a`, landing) — checked
  line by line.
- **Local main:** fast-forwarded to `605f9ce1`. The primary checkout holds a peer's dirty
  `CHANGELOG.md` (larger navigation icons), so `7c43c777` waits on the branch.
- **Ship tree gates (9aff1502):** both typechecks, lint, build, electron:build green; full vitest
  6806 passed, 3 failed, all load (load average 177): updater-smoke ×2 and search-bar pass
  alone; the 7 `backend/` files fail only because `npx vitest run` lacks `npm test`'s
  `--exclude 'backend/**'`. E2E on the ship build: HISTFILE = `$HOME/.zsh_history`, seeded entry
  in `fc -l`, no history under userData; fold closes over a focused document, stays open with
  focus in the column, and a narrow row press still opens it.
- **Push held.** The opencode slice review (`/tmp/deck-rel-logs/review-opencode.md`) found that
  any `OPENCODE_CONFIG_DIR` makes opencode 1.19.0 read `~/.claude/CLAUDE.md` instead of
  `~/.config/opencode/AGENTS.md` as global instructions; reproduced independently 2026-10-13
  (`/tmp/deck-rel-logs/oc-spot`, empty config dir). The CHANGELOG and RISK5 say only a
  user-exported directory is affected. Owner decides: plugin via `OPENCODE_CONFIG_CONTENT`,
  opencode Signals off by default, or ship with corrected disclosure.
- **Still open:** DL-19.11 wording (DESIGN-LANGUAGE.md is peer-dirty); version bump and
  `build/v2.11.0` tag are the owner's.

2026-10-14. Owner chose the symlink fix for the opencode global-instructions finding.

- **Ship tree:** the `release-blockers` worktree, still detached; HEAD `e61b4cfa` is the only
  ref. On `9aff1502`: `949c46d7` links `<userData>/agent-shell/opencode/AGENTS.md` to
  `${XDG_CONFIG_HOME:-~/.config}/opencode/AGENTS.md` at boot, outside the wrapper writes' failure
  path and skipped on win32; `63a02737` terminal.md; `978c8512` spec RISK5; `e61b4cfa` CHANGELOG
  disclosure.
- **Local main:** `dacad40b`, `e886d338`, `b8ba849d` (the first three, cherry-picked clean).
  `7c43c777` on `fix/release-blockers` still carries the old opencode disclosure; give it
  `e61b4cfa`'s wording when it lands.
- **Evidence:** a scratch OpenAI-compatible endpoint captured the system prompt of
  `opencode run` 1.19.0 under a fake HOME. Plain: the opencode `AGENTS.md`. Through Deck's
  wrapper with the marker and no link: `~/.claude/CLAUDE.md` (the bug). With the link: the
  opencode `AGENTS.md`. No user file: plain and dangling link both give `CLAUDE.md`. Marker
  off: unchanged. `opencode debug config`, `debug agent build` and the `debug skill` set match
  with and without `OPENCODE_CONFIG_DIR`.
- **Gates:** provision tests 8/8, `electron/agent-shell/` 132 passed, electron typecheck, oxlint
  and prettier on the changed files. `scripts/` + `src/styles/`: `updater-smoke` ×2 fail alone
  at load average ~250 (5 s spawn timeout, status null); `scripts/` is unchanged since
  `9aff1502`. Full suite, build and `electron:build` not rerun.
- **Push still held** for the owner.
