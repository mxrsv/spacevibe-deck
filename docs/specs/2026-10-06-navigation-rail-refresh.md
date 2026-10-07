# Navigation rail refresh (treatment D)

Date: 2026-10-06
Status: Draft — direction chosen for evaluation; visual acceptance and DL changes pending.
Owner checkout: `/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck`
Baseline: `main`, `72b525e5de6b2eaab2df27184d1fd60864c1ee94`, plus shared uncommitted changes.
Host: renderer-only (Electron and the frozen Tauri fallback); no new host command.
Parent: [Deck product improvements](2026-10-06-deck-product-improvements.md), ranks 1–2
(navigation and needs attention). That record keeps the cross-surface priority order; this
one owns the requirements of the navigation slice it selected.

## Purpose

Make one primary navigation path answer "where am I, and which agent needs me" without
reading every row. The slice restructures the rail, the space strip's identity line and the
placement of global tools. It reuses existing rail state, attention state, tab names and
actions; it adds no agent registry, task store or notification system.

## Decisions so far (owner, 2026-10-06)

Taken from the HTML review of four treatments (Now, A attention-first, B project-first,
C slim shell) and a fifth, D, built from the review's recommendation:

1. **B is the base.** The rail is a flat tree, project › checkout › session row. Card-in-card
   nesting goes.
2. **C's full breadcrumb moves to the strip:** project › branch › space › session.
3. **Needs attention stays a popover** opened from a count chip on the strip, not a block at
   the top of the rail (treatment A was turned down: it duplicates rows and reorders the rail
   as states change).
4. **C becomes the rail's collapsed mode**, not a separate shell.
5. Keep three behaviours from the review: observed vs inferred vs stale stay distinguishable;
   Sessions separates Focus / Resume exact / Latest fallback; creating a worktree never starts
   an agent.

6. **Row leading edge: badge + quiet logos** (owner, 2026-10-06, chosen from six drawn
   candidates). The status mark sits on the corner of the agent logo, and logos of rows that
   do not need the user lose their brand colour. Turned down: status + logo as two columns
   (46px before the text, CLI named twice), status only (CLI identity only in words), the
   72% badge (easy to skip while scanning — the owner's objection), the large badge alone
   (every logo stays coloured, so the needs-you rows do not stand out) and status at the
   right edge (the eye has to leave the text column to scan for attention).

## Requirements and acceptance criteria

IDs map to the parent's NAV1–3 and ATT1–3 where noted.

### Rail tree

- **RAIL1** (NAV1): Each project shows its checkouts by branch (worktrees marked), and each
  checkout lists its session rows. The checkout holding the focused pane is visibly current.
- **RAIL2**: A project header carries one count of sessions needing the user; it turns red
  when any of them failed. No count when nothing needs the user.
- **RAIL3**: A session row leads with a short task label, then a secondary line with what the
  agent is doing or asking. Several sessions of one CLI in one checkout remain distinguishable
  at the dense setting without hovering.
  Today's row ([`CardAgentRow`](../../src/ui/worktree-card-row.tsx)) is logo · text · model
  pill · trailing status cell (`CardLoad` bars while working, `CardMark` dot otherwise) · close.
  The folded card's strip already badges `CardMark` on the logo's corner at 5px (DL-27.21).
- **ROW1**: The row's state dot moves from the trailing cell onto the logo's corner, reusing
  the strip's badge mechanism at a larger, row-specific size (final size set at eye review;
  the 5px strip size is what the owner judged easy to skip). The ring stays legible on hover
  and on the focused row. Working keeps its trailing bars (DL-27.25's motion exception),
  so a working row carries no dot — one state signal per row, as today.
- **ROW2**: Rows needing the user (`asked`, `failed`) keep the logo's full ink; every other
  row's logo goes quiet. Colour images quiet by `opacity`, single-colour ink marks (Codex,
  Copilot, Grok, Kimi, Droid) by `--text-faint` ink, letter avatars stay as they are — no
  `filter` (DL-1.3). A quiet ink mark must read clearly apart from a full one.
