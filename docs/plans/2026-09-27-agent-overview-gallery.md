# Agent organization and Mission Control gallery study

Record: Active task plan — gallery specimens written, unverified, awaiting owner review
Started: 2026-09-27
Base revision: `72e50d38fc182407871e61520a3efd7126c7ceb1` on `main`
Owning checkout: `/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck`

## Goal and scope

Prepare interactive mock UI in Deck's existing gallery so the owner can compare ways to
manage many agents before choosing a production change. Focus Expand remains available;
the study explores organization and navigation alongside it.

The requested deliverable for this session is this plan. The next implementation phase
builds gallery specimens only. No production launch, layout, pane ownership, persistence,
host, menu, dependency or design-language changes are included. No server or browser
automation is started by preparing this plan.

This is a macOS Mission Control interaction analogy for local Deck agents. It is not a
cross-product task orchestrator, a new backend, or an integration with another repository.

## Confirmed direction and demo surface

- The owner requested a plan to prepare gallery mock UI and review the demo first.
- Compare the three alternatives discussed: bounded tab groups, agents stacked within a
  terminal region, and a Mission Control overview. Include Focus Expand as the reference.
- Demo surface: the existing Preact gallery at `gallery.html`, with a dedicated section.
- Use Deck's current visual language: compact desktop chrome, theme-derived surfaces,
  agent marks, terminal text and existing attention semantics. Borrow Mission Control's
  spatial overview and return-to-context interaction, not macOS wallpaper or Dock styling.
- Recommended composition to evaluate: bounded tab groups plus the overview, retaining
  Focus Expand inside a group. This is a candidate, not an approved production architecture.

## Current code and constraints

- [The launcher](../../src/ui/app.tsx) captures a checkout destination and calls
  `launchAgentAtTarget`. [The tab manager](../../src/terminal/tab-manager.ts) creates a first
  pane or adds a pane to an existing tab.
- [Pane tiling](../../src/lib/pane-tiling.ts) chooses the largest eligible structural leaf
  and splits along its longer dimension; it does not impose a readable-pane cutoff.
- [Focus Expand](../../src/terminal/layout-engine.ts) transforms display ratios while
  retaining the structural tree. The demo must distinguish expansion from full-pane zoom.
- [Terminal fitting](../../src/terminal/pane.ts) already clamps terminal columns to a floor.
  A terminal safety floor is not a readable visual capacity policy. This study changes neither.
- [Tab chips](../../src/ui/tab-strip.tsx) select terminal tabs, not individual agent panes.
  [DL-18.10](../DESIGN-LANGUAGE.md) also governs their shape, order and repository scope.
- The existing [Agent Board](../internals/agent-board.md) already offers an overview, and
  [its gallery section](../../src/gallery/sections/agent-board-section.tsx) mounts the real
  component with injected data. Compare against it rather than assuming Deck has no overview.
  Board cards use snapshots; a proposed overview must not become another owner of live xterm.
- [Gallery registration](../../src/gallery/section-registry.ts),
  [specimen frames](../../src/gallery/specimen.tsx) and
  [the host stub](../../src/gallery/host-stub.ts) already exist. Reuse them; no second harness.
- Existing plans for [pane tiling](2026-09-19-quick-launch-pane-tiling.md) and
  [the terminal column floor](2026-09-21-pane-minimum-columns.md) cover different work.
  Keep those records intact and keep this gallery decision in this plan.

## Mock UI and interaction contract

Use one synthetic fixture with 12 agents across two projects and three checkout paths,
including several instances of the same agent type with distinct task labels. All variants
use the same identities, outputs and states: working, requested, failed, done and idle.
Use deterministic terminal excerpts; do not read live terminals, session logs or accounts.

Expose gallery controls for 0 / 4 / 12 / 24 agents, light/dark appearance and wide/compact
desktop frames. These are gallery controls outside the mock app chrome. Each variant owns
its local signals; interacting with one must not change another gallery specimen.

