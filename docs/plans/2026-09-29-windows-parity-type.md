# Windows parity: type

Started 2026-09-29. Status: implemented and reviewed 2026-09-30 on branch `feat/windows-parity` (not merged); DL-4.6 awaits owner approval. Wave 1 (task 1) and wave 2 (task 2) of the
`windows-parity` spec (`2026-09-29-windows-parity.md`), findings F5 and F6.

## Goal

Windows shows a real monospace face in the terminal and editor, and chrome text keeps the
hierarchy macOS has instead of collapsing to two weights.

## Tasks

### 1. Windows faces at the end of the mono fallback. Size S, renderer. No gate.

- `FONT_FALLBACK` (`src/settings/settings-schema.ts:239`): append `"Cascadia Mono", Consolas`
  after `Menlo, Monaco`, before `monospace`. Every Mac has Menlo, so the chain never reaches the
  new faces there. The terminal (`src/terminal/pane.ts`, `toFontStack`) and Monaco
  (`src/files/ui/file-editor.tsx:112,273`) both read this constant.
- Font picker (`src/ui/controls/font-row.tsx:7-17`): offer `Cascadia Mono` and `Consolas` on
  Windows only. Not in the shared `FONT_CANDIDATES`: the picker lists every installed
  candidate, and a Mac with Microsoft Office has Consolas, so a shared entry would change
  that Mac's list.
- Leave `DEFAULT_SETTINGS.fontFamily` as `"SF Mono"`: changing a default is a settings
  migration question, and the fallback already lands Windows on a Windows face.
- Tests: `toFontStack("SF Mono")` starts with today's macOS prefix; the picker list on a Mac
  stub is unchanged.

### 2. Weight hierarchy on Windows. Size S–M, renderer. Opus, not Sonnet: it is a taste call.

- No device (owner, 2026-09-29), so map onto weights static Segoe UI is known to have
  (400 / 600 / 700) rather than experimenting with `"Segoe UI Variable Text"`.
- Inventory the 430–590 sites first (about 70 across `src/styles/`) and group them by the
  role they mark (title over body, selected over resting, label treatment). Under
  `.window--windows`, give each role the Segoe weight that keeps it distinct from its
  neighbour, for example 500 → 600 where it marks a title over 450 body text.
- Scoped overrides only; no edit to the macOS values.
- Check DL-4 first: if a DL rule names these weights, the Windows mapping is a DL amendment
  and needs owner approval.
- Proof without a device: a test (or Playwright render with `.window--windows` forced) that
  reads the computed `font-weight` of each role and asserts every Windows value is one of
  400 / 600 / 700 and that neighbouring roles differ.

## macOS guarantee

Task 1 only appends after faces every Mac has. Task 2 only adds rules under
`.window--windows`.

## Verification

`npx tsc --noEmit`, the touched suites, `scripts/design-language.test.ts` if CSS carrying DL
citations changes, and the computed-weight check above. Glyph rendering on Windows stays
unverified (spec, "Verification without a device").

## Handoff

2026-09-30. Both tasks implemented by Sonnet 5.5 (task 2 was meant for Opus; the owner's
"Sonnet executes, Opus reviews" won, and Opus 5.5 was the taste gate). Review round 1 (Opus 5.5):
Needs fixes, 0 Critical, 5 Important. Fix round 1, scoped re-review (Opus 5.5): all Important
addressed; only Minor items open.
Branch `feat/windows-parity`, worktree `spacevibe-deck-worktrees/windows-parity`.

Commits: task 1 — `00efe08`, `30a6446`, fix `4ddb764`; task 2 — `7e8006f`, `f8aeb31`, fix `e7ab64a`;
DL — `cf0ef3e` (adds DL-4.6), `15b4373` (tightens it). The two DL commits are owner-gated (D14):
approve or `git revert` them together; everything else stays green without them.

What shipped: `monoFontFallback()` (`src/settings/mono-font-fallback.ts`) adds `"Cascadia Mono",
Consolas` on Windows only — a first version that appended them to `FONT_FALLBACK` changed macOS
glyph fallback (Hebrew/Arabic/Braille widths measured on a Mac with Cascadia installed), so
`FONT_FALLBACK` is byte-identical to `a22f420`. The picker offers the two faces on Windows only,
leading that list. `src/styles/21-windows-weights.css` maps every collapsing weight site
(74 declarations incl. `font:` shorthand; the spec's "about 70" was right) onto 400/600/700 under
`.window--windows`; `src/styles/windows-weights.test.ts` + `css-weight-sites.ts` is the guard that
fails when a maintainer adds an uncovered weight.

Observed: `npx vitest run src/styles/css-weight-sites.test.ts src/styles/windows-weights.test.ts
scripts/design-language.test.ts` 70/70 (implementer and Opus re-reviewer); font suites 124/124;
`npx tsc --noEmit` exit 0 (controller and reviewer). macOS: no existing CSS line changed (only
one `@import`), macOS computed weights identical to base across 127 selectors in headless
Chromium (implementer), `FONT_FALLBACK` and the Monaco strings identical to base (reviewer's
own run). Not run: full `npm test`, `npm run build`.

Unverified (no Windows device): how Segoe UI renders through DirectWrite (the 500/510 collapse is
modelled with `@font-face`), whether Cascadia Mono exists on Windows 10, the real canvas font
detection of the picker.

Deferred Minor: DL-4.6's enforcement sentence is a little broader than the guard (weights set
through `var()`/`calc()` inside a `font:` shorthand, and `@keyframes` bodies, are not caught); the
liveness test `names only classes a shipped component renders` is a substring check; two comment
lines in the ledger state the modelled 500/510 split as fact; the create-workspace header label
(500→400) and field caption (520→600) are a rung apart on Windows but nearly equal on macOS.
Out of scope: DL-27.23 still describes a `.asr-wt__name` (450) branch that no component renders.

SHAs above were rewritten on 2026-10-03 when the branch was rebased onto `main` (`f11d896`); the pre-rebase SHAs are in `2026-09-30-windows-parity-doubts.md`.

Rebase follow-up 2026-10-03: `main` added two weight sites (`.asr-cluster__count` 560, named `.asr-card__row[data-named] .asr-card__name` 600) that the guard caught after the rebase; `b36e577` gives them Windows decisions (600 and 600, the named one mirrored beside the rule it refines).

Final-review fix 2026-10-03 (`366c6d9`, own `docs(dl)` commit): DL-4.6's enforcement sentence now lists what the guard does not read — a `var()` or `calc()` in the weight position of a `font:` shorthand (read as the size, so it reads as 400), a weight inside `@keyframes`, and a weight set from script or an inline style. Also noted by the final review: portalled surfaces (`.space-card`, the tab-strip menu) render outside `.window`, so the `.window--windows` ledger lines never reach them; today they use 600/400 so no decision is owed.
