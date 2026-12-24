# Shell rebuild (project rail, agent dock, Settings Command, themes)

Updated: 2026-10-25. Active execution record. S1, C1ab, T1 and W-1 wave 1 are on `origin/main`;
the integration branch is retired (see Delivery). **Built behind switches since 2026-10-24 (dev builds
show them, packaged builds do not): `projectRail` (S2-S4 and the S3 remainder), `agentDock` (A1-A3 with
the Changes tree), `commandSettings` (C1c-1 to C1c-3b on `origin/main` at `305e79d1`; C1c-4 committed at
`bd71cce4` but not pushed, see its entry); each region's cut-over checklist is in the Handoff below. No
region has been rendered in the real app by an agent; the review checkout is the detached worktree
`.claude/worktrees/eye-review` at `bd71cce4` (all three regions). Waiting for the owner's eye review in
`electron:dev`; B waits for PR #77;
S5-S7, C, D, T2-T4 and X1 are not started.** Specs:
[Agent-first shell layout](../specs/2026-10-22-agent-first-shell-layout.md),
[Deck-wide shadcn and Base UI migration](../specs/2026-10-21-shadcn-base-ui-migration.md)
(owns the delivery rule and the Settings replacement decision),
[Settings and theme overhaul](../specs/2026-10-17-settings-theme-overhaul.md),
[Diff line comments](../specs/2026-10-21-diff-line-comments.md).
Related plans: [settings-command](2026-10-20-settings-command.md) (superseded proposal; its C1a-C1d
hit model and per-key rows are reused, not redone),
[tailwind-strangler-migration](2026-10-19-tailwind-strangler-migration.md) (its Settings wave 2 is
dropped, see Delivery), [diff-line-comments](2026-10-21-diff-line-comments.md),
[hybrid-shell-research](2026-10-22-hybrid-shell-research.md) (R1-R6 done),
[surface-option-mocks](2026-10-22-surface-option-mocks.md).
Appendix A (the docs rule scan) is at the end of this file. Reference mock: the gallery at
`src/gallery/layout-mocks/` on `main`; its overview (`index.html` with no `?surface=`) composes
the picks into one shell. Recon: three read-only passes on `origin/main` 54eb4e5c on 2026-10-22;
items marked H are hypotheses to check in the slice.

## Delivery (owner, 2026-10-24; global rule W17)

The 2026-10-23 hold is lifted and the integration branch `worktree-shell-redesign` is retired
(it was fully merged; nothing on it is ahead of `main`). Order:

1. **Step 0, shared blocks plus the raw-control policy test.** This is the part of K0 that gates
   the tracks; K0's missing primitives (Sheet, Collapsible, Slider, Textarea, Card, ContextMenu)
   do not gate them and land one small PR each when a region first needs one (point 4). Extract
   the blocks the mock repeats across regions into one set in `src/ui/blocks` (F10) on `main`; the
   mock is the specimen (no gallery catalog, owner 2026-10-24).
   **Blocks part done 2026-10-24** (`9674a732` on `origin/main`): `AgentStateMark` (typed
   on `RailStatus`; rail, dock, stage, switcher), `ChangeCounts` (Changes, dock, hunk queue) and
   `Chord` (key caps in rail, Settings, diff, browser, switcher); every mock copy now renders
   through them, pixel-identical in 10 captured views. `preset.css` scans `./blocks`.
   **Not unified, on purpose:** the candidates that look different in the mock — section headers
   (dock `Section` h-8 fold, rail `ProjectHeader` with initials, Settings `Head`, Appearance
   `Section`), the two search fields (rail compact, Settings framed with a scope badge), `Hint`
   (Settings only) and the file rows (Changes `FileRow`; `ChangeRow` belongs to the superseded
   default dock). Merging them changes pixels, so each track keeps its own until the owner picks
   one look. `--term-ok`/`--term-err` used by `ChangeCounts` are declared only in `mocks.css`:
   the app's theme must provide them before a region using it cuts over.
   Still open in step 0: the raw-control policy test, as its own PR.
2. **Two parallel tracks, after step 0 merges.**
   - **Settings track:** C1c Command Settings built directly from the mock (`?open=1`); then T2
     (mode and light/dark slots, F5 keys) before T3 Appearance inside Command, since T3's Mode
     and slots write T2's keys; T4 import/export and X1 specimens follow T3. The existing
     Settings screen is not moved onto shared controls first; of the six drafted night slices
     only `lane-1-6-dead-cfg-css` survives.
   - **Overview track:** S2-S5 rail, A1-A3 dock and Changes, C browser beside the terminal, D the
     attention switcher; S6 (persist pin/archive/hide) and S7 (rail cleanup) after S3.
     B (hunk queue) still waits for PR #77 (diff-line-comments) to merge.
3. **Switches.** Each region mounts behind its own entry in the release-switch module
   (`src/lib/release-switches.ts`, convention in `docs/internals/traps.md` "Release switch
   convention"): development enables every defined switch, packaged builds use the file value
   (`false` until cut-over), so no stored setting is added. The convention's guard list applies
   (mount, clicks, shortcuts, registry and menu entries, IPC, restore). A region cuts over after
   the owner's eye review against the mock in `electron:dev`; that PR deletes the old surface,
   its CSS and the switch, and is the one that writes `CHANGELOG.md` and the `docs/user/` guide,
   since work behind a switch is not user-visible.
4. **Shared code between tracks.** Neither track edits `src/ui/controls/` or `src/ui/blocks/`:
   a missing block or variant lands first as its own small PR with a specimen. CSS shared by both
   (`07-config-rows.css`, `21-windows-weights.css`) is changed only in the cut-over of the region
   that owns the rule.

## Checkout contract

- Every slice runs in its own worktree `.claude/worktrees/<slug>` on branch `worktree-<slug>`
  off `origin/main` (AGENTS.md "Sessions and checkouts"), carries one small PR and merges the
  same day. One writer per checkout. Copy the `.worktreeinclude` files and `npm install` in each.
- Coding subagents run on Sonnet. A slice reports tests run, lint, and the policy suites
  (`scripts/`, `src/styles/`); it does not push or merge. The owner approves push and merge.
- The E2E gate is skipped by default (owner, 2026-10-20); run it only on request.
- New UI is built only from the base library of slice K0 (primitives in `src/ui/controls`,
  blocks in `src/ui/blocks`, see F10). The "U1/U2" labels below are the owner's global UI rules
  (`~/.claude/rules/quality/ui.md`), not repository rules; the repo has no raw-control lint yet
  and K0 adds the policy test. A raw `<button>`, `<input>`, `<select>` or `<textarea>`, or a
  hand-built row, section header, setting row, theme card or panel surface where K0 has one, is a
  defect (U1, U2). A slice that needs a look K0 lacks adds a variant to K0 with a gallery specimen
  instead of styling it locally.

## Corrections from the docs rule scan (2026-10-22)

A fourth read-only pass over `docs/`, `scripts/` and `AGENTS.md` (details in Appendix A) overturned
two assumptions of the earlier recon and of K0 as first written:

- **`origin/main` has no shadcn or Base UI foundation.** `src/ui/controls` on main holds 21 files
  (`action-tooltip`, `commit-input`, `config-row`, `deck-icon`, `font-row`, ...) and no Button,
  Badge, Input, Dialog, DropdownMenu, Switch, Tooltip, Tabs or Toggle; `package.json` on main has
  no Tailwind, Base UI, cva, clsx or cmdk and one icon package, Phosphor. The ~25 shadcn-style
  controls I saw live only on branch `worktree-shadcn-base-ui` (the pilot, not merged). The
  gallery mock also uses Hugeicons, which DL-14.1 and `scripts/icon-system.test.ts` forbid.
- **DL-1.1 is an invariant** (no runtime dependency beyond CSS, Preact and one icon package):
  Tailwind, cva and clsx were approved on 2026-10-19; a headless library (Base UI) only if the
  spike passed; `cmdk` was never approved.

So K0 cannot "extend existing controls" on main. It either sits on top of the migration plan's
waves 1-2 (foundation plus Settings on shared primitives) or includes them. That is a new gate,
**W-1**, ahead of everything that builds UI.

## Decisions (owner, 2026-10-22: F1-F13 approved as recommended, F9 and F11 refined below)

The owner answered "ok, chốt" to every recommendation in this table. Reading the migration plan
afterwards changed two rows, so they are restated here rather than silently reinterpreted.

- **F9 refined.** The foundation is not a plan I write: it is
  [tailwind-strangler-migration](2026-10-19-tailwind-strangler-migration.md), already owner-approved
  (whole application, Base UI, preset `b1a09kDGF`), owned by worktree `shadcn-base-ui`. Its wave 0
  is mostly done; open gates are W0-T (test boundary under Preact), W0-Tip (tooltip), G1 (refs),
  G2 (production bundle), G3 (contrast floor), G4 (source drift), then wave 1. K0 and every UI
  slice start after wave 1 of that plan merges, or K0 is carried inside that worktree as part of
  wave 1 if its owner agrees. One writer per worktree: this plan does not edit `shadcn-base-ui`.
- **F11 refined.** Base UI, Tailwind, clsx and cva are approved by that migration plan; the spike
  verdict (Radix on Preact passes) is superseded by the Base UI compatibility probe at
  `@base-ui/react@1.9.0` on Preact `10.29.3`. `cmdk` stays unapproved until C1c.

## Decisions table (recommendation first)

| ID | Decision | Recommendation | Blocks |
| -- | -------- | -------------- | ------ |
| F1 | Token names in the theme schema: the design language's roles (`--sidebar-bg`, `--chrome-*`, `--seam-*`, `--text-*`) or the mock's shadcn names (`background`, `card`, `sidebar`, `primary`, `ring`) | Keep the design-language roles as the canonical theme keys (spec decision 2) and map them to shadcn aliases in one CSS layer for new components | T1 |
| F2 | Persist pin, archive and hidden projects | Session-only in v1 (renderer signals, no fork); a later slice adds settings keys (precedent: `railOrder`). The journal is an R4 fork: do not use | S6 |
| F3 | OD-7: checkout level, Create row buttons, close with ✕, 52px collapsed column, drag-reorder projects, six footer buttons | Drop the six-button footer and Create row; keep Move up/down; keep the collapsed column and ✕ until a replacement is reviewed (S7 waits) | S5, S7 |
| F4 | OD-2: ⌘⇧A | Keep today's jump on ⌘⇧A; the switcher opens on a new action, behind one constant | D |
| F5 | Persistence of new keys `themeMode`, `lightThemeId`, `darkThemeId`; drop `colorOverrides`; dock default open at 320px with `dockTab`/`dockWidth` kept as dead keys that still sanitize | Approve | T2, A1 |
| F6 | New IPC channel for theme export/save (R6) | Approve one channel, or export via the existing file-save path if one exists (H: check `electron/themes.ts`) | T4 |
| F7 | `cmdk` dependency for the Command shell | Decide inside migration wave 3 | C1c, K0's Command |
| F9 | Foundation: land the shadcn/Base UI foundation on main first (migration plan waves 1-2), or let K0 carry it | Land the foundation first as W-1, as its own reviewed plan; K0 then adds blocks and gaps. Nothing in waves 1-3 that builds UI starts before it | K0 and every UI slice |
| F10 | `src/ui/blocks` against settings-overhaul decision 10 ("`src/ui/controls/`, no new directory") | Amend decision 10: primitives stay in `controls`, blocks get `src/ui/blocks` | K0 |
| F11 | DL-1.1 dependencies: confirm Tailwind, cva, clsx (approved 2026-10-19), decide Base UI (approved only if the spike passed) and `cmdk` | Confirm the first three; approve Base UI only with the spike result in hand; keep `cmdk` out until C1c | W-1, K0 |
| F12 | Icons: the mock uses Hugeicons, DL-14.1 allows Phosphor through `DeckIcon` only | Phosphor in the real build; map each mock glyph | K0 and all UI slices |
| F13 | Design-language rewrites in the same change as each slice (see Appendix A): patterns DL-18.7, 18.12, 19.2, 19.4, 19.7, 27.5, 27.16, 27.20-27.29, 28, 11.1/4/6, 24, 35; invariants only through the approved T1 rewrite (DL-2.2, 3.5, 3.6, §2 table) and DL-2.3 (shell seams stay opaque `--seam-*` tokens) | Approve the pattern rewrites as listed; no other invariant is touched | S3, S5, A1, A3, C1c, T1 |
| F8 | Hunk queue chord ⌘⇧H and registry action (H: bare registry edit is not a fork; a handler in `tab-manager.ts` is R4) | Approve if the handler stays in the registry path | B |

Mission Control removal stays out of scope (a later change). Per-project overrides (P1) stay out.

## Slices

Size S/M/L. "Forks" lists only what AGENTS.md makes stop-and-ask or what needs an owner call.

### W-1 Foundation (gate; existing plan, other worktree; F9, F11)

The migration plan's waves 0-2 (dependencies, `cn`, the stock controls, then Settings on shared
primitives). Superseded 2026-10-22 (owner): carried on the integration branch, not executed in
`shadcn-base-ui` (that worktree held only a spec and a pilot preview and was only read). **Wave 1
landed** on `worktree-shell-redesign` (`534181f5`..`80da3001`, see Handoff) and is on `origin/main`
since 2026-10-24, narrowed by #88; the G3 exceptions are open. Wave 2 (existing Settings on shared
controls) is dropped: Settings is replaced by C1c (see Delivery). Control review happens inside each
mock region, not on a specimen (owner, 2026-10-24).