| Specimen | What the owner sees | Required mock interaction |
| --- | --- | --- |
| Reference | Many panes in one tab, Focus Expand on/off | Select a pane and show the expanded ratios without pretending to run a PTY |
| A — Tab groups | Small pane groups behind meaningful tab chips | Switch groups; select a pane; simulate New agent overflowing to a new group in the same checkout |
| B — Stacked regions | Two terminal regions, each with its own agent selector | Switch the visible agent within a region; show a pair side by side without duplicating an agent |
| C — Agent overview | Terminal snapshot tiles arranged by checkout with current-group context | Open overview, choose an agent, return to its group/pane, reopen, or cancel without changing selection |

### A — Bounded tab groups

Use an illustrative capacity of four visible panes in a wide frame and two in a compact
frame, expressed as named mock configuration. These numbers make the comparison concrete;
the production threshold and geometry policy remain undecided.

Mock New agent adds to the current matching group when there is room. When full, it creates
and selects another group in the same checkout. Show the destination before the mock launch.
Keep existing agent positions and group identities stable; resizing the demo must not
silently regroup existing agents. A smaller frame may flag a full group for review rather
than invent a production reflow policy. Group names are fixture labels, not inferred tasks.

### B — Agents stacked within a region

Two stable terminal regions display one selected agent each. Their selectors retain the
identity and attention state of hidden agents. Selecting an agent already visible in the
other region swaps the two selections, so one agent never appears twice. New agent adds
to the chosen region's selector without adding another split. Focus Expand operates only
on the two visible regions in the mock.

This is the higher-cost alternative: production needs a separate design for session/view
binding, resize behavior, ownership and restore. The gallery must not implement that model.

### C — Mission Control-style overview

Show this as an alternative treatment of the existing Board role, with one overview entry
in the mock toolbar. Do not draw competing Board and Mission Control destinations.

Tiles contain a terminal excerpt, task label, agent identity, checkout and textual state.
Group by checkout and show which tab group contains each agent. Selecting a tile returns
to the corresponding group and applies Focus Expand to that pane, rather than conflating
Focus Expand with full-screen zoom. Escape or Back restores the previous group and pane.

Provide an optional requested/failed filter using the existing state vocabulary, including
a no-results state. Keep all agents visible through scrolling at 24 agents, rather than
shrinking terminal tiles indefinitely. Empty state offers mock New agent. No drag-to-move,
close/kill, command input, live screenshot capture or automatic attention acknowledgement.

The C flow also demonstrates the recommended A + C composition: from a populated group,
open the overview, find an agent in another group, and return to that group with focus.

## Acceptance criteria

1. The registered gallery section is reachable alongside existing sections. Each candidate
   is clearly labeled as mock UI; existing Board and gallery sections remain available.
2. Identical fixture agents can be identified across all candidates, including agents of
   the same CLI type. Group/pane/overview selection remains consistent within a specimen.
3. The reference demonstrates Focus Expand. A demonstrates overflow to another group;
   B demonstrates changing visible agents without extra splits; C demonstrates selection
   and cancellation across groups. Mock New agent never starts a real process.
4. At 1440×900, 1024×768 and 768×700, controls remain reachable, chip overflow is contained
   within its strip, and the overview scrolls inside its stage without moving the whole frame.
5. Light and dark themes retain readable previews, clear selected states and existing status
   semantics. Text identifies state without relying only on color.
6. Buttons/selectors work with keyboard focus. Overview opens with meaningful focus;
   Escape restores the invoking control, while selection returns focus to the chosen mock
   pane. Restrained transition motion respects reduced-motion preferences.
7. The implementation stays inside gallery code plus its registry. No production module
   imports gallery code and no shared production store is used for candidate interaction.
8. The owner reviews the rendered demo and selects a direction or requests changes before
   production wiring is planned. Compilation alone does not satisfy visual acceptance.

## Implementation tasks

- [x] **1. Define the shared fixture and local state contract.**
  - New: `src/gallery/sections/agent-overview-data.ts`.
  - Reuse agent identity/icon primitives and existing types where suitable; no imports from
    app boot or production stores. Export fixture data, stable keys and named demo capacities.
  - Map each agent to one checkout and group, and each selected region to one distinct agent.
