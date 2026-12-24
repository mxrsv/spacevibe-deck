# Windows parity: key hints and confirm dialogs

Started 2026-09-29. Status: implemented and reviewed 2026-09-30 on branch `feat/windows-parity` (not merged). Wave 1 of the `windows-parity` spec
(`2026-09-29-windows-parity.md`), findings F7 and F8.

## Goal

Windows hints name the keys a Windows user presses, and confirm dialogs keep a plain
two-button shape instead of Windows command links.

## Tasks

### 1. Platform-correct key hints. Size S, renderer.

- `src/launcher/quick-launch.tsx:190-191`: choose the modifier key by platform, so Windows
  reads `Ctrl ↵` and macOS keeps the literal `⌘ ↵`. `primaryModifierName()` in
  `src/lib/shortcut-label.ts` returns `"Cmd"`, not `⌘`, so it must not replace the macOS glyph.
- `src/terminal/search-bar.ts:211`: the `Previous match (⇧↩)` tooltip reads
  `Shift+Enter` on Windows and keeps `⇧↩` on macOS.
- Sweep once more for literal `⌘ ⌥ ⇧ ⌃ ↩` in user-visible strings (not comments) and fix
  any hit the same way.
- Tests: the existing quick-launch / search-bar suites assert the macOS text unchanged and
  the Windows text under a stubbed Windows environment.

### 2. Plain confirm dialogs on Windows. Size S, Electron.

- `electron/ipc/register-dialogs.ts`: add `noLink: true` to both `showMessageBox` calls.
  Electron documents `noLink` as Windows-only, so macOS is unaffected by construction.
- Callers are unchanged (`src/terminal/close-guard.ts`, `src/ui/app.tsx:825`,
  `src/ui/settings/theme-mode-selector.tsx:73`, `src/ui/settings/sections/reset-section.tsx:45`).
- No payload shape change, so `scripts/electron-ipc-contract.test.ts` is unaffected.

## macOS guarantee

Hints select the macOS string exactly as today; `noLink` is ignored on macOS.

## Verification (when asked)

Touched suites plus `npx tsc --noEmit` and `npm run electron:build`. The dialog's native look
on Windows stays unverified (spec, "Verification without a device").

## Handoff

2026-09-30. Implemented by Sonnet 5.5, reviewed by Opus 5.5: approved, 0 Critical, 0 Important.
Branch `feat/windows-parity` (worktree `spacevibe-deck-worktrees/windows-parity`), commits
`172f9b5` (key hints; adds `primaryModifierKeycap` to `src/lib/shortcut-label.ts`, search-bar
tooltips now go through `formatKeyChord`) and `0e37f3c` (`noLink: true` on both `showMessageBox`
calls; new `electron/ipc/register-dialogs.test.ts`).

Observed: implementer ran the five focused suites 59/59 with the IPC contract test unedited,
`npx tsc --noEmit` and `npm run electron:build` exit 0; reviewer re-ran quick-launch, search-bar and
register-dialogs 41/41. Not run: full `npm test`, `npm run build`.

Beyond the brief, by the sweep bullet: `Next match (↩)` reads `(Enter)` on Windows. Sweep hits left
on purpose: `shortcut-capture.tsx:30` and `browser-panel.tsx:123` (already platform-paired),
the formatter tables, `src/gallery/**`, `marketing/**`.

Unverified (no Windows device): the native look of `noLink` dialogs; how `Ctrl ↵` renders in the
Windows UI font. Minor items deferred to the final review: `search-bar.ts:15-16` comment says the
chord constants are "the bar's own Enter handling" but the key handler does not read them;
`register-dialogs.test.ts` asserts only `buttons`/`noLink` (not the full options); the Windows
quick-launch case pins keycaps but not the whole span text.

SHAs above were rewritten on 2026-10-03 when the branch was rebased onto `main` (`f11d896`); the pre-rebase SHAs are in `2026-09-30-windows-parity-doubts.md`.

Correction 2026-10-03 (found by the release-notes review): `QuickLaunch` in `src/launcher/quick-launch.tsx` is never mounted by the app (only its test imports it; same at v2.2.0). The shipped Quick Launch is `AgentLaunchPage` (`src/ui/app.tsx` ~2375), whose only `<kbd>` is `Esc`. So the `Ctrl ↵` hint change in task 1 has NO user-visible effect, and finding F7's Quick Launch half was in dead code. The search-bar tooltips (`Shift+Enter` / `Enter`) are real. The dead component itself is outside this plan (candidate for deletion).
