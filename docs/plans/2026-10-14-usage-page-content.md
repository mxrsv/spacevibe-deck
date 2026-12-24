# Usage page content

- **Started:** 2026-10-14
- **Status:** drafted; content decisions agreed with the owner in conversation on 2026-10-14
  ("follow your rec" on the six recommendations below); awaiting approval of the plan
- **Spec:** [usage details page](../specs/2026-10-14-usage-details-page.md) (R5, R6, and the
  DL §15 constraint; this plan owns what the page *shows*, not the frame)
- **Siblings:** [page frame](2026-10-14-usage-page-frame.md) (overlay, action, polling),
  [scanner by repo](2026-10-14-usage-scanner-by-repo.md) (the per-repo data)
- **Checkout:** none yet.

## Reading list that shaped this

- `31c74765` removed Daily and Breakdown because a one-tab strip switched nothing and the views
  saw little use. The page therefore gets **one** purpose, not a second tab strip.
- References, ideas only (no code copied):
  - `pingdotgg/t3code`, MIT. Usage page has no per-repo view (its data is provider, model,
    day). Worth borrowing: model stats (Cost, Share, Tokens, Per 1M, Cache hit), an "excludes
    X% unpriced" note, keeping the previous numbers muted while a new range loads.
  - `superset-sh/superset`, **Elastic License 2.0, source-available: read for ideas only.** It
    has per-workspace and per-project usage with a drilldown. Cautions: rows keyed by display
    label merge same-named projects, and it fills empty days with zero and guesses a price for
    unknown models. Deck does neither (DL §15.6).
- The Deck page stays visually unlike both: one read-only table, no charts, no cards, no
  leaderboard.

## Decisions (owner, 2026-10-14)

1. **Primary axis is the repository.** The page is a repo table; agent and model are detail
   under each repo, not a second view.
2. **Period is shared with the dock.** The page reads and writes `activeUsageRange`
   (`src/ui/usage/active-usage-view-store.ts:13`) and reuses `UsageRangeSelector`. Today/7d/30d/All
   by local calendar days, so one label never shows two numbers (`usage-ranges.ts` header).
3. **Per-repo detail is nested rows, read-only.** Under each repo, always-visible child rows
   `agent × model`. No click, hover wash, sort or expansion. This keeps DL-15.2, which is a
   Part II pattern: choosing a click drilldown instead would have been a reviewed pattern
   replacement, not a fork.
4. **Columns: Cost (primary), Share, Tokens.** Cost is the estimated API cost as in the dock.
   Cache hit and Per 1M are left out for now (owner preference: minimal text).
5. **No timeline on this page.** The dock already carries `CostTimeline`; Daily was just removed.
6. **Mock until the scanner lands.** A typed `UsageByRepo` input drives the page; the gallery
   renders it from a fixture for eye review. The running app is wired only after the scanner
   plan's data exists.

## Layout decision (owner, 2026-10-15): tiles (specimen F)

The stacked repo/agent/model list was hard to read (3 to 14 rows per repo, numbers far from
names, full-digit token counts). The owner reviewed specimens D (bars lead), E (one line per
repo) and F (tiles) and chose **F**. This **supersedes** decisions 3 and 4 above and the
table-specific parts of "Page content" and "UI rules" below; the rest (period shared with the
dock, mock first, states, invariants) stands.

What F means:

- The repo list is a `<ul>` of tiles, not a `<table>`, so the DL §15 table rules do not apply to
  it. It is still read-only: no sort, no click, no hover wash. A tile is a new DL pattern (Part
  II) and gets its own entry in §16 when wired; DL §15 itself stays untouched.
- A tile holds: repo name, faint parent-path sub-line, cost (`--type-title`, 600) with share
  beside it, one bar, a faint summary line, agent marks and compact tokens.
- **The bar shows magnitude**, scaled to the biggest repo, with the agent split inside the
  filled part (agent colours, DL-16.4). A full-width bar of agent mix beside "0.0%" lied; that
  was fixed in the specimen.
- The summary line names the top two priced models with their share of the repo and `+N` for the
  rest. The full agent/model list is **not shown** on this page; per-repo totals (R5) are the
  requirement. If the owner wants the list, it needs an opening interaction, which is a new
  decision.
- A real but tiny share reads `<0.1%`, never `0.0%`.
- Order: cost descending, ties by name, `Unattributed` last (unchanged).
- The row-level cap question (top 5 plus Other) is closed: the summary replaces it.

