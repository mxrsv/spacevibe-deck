# UI system proposal — learning from a reference app

> Status: **proposal, nothing implemented** (2026-10-21). Written after reading a reference app's
> UI layer (shallow clone at commit `3e250a83`, outside this repo) and surveying Deck. Language is
> English per R1; the chat summary is Vietnamese. The reference app is not named here, per the
> owner's rule for repo docs. Its `LICENSE` reads MIT; **no file is proposed for reuse**, only
> patterns rewritten for Preact and plain CSS.
>
> **Correction (2026-10-21).** The first draft said Deck has no Tailwind and answered "no" to
> shadcn. That described `main` only. The owner already decided a gradual Tailwind + shadcn-model
> adoption ([spec](specs/2026-10-17-settings-theme-overhaul.md) BASE-1 to BASE-8, decisions 9 to 13;
> strangler plan in `docs/plans/`, steps 0 to 4 on `feat/tailwind-step-0`, unmerged). Sections
> marked *(revised)* below follow that decision; the rules went to `AGENTS.md` R9-R12 on that
> branch (`49a0254f`). The numbers in §3 describe `main`.
>
> Conventions: "ref:" paths are inside the reference clone. "Unverified" means I did not find
> evidence; it is not a judgement. Counts come from a scratch script plus `grep` and are
> **estimates** (±10%): the script does not parse `class={expr}` or spread props.

## 1. Summary

1. **Deck's drift is in controls, not tokens.** Tokens are already enforced by tests
   (`scripts/design-language.test.ts`, 610 lines); buttons are not: ~200 `<button>` sites spread over
   ~77 CSS base classes, 24 button-like CSS families and at least six "primary" treatments.
2. **The principle is already Deck's direction.** "A shared control owns its look; callers pick
   props, never restyle" is BASE-1/BASE-2 of the accepted spec. What this proposal adds is
   enforcement and a cap on variants, not a new stack. Tailwind, `cva` and `clsx` are decided;
   the shadcn CLI/registries and Base UI are not needed (Radix is the decided headless option).
3. **Cheapest first step is text plus a ratchet test, zero UI change**: write the rule where
   agents read it (`AGENTS.md`, DL §9) and freeze the number of button families so it can only go
   down. Then a typed `Button` (no `class` prop), piloted on one surface.
4. **Base UI is the wrong headless library for Deck; keep decision 12 (Radix, only when a step needs a behaviour).** Base UI works under `preact/compat` only with two hand-written shims
   (spike below), costs ~+64 KB gzip for Menu+Dialog+Tooltip, breaks DL-1.1, and would replace
   `Modal`'s terminal-aware Escape/scrim handling. Revisit only if popover duplication is measured
   and painful.
5. **Do not copy**: 14 variants × 15 sizes, shadow-heavy skins (conflict with DL-1.3), mobile
   hit-area tricks, React-Compiler lint set, the sidebar/toast monoliths.

## 2. Phase 1 — what the reference app does

Each row: pattern → why → enforced by. "Why" is the source's own words when quoted, otherwise
marked *inferred*.