### Wave 0 (after W-1, before anything parallel)

- **K0 Base component library** (L; requirements: spec LAY-12). Two tiers, shadcn-style:
  - *Primitives* in `src/ui/controls`: generic, know nothing about Deck, `variant` and `size`
    props, `class` for layout only, coloured only from theme tokens. Add what the mocks needed and
    the foundation lacks. W-1 already brought Button, Badge, Input, Switch, Separator, Select, Dialog,
    DropdownMenu, Popover, Tooltip, Field, Label, Kbd, Toggle, ToggleGroup, so K0 adds only: Sheet
    (the dock sheet under 1360px), Collapsible, Slider, Textarea, Card, ContextMenu, plus Command
    once F7 allows it. Tooltip: wrap Base UI's so the popup keeps `role="tooltip"` and the trigger
    `aria-describedby` (as `ActionTooltip` does today). Extend `Button`, `Badge`, `Toggle` and the menus with the variants the mocks used
    (sizes `xs`/`icon-xs`, row-level ghost, destructive) rather than local styling.
  - *Blocks* in `src/ui/blocks`: know Deck's vocabulary (state mark, branch chip, age) but not
    where data comes from; data enters through props. First set, from patterns used in two or
    more features: `AgentRow` (rail, Changes and switcher), `SectionHeader` (foldable, with count),
    `SettingRow` (label plus in-place control), `ThemeCard` (selectable preview), `PanelSurface`
    (LAY-10 background and borders). A pattern with one user stays in its feature.
  - Contract: one gallery specimen per primitive and per block showing every variant in light and
    dark and every theme state; a policy test that fails on a raw control in new UI code (extend
    the existing U-rule lint, H: check `scripts/`). No dependency beyond what W-1 and
    F11 approve; `cmdk` waits for F7.
  - Gate (amended 2026-10-24, see Delivery step 0): S2, S3, S4, S5, A1, A2, A3, C, D (its overlay),
    C1c and T3 start their UI work after the blocks tier and the policy test merge; a missing
    primitive lands as its own PR when first needed. Each of them is done only when it uses K0
    for every pattern K0 covers.

- **P0 Mount points** (DONE, `a37814ed`, on `main`; `src/ui/shell-mounts.tsx`, CSS 27-30). Empty slots and imports in `src/ui/app.tsx` for the dock sections, hunk
  queue, browser side slot and attention switcher, plus numbered CSS files imported in
  `src/styles.css` (27 dock-stacked, 28 hunk-queue, 29 browser-beside, 30 attention-switcher).
  Reason: `app.tsx` (2883 lines) is touched by five slices; this makes later rebases one line.
- **T1-contract.** `src/settings/theme-schema.ts` types plus one stub built-in, so T2-T4 and X1
  compile against a stable contract. Waits on F1.

### Wave 1 (parallel, no fork once F1/F5 answered)

Status 2026-10-23: S1, C1ab and T1 are DONE (on `main`, unpushed). **A1 and D are not in the first
batch:** both build UI (the dock sheet, the switcher overlay), so the K0 gate below applies to them
even though they sit here; they start after K0's contract merges.

- **S1 Rail view model** (M). Carry `attention` on `RailPaneRow`
  (`src/ui/agent-rail-model.ts:82,346-355`); split needs input, unread and inferred; project
  roll-up (loudest wins); pure group-by (project, status, time), sort (updated, priority),
  search, pinned-first, archived and hidden partitions in new `src/ui/rail-view-model.ts`.
  Tests: `agent-rail-model.test.ts`, `agent-rail-card-naming.test.ts`, new view-model test.
- **A1 Dock shell** (L). Stacked-section host: fixed 320px, open by default, under 1360px a
  32px handle and a sheet with scrim; add `dockSheetOpen` to `browserPanelObscured`
  (`src/ui/app-policy.ts:24-34`). Files: `dock-panel.tsx`, `dock-tab-registry.ts`,
  `dock-presence.ts`, new `dock-section.tsx`, `dock-sheet.ts`, `27-dock-stacked.css`,
  `settings-schema.ts` (F5). Amends DL-19.1/19.3 (patterns) in the same change. Tests: the
  `dock-*` tests, `app.test.tsx`, `layout-traps.test.ts`, `css-weight-sites.test.ts`.
- **D Attention state and switcher** (M). Unread = `attention === "completed"`
  (`attention-list-model.ts:22` gains it); overlay on a new action with `serializePane` previews
  (`use-mission-control.tsx`, H); one constant for the ⌘⇧A behaviour (F4). Tests:
  `attention-list-model*.test`, `attention-focus-coordinator.test`, `mission-control.test`.
- **T1 Theme core** (L). Explicit tokens per theme (UI, 8 terminal inks, ANSI 16, editor and
  syntax), the eight built-ins, migration from the six presets, contrast test over all eight
  (text floors plus ANSI floors, new). Replaces `THEME_PRESETS` and `resolveTheme`
  (`src/settings/themes.ts:75,261`), trims `deriveChromeColors` to washes and seams
  (`src/lib/derive-colors.ts:268`, `src/lib/theme-vars.ts:39`), `RETIRED_KEYS` gets
  `colorOverrides` (`electron/settings-merge.ts:29`), rewrites DL §2 and DL-3.5/3.6 in the same
  commit (approved 2026-10-19). Tests: `themes`, `derive-colors`, `theme-vars`,
  `settings-schema`, `settings-merge`, `scripts/design-language.test.ts`.
- **C1ab Command hit model and per-key rows** (M). Pure code from the settings-command plan:
  `src/settings/command-hits.ts`, `command-search.ts` over `settings-registry.ts` and
  `settings-search.ts`; extract row components from `ui/settings/sections/*`.

### Wave 2 (after its dependency lands)

- **S2 Row** (M, dep S1 types): `rail-row.tsx` per LAY-2, hover pin/archive/more, right-click
  menu, F2 rename (reuse `onRenameTab`, tab-level), no native `title`
  (`worktree-card-row.tsx:233`).
- **S4 Controls** (M, dep S1): search with `/`, Organize menu, "+" menu with the worktree form
  (`rail-create.tsx`, `rail-worktree-form.tsx`).
- **S5 Footer and pill** (S, dep F3): Settings, History, Tools; "N need you" pill with cycle
  (`sidebar-actions.tsx`, `rail-tools-menu.tsx`, `src/ui/attention/*`).
- **S3 Rail shell** (L, dep S1 and S2): project list, fold, header "+" and menu (Move, Hide,
  Remove via the existing `onCloseProject`), Archived and Hidden, ↑/↓ and Enter, mount in
  `AgentRail` (`agent-rail.tsx:161,165`). Do not touch the close path (R4).
- **A2 Dock root and Changes tree** (M, dep A1 mount): derived root signal from
  `statusInfo.cwd` (`tab-manager.ts:636-640`) to the checkout by longest prefix, fallback to
  `activeWorkspace`, never `$HOME`; folder tree with roll-up counts
  (`changes-tree-model.ts`, `dock-root.ts`, `changes-list.tsx`, `changes-controller.ts`). Must not
  write `activeWorkspace`. No cwd field on `PaneView`/`TabView` (that would be R4).
- **A3 Dock sections** (M, dep A1 mount): Ask (display only), In this space, Usage (`—` for
  unscanned agents, repo level only: a session dimension is a scanner fork), History.
- **C Browser beside terminal** (M, dep A1 flag): side slot in the stage markup driven by a
  placeholder rect, zoom-to-stage under 900px, agent chip returns to the terminal; one
  `WebContentsView` per window stays. H: add a position poll for moves without a resize.
- **T2 Boot, nativeTheme, mode and slots** (M, dep T1-contract, F5): `themeMode`,
  `lightThemeId`, `darkThemeId`; window background and `nativeTheme.themeSource`
  (`electron/main.ts:274`, `window-options.ts`); follow-system through `matchMedia`
  (`app.tsx:1094`); no flash.