- [x] **2. Build the comparison section and reference.**
  - New: `src/gallery/sections/agent-overview-section.tsx` and
    `src/gallery/sections/agent-overview.css`.
  - Depends on task 1. Reuse `SectionHead`, `Specimen`, `DeckIcon` and app theme tokens.
  - Implement A/B/C and the reference with local Preact signals and immutable updates.
    Keep CSS under an `aog-` prefix. Keep the section under 400 lines where practical;
    extract a named candidate component in this directory if it grows beyond that.
  - Read `frontend-design-bar/references/pipeline.md` before building; apply it proportionally
    to this compact desktop gallery study without introducing new dependencies.
- [x] **3. Register and complete interaction states.**
  - Existing: `src/gallery/section-registry.ts`; proposed id: `agent-overview`.
  - Depends on task 2. Register the section, import its stylesheet from the section and
    exercise New agent, group/region selection, overview return, Escape, empty/filter states
    and reduced motion. New files must be referenced; do not create a separate gallery entry.
- [ ] **4. Review the rendered mock UI.**
  - Depends on task 3. Serve only when requested using `npm run prototype:gallery`.
    Check port 5175 before starting; do not replace an existing process without authorization.
  - Walk criteria 1–7 at the listed desktop sizes and capture screenshots if an authorized
    browser tool is available. Browser automation and Computer Use require their own explicit
    task authorization; owner review of the gallery is also valid visual evidence.
  - Record actual checks and remaining gaps here. No claim about Electron/PTY behavior
    follows from a gallery mock. Owner selection satisfies criterion 8.
- [x] **5. Record the selection and production handoff.**
  - Depends on task 4 and the owner's decision. Update this file with the chosen candidate,
    rejected alternatives and reasons. Keep the demo reviewable until its purpose is fulfilled.
  - Production tab materialization/layout/ownership changes are a separate approved phase
    under R4, requiring concrete behavior and verification decisions before coding.
  - 2026-09-28 (owner): **C selected for production** — spaces on a sliding track, one space
    per cwd (overflow adds an index), a bar with the current cwd + `pill` marks + hover card,
    and the Mission Control zoom-out. Rejected: **A tab groups** (needs a capacity policy and
    regrouping with no clear readable threshold); **B stacked regions** (needs a new
    session/view binding and ownership model — the higher-cost R4 alternative); **the
    tile-grid overview** (owner 2026-09-27: "does not fit", replaced by the true Mission
    Control zoom). Production plan: [2026-09-28-mission-control.md](2026-09-28-mission-control.md).

## Verification plan

Repo gates run only when asked. When authorized for the gallery implementation:

- `npx tsc --noEmit` — check candidate types without generating menu output.
- `npx vitest run scripts/gallery-entry.test.ts` — verify the gallery/app import boundary.
- `npx prettier --check src/gallery/section-registry.ts src/gallery/sections/agent-overview-section.tsx src/gallery/sections/agent-overview-data.ts src/gallery/sections/agent-overview-pane.tsx src/gallery/sections/agent-overview-groups.tsx src/gallery/sections/agent-overview-regions.tsx src/gallery/sections/agent-overview-mission.tsx src/gallery/sections/agent-overview.css`
  — check the changed files; include any extracted candidate files.
- `git diff --check` — check tracked patch whitespace.
- The walkthrough in task 4 and owner eye review — verify visible behavior and appearance.

Do not add tests that merely reproduce static mock markup. Add a focused interaction
regression only if a nontrivial state bug appears during implementation. Full app tests,
Electron builds, native acceptance and packaging are outside this gallery-only phase.

## Implementation decisions (2026-09-27)