| Pattern | Why | Enforced by | Evidence |
| --- | --- | --- | --- |
| Components in `components/ui` "own their look": pick `variant`/`size`, don't restyle with `className`; layout classes belong on the parent | Stated: a generic look becomes a variant; a one-feature look lives in that feature's component | **Lint** `shadcn/no-restyle` (`allow: ["layout"]`), one documented contract exception for a bare disclosure trigger | ref: `AGENTS.md:180`, `vite.config.ts:369-383` |
| No raw colors in app code | Inferred: tokens stay the only color source | **Lint** `shadcn/no-raw-colors`, brand-icon files exempt | ref: `vite.config.ts:333-340` |
| No arbitrary Tailwind values outside `ui/`, short allowlist | Inferred: same | **Lint** `shadcn/no-arbitrary-values`, `require-static-classes`, `no-unknown-classes` | ref: `vite.config.ts:325,345-368` |
| Don't style a raw `<button>/<input>/<select>/<textarea>` like a control a primitive provides; raw is fine for rows, tabs, resize handles, swatches, editor surfaces | Stated as the carve-out list | **Doc only** — I found no lint for it (not exhaustively checked) | ref: `docs/internals/web-ui.md` "Primitives" |
| Global CSS only for what component classes can't express (generated markdown, imperative DOM, animations, runtime theme vars, Electron integration) | Stated | **Doc only** | ref: `web-ui.md` "Styles" |
| No static `style={{}}`; runtime-computed is fine | Stated | **Doc only** | ref: `web-ui.md` "Styles" |
| Theme-only rules via `@variant dark/light`, not `.dark` selectors | Inferred: one switch point | **Doc only**; variants defined once as class-based | ref: `index.css:3-4` |
| Slot composition: one object of small slots (`Surface`, `Row`, `Icon`, `Content`…), variants as props on `Root`/`Surface`, stack component owns behaviour only | Stated: "compose or extend instead of copying markup and classes" | **Convention + doc**; a new banner "uses the slots" | ref: `ComposerBanner.tsx:336` (object), `ComposerBannerStack.tsx` (priority/dismiss only), `ComposerActivityStatus.tsx` (23 lines) |
| No continuously repainting animation | Stated: users notice dropped frames; pegs GPU on high-refresh displays | **Doc only**; indicators are duty-cycled by comment-documented stepped keyframes | ref: `AGENTS.md:189`, `index.css` `--animate-status-pulse` block |
| Semantic geometry tokens (`--control-radius`, insets, z-layers) "so controls cannot quietly drift apart" | Stated in a comment | **Convention** (used by `Button` base class) | ref: `index.css` `:root` "Compact UI geometry" |
| `useRender` + `mergeProps` instead of `asChild`; `render` prop swaps the element, `type="button"` only when not swapped | Inferred: Base UI's idiom | **Convention** | ref: `ui/button.tsx` |
| `pointer-coarse:` enlarged hit area (44px), `active:scale-[0.97]`, inset-shadow highlights | Not stated — **unverified** (they ship web + mobile) | Convention | ref: `ui/button.tsx` base string |
| Disabled = `pointer-events-none` + 64% opacity, plus `aria-disabled` twin; focus = 2px inset ring + 1px offset | Inferred | Convention | ref: `ui/button.tsx` |
| Pure logic split from UI (`toast.logic.ts`) | Inferred: testable without DOM | Convention | ref: `ui/toast.logic.ts` (skimmed) |
| Custom lint plugin for house rules (`no-native-title-tooltip`, `no-outset-state-indicators`, …) | Inferred: each rule is a past mistake turned into a gate | **Lint** (oxlint JS plugin) | ref: `oxlint-plugin-*/rules/`, `vite.config.ts:146` |

Caveats on what I read:
- `button.tsx`, `input.tsx`, `dialog.tsx` read in part; `menu.tsx`, `toast.tsx`, `sidebar.tsx`,
  `ComposerBannerStack.tsx` were **skimmed** (structure and grep only).
- Their own `Button` shows the failure mode of "variants instead of className": **14 variants ×
  15 sizes** in one cva string (media-close, media-navigation, glass, overlay…). The rule worked,
  and the primitive became the dumping ground. Deck should cap this up front.
- Stack: shadcn style `base-mira`, Base UI `^1.4.1`, Tailwind v4, `class-variance-authority`
  `^0.7.1`, `tailwind-merge` `^3.4`, `lucide-react`, registries `@coss` and `@spell`
  (ref: `apps/web/components.json`, `apps/web/package.json`).

## 3. Phase 2 — Deck today

**Stack on `main`** (`package.json`, `AGENTS.md`; the Tailwind branch adds `tailwindcss`,
`@tailwindcss/vite`, `clsx`, `class-variance-authority` as `devDependencies`): Electron host, Preact + signals via `preact/compat`
alias (`tsconfig.json:14`, `vite.config.ts:26`), xterm.js, **plain CSS** in 34 files / 14,943
lines (`src/styles/*.css`), `@phosphor-icons/react` behind one `DeckIcon`. No Tailwind, no
`components.json`, no shadcn, no Radix/Base UI. Lint: oxlint 1.78 (`.oxlintrc.json`) + prettier;
the only UI-adjacent lint rule is the renderer-boundary `no-restricted-imports`.

