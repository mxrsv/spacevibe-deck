# Rail tools row and pane-header actions (slice 5)

Record: Active task plan — **Approved 2026-10-07** (owner: "Duyệt T1–T8 của slice 5 theo đề
xuất"). This plan is the implementing agent's authorization. Spec decision 9 was reworded
2026-10-07 (`15778e8d`) to match TOOLS2: global tools leave `More`, pane actions stay.
Spec: [navigation rail refresh](../specs/2026-10-06-navigation-rail-refresh.md) — TOOLS1,
TOOLS2; decisions 9 and 10; the "Mission Control stays hidden" note under Open decisions.
Base revision: `origin/main` `7cca410e` or later; runs after slices 3b and 4 merge (read
`origin/main` again at the start — the rail files below change under those slices).
Canonical path: `/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck/docs/plans/2026-10-07-rail-tools.md`
(gitignored; a worktree session reads and updates it here by absolute path).
Host: renderer only. Electron gets the rail's icon row and the pane-header actions. Tauri is
feature-frozen: its `RepositoryRail` and its toolbar `More` keep today's behaviour. No new host
command, no IPC shape change.
Mock: `docs/plans/2026-10-06-navigation-rail-mock/index.html`, Treatment `D · Recommended`
(`shots/p1-d.png` icon row at the foot, `shots/p1-d-collapsed.png` collapsed foot; `demo.css`
`.rail-foot` :94, `.tools` :97, `.tool` :98-100, `.pane-acts` :216-220; `demo.js` `TOOLS` :219,
`toolRow` :220, `menuPop` :397-404). The mock invents data; the code and this plan win.

## Problem

Global tools have no home. `SIDEBAR_TOOLS_HIDDEN = true`
([`sidebar-actions.tsx:68`](../../src/ui/sidebar-actions.tsx)) took the rail's `Tools` footer away
on 2026-08-17, so `More` carries the pane group (split, expand, close) **and** the global group
(Browser, Prompts, Settings) in one menu
([`deck-toolbar.tsx:241`](../../src/ui/toolbar/deck-toolbar.tsx)). Session history, Token usage
and Explorer have no row anywhere but the dock's own tab row and their chords. Owner decision 9:
tools come back as an icon row with tooltips at the rail's foot, and pane actions move to the
pane header.

## Facts this plan starts from (read at `7cca410e`)

- **The flag has three readers.** Defined `sidebar-actions.tsx:68`; read at
  [`app.tsx:2225`](../../src/ui/app.tsx) (`footer={SIDEBAR_TOOLS_HIDDEN ? undefined : railActions}`),
  [`deck-toolbar.tsx:241`](../../src/ui/toolbar/deck-toolbar.tsx) (`pinnedMenu`) and `:247`
  (`pinnedMenuAnchored`, the Prompt Board popover's anchor); the gallery reads it at
  [`chrome-fixtures.tsx:14,178`](../../src/gallery/chrome-fixtures.tsx). Top-tab mode
  (`compact`, `app.tsx:2009`) always puts the global group in `More` (DL-28.4).
- **The hidden footer's rows**: Open browser, Token usage, Session history (omitted when
  `sessionsSupported` is false), Prompts (with the popover slot), Settings
  (`sidebar-actions.tsx:76-114`). **There is no Files / Explorer row.** Explorer is the dock's
  `explorer` tab: `toggle-explorer`, ⌘⇧B / Ctrl+Shift+B
  ([`action-registry.ts:452`](../../src/terminal/action-registry.ts),
  [`default-keymaps.ts:219,391`](../../src/terminal/default-keymaps.ts)); its registry label is
  `Explorer`. The other tools: `toggle-sessions` ⌘⇧Y, `toggle-usage` ⌘⇧U, `toggle-prompts` ⌘⇧P,
  `toggle-browser` ⌘⇧I, `toggle-settings` ⌘, (`default-keymaps.ts:199-231`, Windows
  `:389-421`). The rows' callbacks are built at [`app.tsx:1899-1927`](../../src/ui/app.tsx):
  `openDockTab(...)` ([`settings-store.ts:245`](../../src/settings/settings-store.ts), open-only),
  `runAction("toggle-browser")` guarded by `browserSurfaceActive`, and guarded `togglePrompts` /
  `toggleSettings`.
- **The rail mounts the footer in two places**: `AgentRail` passes `props.footer` to Tauri's
  `RepositoryRail` ([`agent-rail.tsx:554`](../../src/ui/agent-rail.tsx)) and renders it below
  `usageSummary` in the Electron tree (`agent-rail.tsx:528-529`). Flipping the flag would
  therefore also change the frozen Tauri rail.
- **`More`** ([`toolbar-overflow-menu.tsx`](../../src/ui/toolbar/toolbar-overflow-menu.tsx))
  renders whatever groups `pinnedMenu` hands it, separated by a hairline; it has no opinion
  about which group is which. `deck-toolbar.test.tsx:111-139` pins today's seven rows.
- **The agent pane header has no actions.**
  [`pane-agent-header.tsx:83-112`](../../src/terminal/pane-agent-header.tsx) renders logo ·
  message · Claude-only Effort. It is a Preact tree rendered into the pane bar's host div by
  `mountPaneAgentHeader`, called from [`pane.ts:172`](../../src/terminal/pane.ts) — outside
  `App`'s tree, so it has no access to App callbacks. It stays visible when the legacy bar is
  hidden (`pane-agent-header.css:12-14`). The **plain pane bar is off by default**
  (`showPaneBar: false`, [`settings-schema.ts:252`](../../src/settings/settings-schema.ts);
  hidden at `06-stage-panes.css:526-529`) and a plain shell pane has no agent header, so
  TOOLS2's pane-header actions are **new UI that exists only on agent panes**.
- **The pane bar is the pane's drag handle** ([`pane-drag.ts:109`](../../src/terminal/pane-drag.ts),
  `el.closest(".pane__bar, .pane__anchor")`). The Effort control stops `pointerdown` and
  `mousedown` for that reason (`pane-agent-header.tsx:98-99`); a header button must do the same.
