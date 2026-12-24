# Needs attention popover (slice 2)

Status: approved 2026-10-06 (owner: "ok ổn run cloud đi", accepting the recommended options); dispatched to a cloud agent 2026-10-06.
Spec: [navigation rail refresh](../specs/2026-10-06-navigation-rail-refresh.md) — ATT-D1–4.
Host: renderer only; no host command. Independent of slice 1
([rail-row-badge](2026-10-06-rail-row-badge.md)); either can merge first.
Cloud-ready: yes for tasks 1–3 and 5 once approved; task 4 (stale entries) is an
investigation that may stop with a report. The cloud prompt must carry this plan and the
spec's ATT section, since neither is in git.

## Problem

⌘⇧A jumps to the next agent needing the user, one at a time, without saying how many or
why. The owner removed the sidebar's aggregate `Needs me N` line on 2026-09-21 (DL-27.26)
and chose on 2026-10-06 a count chip on the strip that opens a short list (spec decision 3).

## Approach

- Data: reuse the rail model the sidebar already builds
  ([`buildAgentRail`](../../src/ui/agent-rail-model.ts)); its panes carry `state`,
  `confidence`, `detail` and `sentence`. Listed: `asked` (explicit and inferred) and
  `failed`. Footer counts the rest by rail state. Age is shown only if the attention tracker
  exposes when the state began; otherwise omitted — never invented.
- Navigation: an entry calls the existing
  [`activateForAttention`](../../src/terminal/tab-manager-types.ts) (it acks exactly that
  pane and keeps Focus Expand the user's setting). ⌘⇧A
  ([`focus-next-attention`](../../src/terminal/action-registry.ts)) is unchanged.
- Surface: a DL-13.1 popover anchored to a chip at the strip's trailing end, before the
  toolbar ([`deck-toolbar.tsx`](../../src/ui/toolbar/deck-toolbar.tsx)). Reuse the placement
  and dismissal pattern of [`toolbar-overflow-menu.tsx`](../../src/ui/toolbar/toolbar-overflow-menu.tsx)
  (Esc, outside click, DL-13.2). Rows are DL-13.8 two-line rows: glyph + badge, reason, then
  place (`space · branch`). Inferred entries say `inferred` (DL-27.3's word).
- No approve/deny/reply controls (ATT-D4). No new notification path.

## Approvals before dispatch

- [x] Reverse DL-27.26 (aggregate attention control) for the strip chip.
- [x] DL text below — approved 2026-10-06.

### Proposed DL text

Append to DL-27.26:

> **Amended 2026-10-06 (owner): the aggregate returns on the strip, not the sidebar.** A
> chip at the strip's trailing end prints the number of panes that are `asked` or `failed`
> (red dot when any failed, yellow otherwise) and is absent at zero. It opens a DL-13.1
> popover listing only those panes, loudest first, each a DL-13.8 two-line row: reason, then
> space and branch; an inferred state says so. Choosing a row is `activateForAttention` on
> that pane — it acknowledges that pane and no other. Working, done, idle and ended are
> counted in the footer, never listed. The popover answers nothing on the agent's behalf.

## Tasks

One commit per task, `git commit -- <paths>`, conventional scope.

### 1. Model (feat(attention))

- Pure function, beside the rail model, that turns `AgentRailView` into the popover's
  entries + footer counts, sorted failed → asked → asked (inferred). Unit tests cover empty,
  mixed, inferred, and a pane whose state changes between renders.

### 2. Chip + popover (feat(attention))

- Component under `src/ui/attention/` (new folder; F-rules: imported by the toolbar in the
  same task). Chip hidden at zero; `aria-haspopup="dialog"`, `aria-expanded`; accessible name
  `N need you`. Popover keyboard: arrows move, Enter activates, Esc closes and returns focus
  to the chip.
- Gallery specimen: empty/one/many/inferred/failed states, light and dark.
- Tests: chip count and colour; Enter on an entry calls `activateForAttention` with that
  pane only; Esc closes.

### 3. Wiring (feat(attention))

- Mount the chip in the strip; pass `activateForAttention` from `app.tsx` the way the rail's
  status click does (`requestAttentionFocus` / `runAttentionFocus` preflight dismisses
  overlays first).
- Tauri: renderer-only, so it renders on both hosts; say so in the PR.

### 4. Stale entries — investigate first (ATT-D3)

- A closed pane's unread attention vanishes today. Check whether the closed-tab record used
  by `reopenTab` (⌘⇧T) keeps the pane's agent, provider session identity and attention.
- If it does: list such entries dimmed with `Resume` (exact session, via the existing
  resume path) and `Dismiss`.
- If it does not: **stop**, write findings into this plan's handoff and the PR. A new
  retained-attention store is a spec decision, not a cloud call.

### 5. Rule text (docs(design-language))

- Apply the approved DL text; `npm test` runs
  [`design-language.test.ts`](../../scripts/design-language.test.ts).
- No `CHANGELOG.md` on the branch; written on `main` at merge.

## Verification (cloud runs these; report each as run/failed/unrun)

- `npm test`, `npm run build`, `npm run lint`, `npm run electron:build`;
  `npm run generate:menu:check` only if the menu registry was touched (it should not be).
- Gallery screenshots if a headless browser is available.
- Not on cloud: `electron:smoke` and the owner's eye review of chip placement, which
  decides acceptance.

## Cloud handoff

- Base `origin/main`; branch `feat/attention-popover`; open a PR, do not merge.
- Prompt carries this plan, the spec's decisions and ATT-D1–4, and repo rules R1, R2, R5
  (signals; window-scoped stores), R7.
- Expect conflicts in `docs/DESIGN-LANGUAGE.md` and `src/gallery/section-registry.ts`,
  which hold uncommitted work in the primary checkout; resolve on `main`, keeping both.

## Risks

- The strip is already dense (space name, capsules, toolbar); at narrow widths the chip
  must not push the space marks into overflow. Check at the minimum window width.
- The rail model rebuilds often; keep the entry function pure and cheap.

## Handoff

- 2026-10-06: plan drafted; no code yet.
- 2026-10-06: a first dispatch ran as a LOCAL background agent in `.claude/worktrees/` (the remote isolation fell back to local); stopped before any commit or push.
- 2026-10-06: dispatched as a one-time cloud routine `trig_01B3waLAa33jS9QJKmvQzvpE` (claude.ai/code/routines/trig_01B3waLAa33jS9QJKmvQzvpE), model claude-opus-5-5, env Default, firing 2026-10-05T18:4x UTC; target branch `feat/attention-popover`, PR expected, not merged.
- 2026-10-06: routine disabled before it fired (list_runs empty); the owner runs the prompt in a Claude Code web session by hand. Prompt: `/tmp/deck-cloud-prompts/`.
- 2026-10-07: PR #40 merged to `origin/main` (`db2727ab`) at the owner's request, before the eye review; CHANGELOG Unreleased entry in `a074bf03`. CI `check` passed; `backend-check` was cancelled unrun. Task 4 stopped with findings (nothing retains a closed pane's attention), so ATT-D3 is unbuilt and needs a spec decision. Open: the PR's eight owner items (age source, `asked` reason detail, narrow-width cost). Not accepted until the owner reviews the dev app.
