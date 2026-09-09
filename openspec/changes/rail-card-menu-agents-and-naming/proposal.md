## Why

The rail's worktree card shipped on 2026-08-27 with its actions menu and its
head unverified — no host pass, no owner eye review — and the owner's first
look at the running app found three defects in one screenshot pair:

1. **The actions menu offers no agents.** `Run <agent>` is the first group in
   the owner's own reference and the reason the menu exists: a closed card
   carrying agents had no create path pinned to its own checkout, and the `+`
   was built to close exactly that gap. In the running app that group is
   absent, so the `+` opens a menu that cannot start anything.
2. **The menu repeats what the card beside it already says.** `Actions for
   spacevibe-board` sits 6px from a card whose head reads `spacevibe-board`,
   and two of its four glyphs are the same pictures used elsewhere in the same
   column.
3. **The primary checkout states its name twice.** A project header reading
   `spacevibe-board` stacks directly on a card head reading `spacevibe-board`,
   because a primary checkout's folder basename IS the project name. The same
   repetition reaches every accessible name and tooltip through `whereOf`,
   which composes `project · name · branch`.

Defect 1 is behaviour, not polish: the menu's headline row is missing. Defects
2 and 3 are the noise DL-27.23's own argument exists to prevent — "the branch
word was printed once per agent" — arriving one tier up.

## What Changes

- **The actions menu always states its agents.** The `Run <agent>` group
  renders whenever agent discovery has found runnable agents, and when the
  probe has not answered yet or found nothing, the menu says so on a stated row
  instead of silently dropping the group. Absence of evidence stops reading as
  evidence of absence, which is the `agentsProbed` third state the task
  launcher already uses.
- **The actions menu loses its header block.** Both `Actions for <checkout>`
  and `Runs in <branch> [Primary|Worktree]` come off. The card is anchored 6px
  away and already states name and branch; the footer still states the scope
  once. The surface keeps its accessible name, so a screen reader loses
  nothing.
- **Two action glyphs are replaced.** `New split here` (`ColumnsPlusRight`)
  and `Create branch from here` (`GitBranch`) get glyphs that do not read as
  another control in the same column — `GitBranch` is currently the same
  picture as the card's own branch badge. The replacements are drawn as gallery
  candidates and chosen by the owner before they ship.
- **The primary checkout's card names its branch, not its folder.** A primary
  card head reads `main` where it read `spacevibe-board`; a secondary worktree
  keeps its folder name, which is a fact the project header does not carry.
  `whereOf` drops the repeated segment on the same rule, so the accessible name
  and tooltip stop saying one word twice.
- **BREAKING (visual only):** DL-27.25's "the head states checkout plus branch"
  is amended for the primary checkout. No API, no IPC, no settings field and no
  R4 seam moves.

## Capabilities

### New Capabilities
- `rail-worktree-card`: How the Electron rail's per-checkout card names itself
  and what its actions menu offers — the head's naming rule, the actions
  menu's row set including the agent group and its pending state, and the
  menu's chrome.

### Modified Capabilities

None. `openspec/specs/` has no prior capability; this change introduces the
first one.

## Impact

- `src/ui/worktree-card-menus.tsx` — `actionGroups` (agent group + pending
  row), `CardActionsMenu` (head removal), `ACTION_GLYPHS`.
- `src/ui/app.tsx` — `railCardActions`, which must carry the probe's answered
  state alongside the agent list.
- `src/ui/agent-rail-model.ts` — the primary checkout's `name`.
- `src/ui/worktree-card-row.tsx` — `whereOf`.
- `src/styles/04d-rail-card-menus.css` — the `.asr-act__head` block and its
  four leaves.
- `docs/DESIGN-LANGUAGE.md` — DL-27.25 amended (a fork under `AGENTS.md`).
- Tests: `src/ui/worktree-card-menus.test.ts`, `src/ui/worktree-card.test.tsx`,
  `src/ui/agent-rail-model.test.ts`, `src/ui/agent-rail.test.tsx`.
- Gallery: the parked rail-card specimens read `whereOf` and the card head.
- **Not touched:** PTY ownership, process classification, the window
  coordinator, tab materialization, layout, close/quit coordination, IPC, the
  settings schema, the keymap, or any sibling repo.
