# Landing redesign — plan

Record: Active task plan, started 2026-10-12. No spec yet: requirements are the owner's
conversation decisions below; promote them to `docs/specs/` once the open decisions are answered
(see [Open decisions](#open-decisions)). Takes over slice 2 ("panels 01–07 + EN/VI copy") of
[2026-10-12-landing-stage-sync.md](2026-10-12-landing-stage-sync.md).

Checkout: worktree `../../spacevibe-deck-worktrees/landing-standout`, branch `feat/landing-standout`
(pushed to `origin`), cut from `origin/main` `fb54e5c1`. Local `main` diverges from `origin/main`
and still carries the older hero, so this work ships from `origin/main`, never from local `main`.
Worktree count is over the three-worktree limit (six on 2026-10-12, most not this task's); this
one is reused for every slice and removed after the last.

Baseline (2026-10-12): `origin/main` is `4e73f212`; the branch is 2 behind and 2 ahead
(`bca7d14b` docs, `d9224fb5` Chapters). Upstream added the 2.10 hero (`7965ce86`) and a new OG
cover (`4e73f212`); the only file both sides touched is `marketing/landing-prototype/src/main.js`
(the peer session's `git merge-tree` showed a clean textual merge, not built).

Dev server (stopped by the owner 2026-10-12; restart from the worktree):
`./node_modules/.bin/vite marketing --host 127.0.0.1 --port 5191 --strictPort`, then
`http://127.0.0.1:5191/landing-prototype/`. Check the listening PID's cwd before giving a link.

## Goal

Redesign the whole landing so every section after the hero speaks the language the owner chose
on 2026-10-12, reads as its own band at thumbnail size, and shows only what the shipped app does.

## Decisions so far (owner, 2026-10-12)

1. **Chapters, not stacked panels.** Features sit in full-bleed chapters on alternating grounds
   (ivory paper → gold-lit black → painting → dark finale); no two neighbouring sections share a
   value. Bento and Scroll story were built and turned down.
2. **Widgets, not app windows.** A feature is one glanceable fact with no window chrome; the hero
   holds the page's only app window. "Too many app stages" was the objection to round 2.
3. **Minimal text.** A title per widget; the long body rides in the tooltip.
4. **Neither the Agent Board (retired 2026-09-28) nor Mission Control (slated for removal) is
   advertised.**
5. **Patterns this replaced:** "one dark value from top to bottom", "one picture at full strength
   per page" (Keep stands on the `valley` plate), "one sentence + one app window per feature".
6. **Bold, whole-page review.** Small treatment tweaks read as "no change"; candidates are judged
   on a whole-page contact sheet, not element crops.

## Open decisions

- **D1 Hero scope — answered (owner, 2026-10-12): A.** Chapters combine with the 2.10 hero as
  rebuilt; S5 only harmonizes spacing, the topbar and the hand-off into the first chapter.
- **D2 Features / "filter".** The first ask of 2026-10-12 — a Features section, possibly with a
  category filter — was never answered. Fold it into S3 as a filterable index of the features
  that have no widget, or retire it.
- **D3 `vi` copy on the main page.** Only `messages.en` renders on `/`; `vi` is live on
  `/changelog` and `/feedback` (`locale-state.js`). Drop the main-page `vi` keys (panels,
  chapters, stats) or keep them.
- **D4 Spec.** Promote "Decisions so far" + acceptance into a committed spec, as the navigation
  rail refresh did, once D1–D3 are answered.
- **D5 Ship order.** Recommended: ship Chapters first (S1) rather than hold one branch for the
  whole redesign.

## Surface inventory

| Surface | State on the branch | Stale or missing | Slice |
| --- | --- | --- | --- |
| Topbar | unchanged | not reviewed against the chapter language | S6 |
| Hero | 2.10 window, approved (upstream `7965ce86`) | none; scope per D1 | S5 |
| Demo loop | 10s video + poster | card-era recording directly under the new hero — most visible stale surface | S2 |
| Chapters (Watch / Launch / Keep) | 6 widgets, built and pushed | rail tooltip (`panelRailBody`) describes the retired checkout card; catalog body's Settings → Agents wording predates 2.4; widgets use the old `--sg-*` palette, the hero now uses the 2.10 tokens (`appwin-tree.css`) | S1, S3 |
| Features with no widget | — | Dev servers, Changes/diff, Explorer, session history (and Quick Launch / Install once released) | S3 (D2) |
| Finale | proof cards, typed proof terminal, shortcut chips, CTAs | old dark list language; shortcut chips all exist in `docs/user/keyboard-shortcuts.md` | S4 |
| Footer | unchanged | not reviewed | S4 |
| Release modal | unchanged | not reviewed | S6 |
| `/changelog`, `/feedback` | own styles, EN/VI toggle | not reviewed | S6 |
| OG cover | re-shot upstream for the 2.10 hero | re-shoot only if D1 = B | S7 |
| Dead code | — | `styles/scenes.css` (~1,482 lines), `tour.css` panel block (~79–326), the scenes' `frame()` renderers. Keep `marketing/stage/`: the video imports `stage/brand.js` and `stage/stage-data.js`, and the hero imports `renderStageAgentMark`, `deepFreeze` and `stagePanes` from `stage/appwin.js` / `stage/stage-data.js`. | S1 |

## Slices

The first row not `Done` is the next work.

| # | Slice | Deliverable | Gate | Status |
| --- | --- | --- | --- | --- |
| S0 | Rebase | `feat/landing-standout` rebased on `origin/main` (`main.js` import conflict) | verification set below green | Done 2026-10-12 (`58b45765`) |
| S1 | Ship Chapters | dead code removed; rail tooltip + catalog copy match the app | owner eye review, then **owner approval to push `main`** (deploys) | Done 2026-10-13 (`origin/main` `f03dc8ca..5590168a`, live on deck.spacevibe.dev) |
| S2 | Demo loop | hidden for now (`SHOW_DEMO_LOOP = false`, `2ee2a3b4`); later: re-record on 2.10, replace with a widget beat, or drop | owner pick on the dev server | Next (hidden meanwhile) |
| S3 | Chapters content | widget kit on the 2.10 tokens; widgets for the uncovered features; D2's outcome | contact sheet, owner pick | Todo |
| S4 | Finale + footer | closing band redrawn in the chapter language, one primary CTA | contact sheet, owner pick | Finale live 2026-10-14 (`origin/main` `b10004dc..6324f1ec`); footer not reviewed yet |
| S5 | Hero hand-off | per D1 (A: spacing/transition; B: restyle) | contact sheet, owner pick | Todo |
| S6 | Topbar, modal, subpages | `/changelog`, `/feedback`, release modal aligned | contact sheet | Todo |
| S7 | Hardening + ship | 375/768/1440 pass, reduced motion, CSS weight, OG cover if needed, `landing-sync` report clean | owner approval to push `main` | Todo |

Visual slices (S2–S6) build their candidates side by side behind a dev-only `?variant=` switcher
(the pattern used for Chapters), then promote the pick and delete the rest before committing.

## Verification (every slice)

- `npx vitest run marketing/landing-prototype`. Neither formatter nor linter gates this tree:
  `.prettierignore` lists `marketing/**` (a plain `prettier --check` there passes vacuously) and
  oxlint ignores it too.
- `npm run build:landing`.
- Motion-on scroll through the page at 1440×900 and 375×812 (Playwright, scratch script): every
  `.tour [data-reveal]` reaches opacity 1, no horizontal scroll, no page errors, `#features`
  exactly once, `.tour .a-appwin` = 0.
- Whole-page contact sheet at 1440 (and 375 where layout changes), looked at before it is sent.
- The pre-push hook skips pushes that touch only `docs/`, `marketing/` or `*.md`
  (`.githooks/pre-push:27`), so it proves nothing for this branch; the commands above are the gate.
- From S1 on, the ship gate also runs the `landing-sync` skill (on `origin/main` since `a577333c`).

## Operating contract

Approved by the owner on 2026-10-12. Run each slice's tasks and gates without asking again.
Implementation runs in subagents on **Sonnet 5.5 at `xhigh` effort** (owner, 2026-10-12); the
orchestrating session writes their briefs, spot-checks their evidence and keeps this plan. Stop
only for:

- a visual pick (always the owner's, by eye);
- copy that makes a product claim (new feature wording, numbers);
- any push to `main` — it deploys deck.spacevibe.dev;
- an edit outside `marketing/` other than landing-related docs;
- a new dependency.

Landing-only changes carry no `CHANGELOG.md` entry (precedent `ceee0e7e`, `7965ce86`). Commit with
`git commit -- <paths>`; push the branch after each slice. A rebase rewrites only this task's own
branch, so it is pushed with `--force-with-lease`; `main` is never force-pushed.

## Handoff

**2026-10-14, the finale is in production (owner: "redeploy to production").**

- **Deploy:** `origin/main` fast-forwarded `b10004dc..6324f1ec`. The pre-push hook skipped,
  since only `marketing/` changed.
- **Checks on the commit:** GitHub `landing-check` passed; Vercel Production deployment
  `7060964889` reached `success`.
- **What deck.spacevibe.dev serves:**
  - The bundles `landing-DNq7o2vd.js` and `landing-DeDSGzGq.css`, the same files as the local
    build.
  - The prerendered HTML contains `finale__band`, and no proof terminal or SmartScreen text.
- **Live probe at 1440 and 375:**
  - One `.finale` with 3 cells; no old terminal or chips; no SmartScreen note.
  - The disclosure is visible, and the privacy link is `/privacy`.
  - 0 unrevealed blocks, no horizontal scroll, no page errors.
  - The macOS button is primary and points to the v2.10.0 `.dmg`.
  - Screenshot: `/tmp/deck-landing-layout/s4/live-1440.png`.
- **Dev server 5191:** stopped.

The branch `feat/landing-standout` now equals `origin/main`, and the worktree is kept for the
next slices. Next: the footer (rest of S4), S2 or S3, at the owner's pick.

**2026-10-14, the finale is committed on the branch.** The owner approved candidate 1, and
that approval covers its shortened analytics line, the OS-detected primary download and the
dropped SmartScreen note. A Sonnet 5.5 `xhigh` subagent promoted it into
`src/tour/finale.js` and `styles/finale.css`, using BEM `.finale__*`. It deleted the other
candidates, the `?finale=` switch, the proof terminal (`stage-states.js`), the shortcut chips,
the old finale CSS in `tour.css` (562 → 225 lines), `.a-cta-note`/`.a-cta-tag`, and the
copy keys `sc*`, `proofLocalBody` and `winUnsignedNote`.

- **Commit:** `6324f1ec` `feat(landing): redraw the closing band as chapter-scale proofs`, on
  `b10004dc`. It was pushed to `origin/feat/landing-standout` with `--no-verify`.
  - The hook diffed against the old remote branch `5590168a`, so it also ran on the Tauri
    removal commits.
  - It failed twice on `scripts/` timing suites (timeouts, `exit null`, `kill EPERM`) at load
    average about 210 on 12 cores, with a different failing set on each run, including the four
    files run alone.
  - The commit touches only `marketing/`, which the hook skips.
  - CI on the parent `b10004dc` passed.
- **Checks rerun by the orchestrator:**
  - vitest: 50 passed / 2 skipped.
  - `build:landing`: OK.
  - Pixel diff of the plain URL against the approved `?finale=1` shots: 0 px at 1440. At 375,
    1.8% at `-fuzz 4%`, all from a 1px sub-pixel crop offset and gradient dither, with no
    visible change.
- **Checks reported by the subagent:** motion-on probe at 1440 and 375 clean; `#features` 1;
  `.tour .a-appwin` 0; under a Windows UA, Windows is primary.
- **`.vercelignore`:** `!/marketing/landing-prototype` keeps the new files.

Not on `main`, so not deployed; shipping waits for the owner's push approval. Raised, not done:
`src/telemetry/payload.ts:6` still says the landing may `cat` the file, which nothing does now.
`PRIVACY_URL`'s dev path must follow `vercel.json` when the notice date moves.
Next: the footer (rest of S4), or S2/S3 per the owner.

**2026-10-14, S4 started out of order.** The owner asked for the finale ("Your shell, intact.")
directly: too much text, no layout of its own. Worktree fast-forwarded to `origin/main`
`b10004dc`; dev server on 5191 from the worktree. Three candidates behind `?finale=1..3`
(uncommitted, `src/tour/finale-candidates.js` + `styles/finale-candidates.css`), built by a
Sonnet 5.5 `xhigh` subagent: 1 Receipts (title at chapter scale + stat-band cells), 2 session
as type (no window, margin annotations), 3 poster + gold dock; 4 "trim only" (today's layout with
the cuts below, the owner's control for "is cutting enough?"). All drop the shortcut chips, keep
the analytics disclosure as visible text (new `proofLocalNote` + `/privacy` link — product-claim
copy, owner approval owed) and make the CTA OS-detected primary like the hero, which reverses the
2026-08-20 "no primary" call for the finale (owner's eye approval owed). Footer untouched.
Built and waiting on the owner's pick. Finale height at 1440/375, against today's 946/1466:
1 = 1165/882, 2 = 1076/907, 3 = 791/708, 4 = 956/1127. Checks: vitest 50 passed / 2 skipped,
re-run by the orchestrator. The subagent also reported `build:landing` OK, and its motion-on
probe at 1440 and 375 found no page errors, no horizontal scroll, every reveal finished, and the
download anchors retargeted. Under a Windows user agent, Windows becomes the primary button and
the SmartScreen note sits only under it. New `PRIVACY_URL` in `site-urls.js`: `/privacy` in
production, `/privacy/2026-10-08/index.html` in dev, which returns 200. Screenshots are
`/tmp/deck-landing-layout/s4/c{1..4}-{1440,375}-{finale,full}.png`. Known issues: in 1,
`$SHELL -l` reads like `-1` in SF Mono at display size; on phones, 2 hides the box-drawing step.
After the pick, promote the winner into `index.js`/`tour.css`, delete the candidate files and
the `?finale=` switch, then commit.
Owner round 1 on candidate 1 (2026-10-14): the SmartScreen note is removed from every candidate
(`?finale=0` keeps it; the `winUnsignedNote` key stays). Candidate 1's CTA band now has even
padding that hugs the row: at 1440, 327.5 → 136px (40 above and below); at 375,
299.7 → 208px. vitest 50 passed / 2 skipped. The probe found no errors, no horizontal scroll and
no unrevealed blocks. Screenshots: `/tmp/deck-landing-layout/s4/r2-*`.

**2026-10-13, S1 shipped (owner approved the deploy and picked: option 4 light, fold the hero
in, surfaces title fix, OG re-shoot).** Sonnet 5.5 `xhigh` subagent folded the hero into the
branch, evidence spot-checked: `ddbb4157` lit stage instead of the painting (the peer's
uncommitted no-painting patch + option 4: window 68rem, white cone + tight gold halo, 64px gap,
`min-height: 100svh` deleted, `--plate-image` + `mist.webp` deleted), `8f95aff5` Pause control
removed (beat still stops off screen, hidden tab, reduced motion), `1be4fd2b` surfaces title
"Files, usage and session history sit beside your terminals.", `8a30f6fc` OG cover re-shot.
Hero pixel diff against the approved `?hero=4` preview: 0 px at 1440 and 375.
`origin/main` fast-forwarded `f03dc8ca..8a30f6fc`; the Landing workflow passed, but **Vercel
failed**: `.vercelignore` whitelists the app files the landing may read, and the widgets
(`1fbddf0e`) import launch/resume/install/usage modules it did not list — every Vercel build
since 1fbddf0e had failed, masked by the prerender plugin's ENOENT. `5590168a` lists the 10
missing files (closure taken from the build's own module graph); a build of exactly the files
`.vercelignore` keeps reproduced the failure before and produced the local bundle after.
Pushed `8a30f6fc..5590168a` (pre-push hook 299 passed). Production verified 2026-10-13: Vercel
Ready, deck.spacevibe.dev serves `landing-hSzZwX3E.js` / `landing-CYbWvraK.css` (= local build),
`og-cover.png` byte-identical; live page at 1440 and 375: chapters `paper,gold,plate`, 6
widgets, demo loop / pill / Discord / Pause / painting all 0, window 1088px, new surfaces title,
nothing unrevealed, no horizontal scroll, no errors. A peer then pushed `54eb17c4`, `b10004dc`
(Tauri removal) on top; its Vercel production deploy is Ready too. Dev servers 5191/5193
stopped; scratch copy deleted. Out of scope, raised: a new `src/` import from `marketing/`
still fails only on Vercel — a guard test comparing the landing's imports with `.vercelignore`
would catch it in CI. The peer worktree `landing-no-painting` (port 5197) still holds the
now-shipped no-painting patch uncommitted; that session should drop it.
Next: S2 (demo loop). Open: D2–D4.

**2026-10-13, owner review on localhost; hero restyle in preview only.** Branch: `de0d436d`
`feat(landing): drop the Discord link from the top bar`, `94b29535` `feat(landing): drop the
release pill above the headline` (the Changelog link now shows on phones too; release colours,
`newBadge`/`releaseLabel` copy and the `data-release-label` rewrite + its test removed). Pushed,
`origin/main...HEAD` = `0 7`. Checks: vitest 50 passed / 2 skipped (one test went with the label
code); `build:landing` ok; topbar 1440 = Deck, Changelog, Feedback, GitHub, Download; 375 = Deck,
Changelog, Feedback, no overflow.
Hero: a peer session holds an uncommitted "no painting" hero in worktree `landing-no-painting`
(port 5197). The owner wanted both together, so a scratch copy at
`/tmp/deck-landing-layout/combined/site` (port 5193) = this branch + the peer patch +
`styles/hero-glow-candidates.css` behind `?hero=1..5`. Owner direction so far: window 56rem →
68rem; light behind it — options 4 (white cone on top + tight gold halo) and 5 (white cone + white
halo, thin gold edge); bottom and sides hug the window, only the top spreads; gap under the window
trimmed to `clamp(3rem, 7vh, 4.5rem)`; hero `min-height: 100svh` dropped (it left a dark band on
phones once the pill was gone — on the branch alone that band still shows at 375); **Pause button
removed** (owner, twice, after the WCAG 2.2.2 trade-off was put to them; the beat still stops off
screen, in a hidden tab and under reduced motion). Waiting: owner's pick of 4 vs 5, and where the
hero lands (recommended: fold the peer's no-painting patch + this restyle into this branch, the
peer session stops editing the hero). GitHub's unauthenticated API hit its 60/h limit from the
verification runs (403 until 00:26), which hides the downloads cell and shows "—" — not a defect.

**2026-10-12, owner: hide the demo loop for now.** `2ee2a3b4` switches it off in
`src/tour/index.js` (`SHOW_DEMO_LOOP = false`); module, CSS, test and assets stay, and no video or
poster is fetched. Pushed on the branch (`origin/main...HEAD` = `0 5`). Checks: vitest 51 passed /
2 skipped; `build:landing` ok; verify-final at 1440, `?variant=0`, 375 unchanged apart from height
(1440: 5833 → 5167); hero hands straight to Watch, screenshots `/tmp/deck-landing-layout/s1c/`.
Ships with S1.

**2026-10-12, S1 part 2 done; waiting on the owner.** Sonnet 5.5 `xhigh` subagent, evidence
spot-checked by the orchestrator. Rebased onto `origin/main` `f03dc8ca` without conflicts and
force-pushed with lease: `7548207a` docs, `d50adc8a` Chapters, `06f3de31` refactor, `1fbddf0e`
`feat(landing): match the chapter widgets and their copy to Deck 2.10`; `origin/main...HEAD` =
`0 4`, remote = local. The six approved EN strings are in; widgets redrawn on 2.10 facts with
commands, install offers, resume lines and usage ranges imported from `src/lib` / `src/ui/usage`
(rail = hero `renderCluster`; ⌘T = Quick Launch page; catalog on/off + Install; restore = Last
session + Reopen + `applyResumeFlags` output; surfaces = terminal beside the dock's three tabs;
usage = Codex first, "API equivalent, not your subscription bill"). Checks (subagent): vitest 51
passed / 2 skipped; `build:landing` ok; verify-final at 1440, `?variant=0`, 375 all
`paper,gold,plate` / 1 / 0 / 6 / 0 / no scroll / no errors; hero window byte-identical under
reduced motion. Screenshots `/tmp/deck-landing-layout/s1b/*-final.png`, looked at by the
orchestrator. Dev server stopped.
Open before ship: the approved surfaces title says "the browser" sits beside the terminals, but
the browser takes the stage (`docs/internals/file-surface.md:5`) and the widget draws none —
proposed replacement "Files, usage and session history sit beside your terminals." (the dock's
three tabs), pending the owner (product claim). Unverified at runtime: restore and catalog
commands (read from code; `applyResumeFlags` says so itself); Install vs Get checked for macOS
only. `landing-sync` left for later slices: `panelBoard*` copy, the `vi` block (D3),
`demoLoopAlt` + video (S2), the Deck 1.1 card rail in `stage/appwin.js`/`stage-data.js`, the
hero transcript's nonexistent `src/lib/git-watch.ts`/`git-status.ts`, finale chip "new agent",
`feedback-app-context.js` pinned to 2.7.0, `getting-started.md` (separate docs task).

**2026-10-12, owner approved** the six widget copy rewrites as proposed (rail, ⌘T, catalog,
surfaces, restore, usage), redrawing the stale widgets inside S1 before it ships, and a separate
docs task for `docs/user/getting-started.md`. S1 part 2 (rebase on `f03dc8ca`, copy + widget
facts, `landing-sync` report) runs next.

**2026-10-12, S1 part 1 done; waiting on the owner's copy approval.** `5f8a25b1`
`refactor(landing): delete the panel renderers and styles the chapters replaced`, pushed:
`scenes.css`, `scenes/rail.js`, `scenes/surfaces.js` deleted; the other scene modules trimmed to
data + `src/...` citations; `tour.css` −288 lines; landing CSS 96.8 → 74.9 kB. verify-final
unchanged (paper,gold,plate / 1 / 0 / 6 / 0 / no scroll / no errors at 1440, `?variant=0`, 375);
reduced-motion diff against `58b45765` is 0 px at 1440. Left: `scripts/capture-landing-stage.mjs`
still targets `.panel`; four unused `--plate-*` tokens.
`origin/main` moved to `f03dc8ca` (landing-sync skill `a577333c`, release step `834861e4`, fix
`f03dc8ca`): the branch is 3 behind / 3 ahead and needs a rebase before shipping.
Fact audit against `origin/main` (subagent, spot-checked): every widget body except Usage is
stale — rail tree replaced the card; ⌘T opens the Quick Launch page (`agent-launch-page`), not a
popover; Settings → Agents is an on/off switch with Install/Get; files and Token usage left the
strip for the side panel; Reopen is a choice on the start screen and scrollback/unsaved edits do
not return; the usage widget's footnote is now "API equivalent, not your subscription bill".
Widget facts follow the copy: the ⌘T, surfaces, restore and usage widgets draw what the app no
longer shows. Proposed wording is in the conversation, pending approval (hard stop: product
claims). Out of scope, raised: `docs/user/getting-started.md:58,71-72` stale; `panelBoard*` copy
keys now unused.

**2026-10-12, S0 done** (Sonnet 5.5 `xhigh` subagent, evidence spot-checked by the orchestrator).
`feat/landing-standout` rebased onto `origin/main` `4e73f212` and force-pushed with lease:
`09f10485` (docs) + `58b45765` (Chapters), `origin/main...HEAD` = `0 2`, remote = local. Git
merged the `main.js` imports without a conflict; the diff against `origin/main` there is the three
added imports. Checks: vitest 51 passed / 2 skipped; prettier clean; `build:landing` ok;
verify-final at 1440, `?variant=0` and 375 all `paper,gold,plate`, `features` 1, `tourWindows`
0, `widgets` 6, `unrevealed` 0, no horizontal scroll, no errors; pre-push hook green. Screenshot
`/tmp/deck-landing-layout/s0/hero-chapter1-1440.png` shows the 2.10 hero, the demo loop, then
Watch. Seen there for S3: the Watch rail widget still draws one-line rows with the state dot at
the right edge, while the 2.10 hero rail draws two-line rows with the badge on the logo corner.
Dev server stopped.

**2026-10-12, plan written.** Done before the plan: Chapters + widgets built, picked by the owner
and pushed (`d9224fb5`); the hidden Overview button removed from `docs/user/keyboard-shortcuts.md`
(`bca7d14b`). Next: S0. The dev server is stopped. Open: D1–D5.
