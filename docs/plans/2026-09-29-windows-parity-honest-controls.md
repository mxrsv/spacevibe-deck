# Windows parity: controls that say what they do

Started 2026-09-29. Status: implemented and reviewed 2026-09-30 on branch `feat/windows-parity` (not merged). Wave 2 of the `windows-parity` spec
(`2026-09-29-windows-parity.md`), findings F9 and F10.

## Goal

A Windows user never meets a switch or menu that does nothing. Behaviour stays per platform:
Windows still ships no hook script and cannot open external apps; the UI now says so.

## Tasks

### 1. Signals switch on Windows. Size S.

- **Corrected 2026-09-30 (ruling R11): only Claude's switch is gated.** `src/lib/launch-augment.ts:81-85` adds `-c tui.notification_condition=always` for Codex whenever its switch is on, with no platform check, so Codex's switch still does something on Windows and stays live. The premise below ("the host ignores it") holds for Claude only.
- Today: `src/ui/settings/launch-profile-editor.tsx:236-247` renders the Claude/Codex Signals
  switch on every platform; `electron/agent-hooks/claude-integration.ts:26,39` and
  `codex-integration.ts:39` return early on win32.
- On Windows the row stays in place (same layout as macOS) with the switch disabled and a
  tooltip "Not available on Windows" (minimal-text rule: tooltip, not a sentence).
- Source of truth: prefer a capability the host answers (the host already computes
  `supported`), over repeating `platform === "windows"` in the renderer. If that needs a new
  payload field, update `scripts/electron-ipc-contract.test.ts` (R6). Pick one and record it
  here before coding.
- **Decided 2026-09-30 (controller ruling R5, see `2026-09-30-windows-parity-doubts.md`):** host
  capability. `agent_signal_config` (`electron/ipc/register-agent-signals.ts:27`,
  `src/host/agent-signals-host.ts`) gains an additive boolean `hooksSupported`, computed by ONE
  function in `electron/agent-hooks/` that both integrations' default `supported` also uses
  (today each repeats `process.platform !== "win32"`). The renderer facade defaults it to `true`
  when the field is absent or malformed, so macOS, Tauri and a failed call render exactly as today.
  "Open with" (task 2) has no host signal to read — `listExternalApps` returns `[]` on win32, which
  a Mac with no apps also returns — so it gates on the renderer's existing platform helper
  (`src/lib/platform.ts`), with a comment pointing at `electron/external-apps.ts:287`.

### 2. "Open with" on Windows. Size S.

- Today: `src/ui/settings/sections/links-editor-section.tsx:50` renders on every platform;
  `electron/links.ts:227` and `electron/external-apps.ts:287` refuse on win32.
- On Windows: show the row disabled with the same tooltip, or leave it out. Leaving it out
  changes Settings' layout between platforms; disabled keeps it identical. Default: disabled.
- The rail card's "Open in …" row is already absent on Windows (`src/ui/app.tsx:2112` requires
  a files app), so nothing to change there.

## Out of scope

Implementing hooks, editor launch or app detection on Windows: that is behaviour, not look,
and belongs to its own plan.

## macOS guarantee

The gate is false on macOS, so both rows render exactly as today; tests pin that.

## Verification (when asked)

Touched suites under `src/ui/settings`, `npx tsc --noEmit`, and the IPC contract test if a
field was added.

## Handoff

2026-09-30. Implemented by Sonnet 5.5, reviewed by Opus 5.5. Review round 1: Needs fixes (1 Important:
the Codex switch was gated but still works on Windows). Fix round 1 + scoped re-review: all
addressed, no new breakage. Branch `feat/windows-parity` (worktree
`spacevibe-deck-worktrees/windows-parity`), commits `681477e` (host `hooksSupported` in
`agent_signal_config` + facade), `714e2d6` (Signals switch unavailable on Windows), `666e960`
("Open with" unavailable on Windows), fixes `603852d` (Codex stays live) and `75b060d` (CSS scoped
under `.window--windows`).

Shipped: `electron/agent-hooks/hooks-supported.ts` is the single answer; both integrations use it;
`hooksSupported` is additive on `agent_signal_config` (renderer defaults to `true`).
`src/settings/agent-hooks-support-store.ts` loads it once. On Windows the Claude switch reads off,
carries `aria-disabled` + `title` ("Not available on Windows") — `aria-disabled`, not native
`disabled`, per DL-23.6 / DL-25.3 / DL-28.2 ("unavailable, not disabled"). "Open with" keeps its
row; the overlay `<select>` becomes an inert button with the same tooltip.

Observed: focused suites 36 files / 317 tests (implementer) and 42/42 (re-reviewer); the IPC
contract test needed no edit (it guards request keys only); `npx tsc --noEmit` and
`npm run electron:build` exit 0 (implementer). macOS render byte-identical by construction
(reviewer). Not run: full `npm test`, `npm run build`.

Unverified (no Windows device): tooltip and hover rendering, the `<button>` vs `<span>` weight on
Windows, `hooksSupported: false` end to end on a real Windows app.

Open: the Codex row description ("Use agent-reported status…") overstates what "on" does on
Windows (only the always-ring BEL half runs). Copy left unchanged. Minor: the "writes nothing when
pressed" Open-with test is vacuous by construction (the button has no handler).

SHAs above were rewritten on 2026-10-03 when the branch was rebased onto `main` (`f11d896`); the pre-rebase SHAs are in `2026-09-30-windows-parity-doubts.md`.