- **T3 Appearance area** (M, dep T1-contract): Mode, slots, grouped cards with hover preview in
  Settings (`appearance-section.tsx`, `theme-gallery.tsx`, `theme-card-preview.tsx`); delete
  `color-overrides.tsx`; specimen first.
- **T4 Import and export** (M, dep T1 schema, F6): `parse-theme-file.ts` to the new schema,
  starter file, export.
- **X1 Gallery specimens** (S, dep T1): Appearance, matrix and the eight themes.

### Wave 3 (gated)

- **B Hunk review queue** (L). After the diff-line-comments branch is merged (hard: both edit
  `diff-column.tsx`). Reuses `commentLocation`, the target pickers and the sender; session-only
  "mark reviewed" (F2); chord and action (F8); stage-surface exclusion `takeStageForSurface`
  (`app.tsx:1793-1845`).
- **C1c Command shell** (L). Replaces `settings-screen.tsx` and `settings-nav.tsx`, rail footer
  entry and the settings chord. Moved to the Settings track (owner, 2026-10-24): starts after
  step 0 of Delivery, built behind its switch from the mock's `?open=1`, reviewed by eye in
  `electron:dev` rather than on a specimen. The mock's Command uses no `cmdk`; F7 stays open
  only if the build turns out to need it.
- **S6 Persist pin/archive/hide** (S, F2) and **S7 Rail cleanup** (S, F3: flush regions LAY-10,
  collapsed-column decision).

## File overlap and ordering

- `app.tsx`: S3, S5, A1, A2, B, C, D, T2, C1c. P0 makes each a one-line change; everything else
  stays in its own file. Merge in the order of the waves.
- `app-policy.ts`: A1 and C (and any slice adding an overlay).
- `themes.ts`, `settings-schema.ts`, `settings-registry.ts`, `settings-merge.ts`: T1 owns the
  removals; T2 adds keys after T1 lands (or splits hunks).
- `worktree-card-menus.tsx`: S2 and S4. `agent-rail.tsx`: S3 and S4. `rail-create.tsx`: S4 and
  S5. `diff-column.tsx`, `tab-manager.ts`: B and the diff-line-comments branch.
- Each slice owns a new numbered CSS file; `04a-04f`, `14-dock.css` change only in the slice
  named for them.
- K0 owns `src/ui/controls/*` additions and all of `src/ui/blocks/`; other slices import them and
  may not edit them except to add a variant through K0's specimen rule (one owner per variant
  change, rebase on K0).
- Living docs updated with their slices: `docs/internals/agent-rail.md`, `file-surface.md`,
  `mission-control.md`, `docs/user/keyboard-shortcuts.md`, DL-19, DL-24, DL-27, DL-28, DL-35,
  `CHANGELOG.md` for user-visible changes.

## Operating contract (takes effect only when the owner approves this plan)

Once approved, run the slices whose forks are not named above without asking again, in wave
order, each in its own worktree, and stop only for: F1-F8 not yet answered for the slice, an R4
seam (PTY ownership, tab materialization, layout or close coordination), a DL §1-4, 7, 20 or 21
invariant outside the approved T1 rewrite, a new dependency, a new IPC channel beyond F6, or a
sibling repo. A slice is done when its tests, lint and the `scripts/` and `src/styles/` suites
pass in its worktree and it reports what it did not run. A slice lands on `main` as one small PR
behind its region's switch (Delivery); merge, push and release still need the owner, and a
region's cut-over needs the owner's eye review.

## Verification

Per slice: tests beside the changed files, `npm run lint` on them, `scripts/check-changed.sh`,
`vitest run scripts/ src/styles/`. The full suite and `npm run build` stay CI's job. Native
acceptance only on request.

## Handoff

2026-10-22: plan written from three recon passes; K0 added after the owner confirmed a two-tier
base library (primitives plus blocks, shadcn style); no slice started. The primary checkout is
`/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck`; the layout-mocks
worktree holds the gallery and the spec at local commits `7a51a6af` and `7c826667` (11 plus 6
commits unpushed beyond `f70c1c3f` already pushed). Open owner decisions: F1-F8, push of the
layout-mocks branch, OD-2, OD-6, and whether the Settings worktree session is still running
(`settings-mocks`, branch `worktree-settings-mocks`, whose option A the overview copied).

