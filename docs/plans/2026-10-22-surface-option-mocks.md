# Surface option mocks (several options per functional surface)

Updated: 2026-10-22. Active execution record.
Spec: [Agent-first shell layout](../../.claude/worktrees/layout-mocks/docs/specs/2026-10-22-agent-first-shell-layout.md)
(on branch `worktree-layout-mocks`; the relative link points into that worktree until the spec
reaches main). Its open decisions OD-1 to OD-6 are what several of these options answer.
Owner request (2026-10-22): every functional UI part or component set gets several distinct
options to compare by eye — "changes, browser, diff, dock right, and more".

## Checkout and contract

- Worktree `.claude/worktrees/layout-mocks`, branch `worktree-layout-mocks` (off
  `worktree-shadcn-base-ui`). Gallery-only: `src/gallery/layout-mocks/`. No shipping module
  imports it; no host, store or IPC.
- Server: `http://127.0.0.1:5197/src/gallery/layout-mocks/index.html?surface=<id>[&option=<a|b|c>]`
  (`&mode=light`, `&bare=1` for captures). Started from the worktree with
  `./node_modules/.bin/vite --host 127.0.0.1 --port 5197 --strictPort`.
- Board contract (`surfaces/surface-types.ts`): a surface is a `SurfaceSpec` with a "today"
  line and options. A `panel` option renders alone in a fixed-width column, and the board
  compares panel options side by side. A `shell` option renders inside the hybrid shell
  (Inbox rail + stage + dock) through `ShellSlots`: `dock`, `stage`, `overlay`.
- Nesting is fixed so options compose:
  - Dock owns the right column's chrome, navigation, width and narrow rule.
  - Changes renders inside the dock's 340px content slot, without dock chrome.
  - Diff and Browser options each declare a placement and render it through the shell slots.
- Data: diff hunks, authors and turns live in `layout-fixture.ts` (owned by the coordinator),
  so Changes and Diff show the same files. Surface-specific data stays in the surface's
  folder.
- Ownership: one agent per `surfaces/<id>/`; the registry, board, fixture and shell are the
  coordinator's. Implementing agents run on Sonnet.
- Commit only when the owner asks for a checkpoint or approves by eye. Push is a separate ask.

## Batches

Batch 1 (the surfaces the owner named):

- [x] **Dock** — container navigation (top tabs / vertical tool strip / stacked sections) and
  narrow-window rule; answers OD-4 and OD-5.
- [x] **Changes** — grouping (flat / folder tree / by agent turn) and what a click opens.
- [x] **Diff** — unified / split / hunk-by-hunk review, and how a line comment reaches the
  agent; must not contradict the diff-line-comments work
  ([plan](2026-10-21-diff-line-comments.md)).
- [x] **Browser** — placement (stage tab as today / dock panel beside the terminal / floating)
  and toolbar density; a native view paints above every DOM layer, so no option may draw DOM
  over it.

