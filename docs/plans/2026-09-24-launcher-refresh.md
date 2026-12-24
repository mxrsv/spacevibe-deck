# Launcher refresh: destination first, allowance on every agent

Started 2026-09-24. Status: planned, not started. Plan 2 of 5 from the 2026-09-23 product
review. Plan `task-handoff` builds on this launcher.

## Goal

What a newcomer sees on ⌘T says where the agent goes and which agent to pick, with
almost no words: project + branch as the headline, a risk mark on agents that skip
approvals, and each agent's remaining allowance.

Mocks: gallery section `before-after-2026-09-23`, pairs 4 and 7 (minimal-text revision).

## Out of scope

Task field, multi-agent run and worktree destination (plan `task-handoff`), a single ⌘K
launcher (would replace the page shipped in 1373ae5).

## Tasks

### 1. Destination-first, minimal launch page. Size S–M, renderer.

- Headline = project + branch pill. Placement becomes a glyph with a tooltip. Drop the slogan,
  eyebrow and sub-line.
- Agent cards are whole buttons with an arrow. The digit key appears on hover/focus, and
  digits 1–9 launch.
- Agents whose default command bypasses approvals get a distinct risk mark with the command
  in its tooltip (see open decision).
- A missing agent is a dimmed card with no Run; the tooltip explains how to add it.
- Back, Signals (only while status is inferred) and Settings become icon buttons, top right.
- Files: `src/launcher/agent-launch-page.tsx` and its CSS.
- **Fork (DESIGN-LANGUAGE):** amends DL-32.6; DL-32.5 and DL-3.2 must be checked.

### 2. Limit-aware launch. Size S, renderer.

- Each card shows a thin bar + percentage of allowance left, with the reset time in the tooltip.
  Under 15% the card dims and the bar turns `--yellow`; nothing is blocked. No limit
  source means no bar.
- Reuse `useAgentLimits` / `electron/agent-limits/`; values are remaining allowance, never
  inferred (DL-33.1).
- Acceptance: bars match the sidebar usage summary for the same reading; a missing or
  expired reading shows no bar.

## Open decisions

- **Risk mark shape.** The minimal mock used a yellow dot, which collides with the yellow
  asked dot on the rail and Board. Recommended: a distinct glyph (e.g. lightning or a
  crossed shield) in `--yellow`, no word.

## Verification (when asked)

`npx tsc --noEmit`, `src/launcher` suites, `scripts/design-language.test.ts`; gallery eye
check at 900 / 1280 / 1600 px, dark and light.

## Handoff

Nothing started.
