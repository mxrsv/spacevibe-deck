# Windows parity: saving a file

Started 2026-09-29. Status: implemented and reviewed 2026-10-03 on branch `feat/windows-parity` (not merged); (a) taken by ruling R2. Wave 2 of the
`windows-parity` spec (`2026-09-29-windows-parity.md`), finding F11.

## Problem

On Windows an edited file cannot be saved without a manual rebind: `save-file` is bound only
on macOS (`src/terminal/default-keymaps.ts:174-179`, a deliberate choice to keep bare Ctrl+S for
the PTY), Windows has no menu (`electron/menu.ts:253`), and the file surface has no Save control.

## Decision needed

- **(a) Recommended:** bind Ctrl+S to `save-file` in `WINDOWS_KEYMAP` and make the action
  PERFORMABLE only while a file surface owns the stage, the way `copy-or-interrupt` is
  (`src/terminal/action-performable.ts:64`). Over a terminal the key is not consumed, so the
  PTY still receives Ctrl+S, which is what the original reservation protected.
- **(b)** A Save control on the file surface, Windows only. Adds UI that macOS does not have,
  which works against parity.
- **(c)** Leave it; document the rebind in Settings › Shortcuts.

- **Decided 2026-09-30 (ruling R2, see `2026-09-30-windows-parity-doubts.md`): (a).** The owner asked to implement the whole spec and to put doubts in a file rather than stop; (a) is the recommended option and the only one that adds no UI macOS lacks. (b) and (c) stay rejected.

## Tasks for (a). Size S, renderer.

- Add the predicate for `save-file` to `src/terminal/action-performable.ts`.
- The predicate is shared by both keymaps. On macOS, ⌘S over a terminal would stop being
  consumed; prove that changes nothing a user can see (the macOS menu's ⌘S accelerator still
  routes to the renderer), or key the predicate so macOS keeps today's behaviour exactly.
- Add `{ key: "s", ctrl: true, action: "save-file" }` to `WINDOWS_KEYMAP`, and rewrite the
  comment at `default-keymaps.ts:174-178` to record this decision and the rejected options.
- Tests: Ctrl+S with a dirty file on the stage saves; Ctrl+S over a terminal reaches xterm
  (not `preventDefault`ed); the macOS keymap suite is unchanged.

## Verification (when asked)

`src/terminal` suites for keymap, performable and tab-manager file surfaces;
`npx tsc --noEmit`.

## Handoff

2026-10-03. Option (a) taken by ruling R2 (the owner asked to implement the whole spec and to put
doubts in a file). Implemented by Sonnet 5.5, reviewed by Opus 5.5: code approved at the first
review; the docs commit had one Important issue (a wrong predicate count and "file surface" where
the code tests any surface), fixed in fix round 1 with three small ponytail/comment items; scoped
re-review: all addressed, no new breakage. Branch `feat/windows-parity`.

Commits: `c3ebbe2` (`WINDOWS_KEYMAP` gets `{ key: "s", ctrl: true, action: "save-file" }`; `save-file`
gets a PERFORMABLE row, `keymapPlatform !== "windows" || stageOwner === "surface"`;
`PerformableContext.keymapPlatform` filled from `activeKeymapPlatform()`), `9de582d` (docs:
`docs/user/keyboard-shortcuts.md`, `docs/user/getting-started.md`, `docs/internals/terminal.md`),
fixes `7725c41` (docs) and `db6a727` (`keymapPlatform` made required, comments aligned).

Observed: the four `src/terminal` suites 196/196 (reviewer, at HEAD); `npx tsc --noEmit` exit 0
(reviewer); macOS answers of `isActionPerformable` identical to base for every action and stage
owner (reviewer, by reading + the pinned tests). Not run: full `npm test`, `npm run build`.

Known, accepted: the key is consumed while ANY surface owns the stage (document, browser tab,
retired Board), because no context field identifies a file surface; `save()` is a no-op for the
other two and the browser tab is a native view whose keystrokes never reach the renderer. A precise
predicate needs a new `SurfaceStrip` seam. Deferred Minor: duplicated scaffolding in
`tab-manager.file-surfaces.test.ts` (`useWindows`/`terminalInput`/`pressCtrlS`, two Windows cases
that repeat real-controller cases).

Unverified (no Windows device): that real Windows Chromium delivers `event.key === "s"` to the
capture-phase listener while Monaco has focus (Monaco 0.56 uses EditContext when the browser has
it; a textarea fallback would be treated as a chrome text field and Ctrl+S would do nothing in the
editor).

SHAs above were rewritten on 2026-10-03 when the branch was rebased onto `main` (`f11d896`); the pre-rebase SHAs are in `2026-09-30-windows-parity-doubts.md`.