- State vocabulary is the Board's `asked`, not the draft word "requested" above; needs-you = `asked` + `failed`.
- Files: `agent-overview-data.ts` (24-agent fixture sliced to 0/4/12/24, groups, capacities, pure launch helpers),
  `agent-overview-pane.tsx` (pane, grid, chip strip, Focus toggle, launch panel),
  `agent-overview-groups.tsx` (A + the shared group demo), `agent-overview-regions.tsx` (B),
  `agent-overview-mission.tsx` (C), `agent-overview-section.tsx` (controls + reference),
  `agent-overview.css`. Registry id `agent-overview`, first entry.
- C is drawn over A's groups, which is the A + C composition demo; no fifth frame.
- 2026-09-27 owner review: the tile-grid C "does not fit"; rebuilt as true Mission Control and
  moved to the top of the section. Tab groups become spaces (the bar names only the current one);
  the toolbar button or Ctrl+Up zooms the panes out (FLIP, transform only, 280 ms, skipped under
  reduced motion) into a spread of the previewed space, with a spaces bar of miniature layouts
  tinted by state, grouped by checkout. Hover/focus a space previews it; pressing a window zooms
  back in with Focus Expand; pressing a space enters it; Esc or the empty area returns unchanged.
  The needs-you filter and the all-agents tile grid were dropped. Production note: the 280 ms zoom
  exceeds DL §7's motion budget and would need a DL amendment (fork).
- 2026-09-27 owner: wants Spaces-style switching — workspaces side by side with a horizontal
  slide. C now lays spaces on a track (order = checkout, then creation) and slides it on Ctrl+Left/
  Right, a horizontal wheel/trackpad swipe (60 px, locked for one slide) or the bar's dots; off-screen
  spaces are inert. Leaving Mission Control jumps the track and lets the zoom carry the change.
  Production constraint: only the current space may hold live xterm/WebGL; neighbours revealed by a
  slide must be `serializePane` snapshots (the Board's rule), swapped for live panes when it lands.
- 2026-09-27 owner: dots alone feel too bare. Added a "Space switcher" review control with three
  treatments in `agent-overview-switcher.tsx`, all with checkout dividers. The mini-map row
  inside the 34 px bar was rejected by the owner the same day (too small to read); it became
  `peek` (default): dots at rest, and the full spaces shelf drops under the bar while pointer or
  focus is on the switcher and for 900 ms after each switch. `dots` and `names` remain.
- 2026-09-27 owner: presentation matters less than identity — users tell spaces apart by cwd,
  not by a group chip. A space is now named by its checkout (`spaceName`/`CwdLabel`: repo, branch,
  path in the tooltip); several spaces on one cwd (overflow) add a 1-based index. Fixture group
  labels are never drawn. Applies to A's chips, the launch destination, C's bar, switcher and
  shelf (the shelf captions each cwd once; thumbs show only the index).
- 2026-09-27 owner: no dots — show the cwd-captioned miniatures all the time. The switcher
  variants (`peek`/`dots`/`names`, `agent-overview-switcher.tsx`) were deleted; C's stage is now
  a permanent spaces shelf above the sliding track, and the frame grows to 580 px (540 compact)
  to pay for it. Thumbnails slide to their space; the shelf scrolls horizontally, never the page.
- 2026-09-27 owner: smaller. The always-on shelf is compact — cwd captioned above 52x30
  thumbnails, index dropped visually (kept in the accessible name), needs-you badge on the
  corner; frame 546 px (506 compact).
- 2026-09-27 owner: no branch on screen. A space is named by its cwd folder (`cwdName`:
  `spacevibe-deck`, `fix-rail`, `spacevibe-api`), which stays unique where the repo name does
  not; path and branch live in the tooltip. Status bar shows the path.
- 2026-09-27 owner: the standing shelf takes too much room — back to dots, and no tab strip.
  C's bar now carries the current cwd and one dot per space (checkout hairlines, yellow for
  needs-you) where a tab strip would sit; the compact shelf and its 546 px frame are gone.
  Mission Control (Ctrl+Up) keeps its full-size spaces shelf.
- 2026-09-27 owner: the name's changing width made the dots jump on every switch. All names now
  stack in one grid cell with only the current visible, so the cell holds the longest name.
