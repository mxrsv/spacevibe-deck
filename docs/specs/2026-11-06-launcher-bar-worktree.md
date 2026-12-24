# Launcher bar takes over worktree creation

Status: `decided` (owner, 2026-11-06). Decisions: [ledger](2026-11-06-launcher-bar-worktree-decisions.md)
(L1–L13). Builds on [launcher in the stage](2026-11-04-launcher-in-stage.md) (LCH-5, LCH-8) and
stays behind its `stageLauncher` switch (LCH-10).

## Problem

`New worktree…` (project menu) and the rail's `Worktree` button open a small form in a corner of
the screen. It has two fields, lives in three copies, and cannot jump to, inspect or remove a
worktree. The launcher command bar already holds the project, branch and agent choice, so it is
the natural home.

## Requirements

- **LW-1 One home.** Creating, choosing and removing a worktree happens in the command bar. Under
  the switch, `New worktree…` no longer opens the corner form. The bar keeps its current placement
  (a little above the stage's centre, resident or floating over a live space, LBX-22), which is the
  Raycast-style popup the owner pointed at. (L1, L2)
- **LW-2 Scope icons.** At the right of the filter input sit four icon toggles: Agents, Projects,
  Worktrees, Branches. Each toggles independently, carries `aria-pressed` and a tooltip with its
  name, and none is labelled in text. With none on, results from all four scopes are merged, with
  group labels when two or more groups show (LBX-15). The icons are disabled while a launch or a
  creation is pending (LBX-11). (L4–L6)
- **LW-3 Compact by default.** The result list opens only when the owner types or turns an icon on.
  An icon on with an empty field lists recent items of that scope. (L7)
- **LW-4 Enter sets the destination.** Enter or a click on a project, existing worktree, branch or
  `New worktree "x" from <base>` result only sets the destination. Enter or a click on an agent row runs that
  agent (LBX-3). `Run` executes; Enter executes only while the result list is closed, and does
  nothing while the list is open with no row highlighted (LBX-1). The create row is not the
  default highlight unless creating is the intent (LBX-2). (L8)
- **LW-5 The chip is the destination.** The chip `project ⎇ branch` is where the run happens. Its
  `⎇ branch` zone opens the checkout menu (LBX-16): the checkouts of the project (untagged: every row
  is a checkout, LBX-19) and a `New worktree…` row. Choosing a new worktree makes the chip read
  `⎇ <branch> · new`; Esc returns it to the current checkout (LBX-4). `Run` creates the worktree,
  then launches the picked agents in it. A `Create only` row in that menu creates it without
  launching; the bar itself has no `Create only` button (LBX-10). The branch name is typed into the
  filter field, whose placeholder then reads `New branch name` (LBX-8); the base defaults to the
  repository's default branch. (L9, L13)
- **LW-6 Manage worktrees.** Each worktree row shows its status: uncommitted file count, merged or
  not into the default branch, and its own change as `+N −M` lines with the commits ahead and
  behind in that count's tip (LBX-20). `⌫` on a row, or its remove button shown on hover or
  highlight (LBX-16), starts removal. Rules: a clean and merged
  worktree needs one inline confirm; a dirty or unmerged one needs a confirm that names the
  uncommitted file count; removal never forces; a failure leaves the worktree in place and says so.
  A bulk `Clean up merged` covers only clean, merged rows and shows the list before it runs.
  (L3, L10)
- **LW-7 Rail entry.** The rail's `Worktree` button opens the bar aimed at that project with the
  destination preset to `New worktree…` and focus in the filter field. (L11)
- **LW-8 One surface.** The three old worktree form copies are deleted at the cut-over the owner
  approves by eye; no new switch is added. (L12)

## Traceability (W20)

| Ledger | Owner's words (short)                                   | Requirement | Acceptance          |
| ------ | ------------------------------------------------------- | ----------- | ------------------- |
| L1     | "tận dụng kiểu UI này, … thêm … branch, worktree"       | LW-1        | AC-1                |
| L2     | "popup giữa màn hình … kiểu raycast"                    | LW-1        | AC-1, AC-9          |
| L3     | "q7-c" (create + jump + clean-up)                       | LW-6        | AC-6, AC-7          |
| L4     | "icon lọc vào right input … không chọn gì thì tổng hợp" | LW-2        | AC-2                |
| L5     | four icons                                              | LW-2        | AC-2                |
| L6     | multi toggle, tooltip names                             | LW-2        | AC-2                |
| L7     | compact default                                         | LW-3        | AC-3                |
| L8     | Enter sets destination                                  | LW-4        | AC-4                |
| L9     | chip is the destination; Run creates then launches      | LW-5        | AC-5                |
| L10    | clean-up rules                                          | LW-6        | AC-6, AC-7          |
| L11    | rail button opens the bar                               | LW-7        | AC-8                |
| L12    | one surface, old forms deleted at cut-over              | LW-8        | AC-10               |
| L13    | no agent/prompt fields in creation                      | LW-5        | AC-5                |

## Acceptance

| ID    | Check                                                                                                                                                                      |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1  | With the switch on, `New worktree…` leads into the bar's destination flow and no corner form opens.                                                                        |
| AC-2  | Four icon toggles sit right of the filter; toggling Worktrees alone lists only worktrees; none on lists all four scopes.                                                    |
| AC-3  | A fresh bar shows no result list; typing, or turning an icon on, opens it.                                                                                                  |
| AC-4  | Enter on a worktree result changes the chip and runs nothing; Enter on an empty field with no scope icon on runs (LBX-1).                                                    |
| AC-5  | Typing a new branch name and pressing `Run` creates the worktree and launches the picked agent in it; `Create only` creates it and launches nothing.                       |
| AC-6  | A dirty worktree's removal names its uncommitted file count and is never forced; a clean merged one removes after one confirm.                                              |
| AC-7  | Bulk clean-up lists only clean, merged worktrees first and removes exactly those.                                                                                           |
| AC-8  | The rail `Worktree` button opens the bar with the destination preset and focus in the filter.                                                                               |
| AC-9  | Walked in the running app and compared side by side with the owner's reference screenshot: same bar structure, plus the scope icons and results list. Owner approves by eye. |
| AC-10 | After approval, the three old forms and their tests are gone and `scripts/` and `src/styles/` suites pass.                                                                   |
| AC-11 | The tests beside each changed file, lint, and the `scripts/` and `src/styles/` suites pass at each commit.                                                                  |

## Out of scope

- A shared prompt sent to agents, agent or prompt fields in the creation step.
- A separate Workspaces page.
- Deleting a branch itself (only the worktree is removed).