- **ROW3**: Row text is unchanged (DL-27.15: tab name + sentence, or the agent label); the
  tooltip and accessible name keep the agent label and state word.
- **ROW4**: Reduced motion keeps every mark still; state is never carried by colour alone —
  failed, asked and ended keep their distinct fills or shape and their state words.
- **RAIL4**: Each checkout offers "New agent here" that opens the launcher **on that
  checkout**. The launcher's destination line shows Split only when the focused pane belongs
  to that checkout; otherwise it shows New space, and the launch does what the line said.
- **RAIL5** (NAV2): Selecting a row focuses that exact pane, switching space if needed; a
  pane outside the visible layout is never selected into an undrawn state.

### Strip identity and spaces

- **STRIP1** (NAV1): The strip prints project › branch › space › session for the focused pane,
  truncating from the least specific end at narrow widths.
- **STRIP2**: Space marks keep the rail's two inks — yellow for needs you, red for failed —
  instead of today's red for every needs-you state. The data already separates them
  ([`needsTone`](../../src/ui/spaces/space-model.ts)); only the paint is single-colour.
- **STRIP3**: Space marks show only the current project's spaces; other projects are reached
  through the rail. Ships with the rail tree, not before it.

### Needs attention popover (ATT1–3)

- **ATT-D1**: The chip shows the needs-you count and opens a short list of failed, asked
  (explicit and inferred) and finished-unchecked sessions, each with reason, place and age.
  Working, idle and unknown are counted in the footer, never listed.
- **ATT-D2** (ATT1): Choosing an entry focuses its exact pane and acknowledges only that
  entry. Esc closes the popover.
- **ATT-D3** (ATT1): A stale entry (pane closed) offers Resume of **that exact session** and
  Dismiss; it never silently focuses another pane or opens a generic list.
- **ATT-D4** (ATT3): No approve/deny or reply controls. ⌘⇧A keeps its meaning.

### Collapsed mode

- **COLLAPSE1**: A rail control collapses the tree to a column of project avatars with
  needs-you badges; an avatar opens a flyout with that project's checkouts and session rows.
  The strip breadcrumb stays, so identity survives collapse.
- **COLLAPSE2** (NAV3): Collapse/expand is keyboard reachable, keeps the focused pane and
  honours reduced motion.

### Tools and pane actions

- **TOOLS1** (NAV2): Global tools (Sessions, Usage, Files, Prompts, Browser, Settings) live in
  one place in the rail, separate from pane actions. Every existing shortcut keeps working.
- **TOOLS2**: Pane actions (split, expand, close) live on the pane header and in `More`;
  `More` no longer mixes them with global tools.

### Review coverage (NAV3)

- **REVIEW1**: Owner review covers sparse and dense agent lists, a narrow window, keyboard
  traversal (Tab, ↑/↓, Enter, ⌘1–9, ⌘⇧A), focus visibility and reduced motion, in the dev app
  rather than only the HTML mock.

## Delivery slices

Ordered so the decided, self-contained work ships first. A slice is cloud-ready when its
plan carries the approved DL text and every reversal it depends on is answered.

| Slice | Requirements | Plan | Can run on cloud |
| --- | --- | --- | --- |
| 1. Row badge + quiet logos, two-ink space marks | ROW1–4, STRIP2 | [rail-row-badge](../plans/2026-10-06-rail-row-badge.md) | Yes, after the DL text is approved; STRIP2 only if its reversal is approved |
| 2. Needs attention popover | ATT-D1–4 | [attention-popover](../plans/2026-10-06-attention-popover.md) | Yes, after the DL-27.26 reversal is approved |
| 3. Rail tree, breadcrumb, per-checkout launch | RAIL1–5, STRIP1, STRIP3 | not yet | No — open decision 1 and a large §27 rewrite; plan locally first |
| 4. Collapsed mode | COLLAPSE1–2 | not yet | After slice 3 |
| 5. Tools and pane actions | TOOLS1–2 | not yet | After open decision 2 |

## Open decisions