**Theme/tokens:** `src/styles/01-tokens.css` declares ~103 custom properties; the real theme
values are computed in JS (`src/lib/derive-colors.ts`, applied by `src/lib/theme-vars.ts:59`
`setProperty`) from the terminal theme, so "dark mode" is a derived ladder (`--tone` white/black),
not a `.dark` class. A per-theme explicit-token overhaul is already on the owner's list, so this
proposal does **not** touch tokens.

**Existing enforcement (credit where due):** `scripts/design-language.test.ts` (radius scale, type
ladder, modal shell, rule citations), `scripts/icon-system.test.ts`, `src/styles/*.test.ts`;
DL §9 agent checklist; DL §10 lists six known invariant gaps. Primitives that already "own their
look": `Modal` (`src/ui/modal.tsx`, DL-29, 5 users), `ActionTooltip`, `CommitInput`/
`CommitTextarea` (DL-6.3), `DeckIcon`, `ConfigRow`. **Button has no primitive.**

**Drift measurements** (non-test, non-gallery `.tsx`: 154 files):

| Signal | Count | Reading |
| --- | --- | --- |
| `<button>` sites | ~200 (grep: 224 incl. closers) in ~95 files | no shared component |
| Distinct button base classes | ~77, of which ~43 used once | the real drift |
| Button-like CSS families (`.btn`, `.cfg-btn`, `.iconbtn`, `.sbtn`…) | 24 | overlapping jobs |
| `<button>` with no class the script could read | ~32 | **estimate**; includes `class={expr}` |
| `<input>` / `<select>` / `<textarea>` | ~15–20 / ~15–19 / ~2–4 | `<select>` overlays are sanctioned by DL-1.4 |
| `style={{` | 51 | mostly runtime (theme colors, anchors, widths); static ones are rare (`src/ui/workspace-icon.tsx:61` `objectFit`) — **not** drift |
| Hex in `.tsx` / hex in CSS outside tokens | 0 / 1 (`09-open-board.css:782` `#000`) | tokens are healthy |
| `font-size` px literal vs `var(--type-*)` | 27 vs 244 | small leak, test-guarded ladder |
| `border-radius` px vs `var(--radius-*)` | 4 (all `999px` pills) vs 200 | healthy |
| Files with `role="menu|dialog|…"` | 22 | hand-rolled popovers/menus, see §4.4 |

**Concrete examples** (`file:line`):
1. `src/styles/09-open-board.css:778` `.btn--primary`: accent fill, `#000` mix, built on `.btn` (`:758`, 29px high).
2. `src/styles/09-open-board.css:134` `.home-action--primary`: another primary, same file, 33px high (`:96`).
3. `src/styles/18-new-task-launcher.css:327` `.nt-primary-action`: third primary, `min-height: 28px`.
4. `src/styles/11-settings-screen.css:612` `.filebar__btn--primary`: fourth, defined in the *settings* sheet though named for the file bar; its base `.filebar__btn` (`:592`, `padding: 3px 8px`, `--radius-tab`) duplicates `.cfg-btn` (`07-config-rows.css:76`) value for value.
5. `src/styles/04f-rail-create-row.css:173` `.rail-wt__button--primary`: fifth; base is 24px / `padding: 0 10px`.
6. `src/styles/07-config-rows.css:633` `.sbtn` (24px, `0 8px`) vs `src/styles/05-tab-bar-toolbar.css:278` `.iconbtn` (24px, `--radius-control`) vs `src/styles/06-stage-panes.css:565` `.search-bar__btn`: three small-button families.
7. Heights for comparable text buttons: 24, 28, 29 and 33px; radii alternate between `--radius-control` and `--radius-tab` with no rule choosing between them.
8. `src/open-board/clone-workspace-form.tsx` (10 `<button>`) and `board-composer.tsx` (11): the newest surfaces still hand-pick classes.
9. `src/ui/toolbar/toolbar-overflow-menu.tsx:96` and `external-app-button.tsx:169` both position a menu with inline `right/top` px: duplicated anchor math (unverified whether other popovers share a helper; `controls/pressed-popover-dismiss.ts` exists).
10. Raw `<select>`: `agent-quick-picker.tsx:237,298`, `links-editor-section.tsx:89`, `agent-choice-value.tsx:35` — sanctioned (DL-1.4), listed only so they are not later mistaken for drift.

