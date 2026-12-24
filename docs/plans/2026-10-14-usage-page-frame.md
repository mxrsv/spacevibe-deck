# Usage page frame

- **Started:** 2026-10-14
- **Status:** **Historical — completed 2026-10-15.** Merged to local `main` as `223c941f`
  (frame + specimen), `56319159` (wiring) and `041314be` (CHANGELOG). Shipped to `origin/main`
  through [#50](https://github.com/mxrsv/spacevibe-deck/pull/50) (merged 2026-10-15) with the
  cover fixes; the one-background follow-up is
  [#51](https://github.com/mxrsv/spacevibe-deck/pull/51). Owner approved the specimen by eye on
  2026-10-15.
- **Spec:** [usage details page](../specs/2026-10-14-usage-details-page.md), R1–R4
- **Checkout:** worktree and branch `feat/usage-page-frame`, removed after merge.

## Approach (A: overlay that leaves the rail)

Add `usageOpen` beside `settingsOpen` (`src/chrome/events.ts:75`), a `UsagePage` mounted next
to `<SettingsScreen>` in `src/ui/app.tsx` (near line 2764), an action `open-usage` in
`ACTION_REGISTRY`, and a "Details" control in the dock tab. Reuse `UsageBody variant="screen"`
and the `.usage-screen` CSS in `src/styles/12-usage.css` that still exist from the 2026-08
screen; do not build a new shell.

## Decisions that must be settled before coding

1. **Self-strand trap.** A ranked overlay opened by a `pane`-tier action blocks its own close
   (documented in `toggle-usage`'s comment). `open-usage` takes `scope: "always"` like
   `toggle-settings`, or Back/Escape route around the guard. Pick one and state its tier
   relative to Settings (`TIER_RANK`, `action-registry.ts:42`).
2. **Polling ownership.** `startUsagePolling` is a no-op when running, and `stopUsagePolling`
   stops it unconditionally (`src/usage/usage-store.ts`, not reference-counted). Dock tab and
   page both call them, so closing one freezes the other. Add a ref-count (as
   `agent-limits-store.ts` does) or give the polling a single owner.
3. **The rail stays live.** Decide what clicking a rail card or tab does while the page is open
   (t3code closes the page and navigates). Decide whether the Tab focus trap
   (`SettingsScreen`, `trapTab`) includes the rail.
4. **Where it mounts. Decided (owner, 2026-10-14): the rail stays visible.** No layout change
   is needed. `.usage-screen` (`src/styles/12-usage.css:10-17`) is `position: absolute; inset: 0`
   inside the stage, "full-bleed over the stage… meets the sidebar's hairline", so it already
   leaves the rail. Settings was switched to `position: fixed` on 2026-08-19 to cover the whole
   window (`src/styles/11-settings-screen.css:66-75`); this page deliberately does not follow
   that change. Mount it inside `<main>` beside `<SettingsScreen>`. Read
   [Layout and CSS](../internals/traps.md#layout-and-css) first (no `box-sizing` reset, `#root`
   `overflow: clip`). Still an owner question only if the mount turns out to need a change to
   the shell grid (`02-shell.css`); then stop and ask.
5. **Escape contract.** Follow `SettingsScreen`: Escape belongs to the innermost owner (xterm,
   fields with a draft); only an unclaimed Escape closes. t3code also blurs the focused control
   first.

### Settled 2026-10-14 (agent proposal; owner reviews with the specimen)

1. **Tier.** `open-usage` is `scope: "always"` (as `toggle-settings`, `toggle-mission-control`),
   with its own preflight in `App`: refuse over board, modals, Mission Control and a Settings
   screen (opening Settings closes the page instead). While open the page pushes
   `TIER_RANK.settings` (20) in `openOverlayRanks()`: pane chords behind it are blocked, while
   board/modal-tiered actions (`new-tab`, `save-preset`) stay live. Turned down: tier `"pane"`
   (self-strand trap) and rank 30 (would block `new-tab` for no gain).
2. **Polling.** Ref-count `startUsagePolling`/`stopUsagePolling` like `agent-limits-store.ts`;
   the poll runs while count > 0. `UsagePage` stays lifecycle-free like `UsageBody`; `App` owns
   an effect keyed on `usageOpen`. Turned down: single owner (the dock tab and the page are
   both legitimately mounted at once).
3. **Rail stays live.** A rail card, pane chip, strip tab or new-tab closes the page
   and then navigates, through the same non-focusing dismiss `runAttentionFocus` uses for
   Settings/board. No Tab trap: it would lock out the rail the user can still see.
4. **Mount.** Inside `<main>` beside `<SettingsScreen>`, in the rectangle of `.stage__surface`
   (`top: var(--frame-h)` under the strip, `right: var(--stage-inset)` beside an open dock), so
   the strip and rail stay uncovered and an open dock keeps showing its summary. This refines the
   original "`inset: 0`" reading: covering the strip would hide the tabs the rail-click rule
   relies on and the Windows caption inset. No shell-grid change (`02-shell.css` untouched).
5. **Escape.** `SettingsScreen`'s contract: `.xterm` keeps its Escape, otherwise blur the
   focused control, then close. Focus returns through `restoreFocusAfterSettings`.

### Progress

- 2026-10-14: worktree `../../spacevibe-deck-worktrees/usage-page-frame`, branch
  `feat/usage-page-frame`, commit `25bf17dc`: `UsagePage` shell + `.usage-screen` CSS rewrite +
  gallery section `usage page` (task 6) + `usage-page.test.tsx`. **Not wired into the app.**
  Waiting for the owner's eye review of the specimen before tasks 2-5 and 7.
- 2026-10-15: owner approved the specimen. Wired in the same branch (second commit after
  `25bf17dc`): `open-usage` (registry, ⌘⇧R / Ctrl+Shift+R, View menu, seam in `tab-manager`),
  `usageOpen` rank in `openOverlayRanks` with chrome-scoped dock actions exempt, ref-counted
  poll, `UsagePage` mounted in `<main>`, dock Details control, docs (DL-16.8, user, internals).
  Tasks 2–7 done except the `CHANGELOG.md` entry, which is written on `main` at merge time.
  **Not merged**: primary `main` holds another session's uncommitted work, and merge needs the owner.
- E2E (Electron, `playwright-core`, isolated userData, scratch scripts in `/tmp/usage-e2e`): Details
  → page, focus on Back; Escape and Back close and return focus to Details; ⌘⇧R from the terminal
  opens, Escape returns focus to the terminal; menu item `open-usage` (accel Command+Shift+R)
  opens; ⌘D blocked while open and works after; dock closed with ⌘⇧J while open keeps the page and
  the poll (`usage_snapshot` 1 → 4 over 11 s); rail card click closes; Settings closes the page and
  the page reopens after; three open/close cycles left the same `.xterm` node, same width and
  `resize_pty` count 3 → 3.
- Not covered: strip-tab click, new-tab quick picker, browser tab under the page, Windows.
- Wiring touched, beyond `app.tsx`: `openOverlayRanks`, `overlayCoversPane`, `missionControl.blocked`,
  `runAttentionFocus` overlays, the browser panel's `panelObscured`. Read each before editing.

## Tasks

1. Settle decisions 1–5 above; record the answers here.
2. Registry action `open-usage` plus menu entry; update the registry-derived menu tests.
3. `usageOpen` signal, `UsagePage` shell, mount in `app.tsx`, close handling, focus return.
4. Polling ownership change from decision 2, with tests for dock-closes-while-page-open and the
   reverse.
5. Dock "Details" control (DL-23 tooltip rules; minimal text per owner preference).
6. Gallery specimen of the page frame for owner eye review **before** wiring (R7: gallery
   imports flow app → gallery only). Owner approves by eye.
7. Docs: update `DESIGN-LANGUAGE.md` §16 and the DL-19.7 text that says Usage opens no
   overlay; `CHANGELOG.md` at merge time on `main`.

## Verification

- Pre-push set from `AGENTS.md`: tests beside changed files, lint on them, `scripts/` and
  `src/styles/` policy suites.
- **E2E gate applies** (new UI flow): drive the running Electron app with `playwright-core` and
  an isolated `userData`; walk Details → page → Escape, menu entry, shortcut, rail click while
  open, dock closing while page open. Assert no pane unmount and no PTY resize event across
  open/close. Report each flow.

## Handoff

**2026-10-15 — merged.** Rebased onto `ece59f72` without conflicts; the rebase broke one gallery
literal (`UsageBucket.repo` from the scanner plan), folded into the specimen commit. After the
rebase: renderer and main typechecks clean, sibling tests 156/156, `scripts/` + `src/styles/` +
`electron/usage` 391/391, oxlint exit 0. E2E stages 2 and 3 re-run on the rebased build: F1–F10
and N1 (same `.xterm` node, `resize_pty` 3 → 3) all pass. The primary checkout's uncommitted
edits to `DESIGN-LANGUAGE.md`, `section-registry.ts` and `14-dock.css` were set aside, `main`
fast-forwarded, and the edits re-applied by a clean three-way merge.

Still open: E2E for strip-tab click, new-tab quick picker, browser tab under the page, Windows.
The page *content* (per-repo view) is the `usage-page-content` session's work.

**2026-10-15 / 2026-10-16 — owner follow-ups and shipping.** Three owner decisions landed as
`b71f8c19` (the page covers the dock, which is inert while covered), `644f911b` (it covers the
stage strip and goes full-bleed like Settings) and `8f4603cf` (page and Settings on `--bg`).
They and the scanner/frame commits were cherry-picked onto `origin/main` as #50, because local
`main` diverges from origin; #50 also carries `cd3b922f` + `e99c432d`, which fix the Windows
caption colour `8f4603cf` left stale on Settings. `96f6a304` (local) / #51 moves the stage gutter,
dock and diff column to `--bg` and drops `dockPainted` from the caption-overlay state; the spec
records R2's amendment and R7 (`aef01d99` local, in #51).

Verified 2026-10-16:
- Acceptance "per-repo totals sum to the machine total" on the owner's real corpus (scratch
  `tsx` script over `scanAll` → `buildUsageTimeline` vs `buildRepoTable(reposFromBuckets(...))`,
  3210 buckets): tokens equal and cost equal to 4 decimals for today, 7d, 30d and all
  (all: 98 repos, $8127.0411).
- Electron, isolated `userData`, page open: the head is `-webkit-app-region: drag` with Back
  `no-drag`; collapsed sidebar (`data-sidebar-collapsed="column"`) puts Back at x=95, clear of
  the 78px lights; every strip control's centre hit-tests to the page, so no strip tab is
  clickable under it.

Still open: a real window drag by the page head (owner, by hand), Windows, the new-tab quick
picker and the browser tab under the page. Wiring the tiles into the page (`1ed82d26`) is on
local `main` only — the content session's to ship.
