# Rail row badge + quiet logos (slice 1)

Status: approved 2026-10-06 (owner: "ok ổn run cloud đi", accepting the recommended options); dispatched to a cloud agent 2026-10-06.
Spec: [navigation rail refresh](../specs/2026-10-06-navigation-rail-refresh.md) — ROW1–4, STRIP2.
Host: renderer only; both hosts render the card rows, no host command.
Cloud-ready: yes, once "Approvals before dispatch" is ticked. `docs/specs/` and `docs/plans/`
are not in git, so the cloud prompt must carry this plan and the spec's ROW/STRIP sections.

## Problem

An Electron card row is logo · text · model pill · trailing state cell · close
([`CardAgentRow`](../../src/ui/worktree-card-row.tsx)). The state dot sits at the far right,
away from the name the eye reads, and every logo is in full brand colour, so the rows that
need the user do not stand out from the ones that do not. The owner chose a status badge on
the logo plus quiet logos (spec decision 6).

## Approach

Reuse what the folded card's strip already does: [`worktree-card-strip.tsx`](../../src/ui/worktree-card-strip.tsx)
renders `CardMark` inside `.asr-card__glyph`, and the badge CSS
(`--asr-badge-size/-ring/-outset`, `.asr-card__dot`) lives in
[`04c-rail-worktree-card.css`](../../src/styles/04c-rail-worktree-card.css). No new component.

- Row: render `CardMark` inside the row's `.asr-card__glyph` for every state except working
  and idle (`CardMark` already returns null for idle). The trailing `.asr-card__status`
  keeps only `CardLoad`, so working still shows its bars and DL-27.25's motion exception is
  unchanged; close still takes that cell on hover/focus.
- Badge size: row-scoped overrides of the three badge variables. Start at 7px dot, 2px ring
  (strip stays 5px / 1.5px). The ring paints the row's actual ground: rest, hover wash and
  the focused row's inverted fill (`--asr-card-focus-bg`).
- Quiet logos: `data-quiet="true"` on the row when `pane.state` is not `asked` or `failed`.
  CSS only: a colour `<img>` logo takes `opacity` (start 0.4); an ink mark (`svg`, drawn in
  `currentColor`) takes `--text-faint`; the letter avatar is already neutral. On the focused
  row, quiet ink is `--asr-card-focus-ink` at reduced alpha. No `filter` (DL-1.3).
- STRIP2 (gated): `.space-mark[data-needs="asked"]` and the current space's under-dot paint
  `--status-unread`; `failed` stays `--red`. `needsTone` already emits both values.

## Approvals before dispatch

- [x] DL text below (DL-27.21 amendment + quiet-logo clause) — approved 2026-10-06.
- [x] STRIP2 reverses DL-35.3's "no yellow on the spaces" (2026-09-29). If not approved,
      skip task 4; the rest of the slice stands alone. Approved 2026-10-06 (recommended yes).

### Proposed DL text

Replace the last sentences of DL-27.21's "Agent card rows (2026-09-09)" paragraph
("Working uses the existing loading indicator; … closed-strip glyphs retain theirs.") with:

> **Amended 2026-10-06 (owner): the state moves onto the logo.** The trailing cell keeps
> only the working bars at rest and close on hover or keyboard focus. Every other state is
> the strip's corner badge on the row's own logo, drawn larger than the strip's (row
> badge 7px with a 2px ring in the row's ground, including the hover wash and the focused
> fill), so the mark sits beside the name the eye is reading. Idle stays unmarked and a
> working row carries no dot — one state signal per row. **Quiet logos:** a row whose agent
> does not need the user (anything but `asked` or `failed`) shows its logo quiet — a colour
> image at reduced opacity, an ink mark in `--text-faint`, a letter avatar unchanged — so
> the rows that need the user are the only full-colour logos in the column. No `filter`
> (DL-1.3). The state word stays in the accessible name and tooltip.

STRIP2, if approved — replace DL-35.3's F2 comment sentence "red for a finished run you have
not read, a question and a failure alike (owner, 2026-09-29: no yellow on the spaces)" with:

> red for a failure and `--status-unread` yellow for a question or an unread finished run —
> the rail's two inks (owner, 2026-10-06, reversing 2026-09-29's single red).

## Tasks

One commit per task, `git commit -- <paths>`, conventional scope.

### 1. Gallery specimen (chore(gallery))

- A new section file under `src/gallery/sections/` registered in
  [`section-registry.ts`](../../src/gallery/section-registry.ts): one card with five rows
  (asked, failed, done, working, idle; Claude, Codex, Gemini, Droid logos) drawn three ways —
  today, badge 6px, badge 7px, badge 8px — each with quiet logos on, plus the focused-row and
  light-theme variants. Real `CardAgentRow`, variant classes only (R7: gallery imports app,
  never the reverse).
