# Space workflow refinements

Status: approved by the owner 2026-10-03 (the "recommended" set in gallery section
`space-recommended`). Nothing below is implemented except the gallery study and an interim
card change that task 1 supersedes. Not committed; `docs/plans/` is local-only.

## Problem

Two ways to make a workspace (open a folder, press `New space` on a launch card) look like two
kinds of workspace, and the strip cannot say which dot belongs to which folder. The launch card
asks the same placement question on every agent. Four refinements, one per recommended item.

Related plans: [space-names](2026-09-29-space-names.md),
[folder-agent-launch](2026-09-27-folder-agent-launch.md),
[mission-control](2026-09-28-mission-control.md).

## Decisions (owner, 2026-10-03)

1. **Agent cards: option D.** The card is one press and means Split (or `Run` when the folder
   has no tab); a quiet icon-only `PlusCircle` button beside it means New space, tooltip
   `New space`. Cards are tiles (20px logo on the name's line, about 74px tall) on an
   `auto-fill, minmax(176px, 1fr)` grid. `Split` = `SquareHalf`, `New space` = `PlusCircle`.
   Enter still splits; no state, no modifier, nothing remembered.
2. **A new space names itself** from its folder and agent. A name the user types always wins.
3. **Capsule per project** on the strip, one grouping key shared by strip, shelf and sidebar.
   A repo and its worktrees are one project. Order stays the sidebar's.
4. **A hidden space that needs you shows at the strip's edge** (fade + dot, red).

Left out on purpose: ⌘1–9 counting groups (changes a shortcut), "last choice leads"
(contradicts DL-32.6's no-state rule of 2026-09-30), Split tooltip (superseded by 1).

## Open decisions (ask before task 2 and task 1)

- **O1. Auto-name format.** The gallery drew `deck · claude`, which shortens the folder. No
  rule produces `deck` from `spacevibe-deck`. Recommend the full folder name,
  `spacevibe-deck · claude` (about 24 chars; the 40-char cap holds), over inventing a rule.
- **O2. The `Run` label.** D draws an arrow instead of the word `Run`. DL-32.1 says the Open
  board shares "an explicit Run button". Recommend arrow icon plus `aria-label="Run <agent>"`
  and amending DL-32.1.

## Current checkout (2026-10-03, `main`)

Uncommitted and mine:

- `src/launcher/agent-launch-cards.tsx`, `agent-launch-page.css`: interim tile + two icon
  buttons + `auto-fill` grid. **Task 1 rewrites both; do not commit them as they are.**
- `docs/DESIGN-LANGUAGE.md`: my DL-32.6 amendment (interim form) is mixed with hunks I did not
  write. Split hunks before any commit (see memory `git-commit-pathspec-bypasses-index`).
- Gallery study, all new: `src/gallery/sections/space-grouping.*`, `space-flow-*`,
  and the registry entries `space-grouping`, `space-flow`, `space-recommended`.

## Forks checked (AGENTS.md)

- DL rules: DL-35.3 (strip), DL-32.1, DL-32.6 change. Approved above; amend in the same tasks.
- Tab materialization: **not touched** if task 2 names the tab from the caller through the
  existing `renameTab`, after `launchAgentAtTarget` returns its receipt. Confirm by reading
  `tab-manager.ts:1512` first; if naming has to move inside materialization, stop and ask.
- Sidebar order, PTY ownership, close/quit: untouched.

## Tasks

Order is the owner's value order: 1, 2, 3, 4, then docs and parking. One commit per task,
`git commit -- <paths>`, scope in the message.

### 1. Agent cards (feat(launcher))

- `src/launcher/agent-launch-cards.tsx`: with `onRunInNewSpace`, the card is
  `main` button (logo, name, `ArrowRight`; `data-launch-primary`; label
  `Split <agent> into the current tab`) plus `alt` button (`PlusCircle`, label
  `Run <agent> in a new space`). Without it, one `main` button labelled `Run <agent>`.
  A missing agent keeps `Not installed`, disabled, no alt.
- Tooltip on `alt`: a DL-13.7 popover, never a native `title`. Reuse the strip's
  hover-card pattern (`space-bar.tsx` `SpaceCard`, `useSurfacePlacement`), keyboard focus
  raises it at once.
- `agent-launch-page.css`: tile sizes, `auto-fill` grid, alt button styling; drop the
  `__choices` block. Remove the interim edits.
- Tests: `agent-launch-page.test.tsx` (the Split/New space case near line 46: Split is still
  the first focused control, labels unchanged), plus a case for the single-button card.
- Docs: rewrite the DL-32.6 amendments of 2026-09-30 and 2026-10-03 into one paragraph, amend
  DL-32.1 (O2), update the 2.2.0 `CHANGELOG.md` entry "Split or New space from Quick Launch"
  (2.2.0 is not tagged, so the entry is still editable).
- Acceptance: five agents fit in two short rows at launcher width; Enter splits; the alt icon
  is keyboard reachable; the Open board renders the same card with one press.

### 2. Auto-name (feat(spaces))

- Pure function `autoSpaceName(folder, agentLabel)` in
  `src/ui/spaces/space-model.ts`, tested with the 40-char cap (`normalizeTabName`).
- `src/ui/app.tsx` launch closure (around line 1337): after a `spawned` receipt with
  placement `new-space`, find the tab by `receipt.tabKey` and call the existing `renameTab`.
  Not for `first-pane` (the folder name is already right) or `split` (no new space).
- Persistence needs nothing: `TabView.name` already journals.
- Tests: the pure function; an app-level or tab-manager test that a new-space launch is named
  and a user rename afterwards sticks; clearing the name reverts to `folder N`.
- Docs: DL-35.3 (default name of a created space), `docs/internals/mission-control.md`.

### 3. Capsule by project, one key (feat(spaces))

- `src/ui/spaces/space-order.ts`: one `buildAgentRail` call returns both the order and a
  `tabIndex → RailStreamGroup.orderKey` map (`spaceLayoutFromRail`), so the key cannot drift
  from the order. `orderKey` is the stable project identity (repository key or
  `plain:<path>`); `key` is not (tier prefix).
- `src/ui/spaces/space-model.ts`: `Space.group` and `Space.groupLabel` (the project name);
  `SpaceInput.groups`; `runsByWorkspace` becomes `runsByGroup`. `index` (`folder N`) stays
  per path.
- `src/ui/spaces/space-bar.tsx`: a capsule per run, `role="group"` named by the project;
  styles in `src/styles/20-mission-control.css` (capsule, tight 16px marks, outline while it
  holds the current space, copy from `space-flow.css`). Callers: `tab-strip.tsx:186`,
  `use-mission-control.tsx:48`.
- `src/ui/mission-control/mission-control.tsx`: `byWorkspace` groups by `group`; the header
  prints `groupLabel`.
- Tests: `space-model.test.ts` (a worktree joins its repo's run; a plain folder stands alone),
  `space-order.test.ts`, `mission-control.test.tsx`, `tab-strip.test.tsx`.
- Docs: DL-35.3 (capsule, shared key; this replaces the "10px between workspaces" clause),
  `docs/internals/mission-control.md` (one grouping key, why `orderKey`).
- Risk: `⌘1–9` and cycling count dots, unchanged; capsules do not change them.

### 4. Edge marker (feat(spaces))

- Pure function `hiddenNeeds(frame, marks)` returning `{ left, right }` as `"red" | null`
  for needs-you marks outside the row's visible rect, in `src/ui/spaces/`; jsdom has no
  layout, so the function takes rects and is tested directly.
- `space-bar.tsx`: recompute on scroll and on `ResizeObserver` of the row; render
  `.space-bar__edge` (fade + 6px red dot) on the side with a hidden need. Red only: DL-35.3's
  owner decision of 2026-09-29 (one colour, no yellow).
- Docs: DL-35.3 ("needs-you is the only state a mark carries" gains the edge).
- Verify by eye in `electron:dev` with enough spaces to scroll; the unit test cannot.

### 5. Docs and ledger (docs)

- DL-35.3, DL-32.1, DL-32.6 as above; ledger row "Spaces and Mission Control are a shipping
  surface" gains a note for what changed and what still awaits a native walk.
- Run the two doc checks only if living docs outside DL change (`docs-compliance.sh`,
  `docs-anchors.sh` are workspace-level; this repo's AGENTS.md names no doc gate).

### 6. Park the study (chore(gallery))

- Once 1–4 ship: remove the `space-grouping`, `space-flow` and `space-recommended` registry
  entries with a PARKED comment (the `unread-mark-variants` precedent); keep the specimen
  files as the drawn record. Commit the study files themselves before that, as the repo
  has done for earlier specimens (`chore(gallery): register ...`).

## Verification (run when the owner asks; report unrun gates as unrun)

```
npx tsc --noEmit
npm test -- src/launcher src/ui/spaces src/ui/mission-control src/ui/tab-strip.test.tsx
npx vitest run scripts/icon-system.test.ts   # PlusCircle is a new import
npm run lint
npm run build
npm run electron:dev:once                    # owner eye review: cards, strip, shelf, edge
```

`npm run generate:menu:check` is not needed: no menu registry change.

## Risks

- DL file carries hunks from another session; a careless `git commit -- docs/DESIGN-LANGUAGE.md`
  sweeps them in.
- The alt button is a small target (34px wide in the gallery); no touch hardware is in scope,
  but keep the 28px minimum height of the row.
- `autoSpaceName` for a custom agent (`custom:<label>`) has to print the label, not the id.
- Open board cards change with the launcher cards; check both surfaces.

## Handoff

2026-10-03: owner answered O1 (full folder name) and O2 (arrow plus `aria-label`, DL-32.1
amended) and asked for tasks 1-4. Built and committed on `main`, one commit each: task 1
`4478840`, task 2 `664edc5`, task 3 `0fab403`, task 4 `0c743a2`. Nothing was run: no `tsc`,
`npm test`, lint, build or `electron:dev` (repo rule: gates only when asked).

Left:

- **DL amendments are written but not committed.** `docs/DESIGN-LANGUAGE.md` carries my
  DL-32.1/32.6/35.3 edits and the ledger row, mixed with another session's name hunks; D14
  wants the owner's approval of the text, and the file needs hunk splitting before a commit.
- Task 5 is therefore only half done (DL text and ledger row written, uncommitted).
- Task 6 (park the study) waits for the verification run and the eye review.
- The study's old-card specimens (`space-flow-icons.tsx`, `space-flow.css`) style
  `.agent-launch-page__choices`, which no longer exists; they are parked anyway.
- Not covered: an app-level test of the auto-name wrapper in `app.tsx`.
