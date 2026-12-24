# UI composition: implementation plan

Spec: [`docs/specs/2026-11-03-ui-composition.md`](/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck/.claude/worktrees/ui-composition/docs/specs/2026-11-03-ui-composition.md) on the branch below, not yet in this checkout (requirements live there, IDs `CMP-*`).
Visual reference: `~/scratch/spacevibe-deck/ui-phoi-hop-2026-11-02.html`, sections `Decided` and `Assembled`.
Checkout: `.claude/worktrees/ui-composition`, branch `worktree-ui-composition`, from `8ad77f09`
(Nova `worktree-shell-nova` plus `worktree-theme-picker`, neither merged to `main`).

## Baseline to work from

Measure on this base, not on `origin/main`: `origin/main` still has the Mira controls.

| Control on the base | Today | Target |
| --- | --- | --- |
| `Button` default, lg | h-8, h-9, `rounded-lg`, `text-sm` | radius 4, radius 6 |
| `Button` sm | h-7, `text-xs` | 14px text, radius 4 |
| `Button` xs (3 uses) | h-6, `text-xs` | removed: chip or icon box |
| `Button` new size | none | 40, radius 6 |
| `Button` icon sizes | 32, 28, 24 | icon box 28, 24, 20 |
| `Input` | h-8, `rounded-lg`, inset 2px `--ring` | CMP-8, CMP-9 |
| `Label`, dialog title | `text-sm`, `text-base` | already on the scale |
| `Badge`, `Kbd` | h-5, `text-xs` | already on the scale |
| Any control focus | inset 2px `--ring` | CMP-11 |

## Approved forks

Taken without asking again once this plan is approved:

- DL §3 and §4: primary role, type scale.
- DL §20: radius for controls, a spacing scale replacing DL-20.5.
- DL §21: DL-21.3 rewritten to CMP-9, CMP-11 and CMP-12.
- Preset tokens: `--primary`, `--primary-foreground`, control radius (UI-1, UI-2 exceptions).
- Parent gate G3: the named exception in CMP-12.

A fork the plan does not name stops the run. PTY ownership, the window coordinator and close or quit
coordination are not named.

## Tasks

Each lands as one small commit with its own tests and any test it breaks.

1. **Button.** CMP-1 to CMP-4 in `button.tsx` and the preset tokens. Migrate the 3 `xs` uses.
2. **Small UI.** CMP-5 to CMP-7: chip and icon box in `src/ui/blocks/` or `src/ui/controls/`, badge
   already exists. Icon button sizes map to icon box.
3. **Input.** CMP-8, CMP-9 in `input.tsx` and the other text fields. Check clipping in dialog, popover
   and Settings.
4. **Focus and states.** CMP-11, CMP-13 across `src/ui/controls/`.
5. **Type in shipping surfaces.** CMP-10 on migrated surfaces. Legacy surfaces wait for their region.
6. **Dividers and background steps.** CMP-14 on migrated surfaces and in the layout mock. Light mode
   needs new tokens, with eye review.
7. **Spacing.** CMP-15 on migrated surfaces, by role, never by rounding.
8. **One filled button.** CMP-3 on rail, dock and stage.
9. **GUI zoom.** CMP-16, CMP-17, as its own PR. Reaches PTY size, the browser tab's native bounds and
   the frame height, so it gets cross-boundary verification (R4). Register chords in
   `ACTION_REGISTRY`; ⌘⌥ with `=`, `-`, `0` has no existing binding in `default-keymaps.ts`.
10. **Gates.** A ratchet test for CMP-2, CMP-5 and CMP-10 in the style of `ui-raw-controls`, and one
    gallery page rendering every chip, badge, button and input from the real components in every
    state.
11. **Docs.** Rewrite `docs/DESIGN-LANGUAGE.md` §0, §3, §4, §20, §21 and DL-3.3 with the code. Update
    the parent spec's UI-1 and UI-2 with a pointer. `docs/user/` where a label or shortcut changes.
12. **Owner eye review.** One batch after the last task, before push or merge, against the comparison
    sheet (acceptance criterion 1). No earlier stop for eye approval.

Tasks map to the spec's acceptance criteria: 1 to 8 and 12 to criterion 1, 3 and 4 to criterion 2, 9
to criterion 3, 10 to criterion 4, 11 to criterion 5.

## Step 1: legacy stylesheets (CMP-19, owner 2026-11-03)

Baseline `1657c55c`. Keep the legacy CSS files; change tokens and rules. Not restyled (CMP-20):
`04a`–`04f` rail files, `14-dock.css`, `19-agent-board.css`, `20-mission-control.css`. Held by a peer
session: `27-dock-stacked.css`, the dock `tsx` files and `file-tree-view.tsx`.