## 4. Phase 3 — comparison and proposals

### 4.1 Comparison

| Aspect | Reference app | Deck now |
| --- | --- | --- |
| Primitives | Base UI (React) + shadcn-style wrappers, ~51 files in `ui/` | Hand-rolled Preact; `Modal`, `ActionTooltip`, `CommitInput`; no Button/Menu/Popover |
| Styling | Tailwind v4 utilities in the component | Plain BEM-ish CSS partials, token vars |
| Tokens | Tailwind `@theme` mapped to CSS vars, class-based dark/light | CSS vars derived in JS from terminal theme |
| Variants | `cva`: 14 variants × 15 sizes on Button | `main`: per-feature classes (24 families). Branch: `clsx` + `cva` decided, one component so far (`Switch`) |
| Lint enforcement | Oxlint + JS plugin: no-restyle, no-raw-colors, no-arbitrary-values | Oxlint (boundary rule only) + **vitest policy tests** for tokens/DL |
| Composition | Slot objects (`ComposerBanner.*`) | Per-surface markup; `ConfigRow` is the closest slot-like piece |
| Rules for agents | `AGENTS.md` "Taste" + `web-ui.md`, backed by lint | `AGENTS.md` R1–R8, DL §9 checklist, backed by tests; **no control rule** |

### 4.2 Proposals