- **Pane-exact entry points already exist in `App`**: `closePaneAt(index, paneId)`
  (`app.tsx:1524`, the rail ✕'s close model, orphan sweep included), `focusRailPane(index,
  paneId)` (`app.tsx:390`, preflight + `activateForAttention`), and `tabsRef.current.splitActive`
  (`app.tsx:2014-2016`, active pane only). Expand is the global `focusExpand` setting
  (`app.tsx:2017`), not per pane.
- **The tooltip only opens below its trigger.** `tooltipAnchor`
  ([`action-tooltip.tsx:35-42`](../../src/ui/controls/action-tooltip.tsx)) returns
  `rect.bottom + 6` and `.action-tip` is `translateX(-50%)`
  ([`05-tab-bar-toolbar.css:380-383`](../../src/styles/05-tab-bar-toolbar.css)); DL-23.4 says
  "position `fixed` from a rect measured at open". At the rail's foot a below-placed tooltip
  falls off the window.
- **Collapsed rail (slice 4)**: `settings.sidebarCollapsed` becomes the avatar column
  (DL-27.29, plan [rail-collapsed](2026-10-07-rail-collapsed.md)); `toggle-sidebar` ⌘B is added
  there. The old footer CSS already sheds labels under `.window--sidebar-collapsed`
  (`15-rail-footer.css:80-92`), which predates the column.
- DL §28 (`DESIGN-LANGUAGE.md:3162-3223`) is hidden since 2026-08-17; DL-28.1–28.5 stand.
  `scripts/design-language.test.ts` guards `**DL-N.M**` markers — amend, never delete.

## Operating contract

**Decided — do not re-ask.** Spec decisions 1–12, every item of "Approve with this plan" once
ticked, and the DL text below once approved. A choice this plan makes is the owner's choice.

**Decide alone, then record** under "Decided alone" in the handoff, one line with the reason:
icon choice for Explorer, button size and spacing inside existing DL scales, CSS structure,
file and component names, test shape, which helper to reuse (`ToolbarControl` vs the tooltip
hooks directly), keyboard model of the row (plain Tab stops unless a roving model is cheaper),
narrow-pane handling of the header actions, the order of commits inside a task, and deleting
code the change leaves without callers (including `SIDEBAR_TOOLS_HIDDEN`). Never write "Needs
owner decision" for these.

**Hard stops — the only reasons to stop and ask:**
1. A change would touch PTY ownership, process classification, the window coordinator, tab
   materialization, pane layout (`split-tree.ts`, `layout-engine.ts`) or close/quit
   coordination. For T1 this means: only `pane-agent-header.tsx/.css`, the new bridge module and
   `app.tsx` may change on the pane side; **`pane.ts`, `terminal-manager.ts`, `tab-manager.ts`,
   `pane-lifecycle` and the layout files are off limits.** If a pane-exact split or close cannot
   be done through the existing `App` entry points listed above, stop.
2. A DL rule outside the approved text would have to change, or a test in
   `scripts/design-language.test.ts` can only pass by deleting a `**DL-N.M**` marker.
3. A red gate caused by this slice that cannot be fixed inside it. A red gate from another
   session's change is attributed in the handoff, not fixed.
4. Work outside the spec: a Mission Control button (it stays hidden —
   `MISSION_CONTROL_BUTTON_HIDDEN`), a new action id or chord, a settings key, a change to
   `default-keymaps.ts`, Tauri behaviour, the drag controller (DL-27.20), or anything of slices
   3b/4 that has not merged.
5. At the start: spec row 4 is not `Done` or `git status --porcelain` shows modified files other
   than this plan's own. Record "waiting on slice 4" or the dirty paths in the handoff and end.

On a hard stop: commit what is green, write the blocker and two or three options with a
recommendation in the handoff, and end the session. Do not wait mid-task.

**Where it runs.** The **primary checkout on `main`, after slice 4 has merged** (spec Delivery
slices row 4 `Done`; slice 3b `Done` before it). Slices 3b and 4 will have left the rail files
in their final shape, so no worktree is needed. Sonnet implementing agent. Run
`git status --porcelain` first; `docs/specs/2026-10-05-terminal-performance.md` belongs to
another session and is never touched. One `electron:dev` at a time.

**Commits.** One per task, `git commit -- <paths>` (`git add -- <new>` first), conventional
scope, never `git add -A` / `-a` / `stash` / `reset` / `clean`. Rebase on a moved `origin/main`
before pushing. Push `main` after the slice-end gates are green — approving this plan authorizes
that push. No tag, release or version bump.

**Gates — approving this plan is the request to run them.**
- After every task: `npm test`, `npm run build`.
- Slice end, in addition: `npm run lint`, `npm run electron:build`, `npm run generate:menu:check`
  only if a menu registry changed (none is expected), and `npm run electron:smoke` when no other
  `electron:dev` / Deck Dev is running (else unrun, with the reason).
- Gallery screenshots of the `navigation` section (expanded foot and collapsed foot) beside
  `shots/p1-d.png` and `shots/p1-d-collapsed.png`, saved under the session scratch dir, never
  in the repo, described in the handoff.
- Report each gate as passed / failed / unrun with the last output lines. Known flakes —
  attribute and rerun once: `search-bar` timeout, `prompt-popover` "Errors 1", `codex-integration`
  EPIPE, `verify-electron-monaco-smoke-package` "kill EPERM". Files under `.claude/worktrees/`
  are another session's nested worktree; attribute, never touch.

**Done.** Every task ticked, slice-end gates reported, `CHANGELOG.md` Unreleased entry
committed, spec Delivery slices row 5 set to `Done` with date and commits and the spec's
`Status` line updated, the DL "Chưa khớp thực tế" ledger row added as `building` (native walk
owed), handoff written. Slice 5 is the last slice: no next plan to draft.

## Approve with this plan (one batch)

Each item has one recommendation; the owner ticks or overrides once.

- [x] **T1. Pane-header seam (AGENTS.md R4 check).** The agent header lives in `src/terminal/`
  and is mounted by `pane.ts:172`, but the new buttons call only existing `App` entry points
  (`closePaneAt`, `focusRailPane`, `splitActive`, the `focusExpand` setting) and change no PTY,
  layout, tab-materialization or close-coordination module. Options: (a) a small bridge module
  `src/terminal/pane-header-actions.ts` that `App` registers handlers into and the header calls
  with `(paneId, action)` — the same module-level shape as `paneTails` and `chrome/events.ts`;
  (b) thread callbacks through `createPane` events → `pane.ts` / `terminal-manager.ts` — touches
  the R4 seam; (c) render the actions from `App` over the pane (portal) — duplicates layout
  knowledge. Recommended: **(a)**. It is not a fork under R4 as long as the hard-stop-1 file
  list holds; this item records that classification so the owner can overrule it.
- [x] **T2. What `More` keeps.** The spec contradicts itself: decision 9 says pane actions
  "leave `More`", TOOLS2 says they live "on the pane header **and in** `More`". Plain shell
  panes have no agent header and the bar is off by default, so a mouse user loses split/close on
  them if `More` drops the pane group. Options: (a) `More` keeps the **pane group only** on
  Electron's sidebar layout; the global group moves to the rail's icon row; top-tab mode
  (`compact`) and Tauri keep the global group in `More` (no rail there to hold it, DL-28.4);
  (b) `More` loses the pane group too; (c) leave `More` as is. Recommended: **(a)** — it is
  TOOLS2's literal text, keeps shell panes reachable, and leaves the toolbar's one control
  meaningful. Rail icon row is **Electron-only**; the frozen Tauri rail gets no footer.
- [x] **T3. "Files".** The hidden footer never had a Files row. Options: (a) an **Explorer**
  icon that opens the dock's explorer tab (`openDockTab("explorer")`, open-only like its
  siblings, tooltip `Explorer ⌘⇧B`, using the registry label so one name exists); (b) a row that
  opens the workspace folder in the external app (`externalAppControl`) — a different job; (c)
  omit it and ship five tools. Recommended: **(a)**. Order, per the mock and TOOLS1: Session
  history, Token usage, Explorer, Prompts, Browser, Settings. Session history is omitted, not
  disabled, when the host cannot answer (DL-28.3).
- [x] **T4. The row when the rail is collapsed (slice 4's avatar column).** The column is about
  one avatar wide, so six icons side by side do not fit. Options: (a) the mock's way —
  one `Tools` grid button at the column's foot that opens a DL-13 popover beside the column
  listing the six tools as rows with their chords, raising the stage overlay flag
  (`useStageOverlayFlag`) so the browser's native view steps aside, Esc returns focus to the
  button; (b) the six icons stacked vertically in the column, tooltips opening to the right
  (they would paint over the browser's native view); (c) hide the tools while collapsed.
  Recommended: **(a)** — it is `shots/p1-d-collapsed.png`, it needs no new tooltip direction,
  and the chords stay reachable. The Prompt Board popover anchors to that button while it is
  open from the collapsed rail.
- [x] **T5. Pane-header action visibility.** Options: (a) the mock's rule — the four buttons
  sit at the header's trailing end at `opacity: 0` and show on pane `:hover` and
  `:focus-within` (so the focused pane, whose terminal holds focus, always shows them);
  they stay in the tab order; reduced motion drops the fade (DL-1.5); (b) always visible;
  (c) focused pane only. Recommended: **(a)**. Buttons are Split horizontally, Split vertically,
  Focus expand (a toggle: `aria-pressed`, no painted state, DL-21.8) and Close pane, each with
  a DL-23 tooltip carrying the chord; they act on **their own pane** — split focuses it first via
  `focusRailPane`, close is `closePaneAt`, the same close model the rail's ✕ uses.
- [x] **T6. Tooltip direction.** The shared tooltip opens below only. Options: (a) add a
  `placement: "above"` option to `tooltipAnchor` / `ActionTooltip` (a `--above` modifier class
  with `translate(-50%, -100%)`), used by the rail's foot; below stays the default for the strip
  and dock; (b) a native `title` on the icons — no keyboard reach, no chord layout, against
  DL-14.4; (c) open to the right of the rail — collides with the native browser view.
  Recommended: **(a)**. It amends DL-23.4.
- [x] **T7. Icons paint no state (DL-28.5 stays).** The mock paints Sessions pressed. Options:
  (a) keep DL-28.5 and DL-21.8: the icons open and report nothing — no wash, no `aria-pressed`,
  no `aria-expanded` — because the surface they open is already on screen; (b) paint the open
  dock tab's icon with DL-21.1's wash. Recommended: **(a)** — a row that paints itself active
  promises a second press that closes, which these never do; Prompts keeps `aria-haspopup`
  without `aria-expanded`, as today.
- [x] **T8. The DL text below** (amends DL-23.4, DL-23.8, DL-28 header and 28.1–28.5, DL-32.7;
  adds DL-28.6 and DL-32.8).

### DL text to approve

Replace DL §28's "HIDDEN since 2026-08-17" blockquote by prepending, and leave the rest of the
blockquote as the record of the hidden period:

> **Restored 2026-10-07 (owner, decision 9) as an icon row on Electron's sidebar.** The tools
> are a single row of icon buttons at the foot of the rail, below the project list and above
> the usage summary, in this order: Session history, Token usage, Explorer, Prompts, Browser,
> Settings. `SIDEBAR_TOOLS_HIDDEN` is deleted. The frozen Tauri rail and top-tab mode do not
> mount the row.

Amend DL-28.1 (append):

> **Amended 2026-10-07 (owner):** the row sits below the project list and above the §33 usage
> summary; the usage summary, not the row, now closes the rail.

Amend DL-28.2 (append):

> **Amended 2026-10-07 (owner): icons, not rows.** The rail's own rows now carry a task label
> and a status line, so the foot reads as chrome beside them: six `RAIL_ICON`-sized icon
> buttons with DL-23's tooltip (name and chord) opening **above** the button (DL-23.4
> amended). Hover takes DL-21.2's wash, keyboard focus DL-21.3's outline, and an action that
> cannot run follows DL-23.6.

Amend DL-28.3 (append):

> **Amended 2026-10-07 (owner):** the members are Session history, Token usage, Explorer (the
> dock's explorer tab, ⌘⇧B), Prompts, Browser and Settings. Pane operations stay off the rail:
> they live on the agent pane's header (DL-32.8) and in `More` (DL-23.8).

Amend DL-28.4 (append):

> **Amended 2026-10-07 (owner):** top-tab mode and the Tauri host still stand the global group
> up in `More`; the Electron sidebar mounts the icon row instead and `More` then carries the
> pane group only.

Amend DL-28.5 (append):

> **Amended 2026-10-07 (owner): the icons keep the rule.** An icon opens its surface and
> reports nothing — no wash, no `aria-pressed`, no `aria-expanded` (DL-21.8).

New rule after DL-28.5 (never renumber; existing markers stay):

> **DL-28.6** **Collapsed, the row becomes one `Tools` button (2026-10-07, owner).** In
> DL-27.29's avatar column the six icons give way to a single grid button at the column's foot.
> Pressing it opens a DL-13 popover beside the column whose rows are the same six tools with
> their chords (DL-23.5's row shape); choosing a row runs it and closes the popover, Esc closes
> it and returns focus to the button, and the stage overlay flag is raised while it is open so
> the browser's native view steps aside.

Amend DL-23.4 (append):

> **Amended 2026-10-07 (owner): a tooltip may open above.** A trigger in the window's bottom
> edge — the rail's tools row — passes `placement: "above"`; the tooltip is then positioned
> from the trigger's top edge and centred above it. Every other trigger keeps the default,
> below.

Amend DL-23.8 (append):

> **Amended 2026-10-07 (owner):** on Electron's sidebar layout `More` carries the pane group
> only; the global group sits in the rail's icon row (DL-28 amended). Top-tab mode and Tauri
> print the pane group, a hairline, then the global group, as before.

Amend DL-32.7 (append) and add DL-32.8:

> **Amended 2026-10-07 (owner):** the header is logo · message · Effort (Claude only) · pane
> actions (DL-32.8).
>
> **DL-32.8** **The agent header carries its pane's actions (2026-10-07, owner).** Four
> icon buttons end the header: Split horizontally, Split vertically, Focus expand and Close
> pane, each with DL-23's tooltip (name and chord). They act on the pane whose header holds
> them, not on whichever pane is focused. They are hidden (`opacity: 0`) until the pane is
> hovered or holds focus, stay in the tab order, and drop the fade under reduced motion
> (DL-1.5). Hover is DL-21.2's wash and focus DL-21.3's outline; Focus expand is a toggle that
> paints no state (DL-21.8). Each stops `pointerdown` and `mousedown`, so a press on a button
> never starts the pane drag the rest of the header begins (`pane-drag.ts`). A plain shell pane has no agent
> header and keeps `More`. When the pane is too narrow for the message, the split buttons drop
> first and Focus expand and Close pane stay.

## Tasks

Each task ends green on the per-task gates and in one commit.

### 1. Tooltip placement (feat(chrome))
- [ ] `tooltipAnchor(element, placement = "below")` and `ActionTooltip` take
  `placement: "below" | "above"`; `above` anchors at `rect.top - TOOLTIP_OFFSET` and adds
  `action-tip--above` (`translate(-50%, -100%)`) in `05-tab-bar-toolbar.css`. Default behaviour
  is byte-identical for every existing caller (`useTooltipVisibility.open`,
  `tooltipTriggerProps`).
- [ ] Tests beside `action-tooltip` / `feature-toolbar.test.tsx`: below unchanged, above places
  over the trigger and carries the modifier; at the left edge an icon about 20px from the window's left stays fully on screen (the 90px
  `TOOLTIP_EDGE_MARGIN` was sized for the top toolbar; widen or add a margin for `above` if a
  240px tooltip would clip).

### 2. Rail icon row (feat(rail))
- [ ] Rewrite [`sidebar-actions.tsx`](../../src/ui/sidebar-actions.tsx) in place (F1) as the
  icon row: Session history (omitted without `sessionsAvailable`), Token usage, Explorer
  (T3), Prompts (DL-23.6 unavailable with its reason, popover slot over the whole row,
  `aria-haspopup` only), Browser, Settings. Label and chord come from `toolbarLabel` /
  `shortcutLabel` so the strip, the menu and the row cannot say different things; tooltips use
  placement `above` (T6). Build the items as `ToolbarItem`s and reuse `ToolbarControl`
  (export it from `feature-toolbar.tsx`) if its `.iconbtn` styling fits the foot; otherwise a
  rail-scoped button with `tooltipTriggerProps`. Open-only, no state (T7).
- [ ] `15-rail-footer.css`: replace the row/label rules with the icon row (hairline above, one
  row, gap per the mock's `.tools`), keep `.sidebar-actions__slot`'s popover anchoring (flies
  up and right from the row's left edge); drop `.sidebar-actions__label` and its
  `21-windows-weights.css:130` entry, and the `.window--sidebar-collapsed` row rules the
  collapsed button (task 3) replaces.
- [ ] Order in `AgentRail`: tools row above `usageSummary` (mock `p1-d.png`: icons, then the
  usage line), one hairline for the pair. Update the specimen defaults in
  `chrome-fixtures.tsx` and the other gallery readers (`agent-status-rail.tsx`,
  `chrome-section.tsx`).
- [ ] Rewrite `sidebar-actions.test.tsx` (six buttons in order, Sessions omitted, Prompts
  unavailable reason, each opens once and a second press while open is a no-op, no
  `aria-pressed` / `aria-expanded`, tooltip above on focus) and the `agent-rail.test.tsx`
  footer cases.

### 3. Wiring and `More` (feat(rail))
- [ ] Delete `SIDEBAR_TOOLS_HIDDEN`. `App` derives `railToolsMounted = sidebar &&
  !isTauriHost()` (`app.tsx:2047` already has `tauriHost`) and passes
  `footer={railToolsMounted ? railActions : undefined}`; Tauri's `RepositoryRail` gets no
  footer. Add `railToolsMounted` to `DeckToolbar`'s props: `pinnedMenu` is the pane group when
  mounted, pane + global otherwise (T2); `pinnedMenuAnchored` follows the same condition so the
  Prompt Board popover has exactly one anchor.
- [ ] Add the Explorer callback to `railActions` (`openDockTab("explorer")`).
- [ ] Update `deck-toolbar.test.tsx`: sidebar + rail mounted → four pane rows; compact and
  Tauri → seven rows as today; "never puts the rail's own rows on the bar" still holds.
  Every chord in `default-keymaps.ts` is untouched (`git diff --stat` shows no change to it).

### 4. Collapsed `Tools` button (feat(rail))
- [ ] Re-read slice 4 as merged (`AgentRail`'s collapsed branch, `sidebarEffectivelyCollapsed`,
  the avatar column's foot, the flyout's `useStageOverlayFlag` use) and reuse its popover
  plumbing. One grid button at the column's foot (T4) opening the six rows with chords;
  Prompts anchors its popover to that button's slot while open; Esc returns focus to it;
  reduced motion drops the transition.
- [ ] Tests: collapsed shows one button and no icon row, expanded the reverse; a row runs its
  callback and closes the popover; Esc and outside press close it; the overlay flag is raised
  and cleared.

### 5. Pane-header actions (feat(pane-header))
- [ ] New `src/terminal/pane-header-actions.ts`: a module-level registry (`registerPaneHeaderActions`
  returns its disposer; `paneHeaderActions` reads the current handlers; a no-op default so
  the header renders in tests and the gallery without `App`). `App` registers handlers that
  resolve the pane's tab index from `tabViews` and call `closePaneAt`, `focusRailPane` +
  `splitActive`, and the `focusExpand` toggle (T1). No file in the hard-stop-1 list changes.
- [ ] [`pane-agent-header.tsx`](../../src/terminal/pane-agent-header.tsx): four buttons after
  Effort, labels and chords from `toolbarLabel` / `shortcutLabel`, tooltips per DL-23, Focus
  expand `aria-pressed` from `settings.value.focusExpand` with no painted state, each button
  stops `pointerdown` / `mousedown`, `disabled` never used (a closed pane's header is gone).
  Exported header stays Electron-only through the existing `__deckHost` guard
  (`pane-agent-header.tsx:121`).
- [ ] `pane-agent-header.css`: reveal on `.pane:hover` / `:focus-within` (T5), both the
  `--chrome-2` and the focused `--bg` sheet backgrounds (`pane-agent-header.css:20-40`),
  reduced-motion drop, narrow-pane rule from DL-32.8 (container query on the bar, or the
  smallest equivalent already used in the repo — decide alone).
- [ ] Tests in `pane-agent-header.test.tsx`: four buttons present with the registry labels;
  Close calls the handler with **this** pane's id even when another pane is focused; Split on an
  unfocused pane focuses it then splits it; Expand reflects and flips `focusExpand`; pressing a
  button does not start a pane drag; shell panes render no actions; no handlers registered
  renders without throwing.

### 6. Rule text and living docs (docs(design-language))
- [ ] Apply the approved DL text above. Add the "Chưa khớp thực tế" ledger row: *The rail's
  tools row and the pane-header actions are a shipping surface*, `building`, built and
  unit-verified, native walk and owner eye review owed, with the walk list: six tools by pointer
  and by chord, Prompts anchoring from the row and from the collapsed button, the tooltip above
  at a short window, the collapsed popover over the browser tab, the header actions on a
  focused, a hovered and a narrow pane, and a shell pane's `More`.
- [ ] Update [`internals/agent-rail.md`](../internals/agent-rail.md) where it describes the
  footer and `usageSummary` (add the tools row above it), and the toolbar/`More` description in
  `docs/internals/` if one exists; grep `docs/user/` for `More`, "Tools" and "sidebar" and fix
  what now reads wrong (D8, D12). The hidden-tools comments in `deck-toolbar.tsx`,
  `app.tsx:2223-2225` and `sidebar-actions.tsx` go with the flag.

### 7. Slice end (docs(changelog))
- [ ] Slice-end gates; gallery screenshots; `CHANGELOG.md` Unreleased entry (tools row, pane
  actions on the header, `More` shrinks); spec row 5 `Done` with date and commits, spec `Status`
  line; push; handoff.

## Risks
- **A split from an unfocused pane's header** must split that pane. It relies on
  `focusRailPane` making the pane active synchronously enough for `splitActive` to read it; the
  test in task 5 is the proof. If it cannot be made true through the existing entry points, that
  is hard stop 1 (a pane-exact split belongs to `tab-manager`), not a reason to add one.
- **Header width.** Four 22px buttons plus Effort leave a 24-column pane (the floor from
  [pane-minimum-columns](2026-09-21-pane-minimum-columns.md)) almost no message; the narrow rule
  must keep the message from collapsing to nothing.
- **Tooltip and popover over the native browser view.** The above tooltip stays inside the
  expanded rail; the collapsed button's popover reaches the stage and needs the overlay flag.
- **The Prompt Board popover has one anchor at a time.** Expanded: the row's slot; collapsed:
  the button's slot; compact and Tauri: `More`. Two simultaneously would double-render it.
- **Slices 3b and 4 move the same rail files**; read the merged `agent-rail.tsx`, its CSS and the
  gallery specimens before editing, and keep their behaviour.
- Windows weights: `21-windows-weights.css:130` lists `.sidebar-actions__label`; drop the entry
  with the rule and run `windows-weights.test.ts` in the same task.
- DL-27.29 (the avatar column) and DL-28.6 / DL-32.8 here depend on slice 4's and this slice's
  text being the only additions to §27, §28 and §32; re-grep the numbers before writing them.

## Handoff
- 2026-10-07: plan drafted at `7cca410e` while slice 3b runs on `main` and slice 4 in
  `feat/rail-collapsed`; no code. Waiting on owner: the "Approve with this plan" batch (T1–T8).
- 2026-10-07: owner approved T1–T8 as recommended; slices 3b (`8be0c4fa`) and 4 (`387ff258`) are merged, so this runs on `main` now.
- 2026-10-07 (implementing session): started on `main` at `6ba096d2`, clean except the other session's spec. Deck Dev (owner's) is running, so `electron:smoke` will be unrun. Task order changed (decided alone): 1 tooltip, then 3 wiring (flag deletion avoids an import cycle between `sidebar-actions` and `deck-toolbar`), then 2 icon row, 4, 5, 6, 7.
  - Task 1 done in `bd7d8781`. Anchor carries `placement: "above"` only for above (below keeps its old shape); `ActionTooltip` reads it; above clamps at 124px (half of the 240px cap), below stays 90. Gates: `npm test` 11147 passed, only the 8 known `.claude/worktrees/laughing-shamir-104b50/` files red; `npm run build` exit 0.
  - Task 3 done in the commit after `bd7d8781` (`feat(rail): mount the tools footer...`). `SIDEBAR_TOOLS_HIDDEN` deleted; `railToolsMounted = sidebar && railAvailable && !isTauriHost()` (App) feeds `footer` and `DeckToolbar`. Decided alone: `railAvailable` is part of the condition so a window with no live rail (no tabs) keeps the global group in `More` — otherwise Settings and Prompts lose their only pointer route; `AgentRail` no longer passes `footer` to Tauri's `RepositoryRail` (T2: no Tauri footer), covered by a new test; `deck-toolbar.test.tsx` got an `afterEach` unmount because open `More` menus leaked rows into the next test. Explorer callback and the new row come in task 2. Gates: `npm test` 11152 passed, only the 8 known worktree files red; `npm run build` exit 0.
  - Task 2 done (`feat(rail): draw the tools as an icon row above the usage summary`). `sidebar-actions.tsx` rewritten in place: six `iconbtn` buttons at `RAIL_ICON`, built from `ToolbarItem`s (`railToolItems`), tooltip above via `useTooltipVisibility("above")`. Decided alone: not `ToolbarControl` (it emits `aria-expanded` for `dialog`, against T7); all tooltips are suppressed while the Prompt Board is open (it flies up over the same space); plain Tab stops, no roving model; Explorer icon is `TreeView` (the dock registry's own); `toolbarLabel` moved to `src/ui/toolbar/toolbar-label.ts` (re-exported from `deck-toolbar`) so the row and the pane header do not import the toolbar; `.sidebar-actions + .agent-usage-summary` drops the summary's own hairline and margin so the pair shares one seam; `design-language.test.ts` selector list now names `.sidebar-actions__tool` (the old names no longer exist; that check was vacuous for missing rules, no DL marker touched). Gates: `npm test` 11155 passed, only the 8 known worktree files red; `npm run build` exit 0; `tsc --noEmit` clean.
  - Task 4 done (`feat(rail): fold the tools into one button in the collapsed column`). New `src/ui/rail-tools-menu.tsx` (DL-23.5 row via the `toolbar-menu__*` classes, placement/dismiss/overlay-flag from `worktree-card-menus`), `SidebarActions` takes `collapsed`, `RailAvatarColumn` takes `footer`. Decided alone: the `Tools` button uses a native `title` like the avatars (a tooltip centred above a 36px column hangs far from it; no new tooltip direction needed); `aria-haspopup="menu"` + `aria-expanded` on that one button (it is a menu trigger, not one of the six open-only tools); choosing a row closes without restoring focus, Esc restores it. `design-language.test.ts` refuses a cited rule the rulebook does not declare, so DL-28.6 and the §28 amendments (28.1, 28.2, 28.4, 28.5, the Restored blockquote) landed in this commit instead of task 6; the DL-28.3 amendment waits for DL-32.8 (task 5/6). Gates: `npm test` 11165 passed, only the 8 known worktree files red; `npm run build` exit 0; `tsc --noEmit` clean.
  - Task 5 done (`feat(pane-header): give the agent header its pane's split, expand and close`). Bridge `src/terminal/pane-header-actions.ts` (registry + `createPaneHeaderHandlers(deps)` so the rules are unit-tested without mounting `App`); `App` registers it in an effect. No hard-stop-1 file touched (`git diff` shows only the header tsx/css/test, the bridge, `app.tsx`, DL). Decided alone: split and Focus expand focus their own pane first through `focusRailPane` and proceed only if `activePaneId()` really equals it (advisor-flagged: the attention preflight refuses while a preset draft is open and a blind split would hit the wrong pane); Focus expand also focuses first, since it expands the focused pane; narrow rule is a JS `ResizeObserver` on the header at 280px, not a container query (`container-type` is layout containment, so the bar would become the containing block of the `fixed` tooltips); tooltips open below (default); Effort stays first in DOM order so existing tests and keyboard order keep it first. The whole of DL §28/§23/§32 text landed here (the DL test refuses citations of rules the rulebook lacks), so task 6 keeps only the ledger row and the living docs. Gates: `npm test` 11182 passed, only the known `.claude/worktrees/laughing-shamir-104b50/` files red (9 files incl. its monaco-smoke-package copy); `npm run build` exit 0; `tsc --noEmit` clean.
  - Task 6 done (`docs(design-language): record the tools row ...`). The rulebook text itself landed with tasks 4 and 5 (see above); this commit adds the "Chưa khớp thực tế" ledger row (`building`, walk list as planned) and a "The tools row" section in `docs/internals/agent-rail.md`. `docs/user/` has no mention of the footer, `More` or the pane header, so nothing there changed. `docs-compliance.sh` passes (D5) and `docs-anchors.sh` exits 0.