Token map in `01-tokens.css`: `--type-body` 14, `--type-meta` 12, `--type-micro` 12, `--type-title`
14, `--type-project` 14; `--radius-control` 4, `--radius-tab` 4, `--radius-tight` 3,
`--radius-surface` 7, `--radius-flat` 2. Legacy CSS may read preset tokens.

- [x] S1 Foundation: tokens, boundary and design-language tests, DL, parent UI-3.
- [x] S2 Shell chrome: `02`, `03`, `05`, `06`, `21`, `22`.
- [x] S3 Launch surfaces: `09`, `16`, `18`, `24`, `26`, `src/launcher/*.css`, `src/open-board/*.css`.
- [x] S4 Usage and history: `12`, `13`, `15`, `23`.
- [x] S5 Settings, modals, popovers, fields: `07`, `08`, `10`, `11-*`.
- [x] S6 Content: `17`, `25`, `28`–`30`, `src/terminal/pane-agent-header.css`, `src/styles.css`.
- [x] S7 Tests, review on `1657c55c..a01df6b5`, fixes, policy test `src/styles/composition-rules.test.ts`. Local `main` fast-forwarded to `bd12b609`, not pushed.
- [ ] S8 Owner eye review, once.

Decided during step 1: CMP-20 surfaces follow the shared tokens (no frozen old values).
Found: the primary's Vite dev server watches `.claude/worktrees/*`, so edits in another worktree reload the dev app; `vite.config.ts` has no ignore for it.

## Verification

Tests beside each changed file, lint, and `scripts/` plus `src/styles/`. Owner's standing rule: no
Playwright launch of the app unless asked in that task, so visual checks run on the gallery page in a
browser. Zoom's cross-boundary check (task 9) needs a real run, so ask for it in that task.

## Open dependency

Nova and the theme picker are not merged and still wait for the owner's review. This branch sits on
top of them, so it cannot reach `main` first.

## Handoff

2026-11-03 16:5x, S8 feedback: the owner judged the frames on the rail search, the rail `+` and the external-app split button too hard. `--control-frame` is now an alpha step of the tone (dark 15% / hover 25%, light 12% / 22%), and Select and the outline Toggle read it too; commits `1474e2d0` and `16001a85` (sidebar grip and pane divider hover bar moved to `--ring` so a 1px bar stays visible) The owner picked B (15/12, split button keeps its soft frame) by eye on `~/scratch/spacevibe-deck/soft-frame-2026-11-03/soft-frame-sheet.png`; local `main` fast-forwarded to them, CHANGELOG `c9b3c757`, worktree and branch removed. The owner then checked it in `electron:dev` and approved it ("ổn hơn nhiều"). Pushed: `origin/main` `bd12b609..c9b3c757`. Side finding left alone: the rail search field is 32 high beside 28 icon boxes.

2026-11-03 13:xx: rebased onto local `main` (which already held Nova and the theme picker) and fast-forwarded local `main` to it; CHANGELOG entry committed on `main`. Primary checkout switched from detached `8ad77f09` to `main`; `electron:dev` restarted from it. Not pushed. An isolated launch from the worktree froze before this; cause not found.
Earlier: tasks 1 to 11 committed on `worktree-ui-composition` at `9be4139e` (11 commits from `8ad77f09`). Task 12, the owner's eye review, is open. Task 5, 6, 7 cover migrated surfaces only. `review-change` ran; high and medium findings fixed. Not run: GUI zoom in the real app (acceptance criterion 3), by the owner's no-launch rule.

Choices taken: criterion 3 reworded (columns can change, text size and resize count cannot); light `--muted-foreground` darkened to `oklch(0.5 ...)` rather than adding contrast exceptions.

Left for later: `.text-input` legacy fields (`CommitInput`, `CommitTextarea`) keep the old look because chrome CSS may not read preset tokens; dock files another session holds uncommitted (`dock-changes`, `dock-changes-tree`, `dock-column`, `dock-header`, `dock-history`, `dock-section`, `dock-usage`, `27-dock-stacked.css`).

/goal Implement docs/specs/2026-11-03-ui-composition.md on worktree-ui-composition per docs/plans/2026-11-03-ui-composition.md: every CMP requirement visible on migrated surfaces in dark and light, Tab reaches every control, GUI zoom leaves terminal size, browser view and window controls aligned, a ratchet test guards sizes and the 12px floor, DESIGN-LANGUAGE and the parent spec updated, then stop for the owner's eye review before push or merge.
