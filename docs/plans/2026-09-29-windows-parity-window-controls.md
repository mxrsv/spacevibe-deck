# Windows parity: window controls

Started 2026-09-29. Status: implemented and reviewed 2026-10-03 on branch `feat/windows-parity` (not merged); fork taken by ruling R2; DL text awaits owner approval. Wave 3 of the `windows-parity`
spec (`2026-09-29-windows-parity.md`), findings F1 and F2.

## Problem

`electron/main.ts:195` passes `titleBarStyle: "hiddenInset"` on every OS. On Windows that
makes the window frameless, and without `titleBarOverlay` Electron draws no minimize,
maximize or close. The window closes only through Alt+F4, Alt+Space or right-click on a drag
strip. DL-18.5 and `src/styles/02-shell.css:17-21` still describe Tauri's native Windows title
row (`src-tauri/tauri.windows.conf.json`, `decorations: true`).

## Approach (recommended; needs owner approval, fork)

Window Controls Overlay on win32 only: Windows paints its native caption buttons inside
Deck's one frame row on the right, the way macOS paints the traffic lights inside it on the
left. macOS keeps `hiddenInset`, byte for byte.

- **Decided 2026-10-03 (ruling R2, `2026-09-30-windows-parity-doubts.md`):** the recommended approach, Window Controls Overlay on win32 only. The owner asked to implement the whole spec and to put doubts in a file. DL text is committed on its own so the owner can approve or revert it (R7).
- **Execution split (controller):** (1) host: a pure `electron/window-options.ts` builds the `BrowserWindow` chrome options per platform (darwin = today's, byte for byte; win32 = overlay), `createWindow` uses it, a new validated channel carries the overlay colours to `setTitleBarOverlay`; (2) renderer: theme sync caller, the right-inset token, the CSS for every top-right occupant, the browser-panel test; (3) gallery specimen with stand-in caption buttons and screenshots in every layout; (4) DL-18.4 / 18.5 rewrite, comments, living docs. One commit per step, DL in its own commit.

## Tasks. Size M, Electron + renderer + DL.

### 1. Host, win32 branch only.

- `createWindow`: on win32 pass `titleBarStyle: "hidden"` and
  `titleBarOverlay: { height: 34, color, symbolColor }` (34 = `--frame-h`). macOS options
  unchanged.
- Theme sync: when the theme changes, the renderer sends the frame colour and ink; the host
  calls `setTitleBarOverlay` on win32 and ignores it elsewhere. New channel → update
  `scripts/electron-ipc-contract.test.ts` (R6). Colours come from the same tokens the frame
  paints (`src/lib/theme-vars.ts`), including light themes. Resolve them through
  `getComputedStyle` to an `rgb()` string before sending: most surfaces are `color-mix()`,
  which `titleBarOverlay` cannot parse, and an unparsed colour falls back to system defaults.

### 2. A right-side inset, mirrored from the macOS one.

- New token for the caption-button footprint, `0px` everywhere except `.window--windows`,
  where it follows `env(titlebar-area-x)` / `env(titlebar-area-width)` with a fixed fallback.
- Occupants of the window's top-right corner reserve it. Audit first; known ones:
  `.stage__strip` and `.stage__strip-actions` (`src/styles/06-stage-panes.css:55,85`),
  `.tabbar` and its toolbar in top-tab mode (`src/ui/tab-bar.tsx`), `.settings-screen__head`
  (`src/styles/11-settings-screen.css:133`), docked panels that own their column top to bottom
  (DL-18.6 / DL-19.1), Mission Control and the Open board if they cover the frame row.
- The browser tab is a native `WebContentsView`. Its bounds come from the panel element's
  rect (`src/browser/browser-panel.tsx:60` → `electron/browser/view.ts:178`), which sits below
  the strip, so it cannot reach the caption buttons by construction. Keep it that way: a test
  asserts the panel element never starts inside the frame row.

### 3. Design language.

- Rewrite DL-18.4 / DL-18.5 from "a left inset on macOS; nothing on Windows" to "each platform
  reserves the side where its OS paints the window controls". Owner approves the text first.
- Update the `.window--windows` comment in `02-shell.css` and the note in `electron/menu.ts`.

## macOS guarantee

The host change sits behind `process.platform === "win32"`; the new token is `0px` outside
`.window--windows`. The existing `src/ui/app.test.tsx` platform × layout matrix must pass
unchanged for macOS; its Windows rows gain the expectations for the new right inset.

## Verification

No device (owner, 2026-09-29). Layers:

- A unit test for `createWindow`'s options with `process.platform` stubbed to `win32` and to
  `darwin`; the `darwin` options must equal today's.
- `npx tsc --noEmit`, `npm run electron:build`, `src/ui/app.test.tsx`,
  `scripts/design-language.test.ts`, the IPC contract test.
- A gallery specimen with `.window--windows` forced that paints stand-in caption buttons
  (138 × 34) over the reserved inset, screenshotted in sidebar, collapsed-sidebar and top-tab
  layouts, with Settings open and a docked panel open: nothing interactive sits under them.
- The native buttons, their theming and Snap Layouts stay unverified; the handoff says so.

## Handoff

2026-10-03. Fork taken by ruling R2 (Window Controls Overlay on win32 only). Four Sonnet 5.5 steps,
one Opus 5.5 plan review: Approved, 0 Critical, 0 Important, 6 Minor.
Branch `feat/windows-parity` (worktree `spacevibe-deck-worktrees/windows-parity`, rebased onto
`main` `f11d896`).

Commits: host — `fd4618d` (`electron/window-options.ts`: non-win32 is exactly
`{ titleBarStyle: "hiddenInset" }`; win32 is `hidden` + `titleBarOverlay` height 34), `cd86284`
(channel `window_set_title_bar_overlay`, strict colour allowlist, facade), `399c6b8`; colour sync —
`a05c0da` (`title-bar-overlay-colors.ts` / `title-bar-overlay-sync.ts`; the frame-corner colour per
layout, all `#rrggbb`, so no `getComputedStyle` is needed); inset — `0d4b5e1`
(`--frame-controls-w`, marker class `window--caption-overlay` set only for Windows + an Electron
host, rules in `src/styles/22-caption-overlay.css`, 138px fallback), `bcc6889` (browser panel
starts below the frame row); gallery — `c983a42` (seven Windows specimens in the `chrome` section,
scripted "nothing interactive under the buttons" proof: 35/35 pass, 80/80 negative controls fail);
DL — `cb58221` (DL-18.4/18.5 rewritten, a clause in DL-11.1, DL-19, DL-20.4; revert it alone to drop
the DL text); docs — `045947e` (comments, one `docs/internals/traps.md` bullet).

Observed: 11 focused suites 295/295 (reviewer); the union of every test file this branch touches
plus `scripts/design-language.test.ts` and the IPC contract test 38 files / 836 tests (controller,
at HEAD `045947e`); `npx tsc --noEmit` exit 0 and `npm run electron:build` exit 0 (controller, at
HEAD). macOS: the window options for non-win32 are pinned `toStrictEqual`; no existing CSS rule
changed (comment-only edits in `02-shell.css` / `11-settings-screen.css`); the hook issues zero IPC
on macOS (tested). Not run: full `npm test`, `npm run build`.

Unverified (no Windows device): the native buttons' real width (138 = three 46px buttons, not
measured), theming, hover, Snap Layouts, DPI scaling; whether Electron exposes
`env(titlebar-area-*)` (the 138px fallback is benign if not); the menu-bar claim inherited in
`electron/menu.ts`.

Final-review fixes 2026-10-03 (`213436c`): the host's colour allowlist is now only `/^#[0-9a-f]{6}$/i`
(the renderer sends nothing else; this also removes the `#rrggbbaa` ambiguity — Electron reads
8-digit hex as AARRGGBB); three comments that described IPC behaviour the code does not have
(`window-host.ts`, `channels.ts`, `register-shell.ts`) now say that only a Windows renderer calls
the channel, when the corner colour changes.

Deferred Minor: the boot `symbolColor` `#cbcbcb` differs from deck-dark's real `#e7e7e7` (and the
top-tab corner's `#1b1b1b` from the boot ground `#0a0a0a`): a one-frame tone step on Windows only;
a right-click
context menu can open under the buttons for a few pixels; two test harnesses bigger than what they
guard (`caption-overlay.test.ts` `new Function`, the "lifting" regex in `browser-panel.test.tsx`);
the dock header reserves +4px where the strip and tab bar reserve +8px. Out of scope: on Windows
top-tab the first label sits flush at the window's left edge (pre-existing).
