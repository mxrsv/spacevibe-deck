# Task handoff: task at launch, agent in a new worktree

Started 2026-09-24. Status: planned, blocked on a fork. Plan 3 of 5 from the 2026-09-23
product review. Depends on plan `launcher-refresh` (same page).

## Goal

Hand an agent its job in the same step that opens it, optionally to two agents at once, and
optionally in a fresh worktree, without the right-click detour.

Mocks: gallery section `before-after-2026-09-23`, pairs 5 and 6.

## Out of scope

Removing or archiving worktrees (destructive; separate proposal), Allow/Deny, issue-tracker
intake.

## Tasks

### 1. Task at launch, one or several agents. Size M, Electron + renderer.

- The launch page gains a task field (the placeholder carries the hint). With text entered,
  the agent cards fold into a checklist and one `Run N ⌘↵` starts every ticked agent.
  Two or more tile side by side.
- Delivery: the task is passed as the CLI's positional prompt argument (`claude "<task>"`,
  `codex "<task>"`), not typed keystrokes. That sidesteps the DECK-37 readiness race that
  keeps `TASK_PROMPT_STAGING_ENABLED` / `TASK_PROMPT_AUTOSEND` off
  (`src/terminal/task-prompt-send.ts:76,108`).
- Agents without a known prompt argument fall back to opening empty. Say so in their
  tooltip.
- **Fork (PTY ownership):** changes `spawn_shell` arguments. Also amends DL-32.6's separate
  Run buttons. Both need owner approval.
- Acceptance: the task arrives as the first user message for Claude and Codex, with no
  keystroke injection. An empty task behaves exactly like today.

### 2. Agent in a new worktree from the launcher. Size M, Electron + renderer.

- A `This checkout / New worktree` switch under the destination. The branch is suggested
  from the task and editable, and the base defaults to the current branch. The path goes
  in the tooltip.
- Run calls the existing `worktree_add` (`electron/ipc/channels.ts:37`) and then starts the
  agent(s) there in a new tab.
- Acceptance: a failed `worktree_add` leaves no half-created tab and surfaces the git error.
  An existing branch name is refused before the call.

## Open decisions

- Approve the PTY-ownership fork (argv delivery) vs. fixing the DECK-37 gate and keeping
  typed delivery (touches R4 materialization).

## Verification (when asked)

`npx tsc --noEmit`, `src/launcher` + `src/terminal` launch suites,
`scripts/electron-ipc-contract.test.ts`; headed Electron run with isolated userData for argv
delivery.

## Handoff

Nothing started.
