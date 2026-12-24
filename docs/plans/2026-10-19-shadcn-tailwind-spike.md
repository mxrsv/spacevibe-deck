# B0a spike: Tailwind and shadcn-style primitives on Preact

Record: Active task plan
Spec: [2026-10-17-settings-theme-overhaul.md](../specs/2026-10-17-settings-theme-overhaul.md) (BASE-6 to BASE-8, slice B0a, decisions 11 to 13)
Worktree: `/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/spike-shadcn-tailwind`, branch `spike/shadcn-tailwind` from `origin/main` (`9d460744`). Throwaway: never merged. Only measurements and a written verdict leave it.

## Approach (slow and sure, decision 5)

One reviewed step at a time; each step is measured before the next begins. A red step stops the spike and the owner is asked (spec gate).

1. Baseline on untouched `origin/main`: renderer bundle size (JS, CSS), `src/styles/` and `scripts/` suites.
2. Tailwind alone: build-time plugin, utilities in a cascade layer below Deck's stylesheets, preflight off, theme mapped to Deck tokens. Measure bundle and CSS delta; run the policy suites; confirm nothing existing changes (screenshot diff of Settings).
3. `clsx` and `class-variance-authority`: size delta only.
4. One headless primitive through `preact/compat` (dialog or popover): focus trap, portal, controlled state, IME, in the packaged Electron app (`test-deck-app`).
5. List the shadcn defaults that break DL-1.2 to 1.4 in the copied source.

## Pass criteria

- Existing styles unchanged with Tailwind present; policy suites pass or fail only on a named, fixable rule.
- Bundle and stylesheet delta recorded and reported to the owner.
- The headless primitive works in packaged Electron, or the spike names exactly what fails.

## Progress

- [x] Step 1 baseline (`origin/main` `9d460744`): JS 8,334,832 B, CSS 291,539 B (gzip 2,256,377 and 46,208); main chunk `index-*.js` 1,388,143 B; `src/styles` and `scripts` suites 22 files / 330 tests pass.
- [x] Step 2 Tailwind v4 (`@tailwindcss/vite`), `tailwind.css` with theme and utilities imported into layers, no preflight, about 80 representative utilities via `@source inline`: CSS +27,511 B raw (index CSS 211.66 to 239.17 kB, gzip 34.13 to 39.74 kB), JS +0. Four gallery sections (`rows`, `matrix`, `popovers`, `explorer-changes`) render pixel-identical with and without it (`compare -metric AE` = 0, run-to-run noise also 0). Policy suites still 22 / 330 pass; `tsc` clean. Side effect: 59 `@property --tw-*` registrations, which sit outside layers (inert, but global).
- [x] Step 3 `clsx` + `class-variance-authority`: 1,029 B raw, 570 B gzip.
- [x] Step 4 Radix `dialog`, `switch`, `select`, `popover` through the `preact/compat` alias, in Chrome and in Electron's Chromium (dev server, not the packaged `file://` build). Size, esbuild with preact external: dialog 41,978 B (14,245 gz), switch 13,734 (5,148), popover 70,836 (24,982), select 94,343 (32,495); all four together 105,745 raw, 36,052 gz. Behaviour: portal, focus move in, focus trap, Escape, controlled close, focus back to the trigger, switch by click and Space, select value, popover open all pass.
- [x] Step 5 shadcn defaults against DL-1.1 to 1.4, below.

## Findings that shape B0b

- **`asChild` needs `forwardRef`.** A wrapper component that does not forward its ref breaks Radix focus return (`TypeError: _a.focus is not a function`, twice) and left the popover anchor undefined. With `forwardRef` from `preact/compat` both pass. Every copied component forwards its ref.
- **Effects are deferred under Preact.** An Escape pressed in the same frame as a popover opening, after a Select had been used, was ignored; with 50 ms it closes. Acceptable, but a real difference from React.
- **Native `<select>` stays (DL-1.4).** Radix Select works but costs 32 kB gzip and breaks the rule; B0b uses a native select under a styled pill. Skip `@radix-ui/react-select`.
- **DL-1.2:** copied source must drop `transition-all`, `animate-spin`, `animate-pulse` and any looping animation; `animate-in`/`out` need tw-animate-css, which is a further dependency, so write the few open/close transitions by hand with `transform`/`opacity` under 300 ms.
- **DL-1.3:** shadcn puts `shadow-xs/sm/md/lg` on button, input, popover, dialog and select; remove them and use a background step plus a 1px line. Overlays use a plain colour, not `backdrop-blur`. Focus rings use `ring` (a zero-blur spread), which is not blurred but is not the documented hairline either: decide whether to keep it or write `outline`.
- **DL-1.1:** needs a rewrite in the commit that adds the first dependency (Tailwind, `clsx`, `class-variance-authority`, and Radix packages if the owner takes them).
- **Not tested:** IME composition in a Radix input, the packaged `file://` build, Windows, a Select or Dialog inside the real Settings screen, and Tailwind with the real Deck token map.
- **Port trap:** a vite already listening on 5181 belonged to another worktree; the first screenshot comparison ran against it and was discarded. The valid comparison ran on 5190 after checking the listener's cwd.

## Verdict for the owner

No criterion failed. Tailwind is inert for existing screens, costs about 5.6 kB gzip of CSS at roughly 80 utilities, and Radix dialog, switch and popover run on Preact. Recommended B0b scope: Tailwind, `clsx`, `class-variance-authority`, Radix dialog and popover (about 39 kB gzip), and a hand-written switch, not Radix Select. Owner chooses between that and a plain-CSS primitive layer with no Radix (decision 12).

## Handoff

Spike branch `spike/shadcn-tailwind` is committed locally in its worktree and is not pushed or merged. Remaining: owner reads the verdict; B0b plan comes after.