- 2026-09-27 owner asked for ways to polish the dot strip. A "Space marks (C)" review control
  compares four treatments: `dots` (baseline, hairlines), `pill` (default; current stretches
  inside a fixed slot), `capsule` (each cwd in a quiet track, current cwd raised) and `ticks`
  (pager bars). All but `dots` separate cwds by spacing and drop the name's index badge.
  The pill/tick width transition is outside DL §7 (width is not transform/opacity).
- 2026-09-27 owner: add a hover tooltip so the cwd is easier to tell. Each mark gets a hover/
  focus card (`agent-overview-dots.tsx`, split out of the track file): the space's miniature
  layout, cwd folder (+ index), path, branch and agent / needs-you counts. It replaces the
  native `title`, sits outside the scrolling row so it is not clipped, and is described via
  `aria-describedby` while shown. Mission Control's own shelf keeps 96 px thumbs. C's CSS split into
  `agent-overview-mission.css` to keep both stylesheets under 800 lines.
- Each candidate is keyed on agent count only; frame and appearance changes keep state, so compact
  flags an over-capacity group (`4/2`, status `fits 2 · review`) instead of regrouping.
- Light/dark applies the Deck presets to the frames' wrapper; derived `--text-*` tokens are
  redeclared there because `:root` resolves them at declaration.
- B's selectors list the region's own stack first, then the other region's agents; picking the
  agent shown in the other region swaps the two.

## Verification evidence

Gallery implementation, 2026-09-27 (owner asked to run the gates):

- `npx tsc --noEmit` → exit 0.
- `npx vitest run scripts/gallery-entry.test.ts scripts/icon-system.test.ts scripts/design-language.test.ts`
  → first run 1 failed (`×` in a fixture excerpt is a retired glyph); after changing it to `x`:
  3 files, 34 tests passed.
- `npx oxlint` on the registry and `agent-overview*` → exit 0, 0 errors, 39 warnings
  (react-perf inline props, array-index keys on excerpt lines, max-lines on the data file).
- `npx prettier --check` on the same files → all formatted. `git diff --check` → clean.
- Gallery: a Vite server from this checkout already listened on 127.0.0.1:5175 (pid 36710);
  `gallery.html?section=agent-overview` → HTTP 200 and the section module is served.
  No browser walkthrough or screenshots were taken; task 4 remains open for owner eye review.

Plan preparation:

Plan preparation only:

- Checkout inspected: `main` at the base revision above; `git status --porcelain` was empty
  immediately before creating this file.
- Searched existing plans and gallery sections; no existing plan covers this comparison.
- `git check-ignore -v docs/plans/2026-09-27-agent-overview-gallery.md` resolved to
  `.gitignore:37:docs/plans/`. This plan stays local, per the repo instruction.
- Source paths, gallery registration, the existing Board specimen and command names were
  inspected. No tests, build, gallery server, browser automation or app interaction were run.
- An inline Python validation checked markdown targets, required plan sections, ignore
  status and the tracked worktree. Observed output:
  `Plan check: 14 links resolve; required sections present; plan ignored; tracked worktree clean.`

## Handoff

2026-09-27 (implementation): tasks 1–3 written in the primary checkout on `main`, uncommitted.
Only `npx prettier --write` ran on the new files (formatting). No `tsc`, vitest, oxlint,
gallery server or browser walkthrough ran — the repo rule is gates on request. Next: owner
authorizes gates and/or `npm run prototype:gallery` (check port 5175 first), then task 4.


2026-09-27: Plan prepared in the primary checkout on `main`; only this local ignored plan
was created. No branch, commit, PR, app change or gallery implementation exists for this
task. All proposed gallery files above are new and have not been created. The plan is
referenced by the conversation; no duplicate spec or report is needed.

Next action: build the gallery-only comparison when requested, starting with task 1. Keep
Focus Expand as the reference and evaluate the existing Board role explicitly. Production
group capacity, launch routing, stacked-region ownership and any DL amendment remain open
until the owner sees the demo and chooses. No production gate is being treated as passed.