- 2026-10-07 slice end (implementing session, `main`, pushed `6ba096d2..294a52d6`): tasks 1–7 done. Commits: `bd7d8781` tooltip, `ce9fa078` wiring, `7c8b8665` icon row, `9576fb6e` collapsed button, `40be8e30` pane header, `90355cab` docs, `7f1cb447` prettier, `a9f81237` CHANGELOG, `294a52d6` spec row 5 Done. Gates: `npm test` last full run 11182 passed, red only in the known `.claude/worktrees/laughing-shamir-104b50/` copies; `npm run build` exit 0; `npm run lint` exit 0 (warnings only, after prettier fix); `npm run electron:build` exit 0; `tsc --noEmit` clean; `generate:menu:check` not run (no registry change); `docs-compliance.sh` and `docs-anchors.sh` exit 0; `npm run electron:smoke` UNRUN because the owner's Deck Dev (`electron-dev-watch.mjs`) is running. Gallery shots (scratch `/private/tmp/claude-501/scratch/shots/`, legacy rail swallowed via init script, `.gx-section` identity transform neutralised because it becomes the containing block of `fixed` tooltips in the gallery only): expanded foot with the Explorer tooltip above, collapsed column with the Tools popover, and a hand-mounted header on four panes (rest, hover, tooltip, narrow).
  - Decided alone, owner's eye: (1) `railAvailable` is in `railToolsMounted`, so an empty Electron window keeps Settings/Prompts in `More`; (2) all rail tooltips are suppressed while the Prompt Board is open; (3) the collapsed `Tools` button uses a native `title`; (4) split and Focus expand focus their pane first and abort if it did not take focus; (5) narrow rule is a 280px ResizeObserver, splits drop; at the 24-column floor a Claude header still leaves its message about 3 characters at rest (Effort + two actions + reserved space) — a known limit, not fixed; (6) DL text landed with tasks 4/5 because the DL test rejects cited rules the rulebook lacks.
  - Owed: owner's native walk (ledger row in DL, REVIEW1). No hard stop was hit.