1. **Task label source (RAIL3).** The mock invents task names. Today a named tab's rows
   already lead with the tab name (DL-27.15) and an unnamed tab's row shows the agent label.
   Candidates for the unnamed case: the provider's session title from history metadata
   (Claude Code and Codex only) or the agent's live sentence. Recommendation: keep the tab
   name, add the session title where the tab is unnamed; unknown stays the agent label rather
   than an invented name.
2. **Tools back in the rail.** The owner hid the rail's `Tools` footer on 2026-08-17
   ([§28](../DESIGN-LANGUAGE.md), [`SIDEBAR_TOOLS_HIDDEN`](../../src/ui/sidebar-actions.tsx)).
   TOOLS1 reverses that and needs an explicit decision; the mock's icon row is a different
   treatment from the hidden labelled footer.
3. **Mission Control** stays hidden
   ([`MISSION_CONTROL_BUTTON_HIDDEN`](../../src/ui/toolbar/deck-toolbar.tsx)); this slice does
   not restore its button.

## Forks and constraints

- DL rules touched: §27 (rail rows and marks), §28 (rail footer), §35 (strip marks). ROW1–2
  amend **DL-27.21** (state and close share the trailing cell) and add the quiet-logo rule.
  Each is a fork under [AGENTS.md](../../AGENTS.md); the owner chose the direction on
  2026-10-06, and the rule text is approved with each implementation plan.
- **Earlier owner decisions this spec reverses** — each needs an explicit yes before its
  slice ships:
  - ROW1 reverses DL-27.21's agent-card-row clause, "the leading agent glyph carries no
    state badge" (2026-09-09). The owner's 2026-10-06 choice of badge + quiet logos is that
    reversal; the plan restates it in the amended rule text.
  - STRIP2 reverses DL-35.3's "no yellow on the spaces" (owner, 2026-09-29).
  - ATT-D1's chip brings back an aggregate needs-you control, which DL-27.26 removed from the
    sidebar (owner, 2026-09-21); the chip sits on the strip, not the sidebar.
  - RAIL2's needs-you count takes the slot DL-27.27 gives the running-agent count
    (owner, 2026-09-28).
  - TOOLS1 reverses the hidden rail footer (§28, 2026-08-17).
  - Answered 2026-10-06: the owner approved the reversals slices 1–2 need (DL-27.21 row
    badge, DL-35.3 yellow, DL-27.26 strip chip) with their plans' DL text. DL-27.27 and §28
    remain open with slices 3 and 5.
- The HTML mock drew today's row as status + logo on the left; the real row is logo on the
  left with status trailing. ROW1's benefit is therefore where attention reads (on the logo,
  beside the name) and the quiet-logo contrast, not width saved.
- Not touched: PTY ownership, tab materialization, layout or close/quit coordination. If
  STRIP2 or RAIL5 needs a change there, stop and ask.
- Reuse [rail model](../../src/ui/agent-rail-model.ts) states and
  [attention](../../src/terminal/agent-attention.ts) confidence; the
  [notifier](../../src/terminal/agent-notifier.ts) policy is unchanged.
- Current behaviour to replace or keep is described in
  [internals/agent-rail.md](../internals/agent-rail.md); approved launcher behaviour in
  [space workflow refinements](../plans/2026-10-03-space-workflow-refinements.md) (card =
  Split, ⊕ = New space) stays.

## Evidence

- HTML mock, not committed: `/tmp/deck-p1-demo/index.html` (Treatment `D · Recommended`,
  `Row` → `Badge + quiet logos`), screenshots in `/tmp/deck-p1-demo/shots/`
  (`p1-row-badgeQ.png` is the chosen row). It is a static specimen: it
  proves no runtime behaviour, data source or performance.
- Rail, strip, toolbar and launcher facts come from a read-only pass over the baseline
  checkout ([agent rail](../../src/ui/agent-rail.tsx),
  [space bar](../../src/ui/spaces/space-bar.tsx),
  [toolbar](../../src/ui/toolbar/deck-toolbar.tsx),
  [launcher](../../src/launcher/agent-launch-page.tsx)).

## Out of scope

Unified search, launcher redesign beyond RAIL4's entry point, prompt-at-launch, transcript
search, Settings, approve/deny from the popover, and any new execution capability.
