# Attention signals: notifications, needs-me weight, agent names

Started 2026-09-24. Status: planned, not started. Plan 1 of 5 from the 2026-09-23 product
review (siblings: `launcher-refresh`, `task-handoff`, `changes-panel`,
`permission-from-board`, all dated 2026-09-24).

## Goal

A user, whether the owner or a newcomer from the Deck campaign, knows which agent needs them
without scanning the rail, and can tell two agents of the same kind apart. Visible
surfaces follow the owner's minimal-text rule: state by colour, shape and position;
explanations in tooltips.

Mocks: gallery section `before-after-2026-09-23`, pairs 1, 2 and 9.

## Out of scope

Allow/Deny from a card (plan `permission-from-board`), a global `Needs me` count (removed in
Unreleased), restoring the Board reply composer (DECK-43).

## Tasks

### 1. Notifications you can act on, plus a dock/taskbar badge. Size S, Electron.

- `agentNotifications` defaults to on (`src/settings/settings-schema.ts:258`); the row loses
  its description sentence.
- The notification body names the agent, `project › checkout` and the agent's latest sentence.
  A click focuses that pane in its owning window. Today `new Notification({ title, body })`
  has no click handler (`electron/ipc/register-shell.ts:57-61`).
- Badge = count of panes in asked or failed across windows; clears as each is seen.
  macOS `app.setBadgeCount`, Windows overlay icon.
- Acceptance: clicking a notification from a background window focuses the right pane; badge
  count matches the rail's asked+failed panes; turning the setting off stops both.
- No fork. New IPC payload needs the R6 contract test updated.

### 2. Needs me louder than working on the rail. Size S–M, renderer (both hosts).

- Asked rows get a rim, a wash and the DL-27.3 ripple (a still ring under reduced motion).
  Failed rows get a red rim.
- The card head dot takes the loudest state inside the card (failed > asked > working).
- A folded project header shows a count of agents that need the user.
- Light-theme dot contrast ≥ 4.5:1 against the rail.
- Files: `src/styles/04c-rail-worktree-card.css`, `src/ui/agent-rail.tsx`, `src/ui/worktree-card*.tsx`.
- **Fork (DESIGN-LANGUAGE):** carries DL-27.3's halo onto card rows and amends DL-27.25's head
  mark to a roll-up. It adds a per-project count under DL-27.24/27.26. Needs owner approval
  of the DL text before code.

### 3. Name an agent in place. Size S, renderer (both hosts).

- Double-click a rail row or the pane header to rename. Enter saves, Escape cancels, and an
  empty name falls back to the generated one. Also available from the row's context menu.
- Name persists through the existing journaled `SessionTab.name`; no new persistence.
- The pane header shows the name. The latest sentence moves to the tooltip, and the Effort
  button stays.
- Acceptance: the name survives restart/restore, and appears in the rail row, pane header,
  Board card and notification title.

## Open decisions

- Approve the DL amendments for task 2 (the gallery pair 2 is the proposed text's picture).

## Verification (per task, when asked)

`npx tsc --noEmit`, the touched suites under `src/ui` / `src/terminal` / `electron/ipc`,
`scripts/design-language.test.ts` for task 2, and `electron-ipc-contract.test.ts` for task 1.
Eye check in the gallery; notification click needs a headed Electron run with isolated
userData.

## Handoff

Nothing started.
