# Windows parity: the same Deck on both platforms

Started 2026-09-29. Status: all six plans implemented and reviewed on branch `feat/windows-parity` (2026-09-30 to 2026-10-03), not merged; DL-4.6 and the DL-18 text await owner approval. Umbrella for six small plans
(listed under "Plans"), all dated 2026-09-29 and prefixed `windows-parity-`.

## Goal

A Windows user sees the same Deck a macOS user sees: one chrome row, the same hierarchy of
text, names instead of raw paths, hints that name the keys they actually press, and no control
that pretends to work. Where the two platforms genuinely behave differently, the UI says so
instead of offering a dead switch.

## Principle (owner, 2026-09-29)

- **Sync what the user sees; keep what the OS runs separate.** The two platforms run PTYs,
  processes, shells and hooks differently. Forcing one behaviour onto both risks crashes and
  performance drift, so behaviour stays per platform.
- **macOS does not change.** macOS works well today. Every change lands in one of:
  - CSS scoped under `.window--windows`;
  - a `process.platform === "win32"` branch in the host;
  - a pure function whose output for macOS input is unchanged, with a test pinning that output.
  A change that would alter the macOS picture or behaviour is out of scope, not a trade-off.
- **Untouched:** `electron/platform/*`, `electron/pty/*`, process classification, agent
  launch timing, the keymaps' existing bindings, `normalizeWorkspacePath` (it is the tab and
  journal identity key). These are R4 seams and the most likely crash surface.

## Findings this spec answers

From the 2026-09-29 review. Code-path proof unless marked; no Windows device has run any of it.
Line numbers are from the 2026-09-29 primary checkout: `src/ui/app.tsx` carries one
uncommitted peer line above the cited lines, so on `main` `app.tsx` references are one lower.
Windows-only CSS can rely on `.window--windows`: `src/main.tsx:21` awaits the platform before
`render()` at `:49`, so the class is right from the first paint.

| # | Finding | Evidence | Plan |
| - | ------- | -------- | ---- |
| F1 | Electron on Windows has no minimize/maximize/close: `titleBarStyle: "hiddenInset"` on every OS and no `titleBarOverlay` | `electron/main.ts:195`; Electron docs (`hidden` without overlay shows no controls; `hiddenInset` is macOS-only); `electron/menu.ts:253-262` already records "frameless on Windows" | window-controls |
| F2 | DL-18.5 and `.window--windows` assume a native Windows title row, true only for Tauri (`decorations: true`) | `docs/DESIGN-LANGUAGE.md:1334`; `src/styles/02-shell.css:17-21`; `src-tauri/tauri.windows.conf.json` | window-controls |
| F3 | Project and worktree names show the whole Windows path | `src/lib/workspace-label.ts:30`; ran `workspaceLabel("C:\\Users\\me\\code\\deck")` → the whole path | path-labels |
| F4 | Worktree destination suggestion is malformed on Windows | `src/lib/worktree-path.ts:16-22`; ran it → `"/C:\\Users\\me\\code\\deck-worktrees/feat/x"` | path-labels |
| F5 | Static Segoe UI collapses the weight ladder: 430–500 → 400, 510–590 → 600 | `--ui-font` at `src/styles/01-tokens.css:76`; CSS Fonts 4 matching; e.g. `04c-rail-worktree-card.css:129` (500) and `:361` (450) both Regular, `04a-agent-rail.css:210` (560) Semibold | type |
| F6 | No Windows monospace face in the terminal or editor stack | `src/settings/settings-schema.ts:239,244`; `src/files/ui/file-editor.tsx:112,273`; picker `src/ui/controls/font-row.tsx:7-17` | type |
| F7 | Hard-coded macOS key glyphs | `src/launcher/quick-launch.tsx:190` (`⌘ ↵`; Windows submits with Ctrl+Enter, `:105-106`); `src/terminal/search-bar.ts:211` (`⇧↩`) | copy-dialogs |
| F8 | Native confirm dialogs render custom labels as Windows command links | `electron/ipc/register-dialogs.ts:26-45` has no `noLink`; labels from `src/terminal/close-guard.ts:39-66` | copy-dialogs |
| F9 | Claude/Codex Signals switch shows and toggles on Windows; the host ignores it | `src/ui/settings/launch-profile-editor.tsx:236-247`; `electron/agent-hooks/claude-integration.ts:26,39`; `codex-integration.ts:39`; `docs/internals/terminal.md:315` | honest-controls |
| F10 | "Open with" row shows on Windows; opening an editor or app is unavailable there | `src/ui/settings/sections/links-editor-section.tsx:50`; `electron/links.ts:227`; `electron/external-apps.ts:287` | honest-controls |
| F11 | No way to save an edited file on Windows: `save-file` has no Windows binding, Windows has no menu, the surface has no Save control | `src/terminal/default-keymaps.ts:174-179`; `electron/menu.ts:253`; keymap diff run 2026-09-29 (macOS-only actions: `save-file`, `toggle-markdown-view`) | save-file |