- Purpose: the owner's eye review picks the badge size and quiet opacity in the morning.

### 2. Badge on the row (feat(rail))

- `src/ui/worktree-card-row.tsx`: move `CardMark` into `.asr-card__glyph`; keep `CardLoad` in
  `.asr-card__status`. Update the `CardMark` doc comment ("trailing on rows, badged on strip
  glyphs").
- `04c-rail-worktree-card.css`: row-scoped badge variables; ring colour per row state; drop
  `.asr-card__status > .asr-card__dot`; fix the comment "row glyphs have no badge".
- Tests: [`worktree-card.test.tsx`](../../src/ui/worktree-card.test.tsx) and
  [`worktree-card-strip.test.tsx`](../../src/ui/worktree-card-strip.test.tsx) — the badge
  renders inside the row glyph for asked/failed/done/ended, not for working/idle; the strip's
  badge is unchanged.

### 3. Quiet logos (feat(rail))

- `data-quiet` on `.asr-card__row`; CSS for `img`, `svg` ink and letter logos, rest and
  focused.
- Tests: `data-quiet` absent for asked/failed, present otherwise.
- Check the quiet/full contrast on Codex (ink) and Claude (colour) in both themes in the
  gallery specimen.

### 4. Two-ink space marks (feat(spaces)) — only if STRIP2 is approved

- [`20-mission-control.css`](../../src/styles/20-mission-control.css): `data-needs="asked"`
  → `--status-unread` for the mark and the current space's under-dot.
- Test: the existing space-bar test asserts `data-needs` values; add one if none covers
  `asked`.

### 5. Rule text (docs(design-language))

- Apply the approved DL text; update DL-35.3 only with task 4.
- `npm test` includes [`design-language.test.ts`](../../scripts/design-language.test.ts),
  which reads the rulebook.
- No `CHANGELOG.md` on the branch: the entry is written on `main` at merge time.

## Verification (cloud runs these; report each as run/failed/unrun)

- `npm test`, `npm run build`, `npm run lint`, `npm run electron:build`.
- Gallery screenshots of the task-1 specimen if a headless browser is available; otherwise
  say so in the PR.
- Not available on cloud: `electron:smoke` (needs a display) and the owner's eye review.
  The slice is not accepted until the owner has looked at the specimen and the dev app.

## Cloud handoff

- Base `origin/main`; branch `feat/rail-row-badge`; open a PR, do not merge.
- Prompt must include: this plan, the spec's "Decisions so far", ROW1–4 and STRIP2, and the
  repo rules R1 (English only), R2 (cite DL rules in comments), R7.
- Local-only drift the cloud will not see: `docs/DESIGN-LANGUAGE.md` (about 72 lines) and
  `src/gallery/section-registry.ts` / `rail-worktree-cards.tsx` carry uncommitted work from
  other sessions in the primary checkout. Expect merge conflicts in those files; resolve on
  `main`, keeping both sides.

## Risks

- A 7px badge on a 14px logo covers part of the mark; the specimen exists to judge that.
- `opacity` on a colour logo also fades its shape; if the owner reads it as disabled, the
  fallback is the letter avatar for quiet rows (shape change, no `filter`).
- Quiet logos change every row's look at once; the folded strip keeps full-colour logos.

## Handoff

- 2026-10-06: plan drafted; no code yet.
- 2026-10-06: a first dispatch ran as a LOCAL background agent in `.claude/worktrees/` (the remote isolation fell back to local); stopped before any commit or push.
- 2026-10-06: dispatched as a one-time cloud routine `trig_016jthaRFj6H1d5vqhsGCgjZ` (claude.ai/code/routines/trig_016jthaRFj6H1d5vqhsGCgjZ), model claude-opus-5-5, env Default, firing 2026-10-05T18:4x UTC; target branch `feat/rail-row-badge`, PR expected, not merged.
- 2026-10-06: routine disabled before it fired (list_runs empty); the owner runs the prompt in a Claude Code web session by hand. Prompt: `/tmp/deck-cloud-prompts/`.
- 2026-10-07: PR #39 merged to `origin/main` (`0a6fa105`) at the owner's request, before the eye review; CHANGELOG Unreleased entry in `a074bf03`. CI `check` passed; `backend-check` was cancelled unrun. Open: the PR's six eye-review items (badge size, quiet opacity — Claude on light at 0.4 nearly vanishes, two-ink reach to shelf/miniature/edge dot). Not accepted until the owner reviews the dev app.
