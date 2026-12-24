# Changes panel: see what an agent changed, send comments back

Started 2026-09-24. Status: planned, not started. Plan 4 of 5 from the 2026-09-23 product
review.

Superseded as a requirements source on 2026-10-10 by the
[Explorer and Changes spec](../specs/2026-10-10-explorer-and-changes.md): the list lives inside
the Explorer and the diff opens in a column beside it, not in a fourth dock tab (task 2), and
each slice there gets its own plan.

## Goal

Review an agent's work without leaving Deck: a diff stat on the checkout card, a Changes
tab in the dock with the file list and a diff, and a line comment that goes back into the
agent's prompt. 14 of the 26 tools surveyed on 2026-09-23 have this; Deck has none of it.

Mocks: gallery section `before-after-2026-09-23`, pair 8 (minimal-text revision).

## Out of scope

Staging, committing, pushing or PR creation (Deck does not own the git workflow). Also out
of scope: merge conflict UI and worktree removal.

## Tasks

### 1. Git status IPC + diff stat on the card. Size M, Electron.

- New channel(s) returning per-file status and `+/-` counts for a checkout, uncommitted by
  default with an optional base branch. Today the only git channels are `git_branch`,
  `git_repository` and `worktree_add` (`electron/ipc/channels.ts:29-37`).
- Card meta line shows `+120 −34`; the file count sits in the tooltip.
- Performance: define when status runs (on focus / agent turn end vs. polling) and a cap for
  large repos before code.
- Update `docs/internals/agent-rail.md:317` ("No `git status` is run anywhere") in the same
  change.
- Acceptance: stat matches `git diff --numstat` on a fixture repo; no status call while the
  window is hidden.

### 2. Changes dock tab with file list and diff. Size M, renderer.

- A fourth dock tab beside Explorer / Usage / Sessions. It shows the branch, the stat and a
  `Local / main` toggle. File rows mark status with a coloured dot (word in the tooltip) and
  carry per-file counts. Below sits a unified diff of the selected file.
- Diff rendering: decide between Monaco's diff editor (already shipped) and a light custom view.
- DL-3.2 reserves green/red for success/danger; `+/−` colouring needs a DL amendment.

### 3. Line comment → agent. Size S–M, renderer.

- Clicking a diff line opens a comment box. Send (agent glyph, ⌘↵ on focus) pastes
  `path:line` + the comment into that checkout's agent prompt; Esc discards.
- Target agent: the focused pane in that checkout. When several agents are in it, pick
  from a menu.
- Acceptance: text lands in the prompt unsent, so the user presses Enter themselves. Use the
  same no-autosend rule as the Board.

## Open decisions

- Was "no git status" a deliberate decision (performance, privacy)? If yes, this plan is a
  fork and needs a reasoned reversal.
- Status trigger and large-repo cap (task 1).
- Monaco diff vs. custom (task 2); DL-3.2 amendment for `+/−` colours.

## Verification (when asked)

`npx tsc --noEmit`, new git IPC unit tests against a temp repo,
`scripts/electron-ipc-contract.test.ts`, `scripts/design-language.test.ts`; gallery eye
check.

## Handoff

Nothing started.