## Decisions

- **Approved 2026-09-29 (owner, in conversation):** the principle above; changes are
  Windows-only; the earlier option "quantize the weight ladder on both platforms" is withdrawn
  because it changes macOS. This spec's text still awaits the owner's read-through.
- **Approved 2026-09-29 (owner): no Windows device.** Verification is layered review and
  checks on macOS. No plan waits on hardware; a Windows-only rendering claim that no check
  can reach is written as unverified in the plan's handoff, never as passing.
- **Open — window chrome (fork: `BrowserWindow` options + DL-18.4/18.5).** Recommended: Window
  Controls Overlay on win32 only. Rejected alternatives: native title bar (two chrome rows,
  coloured by Windows rather than the theme, breaks DL-18.1); HTML caption buttons (loses
  Windows 11 Snap Layouts, reimplements hover/maximize/DPI).
- **Windows weights (follows from "no device").** Override under `.window--windows` onto the
  weights static Segoe UI is known to have (400 / 600 / 700), so the result is predictable
  without seeing it. The `"Segoe UI Variable Text"` experiment is dropped: nothing on macOS can
  show whether Chromium renders its intermediate weights.
- **Open — saving on Windows.** Recommended: bind Ctrl+S to `save-file` on Windows as a
  PERFORMABLE action that consumes only while a file surface owns the stage, the pattern
  `copy-or-interrupt` already uses (`src/terminal/action-performable.ts:64`), so a terminal
  still receives Ctrl+S.

## Plans

Order is by risk. Wave 1 needs no decision.

| Wave | Plan | Size | Host | Gate |
| ---- | ---- | ---- | ---- | ---- |
| 1 | `2026-09-29-windows-parity-path-labels.md` | S | renderer | none |
| 1 | `2026-09-29-windows-parity-copy-dialogs.md` | S | renderer + Electron | none |
| 1–2 | `2026-09-29-windows-parity-type.md` | S–M | renderer | mono fallback: none; weights: DL check |
| 2 | `2026-09-29-windows-parity-honest-controls.md` | S | renderer (+ Electron if a capability flag) | none |
| 2 | `2026-09-29-windows-parity-save-file.md` | S | renderer | owner decision |
| 3 | `2026-09-29-windows-parity-window-controls.md` | M | Electron + renderer + DL | fork approval |

Each plan works in its own worktree (repo AGENTS.md "Sessions and checkouts"), at most three
alive at once, merged the same day; the `CHANGELOG.md` entry is written on `main` at merge.

## Verification without a device

Every plan runs these layers, in order, and its handoff says which ran:

1. Tests that pin the macOS output first, then the Windows cases under a stubbed Windows
   environment.
2. `npx tsc --noEmit` plus the plan's suites; `npm run electron:build` when the host changed.
3. A gallery or Playwright render with `.window--windows` forced, screenshotted, for anything
   visual (layout, insets, weights as computed style).
4. An Opus review of the diff before merge, spot-checking every claim it makes.

Accepted as unverified (owner, 2026-09-29), stated in handoffs rather than tested:

- Native pixels: caption buttons and Snap Layouts, Segoe UI glyph rendering and clipping at
  `line-height: 1`, hairlines at 125% / 150% scaling, agent CLI glyphs under Consolas /
  Cascadia Mono, native `<select>` popups in a dark theme, right-click on a drag strip.
- Toasts and taskbar grouping: AUMID `dev.spacevibe.deck.electron` (`electron/main.ts:571`)
  differs from the release appId `dev.spacevibe.deck`. Not in any plan yet.

## Out of scope

Tauri's Windows host (feature-frozen, not shipped); ConPTY terminal behaviour; Windows code
signing; the secondary-drive NSIS install failure; adding a Windows menu bar
(`setApplicationMenu(null)` is what keeps Ctrl+R and Ctrl+W from reloading or closing the window).

## Verification

Gates run only when asked (repo standing rule). Every plan adds a test that pins the macOS
output it touches. A change reported without gates says so.

## Handoff

2026-10-03. All six plans implemented (Sonnet 5.5) and reviewed per plan (Opus 5.5) on one branch,
`feat/windows-parity`, worktree `spacevibe-deck-worktrees/windows-parity`, rebased onto `main`
`f11d896`. Not merged, not pushed. Rulings, doubts, unverified items and the SHA map are in
`2026-09-30-windows-parity-doubts.md`. Per-plan handoffs are in each plan file.

Spec changes made by findings during implementation: F9 was only half right (Codex's switch still
works on Windows — ruling R11); the task-1 premise of the `type` plan ("the chain never reaches
the new faces") was wrong because fonts fall back per glyph — ruling R10.