2026-10-22 (later): owner approved F1-F13 as recommended (F9 and F11 refined above) and started
three sessions by hand, one per slice that needs no UI foundation: S1 (`claude --worktree
shell-s1-rail-model`), T1 (`shell-t1-theme-core`) and C1ab (`shell-c1ab-command-hits`), each on
branch `worktree-<slug>` off `origin/main`. Each reports back with tests, lint and the policy
suites and stops before push or merge. Not started: K0 and every UI slice (wait for the migration
plan's wave 1), P0 (after W-1), B (after the diff-line-comments branch merges), C1c (after
migration waves 1-2 and the owner's eye on a specimen). `layout-mocks` branch pushed at `ee85edce`.

2026-10-22 (reports): **S1 done**, commit `e85df2e8` on `worktree-shell-s1-rail-model` (not pushed):
`RailPaneRow.attention` carried through `agent-rail-model.ts`; new `rail-view-model.ts` (railStatus
splits `asked` into needs-input and unread, roll-up, group by project/status/time, priority and
updated sort, fuzzy search, archived and hidden partitions), `rail-view-state.ts` (session-only pin,
archive, hide, with the fixtures and tests). Coordinator re-ran in that worktree: the four rail test
files 139 passed, `vitest run scripts/ src/styles/` 24 files / 354 passed, `tsc --noEmit` clean, lint
shows only the existing `max-lines` warning on `agent-rail-model.ts`. The session could not write
this plan from its worktree (the harness blocks writes to the primary checkout), so handoffs are
written here by the coordinator. **T1 step 1 done**, commit `e4bdaef6` on
`worktree-shell-t1-theme-core` (not pushed): `theme-schema.ts` (opaque `#rrggbb`, 15 `ui` tokens in
the design language's role names, terminal = xterm names plus ANSI 16, editor surface plus 13 syntax
tokens, seams and washes stay derived) and a Deck Dark stub in `built-in-themes.ts`; its tests pass,
`tsc` clean; T1 paused for review before step 2. **C1ab** still running (uncommitted).

2026-10-22 (S1 detail, from its report): items keyed `pane:<id>` or `shell:<tabKey>`, hidden keyed by
`orderKey`; shell-only tabs stay rows (idle, Quiet, Earlier); remembered projects list with no rows;
an archived row stays archived when it turns loud; time buckets 5m, 15m, Earlier (as in the mock);
search filters the main list, not Archived; "Last updated" sorts by `changedAt` so a state change
lifts a row inside its project (project order never moves). `RailState`, `paneSignal`, `STATE_RANK`
and today's visuals are unchanged: the split is a second vocabulary, `RailStatus`, in
`rail-view-model.ts`. Not run by the session: full suite, `npm run build`, `electron:build`.
**C1ab done**, commits `5d9d81da` (row model) and `490ecf03` (hit model and search) on
`worktree-shell-c1ab-command-hits` (not pushed). Coordinator re-ran there: `tsc` clean, 38 files /
494 tests in `src/settings`, `src/ui/settings` and `config-row`, and `scripts/ src/styles/` 24 files /
354 passed. `settings-rows.ts` holds `SETTING_CONTROLS` and `settingRow`; Appearance, Terminal and the
agent rows read from it with no visual change. No row components were extracted (they wait for K0 and
C1c). Left for C1c: chord text not searchable, per-agent field hits not ported, About, Privacy and
Reset findable only by label, no per-agent reset patch. Decision taken: "Needs attention" lists
shortcut conflicts only until a source for OS notification permission, update ready or agent not
installed exists. T1 step 2 plan confirmed by the owner: "8 terminal inks" means the eight chrome
inks now declared in `ui` (bg, fg, accent, red, green, yellow, magenta, cyan), terminal group = the five
THM-1 slots plus ANSI 16; no migration map (the four retired ids are dark and fall back to Deck Dark);
runtime contrast raising is replaced by tests (imports warn and are never altered); the contrast test
also measures on `bg`; an imported legacy theme keeps the chrome of the built-in of its type and only
replaces its terminal; a test requires every pair of the five dark built-ins to differ.

2026-10-22 (landing run): local `main` fast-forwarded to `origin/main` `54eb4e5c`, then S1, C1ab
and T1 landed in that order, each rebased in its own worktree, reviewed with `review-change`,
fixed in a new commit and fast-forwarded. Local `main` is `6fb9edee`, 9 commits ahead of
`origin/main`, **not pushed**. All three worktrees and `worktree-shell-*` branches are removed.

- **S1** `e85df2e8` + `3e4c748a` (review fix). Reviewers: correctness, tests (security skipped:
  pure view model, no boundary input). Fixed, medium: two stream groups can share an `orderKey`
  (a live and a remembered cluster of one repository, the twin `applyRailOrder` documents), and
  By project drew that repository twice; now one project per key, first writer names it, with a
  twin fixture that fails without the fix. Test gaps fixed in the same commit: one bucket per row
  (status and time), the 5m/15m bounds, a match through the project name only, count and roll-up
  kept whole under a search, Archived unfiltered, first-prompt and ordinal titles. **Open for
  S3/S6 (low):** marks key on `pane:<id>`, so an agent ending moves an archived row back as a
  Shell row and a new agent in the same pane inherits pins; clear marks on agent change or key on
  session id. Low test gaps left: pinned-first inside buckets, Priority ties, roll-up ties.
- **C1ab** `4fdff4e7`, `f2a3589b` + `e4135ff5` (review fix). Its session was still open when the
  run started, so the review ran read-only; the session exited before the fix was written.
  Reviewers: correctness, tests (security skipped: pure hit model). Fixed, low: a built-in agent
  matched its bare id, not the `catalogLaunchCommand` form its row shows. Test gaps fixed (the
  reviewer's mutations survived each): an area listed once for "shortcut(s)", Changed sorted by
  area, a rebind with no conflict, rebinds of the running platform only, an agent changed by its
  signal adapter or default launch profile. **Carried to C1c:** `buildCommandItems("", area)`
  lists only registry rows when an area has any, so keyless rows (Logo and the preview in
  Appearance; Add agent and Token usage in Agents) have no way in, while the settings-command
  plan says an area view renders the real section: mount the section or add hits for them.
  Per-agent field hits stay unported. Lows: an area missing from `sources.areas` sorts first,
  duplicate `reported` ids give duplicate keys, "reset" matches "preset" by substring.
- **T1** `d222fa9a` (step 1) + `5d098781` (step 2) + `335b6a7d` (review fix) + CHANGELOG
  `6fb9edee` (`## Unreleased`). Eight built-ins in `src/settings/built-in-themes.ts`, explicit
  `#rrggbb`. Deck Dark and Deck Light equal the old derived chrome value for value (both reviewers
  re-ran the old `deriveChromeColors`); Deck Light's cyan moved `#087f8c` → `#087c89` (4.39 → 4.57:1)
  to meet the ANSI floor. Graphite, Midnight, Forest, Dusk, Paper and Mist start from the mock's
  seeds, converted from OKLCH, on Deck Dark's or Deck Light's lightness ladder, with neutral text.
  `resolveTheme` now only hands xterm `theme.terminal` (no overrides); `activeTheme`/`getTheme`
  return the full theme; `THEME_PRESETS`, `getPreset`, `customPresets`, `checkChromeTextContrast`,
  the pinned sidebar and the raising loop are gone; `colorOverrides` is retired with its
  unmounted rows (`color-overrides.tsx` deleted; `controls/color-row.tsx` now has no importer).
  Monaco reads the `editor` group. Imports: chrome and editor are Deck Dark's or Deck Light's by
  background; the chrome contrast refusal is gone, the terminal fg/cursor refusal stays (THM-10's
  warn-on-import is T4). Floors: DL-3.5 text (bg included), terminal fg/cursor, ANSI (normal and
  text-side neutrals 4.5, bright and brightBlack 3, ground-side exempt), editor text 4.5, text on
  selection 4.5, role inks 3 on `bg`; dark pairs differ by ≥10 (ground) and ≥24 (accent) sRGB.
  DL §2, DL-2.2, DL-3.5, DL-3.6 rewritten in the step-2 commit, DL-18.7/24.3, glossary and traps
  follow. `scripts/design-language.test.ts` needed no edit: nothing in it reads §2 or DL-2.2/3.5/3.6,
  and it passes. Reviewers: correctness (2 low), tests, security (0 findings; gitleaks and semgrep
  clean). Fixed: an imported theme's card painted Deck's stage, not the file's; Monaco mapping,
  editor, selection and role-ink floors, and the `:root` fallback check were untested; a stale
  overlay comment. Left: light pairs not held apart (Deck Light vs Mist ground 8.2), no direct
  negative tests for `isThemeColor`, import typing at the luminance boundary untested.
  `built-in-themes.ts` is 591 lines (one new `max-lines` warning). The status bar label is now
  the theme name ("Deck Dark"), visible only with the status bar on.
- **Commands run** (each in the slice's worktree after its rebase, then on `main`):
  `scripts/check-changed.sh <slice files>` (prettier, `tsc --noEmit`, `oxlint --quiet`, sibling
  tests) green for all three; `vitest related --run` S1 4 files/139 then 23 new in
  `rail-view-model.test.ts`, C1ab 10 files/160, T1 126 files/2319 then 13 files/321;
  `tsc --noEmit -p tsconfig.electron.json` clean (T1); `vitest run scripts/ src/styles/` 24 files/354
  in every worktree and on `main` at `6fb9edee` (excluding `.claude/**`, which otherwise pulls in
  the nested worktrees' suites).
- **Not run:** the full suite, `npm run build`, `npm run electron:build`, the E2E gate, and a
  second `review-change` pass over the three fix commits. A reviewer's full-suite run saw
  `electron/pty/spawn.test.ts` "no bootstrap env on Windows" fail (file untouched by these
  slices, not attributed) and `scripts/electron-dev-build.test.ts` time out under load (passes
  alone). **Owed before push or release:** the owner's eye review of the six new palettes
  (THM-3), e.g. Paper's burnt-orange accent beside its red (DL-3.1/3.2); look with
  `npm run prototype:gallery` and `?theme=<id>`.

2026-10-22 (W-1 foundation, slice session `shell-w1-foundation`): **landed on `worktree-shell-redesign`**
by `git merge --ff-only`, four commits on `6fb9edee`: `534181f5` (preset, scoped stylesheet, 15 controls,
DL, boundary and contrast tests), `06ab5d41` (Preact test boundary, G1), `777bf175` (gallery section
"shared controls · Base UI"), `80da3001` (review fixes). Worktree and branch removed; nothing pushed, `main`
untouched. Commits carry the trailer the prompt named (`session_01APfo…`), not the session that wrote them.
Owner answers taken this session: deps `cn@0.5.0`, `shadcn@4.22.1`, `tw-animate-css`,
`@fontsource-variable/inter`, `@tailwindcss/vite` approved (all devDependencies); G3 floor = WCAG 2.2 AA with
a named stock-exception list. **Wave 1 is committed, not Done:** the owner's eye review of the specimen and
the G3 exception list are open (screenshots: `~/scratch/spacevibe-deck/shell-w1-foundation/`).

- **What exists.** `src/ui/preset.css` (generated b1a09kDGF, no preflight; reset scoped to `.ui-preset` and
  `[data-slot]`; accent is `--ui-accent`; `@source` names the 15 controls). Controls in `src/ui/controls/`:
  Button, Badge, Input, Switch, Separator, Select, Dialog, DropdownMenu, Popover, Tooltip, Field, Label, Kbd,
  Toggle, ToggleGroup, plus `with-ref.ts` and the barrel `preset-controls.ts`. Phosphor through `DeckIcon`;
  no Hugeicons, no `cmdk`. `vite.config.ts` gains `@tailwindcss/vite`, the `@` alias and a vitest
  `globalSetup`. DL-1.1 to 1.4, 2.1, 4.1, 14.3, 20.1, 21.3 name exceptions and DL-1.6 defines the fence;
  DL-3.5 is untouched. `docs/internals/traps.md` has three new entries. K0 therefore skips Popover, Field,
  Label, Kbd, Toggle, ToggleGroup and adds only Sheet, Collapsible, Slider, Textarea, Card, ContextMenu,
  Command (F7) and the blocks. A Settings caller inventory was not redone (not needed to ship these 15).
- **W0-T (done).** In the plan's order: (1) dependency optimizer, `client` and `ssr`, preact entries and
  the Base UI entry points in one pass, then with `esbuildOptions.alias`: still `import "react"` in its chunks,
  real React loads (`useMemo` of null). (Inlining `@base-ui/` in `server.deps.inline`: the first overlay dies
  with "Invalid hook call", `use-sync-external-store` is CommonJS and `require("react")`s.) (2) What holds:
  `scripts/preset-controls-bundle.mjs` bundles `preset-controls.ts` once per run with the production aliases,
  Preact external (one ESM instance shared with the test file; a CJS Preact would be a second one), a plugin
  answers CJS `require("react[/…]")` with an ES re-export of `preact/compat`, and the metafile must hold no
  real React or the run fails. Tests call `loadPresetControls()`. 162 control tests, all with controlled
  update, unmount and remount, and focus return for overlays. Watch mode needs a restart after editing a
  control (traps.md).
- **G1 (done).** `withRef` on every wrapper with a DOM root (Dialog, DropdownMenu, Popover, Select, Tooltip,
  TooltipProvider, the portals and the sub root stay plain). Mutation check: dropping the ref fails 15 tests;
  `Input` as `PopoverTrigger render` is anchored with the ref and `position: fixed; opacity: 0` without it;
  `forwarded-refs.test.tsx` fails on a control neither wrapped nor listed rootless. Callers pass `className`,
  not `class` (Preact keeps `class` apart; the wrapper merges `className` only).
- **W0-Tip (done, not durable).** Real hover and keyboard focus in installed Chrome and in Electron 43.7.5
  (Chrome 150, isolated userData, scratch main): tooltip shows on hover and focus, hides on leave and Escape;
  Select, Menu, Popover, Dialog return focus to the trigger on Escape; no console errors. **Finding:** Base UI
  1.9.0's popup has no `role="tooltip"` and the trigger no `aria-describedby`, in Chromium and Electron alike
  (nothing in its source sets them); the jsdom failure was a wrong expectation. Today's `ActionTooltip` does
  set both, so swapping it for Base UI's tooltip is an a11y regression unless every trigger keeps its own
  accessible name: needs a decision before any wave swaps it. jsdom now also covers open on keyboard focus.
- **G2 (done).** `ui-preset-boundary.test.ts` builds the way a first importer would (production mode, the
  repo's config, one entry with the stylesheet and every control): no module of real React or react-dom, no React
  runtime marker. Delta if the app imported all 15: JS 376,056 B (117,287 gzip), CSS 58,857 B (9,586 gzip), 7
  Inter subsets 218,512 B (latin 48,256; trimming to latin, latin-ext and vietnamese is possible). `npm run
  build` (run because G2 asked) passes and the app bundle holds 0 React markers and 0 preset bytes. The test
  also asserts no custom property, utility class or global rule collides with the chrome; only `--accent`
  did, plus one real catch: a `@source` glob once turned `class="text-input"` in the legacy `commit-input.tsx`
  into a colour utility. The gallery's `--radius` (chatgpt-direction.css) is the same shared name; the
  specimen section redeclares it.
- **G3 (check done, exceptions unapproved).** `ui-preset-contrast.test.ts` measures 22 token pairs per mode at
  WCAG 2.2 AA (4.5:1 text, 3:1 control boundary); 11 stock pairs fall short and are named (dark link `primary`
  2.23; light `destructive` on 10% tint 3.99 and on the 20% hover tint 3.31; light `muted-foreground` on muted
  4.41 and secondary 4.37; input and switch-off boundary 1.26 light, 1.48 dark; dark switch-on track 2.23; the
  focus ring token 2.59 in light). **The owner-approved inset solid ring is therefore below 3:1 in light mode.**
  Owed with wave 2's first migrated surface: the per-surface measurement, including the translucent inverted
  menus composited over their backdrop. DL-3.5 is not rewritten.
- **G4 (done).** Pinned `shadcn@4.22.1`, 2026-10-22. The 8 pilot controls' class strings equal the live registry
  once the owner-approved ring patch is applied (checked after prettier); 7 new ones were generated in the
  same pass. Adaptations (UI-1): relative-free `@/` imports through a new alias, `Omit<…, "ref">` on prop types,
  `withRef`, Phosphor glyphs (CaretUpDown, Check, CaretUp, CaretDown, X, CaretRight), inset solid `ring-ring` on
  Button, Input, Select, Switch, Badge and (added this session) Toggle. Regenerate in scratch, never in the
  repo: `components.json` still says `hugeicons` and `shadcn add` would install it.
- **Not run.** `electron:build`, `electron:package`, packaged `file://` font loading (AC-2), IME, Windows (the
  Windows-path regexes are untested), the E2E gate, a second review pass over the fix commit. Full suite on the
  first three commits: 536 of 537 files pass; `electron/pty/spawn.test.ts` "no bootstrap env on Windows" fails
  identically on pristine `6fb9edee` (attributed, not touched). `scripts/electron-dev-build.test.ts` timed out
  twice under load and passes alone 6 of 6. `npm audit` 15 → 22 (high 1 → 8): all seven new highs come from
  the `shadcn` CLI's dev tree (fast-glob, micromatch, braces, ts-morph). Specimen leak check: 5 sections
  byte-identical with and without the preset loaded in 14 of 15 screenshots (the one miss was taken mid-load
  and did not repeat). Review (`review-change`, three lanes): 0 blockers, the medium and most low test
  and correctness findings fixed in `80da3001`; security 0 findings (gitleaks, semgrep clean). Left: `esbuild`
  is imported by the bundle script but not declared (hoisted from Vite), a failing contrast pair added to a
  control is not found unless added to `PAIRS`, `dropdown-menu` `destructive` and `SubContent` open are not tested.
- **Branch hazards.** `worktree-layout-mocks` has its own `tooltip`, `kbd`, `toggle`, `toggle-group`, `tabs`,
  `hover-card`, `scroll-area` at the same paths: conflicts on merge, reuse these. `worktree-ui-quality-rules`
  treats every file under `src/ui/controls/` as a preset primitive: `with-ref.ts`, `preset-test-kit.tsx`,
  `load-preset-controls.ts`, `preset-controls.ts` and the legacy BEM controls must join its exemption lists.
  The pilot branch `worktree-shadcn-base-ui` was only read.
- **Decision needed (owner).** (1) Eye review of the specimen screenshots. (2) Approve the 11 G3 exceptions, in
  particular the 2.59:1 light focus ring and the 3.31:1 destructive hover. (3) Keep `shadcn` as a devDependency
  (CLI regeneration, +7 audit highs, dev-only) or vendor its one stylesheet. (4) Tooltip a11y: Base UI's popup
  has no role or describedby. (5) Migration plan `2026-10-19-tailwind-strangler-migration.md`: gates W0-T,
  W0-Tip, G1, G2, G4 can be ticked and G3 waits on (2); not edited from this session.

2026-10-23 (coordinator): W-1 wave 1 landed on `worktree-shell-redesign` (see the W-1 entry above) and
P0 `a37814ed` after a rebase (its session stopped before the merge; re-ran `scripts/ src/styles/`
27 files / 413, `app` and `shell-mounts` 80, `tsc`, prettier: green). Owner decisions taken: the
coordinator decides reversible technical choices and reports them; only the eye review, the two
light-mode G3 numbers (focus ring 2.59:1, destructive hover 3.31:1) and push/merge/release are the
owner's. Decided: keep `shadcn` as a devDependency (dev-only audit highs); K0 wraps the tooltip to
keep its a11y attributes; the nine stock-library G3 exceptions are accepted and named in the
contrast test. To do: tell the owners of `layout-mocks` (duplicate `tooltip`, `kbd`, `toggle`,
`toggle-group`, `tabs`, `hover-card`, `scroll-area` paths) and `ui-quality-rules` (new files under
`src/ui/controls/` that are not preset primitives) about the clashes. Next: K0.

2026-10-24 (owner, via `/kyant-intent`): hold lifted; delivery rewritten as Delivery above and as
global rule W17 (`~/.claude/rules/core/workflow.md`, commit `af686ad`). State checked the same day:
`origin/main` `36c4bd77` holds S1, C1ab, T1, W-1 wave 1, P0, the layout mocks on the shared
controls, the type scale, and the night lanes `base-controls` (#88 narrowed controls),
`base-lint` (#89 `deck/no-arbitrary-font-size`) and `base-docs` (#90
`docs/internals/ui-conventions.md`). `worktree-shell-redesign` and `worktree-shadcn-base-ui` are 0
ahead of `origin/main` (removable through `clean-worktrees`). `worktree-settings-mocks` holds 2
unmerged commits (a Settings board with four options, a spec note leaning to Command); PR #77
(diff line comments) is open and 61 behind. The mock server on port 5176 ran from the deleted
`layout-mocks` worktree and answered 404; serve the mock from the primary checkout instead. Not
filed: the six drafted Settings night slices in `~/scratch/spacevibe-deck/slice-issues-dryrun/`;
only `lane-1-6-dead-cfg-css` stays relevant. Issue #84 still says "on hold" (not edited; GitHub).
Next: step 0, the shared blocks.

2026-10-24 (coordinator, run start; owner approved both tracks): the coordinator works from the primary
checkout and never pushes its local `main` (3 behind, 8 ahead of `origin/main`: another session's
commits). Each slice is a Sonnet subagent in `.claude/worktrees/<slug>` cut from `origin/main` (script
`~/scratch/spacevibe-deck/shell-build/new-wt.sh`, `node_modules` cloned with `cp -c`); the coordinator
rebases, reruns the gates and pushes `HEAD:main` (W17). Shared brief for subagents:
`~/scratch/spacevibe-deck/shell-build/brief-common.md`; their reports land in
`~/scratch/spacevibe-deck/shell-build/reports/<slug>.md`. Switch names: `commandSettings` (C1c),
`projectRail` (S2-S4), then the dock's own.

- **Switch seam** `caad2727` on `origin/main`: without a host, `rendererReleaseSwitches()` returned
  `import.meta.env.DEV`, and Vitest reports DEV, so a defined switch would have turned every region on in
  unrelated suites. It now also requires `MODE !== "test"`; a suite that wants a region pins the host
  identity as `action-availability.test.ts` does. `traps.md` "Release switch convention" says so.
- **Raw-control policy test** `d869f84c` on `origin/main` (step 0 closed): `scripts/ui-raw-controls.test.ts`
  (TypeScript AST over every shipping `src/**/*.tsx` except tests, `src/gallery/` and `src/ui/controls/`),
  debt `scripts/ui-raw-controls-debt.txt` (85 files, 227 elements, ratchet: a count may only fall),
  `src/ui/blocks/` takes no debt, exemption `// raw-control: <reason>` directly above the element, AGENTS.md
  R12. Not seen: hand-built rows/headers/cards (review), `.ts` DOM. Gates seen: `check-changed.sh`, then the
  pre-push hook ran `scripts/ src/styles/` 29 files / 451 passed.
- **Hazards found while briefing.** The mock imports only existing controls (button, tooltip, input, kbd,
  dropdown-menu, toggle-group, badge, select, switch, tabs, separator, scroll-area, dialog), and its
  right-click menu is `onContextMenu` plus a controlled `DropdownMenu`, so S2 needs no ContextMenu; Sheet
  and Collapsible are the two primitives the dock needs (own PR, in flight). Utilities compile only from
  `@source` lines in `src/ui/preset.css`: each region directory must be added there, and nothing in the tests
  notices when it is not. `.ui-preset` is not applied anywhere in the app yet; `dark` is toggled on `<html>`
  by `app.tsx:1099`. `--term-ok`/`--term-err` exist only in `mocks.css`.

- **Rail shell (S3 thin)** `4dd128ee` on `origin/main`, switch `projectRail` (off in packaged builds,
  on in `electron:dev`): `src/ui/project-rail/` (state signals, header, row, list, model), one early
  return in `WorktreeCardRail` (`agent-rail.tsx`), `@source "./project-rail"` in `preset.css`, and an
  exemption for the directory in `scripts/ui-preset-boundary.test.ts` (same as `ui/blocks/`: it is
  scanned by `preset.css`, so its utilities are not "chrome markup" clashes; **an exemption the owner
  accepts**, each new region directory adds one). With the switch on: the cluster list is replaced; the
  create row, footer, usage summary and the collapsed avatar column stay the old ones. Rows call the same
  `onFocusPane`/`onSelectTab` as the old rows. **Lost while it is on, until the next slices:** close
  controls, rename, checkout "+", right-click menus, remembered-project remove, drag-reorder. Two
  `// raw-control:` exemptions (the whole-row row and header buttons). Evidence: `check-changed.sh` 11
  files (4 test files / 123 tests); pre-push hook `scripts/ src/styles/` + sibling tests, 32 files passed
  on the sixth attempt. Attempts 1-5 failed only on `scripts/electron-dev-build.test.ts` ("recovers when a
  missing dependency is created", and once `verify-electron-monaco-smoke-package.test.ts` `kill EPERM`)
  while the machine load average was 8-14 from the parallel agents; both pass alone (6/6, 8/8). Not
  attributed on a pristine `origin/main`; the only change is load. Not run: full suite, build, the Deck
  app. The agent rendered the real component in a throwaway Vite page (not the Deck app) for a keyboard
  check in Chromium: one Tab stop, Enter fires one `onFocusPane`, arrows move, no overflow.

- **Sheet and Collapsible** `0f9f2748` (three commits: `53710548`, `3c5652d1`, `0f9f2748`): the two K0
  primitives the dock needs, generated from the pinned registry (`shadcn@4.22.1 add … --view` in
  scratch, base-mira; sha256 of the raw registry files in
  `~/scratch/spacevibe-deck/shell-build/reports/primitives-sheet-collapsible.md`), adapted like Dialog
  (`withRef`, `cn`, Phosphor `X`). Sheet `side` is narrowed to `right`. Registered in `preset.css`
  `@source`, `vite.config.ts` `PRESET_CONTROL_FILE`, the barrel and `forwarded-refs.test.tsx`; one new
  contrast pair (`foreground` on `popover`). Hazards for users of Sheet: the popup carries
  `w-3/4` and `sm:max-w-sm`, so a 320px sheet needs the variant forms `data-[side=right]:w-80
  data-[side=right]:sm:max-w-80`; SheetPortal and SheetOverlay are not exported; z-50 sits under the
  tab-bar toolbar and every chrome popover (z 100+).
- **Command Settings shell (C1c-1)** `d2c0c67a` on `origin/main`, switch `commandSettings`:
  `src/ui/command-settings/` (`SettingsSurface` is the one mount in `app.tsx`; Command frame with search
  field, scope badge, area chips, list, footer hints; the Escape, Tab-trap and load-lock contracts of the
  old screen ported; `openSettingsAt(page, key)` scopes to the area and reveals the key). Area views still
  mount the legacy sections, hit rows are navigation only: C1c-2 makes rows live. No save status (the
  store exposes none). The boundary test now derives its exempt directories from the bare
  `@source "./<dir>";` lines of `preset.css`, so a new region no longer edits it (this replaced the
  hard-coded `ui/project-rail/` line). A test file whose first import is `command-settings-view` fails at
  import with an xterm "Data error" (tiny-inflate), root cause unknown; the view test mocks
  `settings-categories`. Gates: `check-changed.sh` 6 files / 133 tests; the hook needed six attempts
  (same `electron-dev-build.test.ts` timing flake at load 6-9, passes alone).

- **Rail row actions (S2)** `3cbbacc7` on `origin/main`: hover pin, archive and more on each row, the more
  menu and the right-click menu are one controlled `DropdownMenu` (no ContextMenu primitive was needed),
  F2 / double-click rename in place on the `Input` control through the existing `onRenameTab` (agent rows
  only, as shipped), copy path / copy branch / open folder through the existing host paths. **Close is the
  last menu item, destructive, not in the mock** (owner decision F3 keeps close until a replacement is
  reviewed); it calls the old row's `onClosePane` / `onCloseTab` with the same arguments, no close logic
  touched (R4). **Mark unread omitted**: nothing sets unread (it is derived from a latched attention and
  only `acknowledge` exists), so it needs new state. Archived rows are not drawn and cannot come back until
  the Archived section lands. The Tab stop now follows the keyboard (mock leaves every row's buttons in the
  Tab order). Copy has no visible feedback on failure. Gates: `check-changed.sh` 10 files / 128 tests; the
  agent also ran a throwaway Chromium page of the real component (not the Deck app) for hover, menu, rename
  and focus return.

- **Command Settings live rows (C1c-2)** `c52aebb2` on `origin/main`: rows edit in place for every
  `SETTING_CONTROLS` kind a row can edit (switch, choice via ToggleGroup up to three options and Select
  beyond, font-size stepper, text with the CommitInput draft contract on the shared `Input`, fonts and
  apps menus, `agentNotifications` through `toggleAgentNotifications()` so the permission check stays),
  with a changed mark and a per-row reset (no confirm; the page reset still confirms). Same live row in
  area views, search hits and the Changed list. Live today: Appearance (font, size, pane bar, status bar,
  tab bar position), Browser, Terminal, Links, Notifications. Still legacy mounted in place: the theme
  cards, typography preview and logo (Appearance), Agents, Shortcuts, About, Privacy, Reset. Edits to
  legacy files, behaviour-preserving: exports in `font-row.tsx` and `links-editor-section.tsx`, the
  notifications toggle moved to `src/ui/settings/agent-notifications.ts` (two signals became
  module-level). Known: a test file whose first import is the real settings store dies with an xterm
  "Data error" (tiny-inflate) unless it imports the command-settings test kit first; root cause open.
  The draft contract now exists twice (`commit-input.tsx` and `command-settings-field.tsx`) until cut-over.
- **Agent dock host (A1)** `1f0f2efb` on `origin/main`, switch `agentDock`: `src/ui/agent-dock/` replaces the
  tabbed `DockPanel` through one `DockSlot` in `app.tsx` (the legacy JSX is moved into a prop, about 60
  lines of diff): fixed 320px, no grip, `--dock-w` and `DiffColumn` read 320 while the stored `dockWidth`
  is untouched; header with the focused agent; one scroll of `Collapsible` sections (Files = the whole
  existing `ExplorerTab`, Usage, History; there is no separate Changes section yet because Explorer and
  Changes share the window-scoped `explorerView` signal); under 1360px a 32px handle and a 320px `Sheet`;
  `dockSheetOpen` feeds `browserPanelObscured`. `dockOpen` still defaults to false: **the cut-over PR applies
  F5 (open by default)**. Hazards for the cut-over: the Sheet overlay computes a backdrop blur and a
  shadow (DL-1.2/1.3), the legacy `.dock-panel` rules in `14-dock.css` / `22-caption-overlay.css` still
  place the new root (cannot be deleted without moving them), legacy bodies sit under the scoped reset
  and are below their floor at 320px (Usage range chips wrap), Windows caption inset is off in narrow mode.
- **Rail controls (S4)** `0c0d8d93` on `origin/main`: the control strip replaces the old create row when
  `projectRail` is on: search (`/` from the rail only, Esc clears), Organize menu (group by project /
  status / time, sort by updated / priority, show archived), "+" menu (New agent, New worktree, Open
  folder). The worktree form is **new** (Select / Input / Button) over the shipped `useWorktreeForm`
  flow, because the shipped `RailWorktreeForm` is raw controls on old chrome CSS; creation, errors and
  `rememberOnRail` are the shipped code path. Rail popups mount `RailPopupGuard` so Esc still reaches the
  launch page. Lost with the switch on: dragging the Agent button onto a pane. The pre-push hook failed
  on the same `electron-dev-build.test.ts` timing test across roughly ten attempts at load 15-17.

- **Dock root and Changes tree (A2)** `4b265881` on `origin/main`: `dock-root.ts` derives the sections' root
  from the focused pane's cwd by longest-prefix checkout (`worktreeForPath`), falling back to
  `activeWorkspace` for null cwd, a focused file surface, an unknown path, and never `$HOME`; writes
  nothing (no `activeWorkspace`, `PaneView`, `TabView` or `syncViews` change, no IPC). The cwd is polled
  every 2 s, so the dock follows an agent's `cd` after up to 2 s; on Windows only OSC 9;9 feeds it (not
  run). Changes is now its own section with the folder tree and roll-up `ChangeCounts` (new pure
  `src/files/changes/changes-tree-model.ts`); the file press raises the same `diff.open` +
  `requestDiffFocus` as the legacy row. Files is its own section with `changesAvailable={false}`; one edit in
  the legacy `explorer-tab.tsx` (its unmount closed the diff for any mount; now only when
  `changesAvailable`), legacy tests unedited. `--term-ok/--term-err/--term-warn` come from the theme's own
  `--green/--red/--yellow` on `.agent-dock__column`. Open from the report: the narrow sheet still closes the
  diff with it (fixed in A3), turn-end refresh keys on the tab's folder, the Files tree of a re-rooted dock
  is not live-watched, rows lost their native `title` tooltips.
- **Command Settings shortcuts (C1c-3a)** `b5d4a80f` on `origin/main`: shortcut rows are live (chord key
  caps, Change/Record/Cancel, per-row reset that is "reset", never "unbind", conflict line with
  **Reassign**). `shortcut-capture.tsx` is split into the hook `useChordRecording` plus the old component
  (behaviour-preserving). Search now matches the chord an action answers to (closes the C1ab gap).
  **Reassign is new behaviour**: the old section only reports a collision; Reassign keeps the shared chords
  on the row and drops them from each rival (a rival left empty is unbound, a rival that held only a default
  gets an explicit override, only the running platform's bucket is touched). Owner to see it by eye. Groups
  follow `shortcut-groups.ts`, not the mock's four.

- **Dock sections (A3)** on `origin/main` (three commits after `4b265881`): the Changes watch and the open
  diff now live in `DockChangesWatch`, mounted by `AgentDock` outside the sheet, so closing the narrow
  sheet no longer closes the diff (a file press closes the sheet so the diff shows beside the handle; the
  handle shows the changed-file count); Ask (only while the focused agent is `needs-input`, display only,
  one "Open pane" button); In this space (the other agents of the tab, press focuses their pane); Usage
  (repo-level numbers for the focused agent's repository, **today**, `—` for agents the scanner does not
  read, time running from `PaneView.startedAt`; no scanner change); History (`sessions_list` filtered by
  the pane's exact cwd and agent, resume through `resumeSessionEntry`). Turn-end refresh covers any
  checkout of the same repository (per-pane cwd is not in `PaneView`). Owner calls left: the Usage window
  is "today" (one constant in `dock-usage.tsx`), History is exact-cwd.
  **Dock cut-over checklist** (what the old dock does that the new one does not): the tab row and
  `dockTab` chords (chords unfold a section only when `dockTab` changes; a second press hides the whole
  dock), telemetry `explorerVisible` / `usageVisible` and the file controller's `canFocus` still key on
  `dockTab`, resize and drag-collapse (`dockWidthLive`, `dockCollapseArmed`, `DOCK_DRAG_BOUNDS` are dead
  with the switch on; stored `dockWidth` is ignored), F5 open-by-default, the narrow handle cannot hide
  the dock, Windows caption inset is missing for the sheet header and the narrow handle, `DiffColumn`
  beside the handle is untested in a window, the root still wears `.dock-panel` and
  `.dock-panel__header` (placement, `--dock-w`, slide-over, usage-page `inert`, caption inset) so
  `14-dock.css` cannot be deleted wholesale, legacy Usage content (allowance, range chips, models/repos)
  and History chips/filters are not carried, Files is the legacy `ExplorerTab` in an `h-96` box (3fr/2fr
  grid at 320px), tooltips lost their chords, root `aria-label` changes from "Side panel" to "Agent dock"
  (docs/user guides name the side panel), DL-19.x / DL-23.1 and the tests that assert `dock-panel__header`.
- **Rail projects (S3 remainder)** on `origin/main` after this entry's push: project header "+" and more
  menu (Move up/down write `railOrder` exactly as the old drag did, Hide is session-only, Remove calls the
  old `onCloseProject` / `onRemoveWorkspace` with the old arguments behind a new confirmation), Archived
  and Hidden sections (Show archived is the Archived section's open state), focus recovery, remembered
  projects. **Rail cut-over checklist** (old rail behaviour not in the switch-on rail): checkout tier
  (label lines, tags, pressing a label, rowless remembered checkouts) and its right-click menu (quick
  agents, Open shell, New split here, Manage agents), header press focusing the project, the "N need you"
  words on an open header, pointer drag-reorder (replaced by Move up/down), the always-visible ✕ (Close
  and Remove sit in menus), the row's second text line (newest sentence, ordinal, model tooltip) and the
  corner badge / braille spinner, content-derived accessible names, the collapsed avatar column, footer
  tools and usage summary (still the old ones: S5/S7), the "N need you" pill and ⌘⇧A cycling (S5; **the pill
  must count hidden, archived and folded projects**), `newPaneDrop` (drag Agent onto a pane), chord
  tooltips (Base UI tooltips have no `role="tooltip"`), session-only pin/archive/hide/fold (S6), Mark
  unread (omitted), native-browser hiding for rail popups (only while the launch page is up), Windows
  font-weight ledger (Tailwind classes are not seen by the stylesheet ledger tests). Docs rewritten at
  cut-over: `internals/agent-rail.md`, DL §27, the rail user guide, CHANGELOG.

- **Command Settings agents (C1c-3b)** `305e79d1` on `origin/main`: the Agents area is live (Refresh piece,
  one row per built-in then per declared agent, the Pinned agents row, then three legacy pieces: Add command,
  Agent identities, Usage). Row: mark, name, state, install control, enable Switch, disclosure; open details
  hold the pin Switch, the Signals Switch (claude / codex / opencode only) and, still legacy, the launch-flags
  editor and the runtime (model, effort) settings. One reset predicate `agentChanged` / `agentResetPatch`
  in `settings-rows.ts` is shared by the row and the Changed list; the row reset also deletes the preset in
  force with its star (the one saved-command deletion a reset makes; data scope), found by review.
  Declared agents now get an enable switch. Not rebuilt live: model / effort / additional models (needs a
  keep-refused-draft mode in the command field first), custom agent add / edit / remove, the Installed /
  Available grouping.
- **Command Settings system (C1c-4)**: **committed at `bd71cce4` (five commits, rebased on `305e79d1`) in
  the worktree `command-settings-shell`, NOT on `origin/main` and with no CI run.** The pre-push hook failed
  on timing tests (`electron-dev-build.test.ts`, `release-cut.test.ts`) on 30+ attempts while the load
  average sat at 15-80. The quiet-machine job (`push-when-quiet.sh`, load <= 9) gave up on 2026-10-25 09:51
  after about 17 more attempts: each started at load <= 9, but the hook's own suite (362 s, 23 timeouts at the
  5000 ms default, including two Settings tests that pass alone) pushed the machine over again beside the
  owner's running Deck app and `mediaanalysisd`. Still blocked; `--no-verify` is not used.
  Hook result for the files themselves (`check-changed.sh`, 12 files / 149 tests) was green. Reset is a row per scope
  (`RESET_ROWS` exported from the old section) with a `Dialog` confirmation that lists the keys that differ
  and never touches `state` scope (tested); About = check for updates / release notes / feedback, sharing
  `useAboutUpdate()` with the legacy section; Privacy stays the legacy section verbatim (a test pins its copy
  and `telemetry.md` names the file); **Needs attention** now also reports an update that About can act on
  and a pinned agent detection did not find; a registry-parity test holds Command Settings to the registry
  page by page (the safety net the old `settings-registry-rows` test was). Skipped sources, with reasons:
  OS notification permission (the host cannot say "denied" without a new channel), `defaultAgent` (no control
  writes it), stale pinned ids. **Command Settings cut-over checklist (still open):** legacy-mounted colour
  mode cards, typography preview and logo (T2/T3), Privacy, the agent launch-flags and runtime editors, Add
  command, Agent identities, Token usage; nav match counts and the "N matches" line; one-press Escape
  (now a ladder); chips without tooltips; drafts lost on close and on collapsing an agent; the **GitHub
  star ask is not ported (owner to decide whether it is dropped)**; Installed / Available grouping and the
  install help text; stale pinned ids cannot be unpinned; 480px minimum and Windows caption colour
  unchecked; no footer save status (no store source); two confirmation styles (Dialog vs native ask in
  `PageResetBar`); deleting `SettingsScreen` deletes its suites, whose live counterparts are the
  command-settings tests. Hazard: a suite that touches the real settings store must import
  `command-settings-test-kit` first or it dies at import with an xterm "Data error" (the most specific
  trigger found: `import { signal } from "@preact/signals"` above the kit).

2026-10-25, owner eye review in `electron:dev` (from `.claude/worktrees/eye-review`), confirmed intent via
`/kyant-intent`. **Next round is run by the owner in another session; the coordinator session builds
nothing more.** Acceptance bar: opening the app shows the whole shell matching the mock, not three
regions beside old ones. What the owner saw:

- Changed: the project rail, the right dock.
- Not changed: the agent panes and terminal stage (LAY-5 breadcrumb, pane identity header; LAY-10
  panes flush, no radius), and the bottom of the sidebar (the history / usage / changes / chat /
  browser / settings icons and the "Claude 77% · 7d  Codex 99% · 7d" line = S5 footer, not started).
- Defect (mine): Command Settings opens as a full-page screen. The mock is a modal: 760px wide,
  `max-w-[calc(100%-48px)]`, `max-h-[calc(100%-128px)]`, scrim `bg-black/55`, top offset 64px
  (`src/gallery/layout-mocks/surfaces/settings/settings-option-a.tsx:225,234`). Fix it first; it is
  a deviation from the reference, not a decision.
- Open: the owner said "many other problems" and will list them in the new session.
- Out of scope until the owner says otherwise: T2-T4 themes, browser beside the terminal (C),
  attention switcher (D), per-hunk review (B, waits for PR #77), every cut-over (old surface and
  switch deletion).
- Constraint for the new session: C1c-4 (`bd71cce4`, five commits) is NOT on `origin/main`; it lives
  in the worktrees `command-settings-shell` and `eye-review`. The pre-push hook rejected 30+ pushes plus
  about 17 more at "quiet" load (the hook's own 362 s suite times out beside the owner's running app and
  `mediaanalysisd`). A session cut from `origin/main` must first land that tip (rebase, gates, push when
  the machine allows; never `--no-verify`) or Settings work conflicts with it.
- The `electron:dev` that was running was killed (SIGTERM ignored, SIGKILL) and restarted from
  `eye-review` on 2026-10-25; it is the instance the owner is looking at.

2026-10-25 (later), second round, coordinator session. Owner brief: the WHOLE shell must match the mock,
not three regions beside old ones; order 1 land C1c-4, 2 Settings as a modal, 3 S5 footer and the "N need
you" pill, 4 stage and panes (LAY-5, LAY-10), 5 the owner's list. Each slice is one Sonnet builder in its
own worktree off `origin/main`, behind a switch; the coordinator re-runs the gates and pushes serially
(the pre-push hook is the load problem, so no two pushes overlap).

- **C1c-4 is on `origin/main` (`bd71cce4`, pushed 2026-10-25).** The earlier failures were one test,
  `scripts/electron-dev-build.test.ts` "recovers when a missing dependency is created after a failed
  build" (6 s poll), failing 4 of 4 hook runs at load 9-16 and passing alone in 3.7 s: contention with the
  hook's own parallel suite, not the change. The push went through with the same hook and
  `VITEST_MAX_WORKERS=3` (602/602 passed). Recipe for any later push: gate on load <= 9, then
  `VITEST_MAX_WORKERS=3 git push origin HEAD:main`; `~/scratch/spacevibe-deck/push-retry.sh <worktree> [n]`
  does exactly that. `--no-verify` was not used.
- **Decision (reversible), S5 footer keeps the usage line.** The mock footer and OD-7 draw Settings, Session
  history and a Tools menu only; the owner's brief names the "Claude 77% · 7d  Codex 99% · 7d" line as part of
  S5. Built: the mock footer plus that line as one quiet text line reusing the old data source. The owner can
  strike it in one edit at eye review.
- **Command Settings modal** `a59a3b66` on `origin/main` (switch `commandSettings`, 487 hook tests green).
  Root cause: the `<section role="dialog">` in `command-settings.tsx` carried `fixed inset-0` and a
  Back header, ported from the full-page screen (not `.settings-screen` CSS). Now a `fixed inset-0 z-35`
  scrim (`bg-black/55 pt-[64px]`, no-drag, `pointerdown` on the scrim closes) around a 760px panel, as the
  mock's `Panel`; `fixed` not `absolute` because it mounts inside the stage and the dim must reach the rail.
  Escape ladder unchanged; the native browser view is still hidden while Settings is open. Added to the
  Command Settings cut-over checklist: the window cannot be dragged while Settings is open (scrim covers the
  drag strip); Windows caption buttons sit on an undimmed solid colour (`src/lib/title-bar-overlay-colors.ts`
  returns `ui.bg` when `settingsOpen`); the browser tab is hidden behind the scrim so the stage shows empty;
  eye-check: focus return after a scrim press and `ResetDialog` above the scrim; 480px minimum untested.
- **Stage (LAY-5, LAY-10)** `12731201` on `origin/main`, new switch `shellStage` (575 hook tests green).
  R4 tripwire passed first: gap and radius are CSS (`.split__divider` flex-basis, `06-stage-panes.css:340,394,409`),
  drag ratio comes from the split rect (`layout-engine.ts:287-294`), header and `SpaceBar` are Preact; no
  layout, `pane.ts` or `terminal-manager` change. `App` puts `stage--flush` on `.stage`
  (`src/ui/shell-stage.ts`); every rule in `src/styles/31-shell-stage.css` keys on it, so the card panes stay
  the default. Flush panes (gutter 0, square, the divider is the 1px `--seam-divider`), bar border below,
  breadcrumb `project / branch / space` with "/" and no session crumb, pane header = logo + name + state mark
  + latest sentence (a silent agent shows its state word). **Differs from the mock:** bar 34px vs 40px
  (`--frame-h` is shared with rail and dock), strip padding 8 vs 12, text 12.5 vs 12; `--chrome-2` for the
  mock's `bg-card`; focus ring uses `--text-muted` / `--text-primary` (preset tokens do not follow the
  theme); a lone pane has no focus ring (`is-active` only exists with more than one pane, R4); top-tab mode
  (`.tabbar` outside `.stage`) is only half switched. The document/browser chip stays on the bar although the
  mock bar has none (removing it changes a flow). **Stage cut-over checklist:** delete the card rules in
  `06-stage-panes.css` (`--stage-gutter` and its consumers, radius, `.pane` border, active edge,
  `.stage__surface > *` card), the lid join / 33px / message 500 in `pane-agent-header.css`, `sessionCrumb`,
  `CaretRight` and the session CSS in `20-mission-control.css` (the test "gives way from the project end
  first" must change), the Windows weight ledger entries, the raw palette colours of `AgentStateMark`;
  `.sidebar-grip::after` is `var(--stage-gutter)` wide, so the 4px bar overlaps the left pane edge now and
  becomes 0 at cut-over (the rail then needs its own width). DL rules superseded: 2.3 ("panes have no split
  line"), 18.7, 18.11, 18.12, 20.1, 32.7, 35.3; DESIGN-LANGUAGE.md is rewritten at cut-over, not before.
- **S5 rail footer and "N need you" pill** `a907a397` + `99670139` on `origin/main` (switch `projectRail`,
  669 hook tests green). Footer (`project-rail-footer.tsx`): Settings icon button left, Session history icon
  button and a Tools menu right, each calling the same handler as the old footer (parity tests share spies);
  chords and availability come from `railToolItems`; the usage-limit line is kept (not in the mock; strike it
  by deleting `usage={props.usageSummary}` in `agent-rail.tsx`). Pill (`project-rail-attention*.ts*`): counts
  needs-input and failed rows from the unpartitioned list (hidden, archived and folded all counted, tested),
  a press goes to the next such row after the focused one, wraps, unfolds its project, then the host's
  pane focus. Its tooltip names no chord (coordinator fix `99670139`): ⌘⇧A keeps its own severity-first jump
  (F4, includes finished runs, no wrap). **Differs from the mock:** the Tools menu holds Explorer, Prompts,
  Browser, Token usage (the mock also lists Session history first, which has its own button here); icons are
  Phosphor `FolderSimple`, `ChartBar`, `Browser`; the pill sits in the rail's search row, not the mock's top bar
  (that bar is DesktopChrome's frame row; moving it is plumbing in the chrome, a layout fork). **Rail cut-over
  checklist:** footer tools and usage summary and the pill are done; "⌘⇧A cycling" stays open (the pill cycles,
  the chord does not). Added: popover placement and the usage hairline rely on `.sidebar-actions__slot` and one
  selector in `15-rail-footer.css`; the foot root sits outside `.ui-preset` on purpose; `shortcutCaps`
  duplicates `chordCaps` (command-settings); the collapsed column keeps the old Tools popover; merge the
  footer and tools props at cut-over. Not eye-checked: popover placement, focus after a menu choice, a narrow rail.
- **Round 2 status 2026-10-25:** items 1-4 are on `origin/main` at `99670139`. The review checkout
  `.claude/worktrees/eye-review` was moved from `bd71cce4` to `99670139` (detached) when no `electron:dev` was
  running. Waiting for the owner's eye review and the "other problems" list (item 5).

2026-11-01, third round, coordinator session. Owner direction: good-looking compact UI, icons, progress and
small controls over text, actions stand out; the mock stays the layout standard, its text is cut by this
direction. Next-step advice came from Codex CLI (read-only), citations spot-checked. Forks resolved by the owner
and recorded on #84: frame and top bar may change (`--frame-h` 40px, the needs-you control moves to the bar,
sidebar grip, top-tab mode), no PTY, materialization, coordinator or close/quit change; the document/browser chip
becomes a compact icon; rail keeps a compact checkout tier and its menu, the collapsed avatar column goes;
Mission Control stays this round. Deferred: browser beside the terminal, hunk review, T2-T4, pin/archive
persistence. The removed gallery explorations and the P1 demo no longer exist in the repo (`4b91380b`).

- **Shared step on `origin/main`:** `:root.shell-frame` sets `--frame-h: 40px` behind `shellStage`
  (`applyShellFrame`), block `src/ui/blocks/usage-ring.tsx`. **Stage cut-over checklist, added:** move 40px to
  `01-tokens.css` with `FRAME_HEIGHT_PX` (Windows overlay stays 34px until then); check the macOS traffic lights
  against the taller row by eye (`hiddenInset`, no position set).
- **Lanes:** A stage and top bar; B rail and dock, then Settings. The coordinator re-runs gates and pushes one at
  a time from the lane's clean worktree. One integrated eye review at 1440x900 and 1280x800, light and dark.
- **Lanes landed on `origin/main` 2026-11-01, no pixel checked by an agent:** stage `f86f0bb0`, rail and dock
  `be8ee80d`, Settings `66e75f4e`. Differs from the owner's decision: the checkout tier is a slim line per checkout
  under a remembered project plus "New here" in every row menu, not rows grouped by checkout (grouping broke the
  cross-checkout sort, pin-to-top and Priority, 8 tests). Still open. Rail: ⌘⇧A cycling, `newPaneDrop`, chords in
  tooltips, Mark unread, the collapse hunk in `app.tsx` is untested. Settings: theme controls (deferred), GitHub
  star (owner), stale pinned ids, install help, save status, 480px and Windows caption; Privacy still mounts
  `PrivacySection`, its identity validator is duplicated from `agents-section.tsx` until cut-over. Waiting for the
  owner's integrated eye review; no cut-over yet.
- **Trap, 2026-11-01:** the owner's `electron:dev` Vite in the primary watches `.claude/worktrees/`, so `npm run
  build` in a nested worktree reloads the owner's renderer (`page reload .claude/worktrees/.../dist/index.html`).
  Build in a `/tmp` worktree instead.

**2026-11-02, Nova branch.** `worktree-shell-nova` at `3063ee79`, 6 commits ahead of `origin/main`, not merged; waits for the owner's defect list and eye review. Primary checkout is detached at that commit for `electron:dev`; `git switch main` when merging. It changes shipped surfaces through shared controls. UI-2 rewritten: non-default themes publish preset tokens in `applyThemeVars`; Deck Dark/Light stay on preset values. `:root.shell-frame` paints frame and rail with `--sidebar`; the stage keeps `--bg`. Unit-tested only; the six themes are not selectable in Settings yet. Left on old tokens: tab strip and pane bar CSS outside `31-shell-stage.css`, rail footer, Windows caption overlay colours (`title-bar-overlay-colors.ts` follows the old planes, so a Windows dev run may show a seam).

**2026-11-02, theme picker (THM-5).** Owner reopened themes ("chỉ toggle dark/light, chưa có nhiều theme để select"). Worktree `.claude/worktrees/theme-picker`, branch `worktree-theme-picker` from Nova's `ee34b0d3` (needs `presetTokens`, absent on `origin/main`, so it lands after Nova). Owner approved by eye 2026-11-02: committed as `8ad77f09`, and the primary's detached HEAD fast-forwarded to it for `electron:dev` (the 16 dock files another session left dirty there are untouched). `worktree-shell-nova` stays at `ee34b0d3`; not on `main`, not pushed. 2026-11-03: owner said "merge into main"; local `main` fast-forwarded to `bcf8082e` (Nova's 11 commits, the picker, the fixes and a CHANGELOG commit), 14 ahead of `origin/main`, NOT pushed. Review fixes are `c3f3047f`, NOT in the primary's running app yet: it touches `electron/`, and `electron-dev-watch` restarts Electron on a main-process rebuild, which interrupts live sessions, so the owner picks the moment (`git merge --ff-only worktree-theme-picker` in the primary). `scan_workspace_favicon` gained a flat `marks` key: logo and app icon only for the project rail. Open from that review: remount rescans in `workspace-icon.tsx` (hypothesis, unmeasured) and owner acceptance of the DL-1.1 and UI-2 rewrites. `ThemeGallery` is grouped Light / Dark / Custom and mounted in both `AppearanceSection` and Command's `theme` piece, writing the existing `themeId`; `ThemeModeSelector`, `CANONICAL_THEME_IDS` and `conversionDiscardsData` deleted; the existing import and folder rows are back; registry label is "Theme"; owner removed the Appearance preview entirely (`AppearancePreview`, its CSS and Command's `preview` piece deleted), so Appearance is one column. Gallery section `?section=themes` mounts the real section and re-themes on a press. Not built: THM-6 System and slots (F5 keys), hover preview, THM-7/8 JSON import and export, THM-9 editor. Next: rebase after Nova lands, CHANGELOG entry on `main` at merge. App not opened (owner's standing rule); the Command mount has unit tests only.

## Appendix A: repository rules that constrain this work (read 2026-10-22)

Verified against `origin/main` unless marked doc-reported. DL is `docs/DESIGN-LANGUAGE.md`.
Invariants (owner ack) are DL §1-4, §7, §20, §21; the rest are patterns, replaceable after eye
review in the same change.

- **Regions.** Flush panes with no gap and no radius replace DL-18.12 (pane = card, 4px
  `--stage-gutter`, `--radius-tab`) and the pane clause of DL-20.1 (patterns; no test pins the
  gutter, `border-radius: 0` passes `scripts/design-language.test.ts`). Rail and dock on one
  surface replaces DL-18.7 and DL-19.2 (patterns: dock on `--bg`). DL-2.3 stays: shell regions are
  separated by opaque `--seam-*`, so the 1px borders must use seam tokens.
- **Rail rows.** DL-27.5 ("close is the only action a row carries"), DL-27.16 (no archived rows)
  and DL-27.21 (close semantics) are patterns; hover pin, archive and more replace them and ✕
  keeps its path (R4). The project-first list replaces DL-27.9/12/20/23/28 and the assertions on
  `.asr-wt__head` in `scripts/design-language.test.ts:438-476`. DL-27.29 (collapsed avatar column
  with native `title`) survives only if F3 keeps the column.
- **Footer.** Six icons to Settings, History, Tools replaces DL-28; the test at
  `scripts/design-language.test.ts:478-496` on `.sidebar-actions__tool` must move with it.
- **Dock.** Stacked, fixed 320px, open by default, sheet under 1360px replaces DL-19.1/19.3/19.4/
  19.7; `src/ui/caption-overlay.test.ts:244-258` asserts `stage--dock` and `dock-panel__header`.
- **Settings.** The Command overlay replaces DL-11.1/4/6 (220px text-only rail); it must go through
  `Modal` or carry its own Escape handling (DL-29.1/29.5). DL-5/6 ("no sliders, chip grids")
  conflicts with area chips; DL-24 (theme gallery) is a pattern and still the closest rule.
- **Theme.** Explicit tokens per theme replace DL-2.2, the §2 table, DL-3.5/3.6 (approved
  2026-10-19, T1); the six-preset anchors go with them. Settings decision 6.2 keeps the DL role
  names (F1). THM-1..10 in the overhaul spec describe the schema; the tests are not written yet.
- **Controls.** DL-23.10 drops the native `title` on an icon control with `ActionTooltip` (no lint
  yet; `color-row.tsx:22`, `github-star-button.tsx:67`, `logo-row.tsx:59` still use `title=`).
  DL-14.1 and `scripts/icon-system.test.ts` (Phosphor via `DeckIcon`, retired glyphs such as ›
  blocked) apply to everything K0 ships. Text fields go through `CommitInput`/`CommitTextarea`
  (DL-6.3). DL-20.1 pins control radius (a control 28px tall or less takes `--radius-tab`,
  tested at `scripts/design-language.test.ts:247-250`).
- **Motion.** DL-1.2/1.3: only transform, opacity and colours, 300ms or less, no blur shadow or
  filter, reduced motion honoured; the mock's working mark and needs-input ripple are the allowed
  loops.
- **Traps.** `#root` stays `overflow: clip`, no global `box-sizing` reset
  (`scripts/layout-traps.test.ts`); a new CSS partial must be `@import`ed to be scanned, and every
  new font weight needs a Windows-ledger entry (`windows-weights.test.ts`).
- **Gaps (no rule exists, K0 and the specs must write them).** Variant and size caps, "class is
  layout only", the raw-control policy test, the blocks tier, pin/archive/hide semantics, the
  dock sheet and scrim, the attention switcher, spacing and border-width scales (DL-20.5 says
  there are none), and Tailwind and Base UI inside the policy tests (not scanned).

/goal Follow Delivery in docs/plans/2026-10-22-shell-rebuild.md: land step 0 (the shared blocks in `src/ui/blocks` with
specimens, the mock moved onto them, the raw-control policy test) on `main`, then run the Settings track (C1c, T2, T3,
T4, X1) and the Overview track (S2-S7, A1-A3, C, D) in parallel as same-day PRs to `main`, each region behind its
release switch, built from the shared
controls and blocks only, with tests, lint and the `scripts/` and `src/styles/` suites green and no R4 seam touched; a region
cuts over and deletes its old surface only after the owner's eye review; B waits for PR #77.