**P1 — Control rules in text + a family ratchet (S, no UI change).**
- *Problem:* new surfaces keep minting button classes (examples 1–5, 8); nothing in `AGENTS.md` or DL §9 says "reuse".
- *Status (revised):* rules written as `AGENTS.md` R9-R12 and DL §9 item 5 on the Tailwind branch. They are scoped to Settings (BASE-5) and claim no test. Remaining: add `scripts/ui-control-ratchet.test.ts` (Deck's idiom: a policy suite, like `design-language.test.ts`) that (a) counts distinct base classes on `<button>` per file against a committed baseline JSON, failing when a file gains a class or a new file introduces one, (b) is edited only downward. Baseline = today's ~77.
- *Effort:* S. *Risk:* script misses `class={expr}`; mitigate by also failing on any *new* `class={…}` on `<button>` outside the baseline file list. Baseline churn on rebase conflicts is minor.
- *Solo-dev + agent benefit:* highest. It turns "agents invent a class per feature" into a red test with a one-line message pointing to the existing family, at the price of one file.

**P2 — `Button` / `IconButton` *(revised)* (M).** This is plan step 4 (Button, text field), already ordered after Row/Group. Inputs from this survey: cap variants at 4 and sizes at 2 up front; the Switch lets `class` through for layout only (R9), so a typed omission of `class` is optional; the 28px Settings height and `--radius-tab` are already decided (look decision 2026-10-20). Original text:
- *Problem:* no primitive means P1 can only freeze, not converge.
- *Proposal:* `src/ui/controls/button.tsx` + one CSS partial. Props: `variant: "primary" | "secondary" | "ghost" | "danger"`, `size: "sm" | "md"`, native button props. **Omit `class`/`className` from the prop type**: layout is done by the parent's descendant selector (`.rail-wt__actions > .ui-btn`) or a wrapper, so TypeScript enforces "variant, not className" with zero tooling. Heights/radii come from DL-20 tokens (pick one of control/tab radius per size and write it into DL). Start with 4 variants and 2 sizes; adding one is an edit to the primitive + a gallery specimen + eye review.
- *Pilot:* `clone-workspace-form.tsx`, the newest surface (10 buttons). Then one surface per PR.
- *Effort:* M. *Risk:* visual change on consolidation (DL patterns tier → needs the owner's eye on a screenshot); a size that fits every current site may not exist (24/28/29/33px). The pilot answers this cheaply.
- *Benefit:* an agent adds a button by importing one component; review is "which variant", not CSS archaeology.

**P3 — Collapse the primaries (M, owner eye review).** Replace the five primary treatments (examples 1–5) with `Button variant="primary"` one surface at a time, deleting each dead family and lowering the P1 baseline in the same PR. Also resolves the `#000` literal (`09-open-board.css:782`).

**P4 — Base UI vs the decided Radix *(revised)*.** Decision 12 keeps Radix, one primitive at a time, with an owner check on DL-1.1 (the branch's DL-1.1 says Radix is not yet covered). The spike on the Tailwind branch ran Radix dialog, switch and popover on Preact; it found `asChild` needs `forwardRef` and effects are deferred. My Base UI spike needed two hand-written shims, so Radix stays the lower-risk choice. Original analysis, kept for the record: Following the "reference first" rule, option 1 is what the reference does; here are the costs measured, not assumed:
- *Spike (scratch dir, not Deck):* `@base-ui/react@1.9.0` Menu, Dialog and `useRender`+`mergeProps` pass a jsdom smoke test under `preact/compat`, **but only after** aliasing `use-sync-external-store/shim` to `preact/compat` and hand-writing `.../shim/with-selector`. Without them Base UI loads the real `react` and throws on `useSyncExternalStore`. Its peer range is React 17–19; Preact is unsupported. Deck already hit the same alias-leak class of bug (`vite.config.ts:26-36`).
- *Size:* Menu + Dialog + Tooltip bundle = 241 KB raw / **69.4 KB gzip** vs 5.2 KB for an empty Preact entry (+~64 KB gzip). Not fatal next to an 8.7 MB `dist/assets`, but DL-1.1 says chrome adds no runtime dependency beyond CSS and Preact: this is a Part I invariant, so it is a **fork** under `AGENTS.md`.
- *Behaviour to re-earn:* `Modal` catches Escape at the document in the capture phase and dismisses on pointer press because a live terminal sits behind the scrim (DL-29.4, 29.5). Base UI's focus manager and outside-press logic would have to be proven against that in a real Electron window; the spike did not (jsdom only, no positioning/focus-trap/portal checks in Electron).
- *Migration cost:* 22 files with hand-rolled `role=` surfaces, 5 `Modal` users, plus styling every Base UI part (it ships unstyled) in plain CSS. No visible gain until the Button problem (P2) is solved.
- *Alternative:* if menus/popovers prove duplicated, extract one small Preact `Popover`/`Menu` from the best existing implementation. Measure first (P5).

**P5 — Measure popover duplication before deciding anything (S, read-only).** Diff the dismiss/anchor/keyboard logic across the 22 `role=` files; if ≥3 share the same logic, extract one primitive. Output is a table, not code.

**P6 — shadcn CLI + `@coss` *(revised)*.** The shadcn *model* (source copied and owned) is decided (BASE-6). The CLI and the `@coss`/`@spell` registries are still not needed: they emit React + Base UI source, and the plan edits copied source by hand to meet DL-1.2/1.3. `@shadcn/lint` becomes relevant only once Tailwind classes are widespread; until then the policy-test route (P7) is enough.

**P7 — Lint setup with Deck's tools.**
- *What works today:* `oxlint@1.78.0` accepts `jsPlugins` — verified in a scratch dir with a 3-line plugin that flagged `<button>`. So a reference-style JS rule is possible.
- *The trap:* `.githooks/pre-push:56` runs `npx oxlint --quiet $sources` on **changed files**. An error-level rule fails every push touching one of the ~95 files with legacy buttons; a warn-level rule is silenced by `--quiet`. A lint rule needs an allowlist of legacy files that shrinks, which is exactly the P1 ratchet in another form.
- *Recommendation:* ratchet test first (P1). Add a jsPlugin only if agents keep slipping past it (cost: plugin file, config entry, startup time not measured). How the reference app runs lint in CI/hooks is **unverified**.

### 4.3 Considered and dropped
- *Rewrite the CSS into utility classes / adopt Tailwind:* 14.9k lines, token ladder computed in JS; large cost, no stated gain.
- *Move tokens to `@theme`:* collides with the theme overhaul already queued.

## 5. Roadmap — one mergeable PR each

1. **P1 rules + ratchet** (S, zero UI): `AGENTS.md` R9–R13, DL §9 item, `scripts/ui-control-ratchet.test.ts` + baseline. Cheapest, and stops the count growing today.
2. **P5 popover duplication table** (S, read-only; can run parallel to 1): decides whether a Popover/Menu primitive is worth anything.
3. **P2 `Button`/`IconButton` + gallery specimens** (M): component, CSS partial, specimens for all variants/sizes; no production site yet. Owner picks the variant set by eye.
4. **P2 pilot**: migrate `clone-workspace-form.tsx`; lower the baseline; screenshot review. Stop and re-plan if no size fits.
5. **P3 migrations, one surface per PR** (S each): board-composer, open-board-home, launcher-fields, agent-board-card, then the rest, deleting dead families each time.
6. **Delete leftovers + doc**: remove empty families, update DL (button section, DL §10 gaps), tighten the ratchet to "no `<button class=` outside `controls/` and allowlisted non-control uses".
7. *(Optional, only if evidence)* Popover/Menu primitive from P5; jsPlugin from P7.

Gates: each PR runs the changed-files check (`scripts/check-changed.sh`) and the pre-push policy suites; steps 3–5 need an eye-approved screenshot (UI change). The E2E gate applies only to a new flow, and the owner has said to skip it unless asked.

## 6. Draft for `AGENTS.md` *(superseded: landed as R9-R12 on the Tailwind branch, `49a0254f`)*

The text below is the first draft, kept for comparison.

```md
- **R9. Controls come from `src/ui/controls/`.** Use `Button` / `IconButton` and pick a `variant`
  and `size`. They take no `class`; position them with the parent's selector or a wrapper
  (width, margin, flex/grid placement). A look one feature needs lives in that feature's own
  component, not in `controls/`.
- **R10. Reuse before you add.** Before writing a CSS class for a control, search `src/styles/`
  for a family that does the job. A new button family fails `scripts/ui-control-ratchet.test.ts`;
  the baseline only goes down.
- **R11. Don't dress a bare `<button>`, `<input>`, `<select>` or `<textarea>` as a control a
  primitive provides.** Raw elements are right for rows, tabs, resize handles, swatches and
  editor surfaces. Text fields keep going through `CommitInput` / `CommitTextarea`.
- **R12. No static inline `style`.** Runtime values (theme colors, anchors, measured widths) are
  fine. Colors, sizes and radii come from tokens (DL-2.1, DL-4.5, DL-20).
- **R13. A new variant is a change to the primitive**: add it, add a gallery specimen, get an
  eye-reviewed screenshot. If an existing variant almost fits, change the call site first.
```

And DL §9 item 6: *"Every button is a `Button`/`IconButton`, or is on the ratchet baseline."*

## 7. Do not copy (YAGNI)

- `tailwind-merge` — DL-1.1 on the branch excludes it; `clsx` + `cva` are enough.
- shadcn CLI / `@coss` / `@spell` registries — React + Base UI source; the model is adopted, the tooling is not.
- Base UI wrappers and `useRender`/`mergeProps` — a Base UI idiom; in Preact an `as` prop is enough if ever needed.
- 14 variants × 15 sizes, `glass`/`media-*`/`overlay` variants — cap Deck at 4 × 2.
- Inset-shadow highlights, `active:scale-[0.97]`, `will-change` — blurred/offset shadows violate DL-1.3; states follow DL-21.
- `pointer-coarse` 44px hit areas and mobile-specific lint — Deck is desktop-only.
- React Compiler lint set, `no-manual-memo`, Effect service rules — Deck uses Preact signals.
- `sidebar.tsx` (839 lines) and `toast.tsx` (772 lines) — Deck has its rail and notice row (DL-27, DL-30); both exceed Deck's own file-size habits.
- Vendored `.repos/` read-only references — no equivalent need.

## 8. Unverified

- Whether the reference app lints raw `<button>` styling anywhere (found only doc text).
- Why `pointer-coarse`, `scale-[0.97]` and the shadow stack exist (not stated).
- Base UI in a real Electron window (focus trap, portal, positioning, IME, terminal behind scrim).
- JS-plugin startup cost in Deck's pre-push hook.
- Exact button/input counts (script and `grep` disagree by ~10%); popover duplication (P5).
