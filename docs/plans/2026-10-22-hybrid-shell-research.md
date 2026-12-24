# Hybrid shell research (constraints before an implementation plan)

Updated: 2026-10-22. Active execution record.
Spec: [Agent-first shell layout](../../.claude/worktrees/layout-mocks/docs/specs/2026-10-22-agent-first-shell-layout.md)
(on branch `worktree-layout-mocks`). Mocks: [surface option mocks](2026-10-22-surface-option-mocks.md).

## Why

The owner accepted the hybrid mock "for now" (`?option=hybrid`, commit `8fc8f536`): the inbox
rail, the stacked-sections dock holding the folder-tree Changes, the hunk review queue on the
stage, and the browser beside the focused agent's terminal. Before an implementation plan, six
questions decide which parts are chrome-only and which touch an R4 seam (a fork under
AGENTS.md). Research only: no product code changes.

## Operating rules

- Work from the worktree `.claude/worktrees/layout-mocks`. Read current Deck behaviour at
  `origin/main` (fetch first), never from the gallery mock.
- One Sonnet subagent per question, in parallel, read-only. The coordinator re-reads every
  cited `file:line` before a claim enters the spec; subagents have fabricated quotes before.
- Each finding is either confirmed (trigger, code path and result, with `file:line`) or
  labelled a hypothesis with the next discriminating check (W13).
- Results go into the spec as constraints and OD answers: English, no reference-app names,
  rewrite in place rather than append. Commit the spec with `git commit -- <path>`; no push
  without the owner.

## Questions

- [x] **R1 Chord audit.** Known collisions in the mocks: ⌘⇧D (diff open/close) is Split
  stacked, ⌘⇧G (dock toggle and the Changes tool) is Find previous. Map every chord the hybrid
  uses (⌘⇧A switcher, ⌘⇧I browser, ⌘⇧↵ zoom, dock toggle, diff open/close, the queue's ←/→/R,
  every Esc path) against `ACTION_REGISTRY` (`src/terminal/action-registry.ts`),
  `docs/user/keyboard-shortcuts.md`, readline keys, and keys the agent CLIs bind when a chord
  reaches the PTY. Output: chord → current owner → proposed free chord. The
  diff-line-comments spec forbids shadowing an existing chord (its DIFF3 rule).
- [x] **R2 Dock root (OD-3).** Explorer and Changes are rooted at `activeWorkspace`, set from
  the selected tab's `workspacePath` when the tab was created. The dock must follow the
  focused pane's checkout, including a pane whose checkout differs from its tab's folder
  (AC-3). Find where that root is set and read. Does re-rooting on pane focus touch tab
  materialization, the window coordinator or persistence? Verdict: chrome-only or R4 fork,
  naming the seam.
- [x] **R3 Native browser placement.** Today a `WebContentsView` fills the stage. The picked
  browser sits beside a terminal pane (a split region), zooms to the stage on ⌘⇧↵, and must
  yield while the dock's sheet (under 1360px) or any menu covers it. Find how its bounds are
  computed and sent from renderer to main, how the dev-server menu yield works today, and
  whether a split-region rectangle can drive the bounds without touching the layout engine.
  Verdict and seam.
- [x] **R4 Attention signal coverage (LAY-4).** For each agent Deck launches: which of
  `requested`, `warning` and `completed` arrive explicitly (hook or plugin) and which are
  inferred. Can "unread" (completed, not yet seen) be derived from existing state without a
  new store, and where would "seen" live? One table, one row per agent.
- [x] **R5 Per-agent dock data.** The dock's Usage (tokens, cost, time running) and History
  sections are per agent. What Deck already has per pane or session, as opposed to per project
  or globally (token usage dashboard, session history), and what is missing.
- [x] **R6 Hunk review state.** The queue's "Mark reviewed" needs a home. Recommendation for
  the owner: session-only for v1, no persistence. Check the diff-line-comments spec
  (`.claude/worktrees/diff-line-comments/docs/specs/2026-10-21-diff-line-comments.md`) for
  conflicts with the queue's composer, its Esc order (DLC13) and target picking (DLC6).

## Verification

- Every answer cites `file:line`; the coordinator re-reads each one.
- Before committing the spec: `./node_modules/.bin/prettier --check <spec>` and
  `./node_modules/.bin/vitest run scripts/` (docs policy suites). A `kill EPERM` failure in
  `verify-electron-monaco-smoke-package.test.ts` is a known load flake; rerun it alone.

## Handoff

2026-10-22: plan written when the owner split the session; nothing run yet. Worktree
`.claude/worktrees/layout-mocks` is clean at `8fc8f536`, 8 commits unpushed, push not
authorized. Gallery server, if needed: from the worktree,
`./node_modules/.bin/vite --host 127.0.0.1 --port 5197 --strictPort` (check the cwd of
whatever already holds 5197 first). Open owner decisions outside this research: OD-1, OD-2,
OD-6, batch 2 order (settings added), push.

2026-10-22 (later): R1–R5 done against origin/main 54eb4e5c by five read-only Sonnet subagents;
coordinator re-read the citations (R4's `agent-attention.ts` path was `src/terminal/`, not
`src/lib/`). Results are in the spec's "Constraints found by research" and OD-3, committed on
`worktree-layout-mocks`, not pushed. Verification: prettier --check clean, `vitest run scripts/`
18 files / 258 tests passed. R6 waits for the owner. Fork candidates found: two browser views per
window (R6 IPC), per-session usage and usage for non-claude/codex agents (scanner + wire).