Still to settle on the tile specimen, by eye: column count and the minimum tile width (240px
now; two across at the 480px floor), the unpriced disclosure on a tile (the table's "32.7M
unpriced" sub-line is not ported yet), loading, empty and no-repo-data states drawn as tiles,
whether the bar needs a minimum visible length, whether `Unattributed` looks like a repo, and
the a11y wording of a tile for screen readers (name, path, cost, share, summary as one sentence).

## Colour decision (owner, 2026-10-15): a palette for the Usage page only

Scouted t3code (MIT) and superset (ELv2, ideas only): neither colours models individually;
colour follows the agent and models are told apart by text. Both pair every colour with an
icon and a label, and both warn against agent hues that collide with status colours.

- **Scope: option 1.** The Usage page gets its own agent colours. The tab dot, rail and board
  keep theirs; changing agent identity colours app-wide is a separate plan. DL-16.4 ("the fill
  takes the subject's established colour") is a Part II pattern and gets rewritten when the
  palette is chosen.
- **Why change.** Today's colours are the theme's ANSI magenta and green: measured on six
  themes, contrast is fine (4.75:1 or better) but the hue moves (pale pink on Catppuccin, neon
  green on Dracula), and green is the "on / success" colour (DL-3.2).
- **Chosen (owner, 2026-10-15): Colour 3, orange and blue.** Shipped in
  `src/ui/usage/usage-agent-colors.ts` (commit after `10ca6c73`); the tiles print a swatch
  beside each agent mark. The two losing candidates are in git history (`10ca6c73`).
- **Correction.** The earlier "at least 3.59:1 and 4.03:1 on all six themes" in `10ca6c73` and
  in this plan was measured against the gallery stage (the theme's `background`), not the
  surface the page really paints on (`chrome2`, derived: `#222222` on deck-dark, `#dfe0e2` on
  deck-light, up to luminance 0.066 on dark themes). Against `chrome2` the fixed hexes failed
  (down to 2.32:1) and the test written for this change caught it. No single hex can pass
  everywhere: it would need luminance at least 0.298 on Dracula and One Dark and at most 0.215
  on deck-light.
- **What shipped instead:** two base hues, each mixed 26% toward the theme foreground
  (`color-mix(in srgb, <hue> 74%, var(--fg))`), so they lighten on dark themes and darken on
  light ones. A test computes the same mix for every built-in theme and requires at least 3:1
  against `chrome2`. The hue still shifts a little with the theme, much less than the ANSI
  colours did.
- **Codex mark (fixed 2026-10-15):** the tiles now draw agent marks with `AgentGlyph`
  (`src/ui/controls/agent-glyph.tsx`), which paints single-colour marks in `currentColor`, so the
  white Codex asset no longer vanishes on `deck-light`. Each agent is one `role="img"` with the
  agent name as its label.
- **Dock overview (done 2026-10-15):** owner agreed to change it now, not at wiring. The agent
  bars, cost timeline columns and legend use `usageAgentColor`; the dock's agent row draws its
  mark with `AgentGlyph` (same white-asset fix); DL-16.4 is rewritten; the gallery section shows
  the dock overview at 420px. Tab dot, rail and board keep the ANSI colours. `CHANGELOG.md` entry
  is owed on `main` at merge time.
- **Not done:** colour-blind simulation; contrast on user-imported themes (the test covers the
  built-ins only); the dock overview (`overview-section.tsx`) still uses `dotColor`, so the dock
  and the details page disagree until the owner decides; DL-16.4 is not rewritten yet because
  the tiles are not wired into the app (D7: planned work is not current behaviour) — do it in
  task 6.
- **Found while checking:** the Codex logo asset is white, so on `deck-light` it nearly
  vanishes in the tile's agent mark. This predates the tiles; `AGENT_INK_MARKS`
  (`src/lib/agent-logos.ts`) looks like the intended fix and has not been tried.

## Page content, top to bottom

1. **Header:** title, range selector (shared), Back (frame plan owns the control).
2. **Totals line:** the §16 display figure (estimated API cost for the range) with the
   unpriced footnote already used by the dock. This is the number the repo rows must sum to.
3. **Repo table** (real `<table>`, DL-15.1 to 15.9):
   - Columns: Repository | Cost | Share | Tokens. Share carries the DL-16.3 share bar only when
     the total above is on screen (DL-16.5).
   - Row order: cost descending, ties by name. Fixed, not user-sortable (DL-15.2).
   - Repository cell: repo name, with the path's parent as a faint sub-line (DL-15.9) so two
     repos with the same name stay distinguishable. Rows are keyed by repo-root path, never by
     display name.
   - Child rows: agent logo + model, indented, `--text-faint`, same columns.
   - Catch-all row **Unattributed** for usage with no resolvable repo (scanner falls back to raw
     cwd, so this should be rare); it exists so the column still sums to the total.
   - Unpriced: a repo or model whose tokens have no price shows `—` in Cost, never `$0`, and the
     tokens still count. Totals follow the dock's priced-part rule
     (`overview-section.tsx` `pricedTotal`).
4. **Footnote:** the existing estimate disclaimer (`ESTIMATE_NOTE`), plus the unpriced share of
   tokens when non-zero.

## UI rules

Authority: DL Part I is invariant (a change is a fork); Part II is pattern (an eye-reviewed
redesign may replace it; see the DL preamble). **§15 and §16 are Part II patterns**, so
"read-only table" below is a design choice, not a constraint. The spec's "DL §15" line and
decision 3 above inherit that: a click drilldown would be a pattern replacement, not a fork.

**Invariants this page must obey** (tests enforce most of them):

- Type only from `--type-title` 14 / `--type-body` 12.5 / `--type-meta` 11 / `--type-micro` 10.5
  (DL-4.4, 4.5). The 40px display figure is the one allowed exception, at most one per screen
  (DL-4.5.1); this page already spends it on the totals line.
- `--ui-font` everywhere, no monospace (DL-4.1); `tabular-nums` on every number (DL-4.2);
  sentence case, no uppercase or letter-spacing (DL-4.3); weights 400/600/700 only, with the
  Windows ledger entry if a new weight role appears (DL-4.6).
- Motion: only `transform`, `opacity`, colour properties, at most 300ms, nothing animating when
  idle (DL-1.2); no shadow, filter or backdrop-filter (DL-1.3); `--duration`/`--ease` for state
  changes (DL-20.2); reduced motion declared after the last usage rule, as the existing
  `@media (prefers-reduced-motion)` block in `12-usage.css` does.
- Radius from the five roles only (DL-20.1): rows and pills `--radius-control`, bars and marks
  `--radius-tight`; a full-bleed screen has none.
- States: selection = full `--tab-active-bg` wash, hover = 6% wash, focus-visible = 2px `--accent`
  outline, disabled = `--text-faint` (DL-21.1 to 21.6). Red means error only (DL-3.2).
- Loading, error and stale text goes through the existing `UsageStatus` strip; no second place
  for transient text, no dialog.

**Patterns reused as-is** (change only through a reviewed redesign, and say so):

- Shell: `.usage-screen` is `position: absolute; inset: 0` over the stage, one column, the
  section scrolls (`.usage-screen__section`, `min-height: 0`, `minmax(0, 1fr)`), horizontal
  padding 16px, header with Back and Escape, hairline under the header (`12-usage.css:10-120`).
  The frame plan owns mounting; this plan owns what sits inside `.usage-screen__section`.
- Totals block keeps the §16 reading column (`.usage-hero`, `max-width: 520px`): a share bar
  stretched across a wide page stops reading as a proportion. The **table does not** take that
  clamp; it needs the width (see 12-usage.css header comment, DL-15.3).
- Table (DL-15.1 to 15.9): `--chrome-2` surface, 1px `--hair` container at `--radius-control`,
  hairline row separators, no zebra, no fill, column headers 10.5px `--text-faint` normal weight
  sentence case, numerals right-aligned, text left-aligned, em dash for absent values,
  `<th scope="col">` and `<th scope="row">`, accessible name via `aria-labelledby` from the
  visible heading, `overflow-x: auto` inside its own container.
- Share bar (DL-16.3 to 16.6): 4px track, 2px capsule, `color-mix(in srgb, var(--fg) 8%, transparent)`,
  filled in the agent's `dotColor`, `aria-hidden`, the percentage also printed as text, drawn
  only when the stated total is on screen.
- Range selector (DL-16.7): segmented, all four options visible, selected = 4% `--fg` wash, no
  pill, chip, underline or border, shared with the dock.
- Agent mark: shared `AGENT_LOGOS`, sized to the cell's line, empty `alt` (DL-15.9).

**Decided for this page (agreed 2026-10-14, derived from the decisions above):**

- Repo rows are the table's row headers (`<th scope="row">`); child rows are visually nested
  but remain real rows of the same table, so one header row and one set of columns serve both.
- Child rows use `--text-faint` and `--type-meta`, repo rows `--text-primary` and
  `--type-body`; the hierarchy is carried by ink, size and indent, not by a fill or border
  (DL-21.6: one state, one signifier).
- Columns, left to right: Repository (flexible), Cost, Share, Tokens. Numeric columns
  right-aligned. Share holds the percentage text and the DL-16.3 bar under it only when it adds
  a proportion; child rows print the percentage without a bar.
- No sort, no hover wash, no click target (decision 3a/3b). The period is the only control on
  the page besides Back.
- Same-name repos are told apart by a faint parent-path sub-line (DL-15.9 sub-line rule).
- Width: the table fills the section width; below 480px (Deck's minimum) the table scrolls
  inside its own container, never the page, never smaller type (DL-15.3).
- Scroll: the section scrolls, the header row of the table does not stick (a sticky header
  inside a scroll container is extra behaviour nobody asked for; revisit only if the real list
  is long enough to lose its header).

**Not yet decided, to settle by eye on the gallery specimen** (aesthetic, owner's call; the
specimen shows two or three candidates per item, per the owner's "show, do not ask" rule):

- Indent width and glyph for child rows (plain indent, or a hairline leader).
- Whether the agent logo appears on child rows only or also as a tiny mix strip on the repo row.
- Weight of repo rows: 400 `--text-primary` vs 600.
- Density: row height and whether the totals block sits above the table or shares a header band
  with the range selector.
- Whether the repo rows' share bar uses one neutral fill or the dominant agent's colour (a
  repo mixes agents, so DL-16.4's "subject's colour" has no single answer).

**Accessibility:**

- Keyboard: Tab reaches Back, the range selector, then the table container (focusable only
  because it scrolls, with the existing `:focus-visible` outline, `12-usage.css:540`); no focus
  trap beyond the frame plan's.
- Screen reader: heading names the table (`aria-labelledby`); the disclaimer is
  `aria-describedby`; nested rows carry `aria-level` or a visually-hidden "agent of <repo>"
  prefix, to be chosen in task 3 and tested; bars are `aria-hidden` with the percentage as text.
- Colour is never the only carrier (DL-16.6).

## States

- **Loading first time:** table skeleton with the real header row (DL-15.8 shape), no spinner.
- **Reloading (range change or poll):** previous rows stay, muted, until new data lands; no
  skeleton flash.
- **Empty range:** header row plus one spanning cell naming the range, using
  `UsageRange.emptyLabel` (DL-15.8, DL-16.7).
- **Source missing or unreadable / stale:** reuse `UsageStatus` and its stale handling; do not
  invent a second status vocabulary.
- **Scanner lacks repo data** (old cache not yet rescanned): show the totals line and one
  `Unattributed` row; say so in the footnote rather than hiding the table.
- Missing values are always `—` (DL-15.6).

## Tasks

1. Types: `UsageByRepo` (repo root path, display name, per `agent × model` counters) and a
   pure `groupUsageByRepo(snapshot, range)` that returns it. Until the scanner lands it takes the
   fixture; the real input is `UsageBucket` gaining a repo field (scanner plan, task 5).
2. Pure model for rows: ordering, share by largest remainder (reuse the dock's
   `largestRemainderShares` logic rather than a second rounding rule), unpriced handling.
   Property test: repo totals sum to the machine-wide `totalTokens` and cost.
3. `UsageRepoTable` component and CSS in `src/styles/12-usage.css` (read "Layout and CSS" in
   [traps](../internals/traps.md#layout-and-css) first: no `box-sizing` reset, `min-height: 0`
   and `minmax(0, 1fr)` for the scroll area, tabular numerals).
4. Gallery specimen with fixtures: many repos, two same-named repos, an unpriced model, an
   empty range, a scanner-without-repo-data case, a long repo path. Owner reviews by eye
   **before** any wiring (R7: gallery imports flow app → gallery only).
5. Wire into the frame's `UsagePage` once frame and scanner plans have landed; swap the fixture
   for the real snapshot.
6. Docs: DL §16 text (page order, repo table as a §15 specimen); `docs/internals/` only if the
   repo-root grouping rule needs a trap entry; `CHANGELOG.md` at merge on `main`.

## Verification

- Pre-push set from `AGENTS.md`, plus the new model and component tests.
- Invariant test: sum of repo rows equals the totals line, with and without unpriced models.
- **E2E gate applies** at task 5 (new surface): walk the page in the running Electron app with
  `playwright-core` and an isolated `userData`: open, change range (dock follows), empty range,
  Escape back. Task 4 needs only the gallery review.
- Eye review of the gallery specimen by the owner; build passing is not acceptance.

## Open items

- Child-row count per repo: cap (for example top 5 agent × model, rest folded into one
  "Other" row) or show all? Measure on the owner's real corpus once the scanner exists.
- Whether `Share` should be relative to the machine total or to the repo's range total is the
  same number here (one range), so no decision is needed; revisit only if a filter is added.
- Relation to `UsageDockTab`: the dock's "Details" entry and any per-repo teaser in the dock
  belong to the frame plan, not this one.

## Handoff

- **Checkout:** worktree `/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/usage-page-content`,
  branch `feat/usage-page-content`, commit `e60ce4cf` (unmerged, unpushed; the primary checkout
  holds another session's uncommitted work, which is why this is a worktree).
- **Done (2026-10-15):** tasks 1, 2, 3 (without the wiring) and 4. `buildRepoTable`
  (`src/ui/usage/usage-by-repo.ts`), `UsageRepoTable` (`usage-repo-table.tsx`), base CSS in
  `12-usage.css`, `largestRemainderShares` moved to `usage-shares.ts`, gallery section
  `usage-repos` with three looks (A plain, B leader + agent bar + strong name, C leader + mix
  strip) and the states: same name / unpriced / long path, twelve lines, no repo data, empty,
  480px.
- **Verified:** `tsc --noEmit` clean; oxlint clean on the touched files; prettier clean; vitest
  `scripts/ src/styles/ src/ui/usage src/gallery` 36 files / 414 tests passed; gallery rendered
  in headless Chrome, all 8 specimens screenshotted, no horizontal page overflow. One unattributed
  `404` resource response appeared on the first load of the gallery page, not reproduced on a
  re-probe of either section.
- **Not done:** owner eye review of the specimens (blocks wiring); task 5 (wiring into
  `UsagePage`, needs the frame and scanner plans); task 6 docs; E2E gate (task 5); `aria-level`
  vs hidden prefix for nested rows is still open (the specimen uses plain rows).
- **Pushed 2026-10-15:** `origin/feat/usage-page-content` holds ONLY these 10 commits, cherry-picked
  onto `origin/main` (`d65b1886`) from a clean worktree
  (`/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/usage-push`, local branch
  `usage-page-content-clean`). The local `feat/usage-page-content` is based on local `main`, which is
  120 commits ahead of and 70 behind `origin/main`, so pushing it would have published every other
  session's unpushed work. No PR opened, nothing merged. Local SHAs in this plan are the pre-cherry-pick
  ones.
- **Update 2026-10-15 (commit `16b70465`):** owner chose tiles (F). `UsageRepoTiles`
  (`src/ui/usage/usage-repo-tiles.tsx`) replaces the table component; the table CSS, the table
  specimens A to E and `UsageRepoTable` are deleted (history: `0494d8d7`). The model gained
  `summarizeRepo` and `maxRepoCost`. Gallery section `usage-repos` now shows: typical month, same
  name + unpriced + long path, twelve pairs, no repo data, reloading, first read, empty, 480px.
  Verified: `tsc --noEmit` clean, oxlint clean on `src/ui/usage` and `src/gallery/sections`,
  vitest `src/ui/usage src/styles src/gallery` + `gallery-entry` + `icon-system`: 22 files / 235
  tests passed; headless Chrome shows no horizontal overflow and no interactive element inside a
  tile. The bottom of the 480px screenshot is clipped by a gallery footer in the capture, so the
  fifth tile there was verified by DOM (5 tiles, no overflow), not by eye.
- **Still open on the tiles:** a long unbroken path wraps mid-word (`overflow-wrap: anywhere`;
  looks rough, e.g. `Resear/ch`); `aria` wording of a tile as one sentence; whether the
  `Unattributed` tile needs to look different; the tile specimen has had no owner eye review yet.
- **Next:** owner reviews the tile specimens; then task 5 (wiring, needs the frame and scanner
  plans) and task 6 (DL §16 tile entry, living docs, changelog at merge).
