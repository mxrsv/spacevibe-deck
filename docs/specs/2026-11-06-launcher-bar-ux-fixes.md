# Launcher bar UX fixes

Status: `decided` (owner, 2026-11-06). Decisions: [ledger](2026-11-06-launcher-bar-ux-review-decisions.md)
(LUX-1 to LUX-15). Amends [launcher in the stage](2026-11-04-launcher-in-stage.md) (LCH-4, LCH-5,
LCH-7, LCH-8) and [launcher bar worktree](2026-11-06-launcher-bar-worktree.md) (LW-4, LW-5, LW-6);
the lines they replace are rewritten there. Everything stays behind the `stageLauncher` switch
(LCH-10).

## Problem

A UX review of the command bar found that its fast path is short (open, then ↵; click a chip,
then ↵) but that the same input and the same ↵ key also manage worktrees, so a hidden state
decides what ↵ does:

- With a scope icon on, ↵ ran the agent in the current checkout while the list showed rows.
- A typo that matched nothing ran the picked agent while the chips row was empty.
- In a repository, a typo left `New worktree "…"` as the only, highlighted row, so ↵ ↵ created a
  branch and a worktree and launched in it; Esc did not undo it.

Two capabilities of the launch page are lost at the cut-over: opening an agent in a new space from
a live space, and installing a missing agent. The worktree mode does not say what it waits for,
one glyph means two things, and one chip menu holds four jobs.

## Requirements

### S1: keyboard safety

- **LBX-1 Enter and the list.** ↵ runs the pick only while the list is closed: the field is empty
  and no scope icon is on. While the list is open, ↵ acts on the highlighted row (LBX-3); with no
  row highlighted, ↵ does nothing. `Run` is unchanged. (LUX-1)