Owner picks (2026-10-22, by eye on the board; each surface's `picked` field marks it):

- Dock **c** stacked sections (answers OD-4 and OD-5; recorded in the spec).
- Changes **b** folder tree.
- Diff **c** hunk review queue on the stage, dock closed.
- Browser: a mix of **a** and **b**, built as option **d** ("Beside, expands to the stage"):
  opens beside the agent's terminal, ⌘⇧↵ or the expand button takes the stage with the agent's
  state on the toolbar, Send from the stage puts the terminal back, ⌘⇧I closes and reopens.
  One `useBrowser` state serves every placement. Approved by the owner by eye.
- Unpicked options stay on the board as considered alternatives.

Later batches, for the owner to reorder or cut after batch 1: rail row, attention queue and
switcher, pane header, space strip and digits, launcher (new agent), explorer (file tree),
session history, token usage, notifications, command palette, prompts, settings (asked for by
the owner 2026-10-22; today a whole-window screen with a fixed nav of ten categories).
Not yet listed, for the owner to add or drop: first run, the last-session offer, the update
notice, the file editor and markdown view, new checkout or worktree.

Batch 2 runs in parallel, one session per board (owner, 2026-10-22). Rail is built in this
worktree by its own session. **Settings** is built in worktree `.claude/worktrees/settings-mocks`,
branch `worktree-settings-mocks` (off `worktree-layout-mocks` at `f70c1c3f`), server
`http://127.0.0.1:5198/src/gallery/layout-mocks/index.html?surface=settings`, captures and
contrast through `~/scratch/spacevibe-deck/settings-mocks/{shoot,measure-contrast}.mjs`.

- [x] **Settings** — the owner reopened the structure (2026-10-22): the Command pick (Settings
  spec decision 14) no longer bounds the options. A Command · search is the navigation, a panel
  over the shell; B Pages · area list and page as a stage view beside the rail; C Control
  center · health-first overview, whole window, drill-in; D In place · Settings mode marks the
  shell's regions, the dock is the inspector. One scenario in `surfaces/settings/settings-data.ts`
  (rows from the real `SETTINGS_REGISTRY`, plus TYP-1/NTF-1 rows marked `planned`),
  `settings-setup-data.ts` (agents, shortcuts, health) and `settings-match.ts`.
  Shell change for it: `ShellSlots.settings` wires the rail footer's Settings button
  (`option-props.ts`, `option-inbox.tsx`); merging back may conflict with Rail's registry line.

## Verification per batch

- `tsc --noEmit`, `oxlint` and Prettier on the touched files; `vitest run scripts/
  src/styles/ src/gallery` before any commit.
- `node ~/scratch/spacevibe-deck/layout-mocks/shoot.mjs --surface <id>` in dark and light;
  the coordinator views every capture.
- `node ~/scratch/spacevibe-deck/layout-mocks/measure-contrast.mjs --surfaces <ids>`: no
  composition-chosen text pair below AA.
- Owner eye review of the board; an option's pick is recorded here and, where it answers an
  OD, in the spec.

## Handoff

2026-10-22: board infrastructure, fixture hunks, shell slots and stubs done and checked
(typecheck clean, stub captures for a panel and a shell surface, contrast script extended).
Batch 1 built by four Sonnet agents, 3 options each (Dock a top tabs / b tool strip / c stacked
sections; Changes a flat / b folder tree / c by agent turn, which needs a new signal; Diff a
dock-expanded / b stage / c hunk queue, each with the comment composer open; Browser a stage
tab / b beside the terminal / c dock browser, with the native-view rectangle drawn).
Coordinator fixes after review: shell options can start with the dock closed (`dock:
"closed"`, used by Diff b/c and Browser b); the composer shows a drafted comment from its
start; `×` in Browser's size labels became `x` for the icon policy.
Checks: `tsc` clean, oxlint and Prettier clean, `scripts/` + `src/styles/` + `src/gallery`
23 files / 346 tests pass (one earlier failure was the `×` glyph, fixed). Contrast across all
12 options in both modes: only the stock Kbd pair (4.39:1, light) and a false positive on an
`sr-only` "Reviewed" label. Captures for every option in dark and light plus 1280 dark:
`~/scratch/spacevibe-deck/layout-mocks/shots/surface-*`. The preview server stopped once
(SIGTERM, cause unknown) and was restarted from the worktree.
Known gaps: a slot cannot close the dock itself; the fixture has no ports, history or prompts
(surfaces derive their own mock rows).

2026-10-22, after the owner's picks: batch 1 committed as `2c919d0f`; spec picks for OD-4/OD-5
and the LAY-6 rewrite committed as `be33869d`. Browser option d built (reuses option b's
terminal through the exported `AgentTerminal`); `picked` added to `SurfaceSpec`, shown as a
"Picked" badge and a tick in the board bar. Checks: `tsc` clean, Prettier clean, oxlint 0
errors (react-perf warnings as in the rest of the folder), `scripts/` + `src/styles/` +
`src/gallery` 23 files / 346 tests pass. Contrast: browser a 113/113, b 114/114, c 95/95,
d 114/114 beside and 94/94 on the stage (`measure-contrast.mjs --param expanded=1`); dock,
changes and diff unchanged apart from the known stock Kbd pair and `sr-only` false positive,
and the new Picked badge passes. ⌘⇧↵ is Deck's existing zoom-pane chord, reused on purpose:
the preview expands the way a pane zooms. Keys were driven through CDP, so a browser tab may
claim them first; the buttons are the reliable path there. Driven headless: expand button, ⌘⇧↵ both ways, Send from the
stage lands the line in the terminal and returns beside, close/reopen button, ⌘⇧I both ways,
the picked dev server survives every switch, no page errors. Captures:
`shots/surface-browser-d{,-expanded}-{dark,light}.png` and the 1280 dark pair; `shoot.mjs`
gained `--param key=value` (`--param expanded=1` reaches the stage placement).
The owner approved d by eye; d, the option-b extraction and the `picked` marks are committed
as `d27fa557`. Worktree clean; 7 commits unpushed, push not authorized.
2026-10-22, the owner chose to compose the picks first: `option-hybrid.tsx` is the gallery's
default option (`?option=hybrid`). Dock c holds Changes b; pressing a file that has fixture
hunks opens Diff c on the stage at that file; the rail footer's Browser (⌘⇧I) opens Browser d
beside the focused agent's terminal. A stage view folds the dock and leaving it restores the
dock as it was; each view closes on its own chord (Esc, ⌘⇧D, ⌘⇧I). Shell changes: `stage`
may return null to keep the panes, a `footer` slot, and an owner-held `dock` signal; Dock c,
Changes b, Diff c (`startPath`, `onClose`) and Browser d (`onClose`) gained the hooks the
composition needs. Checks: `tsc` clean, Prettier clean, oxlint 0 errors, `scripts/` +
`src/styles/` + `src/gallery` 23 files / 346 tests pass; contrast at rest 144/144, browser
145/145, diff only the known stock Kbd pair and `sr-only` false positive; headless drive of
every open/close path (`hybrid-probe.mjs`, no page errors).
`scripts/verify-electron-monaco-smoke-package.test.ts` failed twice under the `scripts/` run
with `kill EPERM`, passed alone twice and in the next full run; nothing under `scripts/` or
`electron/` changed, so it is the load flake seen earlier. Captures: `shots/hybrid-base-*`
and `shots/1280-hybrid-*`. Spec Options line updated, uncommitted with the code until the
owner approves by eye. Only the auth and leaderboard files carry hunks, so other files open
no diff.
The owner accepted the hybrid "for now"; committed as `8fc8f536` with the spec's Options line.
Worktree clean, 8 commits unpushed. Research before an implementation plan continues in
[hybrid shell research](2026-10-22-hybrid-shell-research.md), in a new session.
Next for this plan: batch 2 (proposed: rail row, attention queue, pane header, space strip and
⌘1–9, launcher, then settings) once the owner sets the order.

2026-10-22, Settings board (session in `.claude/worktrees/settings-mocks`): four options built by
four Sonnet agents, each reviewed by the coordinator on captures and sent one or two fix rounds.
Coordinator fixes after review: stripped colour overrides the agents had put on stock `Kbd`,
`Badge` and `ToggleGroupItem` (the stock Kbd pair stays the known 4.39:1 light miss); C counts
shortcut conflicts by chord. Checks: `tsc` clean, Prettier clean, oxlint 0 errors (react-perf and
`no-shadow` warnings), `scripts/` + `src/styles/` + `src/gallery` 23 files / 346 tests pass.
Contrast: dark a 209/209, b 80/80, c 227/227, d 141/141; light the same apart from the stock Kbd
pair (a 203/209, b 79/80, c 226/227, d 141/141). Driven headless on every option: Settings opens
by default, Esc closes, ⌘, toggles, the rail's Settings button reopens with `aria-pressed`; no
page errors. Captures: `~/scratch/spacevibe-deck/settings-mocks/shots/` (`surface-settings-*`,
`1280-surface-settings-*`, per-option drilled states `a-*`, `b-*`, `c-*`, `d-final-*`).
Known gaps: stock Dialog and Select bring `backdrop-blur`; C cannot make the shell inert under
its overlay (rail buttons stay tabbable); D keeps the 360px inspector open at 1280 although the
dock narrow rule says a 32px handle; several options size stock Inputs and row Buttons through
`className` (gallery practice, a U1 item when promoted). Unfinished: C's Agents "Reset area" only
re-enables agents and its dialog lists nothing (FBK-3); D's Agents Apply/Reset leaves the changed
marks alone; A's Reassign, Reset dialog and Retry were not driven. D's region outlines measure
7.15–9.58:1 against what they sit on (3:1 needed). Suites re-run after the last edit: 23 files /
346 tests pass; `?option=hybrid` loads without page errors with the new `settings` slot unset.
The owner reviewed the board by eye and favours A ("quite good, and distinct"), provisionally, and
asked for a checkpoint: `picked: "a"` on the Settings surface; committed on
`worktree-settings-mocks` as `204edf7e` (board) and `a0dffd0a` (decision 14 note: reopened, lean
to Command as a panel over the shell). One suite run before the commit failed one test whose
name was not captured; three later runs passed 23 / 346 with nothing changed between, so it is
read as the known load flake. Not pushed, not merged; worktree clean. Next: merge the board into
`worktree-layout-mocks` next to Rail's registry line once Rail lands, then fold A into
`?option=hybrid` (⌘, opens the panel) if the owner confirms the pick.

/goal Surface option mocks (spec docs/specs/2026-10-22-agent-first-shell-layout.md): each batch-1 surface (Dock, Changes, Diff, Browser) shows 2–3 distinct options on the shared fixture at ?surface=<id>, each with a concept, area label and today line; typecheck, oxlint, Prettier and the scripts/ + src/styles/ + src/gallery suites pass; captures in dark and light viewed; no composition text pair below AA; the owner has reviewed the board by eye and picked or cut options.
