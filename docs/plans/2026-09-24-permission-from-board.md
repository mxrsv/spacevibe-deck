# Permission from the Board: Allow / Deny for Claude Code

Started 2026-09-24. Status: planned, blocked on facts and consent design. Plan 5 of 5 from
the 2026-09-23 product review.

## Goal

When Claude Code asks for permission, answer it from the Board card (Allow / Deny) without
opening the pane. The full command is visible, and the pane stays one press away.

Mocks: gallery section `before-after-2026-09-23`, pair 3 (minimal-text revision).

## Out of scope

Codex and opencode (no confirmed equivalent channel; their cards keep today's behaviour),
free-text replies from the card (the DECK-43 composer), and answering from a notification.

## Tasks

### 1. Hook bridge. Size M, Electron.

- Register a Claude Code `PermissionRequest` command hook through the `--settings` path Deck
  already uses for Signals (hooks there are additive). The hook blocks and asks Deck over a
  local channel; Deck answers allow/deny.
- Facts checked 2026-09-23 in the hooks reference: the `PermissionRequest` event exists.
  A command hook's default timeout is 600 s, and a timed-out hook renders no decision, so
  the terminal prompt takes over.
- Still to verify before design: the exact `PermissionRequest` decision output shape (the
  checked example was `PreToolUse`'s `permissionDecision`).
- Acceptance: with Deck closed or the channel down, Claude behaves exactly as without the
  hook.

### 2. Allow / Deny on the Board card. Size S–M, renderer.

- An asked Claude card shows a tool icon (tooltip: tool name), the full command wrapped in
  mono, Allow / Deny (A / D on hover or focus), and Open as an icon. A thin bar counts down
  the hook timeout.
- Codex cards are unchanged.
- Partly reverses DECK-43 (2026-09-09); confirm with the owner.

### 3. Consent and settings. Size S, renderer + Electron.

- The hook is installed only after an explicit opt-in that says what it does. Settings can
  remove it, and removal leaves the user's own settings and status line untouched.
- Acceptance: settings files are byte-identical before install and after uninstall.

## Open decisions

- DECK-43 partial reversal.
- Consent copy (must stay short under the minimal-text rule, and be unambiguous).

## Verification (when asked)

`npx tsc --noEmit`, hook bridge unit tests with a fake Claude payload,
`scripts/electron-ipc-contract.test.ts`; one headed run against a real Claude session with
isolated userData.

## Handoff

Nothing started.