- **LBX-2 No create row by default.** Typing highlights the first row that is not
  `New worktree "…"`. The create row may be the default highlight only while the Worktrees or
  Branches icon is on, or while the bar waits for a worktree name (it came from `New worktree…` or
  the rail's `Worktree`). Otherwise it is highlighted only by the arrows or the pointer. (LUX-2)
- **LBX-3 Enter on an agent row runs it.** ↵ on a highlighted agent row runs that agent alone,
  as a double-click on its chip does, in the shown placement, even when several chips are picked.
  ↵ on a project, worktree, branch or create row still only sets the destination (LW-4). A press on
  a row does what ↵ on it does, so a pressed agent row runs too (build choice, 2026-11-06: one row,
  one action). (LUX-8, LUX-13)
- **LBX-4 Esc undoes a new worktree.** Esc clears the field first. With the field empty, Esc
  returns a new-worktree destination (named or still waiting for its name) to the current checkout.
  Only an Esc with neither closes the bar. (LUX-2)
- **LBX-5 Add with ⌘.** A chip press with ⌘ (macOS) or Ctrl (Windows) adds or removes that agent
  exactly like ⇧. A double-click with any of these modifiers never runs. The `⇧ adds` hint stays.
  (LUX-8, LUX-13)

### S2: lost capabilities

- **LBX-6 Placement toggle.** When the bar's target can split beside a pane, the destination line
  offers two placements, `Beside ‹agent›` and `New space`, and a press switches between them. The
  default is Beside when the bar was opened by ⌘T, the rail or a project header, and New space when
  it was opened by the tab strip's `+`. ↵ and `Run` use the shown placement; ⌘↵ runs in the other
  one, and the toggle's tooltip names ⌘↵. The choice is not remembered: every opening starts at its
  default. With no split possible, the line stays one plain placement. (LUX-3, LUX-12)
- **LBX-7 Missing agent row.** An agent row marked "not installed" opens Settings → Agents through
  `openSettingsAt("agents")` on a press or ↵; it keeps its "not installed" text. The chips keep
  hiding missing agents. (LUX-4, LUX-13)

### S3: copy and polish

- **LBX-8 Placeholder follows the mode.** The filter reads `Search agents, projects, branches`;
  while the bar waits for a worktree name it reads `New branch name`, and the disabled `Run`'s
  tooltip reads `Type a branch name`. The field's accessible name follows the placeholder.
  (LUX-5)
- **LBX-9 Results overlay.** The result list sits over the chips and destination line instead of
  pushing them down, is at most about 10.5 rows tall (LUX-20), and scrolls inside itself. Floating, it is a
  floating list under today's invariants: the popover ground (DL-3.8) and 28-high `MENU_ROW_SIZE`
  rows with meta text and a 14 glyph (DL-20.9). (LUX-9a)
- **LBX-10 No `+` in the bar.** The bar's `Create only` button goes; the chip menu's `Create only`
  row stays. (LUX-9b)
- **LBX-11 Scopes lock while pending.** The four scope icons are disabled while a launch or a
  worktree creation is pending. (LUX-9c)
- **LBX-12 First run without chips.** On first run the chips row is not rendered. (LUX-9d)
- **LBX-13 Specs match the code.** LCH-5 and the double-click ledger no longer describe a
  launch-profile menu. (LUX-9e)

### After the walk

- **LBX-17 The list hides on Esc or a press outside.** Esc, or a press outside the bar (a menu
  the bar opened counts as inside), hides the result list and keeps the typed text. Typing, an
  arrow in the field, a scope icon or Enter brings it back; Enter on a hidden list never runs the
  pick. The next Esc clears the text, the one after closes the bar (LBX-4 in between). (LUX-21)
- **LBX-18 Dropdowns scroll inside themselves.** The checkout menu's rows sit in a part that
  scrolls, with `New worktree…` and `Create only` fixed under it, as the project menu's list does.
  Every list of the bar is capped at the smaller of about 10.5 rows and 40% of the window's
  height, so no dropdown makes the stage scroll. (LUX-20, LUX-22)
- **LBX-19 No `worktree` tag.** A checkout row carries its glyph, name, status marks and, for the
  current one, a check; no `worktree` word, since every row of the menu is a checkout and the
  main checkout is told apart by having no `⋯`. (LUX-23)
- **LBX-20 Lines, not commits.** A worktree row (results and checkout menu) shows its own change as
  `+N −M` lines in the diff's colours through `DiffCounts` (DL-3.2): committed and uncommitted
  changes since it left the default branch, untracked files left to the `✎` count. The commits
  ahead and behind leave the row and live in the count's tip; a row with no change of its own
  shows no count. The host computes it with `git diff --shortstat --merge-base` in the same probe
  as the other marks. (LUX-24)
- **LBX-21 Clone from the project menu.** The project zone's menu offers `Clone repository…` under
  `Open folder…`, opening the same stage form the rail's `+` menu and the first-run bar open.
  (LUX-25)
- **LBX-22 The floating bar sits a little above centre and closes on an outside press.** Over a
  live space the bar floats a little above the stage's centre, at the resident bar's height (27%
  from the top), so both openings put it in one place (LUX-27). A press on the dimmed stage around it closes it, as Esc does;
  a press inside the bar, or on the rail (which retargets it), does not. The resident bar has
  nothing under it to return to and stays. (LUX-26)

### S4: visuals (mock first)

- **LBX-14 One glyph per concept.** A checkout or worktree is the stacked-layers glyph
  (`Layers01Icon`) and a branch is the branch glyph wherever they appear in the bar (results,
  chip menus, scope icons), so the Worktrees and Branches scope glyphs differ at 16px from each
  other and from Projects' folder. The owner picked pair C on the mock. (LUX-6, LUX-16)
- **LBX-15 Group labels.** When the list holds rows from two or more groups, each group carries a
  12px label (`Agents`, `Projects`, `Worktrees`, `Branches`) on a 24 section row; the
  `New worktree "…"` row stays in the group above it. (LUX-6, LUX-14)
- **LBX-16 Split chip.** The chip has two press zones. The project zone opens the project menu:
  search, projects, `Open folder…`. The `⎇ branch` zone opens the checkout menu: the checkouts with
  their status, `New worktree…` and `Create only`. A linked worktree's row shows one `⋯` on hover
  or highlight, and a right-click opens the same menu, which holds `Remove worktree…`; `⌫` on the
  row still starts removal (DL-21.11). A project that is not a repository has no branch zone. Both
  zones are reachable with Tab. Both menus are floating lists: `--popover-bg` and
  `MENU_ROW_SIZE` rows (DL-3.8, DL-20.9). (LUX-7, LUX-14, LUX-17, LUX-18)

## Traceability (W20)

| Ledger | Owner's words | Requirement | Acceptance |
| --- | --- | --- | --- |
| LUX-1 | "approve" (Q1 a) | LBX-1 | AC-1, AC-2 |
| LUX-2 | "approve" (Q2) | LBX-2, LBX-4 | AC-3, AC-4 |
| LUX-3 | "approve" (Q3 c) | LBX-6 | AC-6 |
| LUX-4 | "4b" (Q4 b) | LBX-7 | AC-7 |
| LUX-5 | "approve" (Q5) | LBX-8 | AC-8 |
| LUX-6 | "approve" (Q6) | LBX-14, LBX-15 | AC-13, AC-14 |
| LUX-7 | "approve" (Q7 a) | LBX-16 | AC-13, AC-15 |
| LUX-8 | "approve" (Q8) | LBX-3, LBX-5 | AC-5 |
| LUX-9a | "approve" (Q9 a) | LBX-9 | AC-9 |
| LUX-9b | "approve" (Q9 b) | LBX-10 | AC-10 |
| LUX-9c | "approve" (Q9 c) | LBX-11 | AC-10 |
| LUX-9d | "approve" (Q9 d) | LBX-12 | AC-11 |
| LUX-9e | "approve" (Q9 e) | LBX-13 | AC-12 |
| LUX-10 | "approve" (Q10) | this spec, the rewrites in LCH/LW, the plan | AC-12 |
| LUX-11 | "approve" (Q11) | Slices | AC-16 |
| LUX-12 | "approve" (Q12) | LBX-6, Forks | AC-6 |
| LUX-13 | "approve" (Q13) | LBX-3, LBX-5, LBX-7 | AC-5, AC-7 |
| LUX-14 | "approve" (Q14) | LBX-14, LBX-15, LBX-16 | AC-13 |
| LUX-15 | "approve" (Q15) | Acceptance, Out of scope | AC-16 |
| LUX-16 | "làm theo các rec của bạn đi" (pair C) | LBX-14 | AC-17 |
| LUX-17 | "làm theo các rec của bạn đi" (3a) | LBX-16 | AC-15 |
| LUX-18 | "làm theo các rec của bạn đi" (build S4) | LBX-14 to LBX-16, Forks | AC-14, AC-15, AC-17 |
| LUX-19 | "làm theo các rec của bạn đi" (hold the push) | Slices | AC-16 |
| LUX-20 | "cần cho height của dropdown xuống lớn hơn đi" | LBX-9, LCH-5 | AC-5, AC-9 |
| LUX-21 | "khi click outside thì phải hide dropdown hoặc nhấn esc" | LBX-17 | AC-18 |
| LUX-22 | "nếu dropdown nào dài quá phải cho chúng scroll chứ không được bắt app thành scroll" | LBX-18 | AC-19 |
| LUX-23 | "thêm chữ worktree này làm gì" | LBX-19 | AC-20 |
| LUX-24 | "ok vậy update đi" (after "có nên bỏ commit không": +/− lines, commits only in the tip) | LBX-20 | AC-20, AC-21 |
| LUX-25 | "hiện tại tôi chưa thấy chức năng mở project từ clone git nhỉ ?" | LBX-21 | AC-22 |
| LUX-26 | "cho ra giữa center đi, và click outside vẫn chưa thấy hide cho launcher này" | LBX-22 | AC-23 |
| LUX-27 | "không cho giữa mà cho ở hơi trên center một chút" | LBX-22 | AC-23 |

## Acceptance

| ID | Check |
| --- | --- |
| AC-1 | Test: Worktrees icon on, nothing typed, ↵ → no run; ↓ then ↵ sets that worktree as the destination. |
| AC-2 | Test: in a project that is not a repository, typing `codx` then ↵ → no run, nothing created. |
| AC-3 | Test: in a repository with no icon on, typing `codx` then ↵ ↵ → no worktree created and no run; with the Worktrees icon on, the create row is highlighted and ↵ sets it. |
| AC-4 | Test: after a new-worktree destination is set, the first Esc returns the chip to the current checkout's branch and the bar stays; the next Esc closes it. |
| AC-5 | Test: typing `cod`, ↵ on the Codex row runs Codex alone while two chips are picked; ⌘-click on a chip adds it; ⌘ + double-click runs nothing. |
| AC-6 | Test: over a live space opened by ⌘T, the line shows Beside and New space; ↵ runs beside, ⌘↵ and a press on New space then ↵ run in a new space; reopening starts at Beside again; the tab strip's `+` opens it at New space. |
| AC-7 | Test: ↵ on a "not installed" row opens Settings on the Agents page; the chips row still has no chip for that agent. |
| AC-8 | Test: the field's placeholder and accessible name read `Search agents, projects, branches`; after the rail's `Worktree` entry they read `New branch name` and the disabled `Run` tooltip reads `Type a branch name`. |
| AC-9 | The result list is positioned over the chips (not in their flow) and limited to about 10.5 rows with its own scroll; checked in the owner walk. |
| AC-10 | Test: no `Create only` button inside the bar while a new worktree is the destination, and the chip menu still lists `Create only`; the scope icons are disabled while pending. |
| AC-11 | Test: first run renders no chip. |
| AC-12 | LCH-4, LCH-5, LCH-7, LCH-8, LW-4, LW-5, LW-6 and the double-click ledger read as amended here, with no second account. |
| AC-13 | S4 mock in the gallery from the real `CommandBar`, beside the current bar; the owner picks the glyph pair and approves the split chip by eye before S4 code. |
| AC-14 | Test: a merged list with two groups shows two labels; a list from one group shows none. |
| AC-15 | Test: the branch zone opens the checkout menu; a linked worktree's `⋯` and a right-click on its row open a menu whose `Remove worktree…` starts the inline confirm; `⌫` still does; the main checkout has no `⋯`; the project zone's menu has no checkouts; a non-repository project has no branch zone. |
| AC-16 | Every slice: the tests beside each changed file, lint, and the `scripts/` and `src/styles/` suites pass. The owner walks the bar in `electron:dev` after the last slice and approves by eye. No Playwright launch: the AGENTS.md E2E gate is not run, and the report says so. |
| AC-17 | Test: the Worktrees scope, a worktree result and a checkout row all draw the same glyph, and the Branches scope another. |
| AC-18 | Test: Esc hides the list and keeps the text, the next Esc clears it, the next closes; a press outside the bar hides it, a press on the field does not; Enter or an arrow brings it back and runs nothing. |
| AC-19 | Test: the checkout rows sit inside the menu's scrolling list and its actions outside it; in the owner walk, a repository with many worktrees scrolls the menu, not the stage. |
| AC-20 | Test: the checkout rows read `main` and `feat-a`, with no `worktree` word and no commit count. |
| AC-21 | Test: the host counts a worktree's added and removed lines (committed and not) since it left the default branch, not what the default branch gained; a row shows `+N −M` in the diff colours with the commits ahead and behind only in its tip, and a row without own changes shows no count. |
| AC-22 | Test: the project menu lists `Open folder…` then `Clone repository…`, and the latter closes the menu and opens the clone form. |
| AC-23 | Test: a press on the floating bar's dimmed stage closes it; a press inside the bar does not; a resident bar never closes on a press. In the owner walk, the floating bar sits a little above centre, where the resident bar sits. |

## Slices

The first row not `Done` is the next work. S1 to S3 ran through without asking again; S4 stopped
at its mock until the owner picked. What remains is the owner's walk (AC-16).

| Slice | Requirements | Status |
| --- | --- | --- |
| S1 keyboard safety | LBX-1 to LBX-5 | Done (`138f2bda`), owner walk pending |
| S2 lost capabilities | LBX-6, LBX-7 | Done (`1d3d9ada`), owner walk pending |
| S3 copy and polish | LBX-8 to LBX-13 | Done (`e3b5f7a3` and the floating-list follow-up), owner walk pending |
| S4 visuals | LBX-14 to LBX-16 | Done (mock picked C and 3a, built per LUX-18), owner walk pending |

## Forks

- LBX-6 changes which target the tab strip's `+` asks for and passes a new-space target into the
  multi-agent launch, next to tab materialization. The owner approved it as an expected fork
  (LUX-12).
- S4 brings the chip menus under DL-3.8, DL-20.9 and DL-21.11 and adds a row action. The owner
  approved it on the mock (LUX-18); the alternative turned down was a remove icon on hover (3b),
  which DL-21.11 forbids.

## Out of scope

- `docs/user/` guides: they change at the cut-over (LCH-10), since the bar is off in a release.
- Scrolling Settings to the missing agent's row (LUX-13).
- Changing ⌘T's default placement, the plain-click pick, the double-click hint or icon-only chips
  (LUX-8).
