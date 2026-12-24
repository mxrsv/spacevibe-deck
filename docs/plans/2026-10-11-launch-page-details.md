# Launch page details (launch actions, package C, wave 2)

Record: Active task plan — **Approved 2026-10-11** (owner, in session: all of package C; missing
agents as dimmed tiles carrying Install; the DL-4.1 text below verbatim; a worktree based on local
`main`).
Once approved, this plan and the [umbrella plan](2026-10-08-launch-actions.md)'s shared contract
are the implementing agent's authorization, with the deviations listed under Operating contract.
Spec: [launch actions](../specs/2026-10-08-launch-actions.md) — PAGE3, PAGE4, PAGE5, PAGE6;
decisions 5–8 and 14–15; Work packages row C.
Depends on B (Done 2026-10-08). Runs beside B2 (not started).
Canonical path: `/Users/kyantran/Documents/Development/spacevibe-workspace/spacevibe-deck/docs/plans/2026-10-11-launch-page-details.md`
(gitignored; the worktree session reads and updates it here by absolute path).
Host: renderer, plus one `tab-manager.ts` parameter variant. The launch page exists only on
Electron (`agentLaunchPageAvailable`). The card component is shared with the Open board
(`board-agent-launcher.tsx`), so the new tile reaches the Open board on both hosts; the Install
control already omits itself where `agentInstallAvailable` is false (Tauri).
Mock: `docs/plans/2026-10-06-navigation-rail-mock/index.html`, tab 3 `Launch`, options `P1 Mono`,
`P2 Popover`, `P3 Before start`, `P4 Removed` (`demo.js` `tile`, `launchPage`, `profilePop`,
`noticeHtml`; `demo.css` `.tile*`, `.ctxb`, `.preview`, `.pop.prof`, `.notice`). The mock's
coloured letter squares are placeholders for the real `AgentGlyph` logos.

## Facts this plan starts from (local `main` `7193a28b`, 2026-10-11)

- [`agent-launch-page.tsx`](../../src/launcher/agent-launch-page.tsx) renders Back, the
  eyebrow + heading, `AgentLaunchContext` (package B), the cards, `QuickAgentEditor` behind
  `Add agent`, a pending line, the error `<p role="alert">`, and the footer with its gear.
- [`agent-launch-cards.tsx`](../../src/launcher/agent-launch-cards.tsx): one row per card
  (logo · name · `ArrowRight`), a 34px `PlusCircle` `NewSpaceButton` on the right edge with a
  DL-13.7 tip, a `Terminal` card, and the `Add agent` card. Shared with
  `src/open-board/board-agent-launcher.tsx`.
- `app.tsx` passes `agents={quickAgentOptions(launcherAgents(), settings.value.quickAgentIds)}`;
  [`quickAgentOptions`](../../src/settings/quick-agents.ts) drops every missing agent, so the
  `Not installed` card never renders on the page today.
- The editor holds the Install control since 2026-10-10
  ([agent-install plan](2026-10-10-agent-install.md), item 4 left its fate to this package).
  [`AgentInstallControl`](../../src/launcher/agent-install-control.tsx) is the one control every
  agent list renders; `installOfferFor` returns `none` when install is unavailable (Tauri),
  disabled, or unprobed.
- `quickAgentChoices` / `toggleQuickAgent` are also used by Settings → Quick agents
  (`quick-agents-section.tsx`), which already offers Install. Pinning lives on there.
- [`LaunchCommandOverride`](../../src/terminal/agent-launch-target.ts) is a one-variant union
  (`install`) taken by `launchAgentAtTarget` (`tab-manager.ts` ~:1515). Its comment reserves the
  second variant for PAGE4. `pageAgentCommand` resolves the stored default through
  [`agentLaunchCommand`](../../src/lib/launch-command.ts); `profilesForAgent` and
  `catalogLaunchCommand` give an agent's own commands.
- The page store ([`agent-launch-page-store.ts`](../../src/launcher/agent-launch-page-store.ts))
  keeps `error: string | null`; `run(agentId, placement)` calls `request.launch`.
  `eventInOpenLaunchPopover` only knows `.nt-workspace-picker`.
- DL §7 (invariant): nothing moves except the listed transitions — the mock's arrow
  `translateX(3px)` on hover is **not** allowed; colour change only. DL-20.1 radius roles,
  DL-20.2 `--duration`/`--ease`, DL-21 states apply.
- `docs/user/agents.md` (:89, :104–106) describes the launcher's `Add agent` list.

## Operating contract (package C)

The umbrella's shared contract applies, with these owner-approved deviations (2026-10-11):

- **Base and worktree:** `/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/launch-page-details`,
  branch `feat/launch-page-details`, created from **local `main` `7193a28b`**, not `origin/main`:
  local `main` is 35 commits ahead of origin and carries the agent-install work that edits
  `agent-launch-cards.tsx`, `quick-agent-editor.tsx` and `agent-launch-page.css`.
- **Gates follow AGENTS.md (2026-10-09), not the umbrella's per-task full suite:** after each
  task, the Vitest files beside the changed files plus `npx tsc --noEmit -p tsconfig.json`; at
  the end, `npm run lint`, `npx vitest run scripts src/styles`, one full `npm test`,
  `npm run build`, `npm run electron:build`, and the Electron E2E gate (run by the lead).
- **Stop before merge:** no `CHANGELOG.md`, no spec table row, no push. Handoff ends with
  "ready for review" and the branch head.

**Write set:** `agent-launch-cards.tsx`, `agent-launch-page.tsx` (+ test),
`agent-launch-page.css`, `quick-agent-editor.tsx` (+ test, deleted), the profile popover and
preview (new files in `src/launcher/`), `src/settings/quick-agents.ts` (+ test),
`src/lib/launch-command.ts` (+ test, one exported helper), `docs/user/agents.md` (the launcher
passages only).

**Touch points:**
- `agent-launch-page-store.ts`: the failure record and the override argument of `run` only;
  `eventInOpenLaunchPopover` gains the profile popover.
- `app.tsx`: the `<AgentLaunchPage>` props and the `launch` closure inside
  `openAgentLaunchPage` (pass the override through). Nothing else.
- `agent-launch-target.ts`: the `profile` variant of `LaunchCommandOverride` only.
- `tab-manager.ts` (R4): inside `launchAgentAtTarget`, the `profile` branch only.
- `docs/DESIGN-LANGUAGE.md`: DL-4.1 (approved text), DL-32.6, one ledger row.
- `docs/specs/2026-10-08-launch-actions.md`: decisions 14–15 and the PAGE3/PAGE6 wording
  (done by the lead in task 0).

**Decide alone, in addition to the umbrella's list:** the preview's wording for the Terminal
card and for a missing agent; whether the preview is `aria-describedby` of the cards or a plain
status line (never `aria-live` on hover); the popover's file name and keyboard model (reuse the
`WorkspacePicker` / DL-13 popover pattern, do not invent one); the `Custom profile` label rule.

**Hard stops particular to C:**
- Anything in `tab-manager.ts` beyond the `profile` branch (journal, telemetry, arming and
  validity rules for the existing paths stay byte-identical).
- The context row component (`agent-launch-context.tsx`, `launch-checkout-picker.tsx`) — B2's
  touch point. Its restyle is CSS in `agent-launch-page.css` only.
- Showing an exit code, or watching the PTY after spawn (decision 7).

## Tasks

### 0. Spec decisions (lead, `docs(spec)`) — done in the worktree before task 1
- [x] Decisions 14 (missing agents as dimmed tiles with Install; editor removed; pinning in
  Settings) and 15 (DL-4.1 text approved verbatim); PAGE3 and PAGE6 wording.

### 1. Tiles and page composition — `feat(launcher)` (PAGE3 tile, PAGE6)
- [x] **Tile** (`agent-launch-cards.tsx` + CSS), from the mock's `.tile`:
  - fixed ~74px tall, `--radius-control`, today's `--chrome-1` surface and `--hair` border;
    hover/focus-within `--chrome-2` + `--hair-strong`;
  - the press is one `<button>` covering the tile (absolute inset), a column: top row = 20px
    logo + 12px name (weight 550 as today); bottom-right = `ArrowRight` in `--text-faint`,
    `--text-primary` on hover/focus — **colour only, no transform** (DL §7);
  - `NewSpaceButton` becomes a ~24px square icon button at the tile's bottom-left
    (`--radius-tight`, it sits inside the tile), a sibling of the press (never nested), keeping
    its DL-13.7 tip, delays and `aria-label`; shown only when `onRunInNewSpace` is set;
  - the Terminal card keeps its `Terminal` icon and behaviour;
  - keep `data-launch-primary` on the press and `data-launch-terminal`.
- [x] **Missing agents** (decision 14): page list = today's `quickAgentOptions` result, then the
  `Terminal` card, then every missing agent from `launcherAgents()` (catalog order) — a new pure
  `launchPageAgents(options, quickAgentIds)` in `src/settings/quick-agents.ts` with tests
  (installed order unchanged; missing appended; disabled agents absent as today).
  A missing tile: logo + name dimmed (`--text-faint`, or opacity on that row only), bottom-left
  `Not installed` (`--type-micro`), press `disabled` with `aria-label` `<label> is not installed`,
  and `AgentInstallControl` at the bottom-right as a sibling of the press at full contrast. No
  `NewSpaceButton`, no arrow.
- [x] **Page** (`agent-launch-page.tsx`): drop the eyebrow + heading, the `Add agent` card,
  `QuickAgentEditor` and its state, the footer + gear, and the `choices` / `onToggleChoice`
  props. Keep Back + `Esc`, the context row, the loading line, the empty-agents state with its
  `Choose agents` route (`onSettings`), the pending line. Delete `quick-agent-editor.tsx` and its
  test, and the `.agent-launch-page__heading/__eyebrow/__add/__editor/__footer` rules.
  `AgentLaunchCards` loses `onEditAgents` / `editing`.
- [x] **Context row restyle** (CSS only, mock `.ctxb`): the workspace and checkout triggers as
  28px boxed pills (`--input-bg`, `--hair` border, `--hair-strong` on hover, `--radius-tab`);
  the placement chip follows them (no `margin-left: auto`), preceded by a `→` in `--text-faint`
  (decorative: CSS `content: "→" / ""`), drawn as the same pill without hover — it is identity,
  not a control.
- [x] `app.tsx`: `agents={launchPageAgents(...)}`; drop `choices` / `onToggleChoice`.
- [x] Tests: update `agent-launch-page.test.tsx` (heading, footer, `Add agent`, editor cases
  removed; new: missing tile disabled with `Not installed` and an Install control outside the
  press; Terminal card position; ⊕ only on a split target).
- Gate: `npx vitest run src/launcher src/settings/quick-agents.test.ts src/open-board` + tsc.

### 2. Command preview — `feat(launcher)` (PAGE3 preview, DL-4.1)
- [x] `src/lib/launch-command.ts`: `agentLaunchCommandChoices(agentId, profiles, defaults,
  customAgents)` → `{ default: string; commands: readonly string[] } | null` — the agent's
  default (`agentLaunchCommand`) first, then its other own commands and the catalog command,
  de-duplicated. Tests.
- [x] A preview line under the grid (mock `.preview`): hovering or focusing a tile's press or
  ⊕ shows `<code>` with the command in `--board-font` (the per-visit pick from task 3 when set),
  then `in <checkout path>` and `· Split beside <agent>` / `· New space` (⊕ always `New space`;
  the press follows the chip). Nothing hovered: `Hover or focus an agent to see the exact
  command` in `--text-faint`. The Terminal card: plain words, no `<code>`. A missing tile: the
  hint. Not `aria-live`.
- [x] App passes the per-agent choices (computed from `settings.value`) as a prop; the page
  never reads settings itself.
- [x] DL-4.1: append the approved sentence verbatim:
  "One exception in chrome: the launch page's command preview (DL-32.6) prints the exact
  command in `--board-font`, because a shell line's flags, quotes and spaces must read exactly
  as they will run."
- Gate: page tests (hover/focus → command, blur → hint, ⊕ → `New space`), `scripts/` DL tests,
  tsc.

### 3. Profile popover and override — `feat(launcher)` (PAGE4, R4 touch point)
- [x] `LaunchCommandOverride` gains `{ kind: "profile"; command: string }` (doc comment: an
  agent launch — recorded and counted like any other).
- [x] `launchAgentAtTarget`, `profile` branch only: the command must be one of
  `agentLaunchCommandChoices(agentId, …).commands` for the current settings, else
  `{ kind: "failed", message: "That launch command is no longer available. Choose another." }`;
  then it runs exactly the normal agent path with that command (journal `launchCommandByPane`,
  `armLaunch`, `countAgentLaunch`); `valid()` re-checks the command is still listed. Tests in
  the existing tab-manager launch test file for: accepted pick, unlisted pick refused, journal
  and count recorded.
- [x] Store `run(agentId, placement, override?)` → `request.launch(…, override)`; the `app.tsx`
  `launch` closure forwards it to `launchAgentAtTarget`.
- [x] Chip at the right end of the preview line: sliders icon + `Default profile`, or
  `Custom profile` once any pick differs from a default. Opens an anchored popover (DL-13,
  `--radius-surface`): a section per installed agent on the page (glyph + label), one row per
  command (check on the active one, `default` marker on the default), a separator, then
  `Edit profiles in Settings…` (→ `onSettings`, Settings → Agents). A pick is page-component
  state: it changes the preview and the next launch; leaving the page forgets it (DL-32.6
  no-state). Escape closes the popover before the page (`eventInOpenLaunchPopover`). Omit the
  chip when no installed agent is on the page (DL-32.5).
- Gate: page + store + tab-manager launch tests, tsc.

### 4. Failure with Retry — `feat(launcher)` (PAGE5)
- [x] Store: replace `error: string | null` with `failure: { message; agentId; placement;
  override? } | null` (thrown errors keep the generic message and still record the attempt).
  `retry()` re-runs the recorded attempt; cleared by `open`, `close`, `retarget` and a new run.
- [x] Page: mock `.notice.err` — warning icon, the message, a `Retry` button (disabled while
  pending) — `role="alert"`. No exit code.
- Gate: store + page tests, tsc.

### 5. Docs — `docs(design-language)` + `docs(user)`
- [x] DL-32.6 rewritten for the shipped page: tile shape, ⊕ bottom-left, missing tile with
  Install, no heading/`Add agent`/footer, the preview line and profile chip. Keep the
  `**DL-32.6**` marker and the context-row sentences B wrote (restyled as pills).
- [x] Ledger row: "The launch page's tiles, preview and profile popover are a shipping
  surface" — `building`, native walk and owner eye review owed.
- [x] `docs/user/agents.md`: the launcher has no `Add agent` list; quick agents are chosen in
  Settings; missing agents show on the launcher with Install.
- Gate: `npx vitest run scripts src/styles`, `bash ~/.claude/scripts/docs-anchors.sh`.

### 6. End gates (lead)
- [ ] `npm run lint`, full `npm test`, `npm run build`, `npm run electron:build`.
- [ ] Electron E2E (AGENTS.md gate, `playwright-core`, scratch `userData` wrapper, Electron
  lock): open the page; tiles render; hover → command preview; ⊕ hover → `New space`; profile
  popover pick changes the preview and the launched command; Esc closes popover then page; a
  split press and a ⊕ press each land where the chip says; a missing agent's tile is dimmed and
  shows Install; Back/Esc. Screenshots to scratch, compared with the mock.

## Handoff

- 2026-10-11 (lead): plan drafted and approved in session. Worktree created at local `main`
  `7193a28b`, `npm install` done. Task 0 next.

- 2026-10-11 (implementing agent, Sonnet): tasks 1-5 done on `feat/launch-page-details` in
  `/Users/kyantran/Documents/Development/spacevibe-deck-worktrees/launch-page-details`, branch head
  `a5de29f8`, based on `7193a28b`. Task 6 is the lead's. **Ready for lead review.** No Electron
  app, `electron:dev` or `electron:smoke` was run, and nothing was pushed.

  **Commits**
  - Task 1 `c1c606b4` feat(launcher): tiles with Install for missing agents, no heading or Add agent
  - Task 2 `eb80295f` feat(launcher): preview the exact launch command under the tiles
  - Task 3 `924b92b0` feat(launcher): pick a launch profile from the preview line for this visit
    - plus `a5de29f8` test(terminal): prove a non-default profile pick reaches the shell (the
      first accepted-pick test passed whether or not the override was read; a mutation that
      ignores the override now fails two tests)
  - Task 4 `8b53f693` feat(launcher): show a failed launch with Retry above the tiles
  - Task 5 `adc62170` docs(design-language): describe the launch page's tiles, preview and profile popover

  **Gates (last results, at `a5de29f8`)**
  - `npx tsc --noEmit -p tsconfig.json`: no output (clean), after every task and at the head.
  - `npx prettier --check src docs`: "All matched files use Prettier code style!".
  - Combined run, `npx vitest run src/launcher src/settings src/lib/launch-command.test.ts
    src/terminal/tab-manager.launch-agent-at-target.test.ts
    src/terminal/tab-manager.install-launch.test.ts
    src/terminal/tab-manager.launch-page-escape.test.tsx src/open-board src/ui/app.test.tsx
    src/styles scripts --exclude scripts/verify-windows-bundle.test.mjs
    --exclude scripts/verify-updater-manifest.test.mjs --exclude scripts/ipc-contract.test.ts`:
    `Test Files 1 failed | 60 passed (61)`, `Tests 1 failed | 939 passed (940)`. The one failure is
    `scripts/electron-dev-build.test.ts > recovers when a missing dependency is created after a
    failed build` (6.3s, load-sensitive timing; load average ~16). Alone:
    `Test Files 1 passed (1)`, `Tests 6 passed (6)`. Attributed to load, not fixed
    (pre-push-hook-load-flakes).
  - The three excluded scripts files are the ones `npm test` itself excludes
    (`ipc-contract.test.ts` and the two `.mjs` verify scripts). Run unexcluded they fail
    ("No test suite found", Tauri IPC contract), so they are pre-existing and not this package's.
  - `npx oxlint` on the touched directories: only pre-existing warnings (max-lines, react-perf,
    no-shadow, no-await-in-loop); no new rule class.
  - `bash ~/.claude/scripts/docs-anchors.sh`: 2 findings, see Blockers.
  - Not run (the lead's task 6): full `npm test`, `npm run lint` (whole repo), `npm run build`,
    `npm run electron:build`, the Electron E2E. No visual check of any kind: the page was never
    rendered and compared with the mock. No Windows run.

  **Blockers for merge**
  - `docs-anchors` is red because of this package: `CHANGELOG.md:235` links
    `src/launcher/quick-agent-editor.tsx` (the 2.4.0 "Add agents from Quick Launch" entry), a
    file task 1 deleted as the plan asks. The contract forbids a `CHANGELOG.md` edit on this
    branch (hard stop 4 of the umbrella: a red gate caused here that cannot be fixed inside the
    package). Options: (a) the lead retargets or drops that link in the merge-time
    `docs(changelog)` commit (recommended: the entry is history, and the merge commit already
    edits that file); (b) the lead authorizes a one-line edit on this branch.
  - `AGENTS.md:4 [../AGENTS.md]` is also flagged; it is pre-existing and only breaks because the
    worktree lives outside the workspace folder (it resolves in the primary checkout).

  **Decided alone**
  - `launchPageAgents(options, quickAgentIds, { probed, disabledAgents })` takes the catalog:
    `agentOptions` lists a built-in only when it was FOUND, and only a declared agent can be
    `missing: true` (and `installOfferFor` knows built-ins only), so the plan's two-argument form
    would have shown no Install tile. Missing built-ins come from `BUILTIN_AGENTS` in catalog
    order, then declared-missing agents; nothing is added before `agentsProbed`, and a disabled
    agent stays out. Consequence: a machine with few agents shows up to 13 dimmed tiles. I
    messaged the lead about it during task 1; no reply had arrived by the end.
  - The empty-agents state (with its `Choose agents` route) now appears when every agent on the
    page is missing, not only when the list is empty.
  - `AgentLaunchCards` places the Terminal tile by partitioning (installed, Terminal, missing)
    whatever order it receives, so the Open board's Terminal now precedes its declared-missing
    agents too, and a missing tile's `aria-label` there is `<label> is not installed`
    (`board-composer.test.tsx` selector updated).
  - Preview wording: the Terminal tile reads `Opens a plain shell in <path> · <placement>` (no
    `<code>`); a missing tile shows the idle hint. The idle hint is the plan's string.
  - Preview a11y: a plain `<p>` (no `role`, no `aria-live`); the shown tile's press or ⊕ gets
    `aria-describedby` pointing at it, joined with the ⊕'s own tip id when both apply.
  - A press shows the preview on keyboard focus only when `:focus-visible` matches (the rule
    `NewSpaceButton` already uses), so a mouse-opened page shows the idle hint and a
    keyboard-opened page previews the autofocused first tile. The pointer wins while it is over a
    tile.
  - Profile popover: file `launch-profile-popover.tsx`; root class `launch-profile`; the
    `WorkspacePicker` key model (ArrowDown/Up/Home/End, Escape closes and refocuses the trigger,
    outside pointerdown and focus-out close); `menuitemradio` rows grouped per agent; it opens
    downward because the page scrolls and an upward menu would clip at the page's top.
  - `Custom profile` rule: any installed agent's active command differs from its default. A pick
    that settings no longer list falls back to the default (preview and launch), and the
    override is sent to `launchAgentAtTarget` only when the active command differs from the
    default.
  - Popover command rows use `--ui-font`, not `--board-font`: the approved DL-4.1 text covers the
    preview line only (the mock draws them monospace; extending it is a DL edit).
  - The failure notice sits above the tiles (as in the mock), not below them, so it stays in
    view when many dimmed tiles push the grid down. Notice radius `--radius-control`, Retry
    `--radius-tab`. The page keeps its `error: string | null` prop and gains `onRetry`; the store
    holds the `failure` record.
  - Install control inside a 74px tile is `position: absolute` bottom-right with a
    `column-reverse` stack, so a failure message grows upward over the name row.

  **Touch points beyond the named ones (each forced by a test or by the build)**
  - `tab-manager.ts`: one new import (`agentLaunchCommandChoices`), a new helper
    `pageProfileCommand` placed just above `launchAgentAtTarget`, and three expressions inside it
    (`command`, the failure message, `valid()`) rewritten as nested conditionals. With
    `profile === null` each reduces to the old expression, so the install, shell and plain-agent
    paths behave as before (the existing 30-odd launch tests, including the install suite, pass).
  - `app.tsx`: besides the props and the `launch` closure, a `launchPageCommands()` helper (it
    builds the per-agent choices from `settings.value`) and a merged import from
    `../lib/launch-command`.
  - `src/styles/21-windows-weights.css`: removed the orphaned `.agent-launch-page h1` and
    `.agent-launch-page__editor strong` decisions, added `.window--windows
    .agent-launch-page__context .nt-workspace-picker__trigger` at 600 (the windows-weights
    suite fails otherwise). `src/styles/16-launch-profiles.css`: removed the dead
    `.agent-launch-page__editor li > .agent-install` selector and reworded its comment.
  - `src/open-board/board-composer.test.tsx`: one selector (above).
  - Anchored string replacements (small scripts with an exact-match assertion) were used for
    several multi-line edits next to the Edit tool; every result was checked by `tsc`,
    `prettier --check` and the suites, and `git diff --numstat a3d2c271..HEAD` shows no binary
    rows (23 files, +1604/-477).

  **For the lead's eye review (never seen rendered)**
  - A fresh machine's row of up to 13 dimmed tiles; the Install failure message stacking over a
    74px tile's name row; the Terminal tile before them.
  - The pills (28px, `--radius-tab`) and the `→` before the chip, which hangs outside the
    container's left edge if the chip wraps to its own line; the popover on a short window.
  - The preview `<code>` radius (`--radius-tab`) and its wrap on a 200-character command.
  - Static mock values mapped onto tokens: tile 74px at `--radius-control` (mock 9px), ⊕ 24px
    at `--radius-tight`, hover wash `--chrome-2` + `--hair-strong`, arrow colour only.

  **Out-of-scope stale text found (not fixed)**
  - `src/settings/quick-agent-choices.ts` header still says it backs "the quick launcher's
    agent editor".
  - `src/open-board/board-agent-launcher.tsx` docstring says the launch page "leaves it out"
    (a missing declared agent); the page now shows missing agents.
  - `src/ui/settings/quick-agents-section.tsx` and `docs/internals/` were not re-read for the
    editor's removal beyond a `grep` for `Add agent` / `quick-agent-editor`, which found only the
    CHANGELOG link above.

- 2026-10-11 (implementing agent, after lead E2E): `fix(launcher): keep the command preview on one
  line and in view` landed on `feat/launch-page-details` (see `git log -1`). One line: `nowrap`
  flex line, `in <folder>` span `.agent-launch-page__preview-path` (ellipsis, `title` = full
  path), placement span `.agent-launch-page__preview-where` (`flex: none`), `<code>`
  `flex: 0 0 auto; max-width: 60%`. In view: `.agent-launch-page__preview` is
  `position: sticky; bottom: 0` on `var(--bg)` (`z-index: 2`), `margin-top: auto` inside
  `.agent-launch-page__inner`, now a flex column with `min-height: 100%`, so it rests at the
  bottom of a short page and pins on a long one. Sticky offsets are measured from the scrollport
  edge, not the padding, so the page's bottom padding is now 0 (otherwise the line would rise by
  that much over the last scroll stretch). Side effects: the "Opening agent…" line moved above the
  preview (it must stay the last child), flex items stop collapsing margins so `inner > p` and
  the grid carry explicit gaps, and the back button is `align-self: flex-start`. The profile
  popover now opens UPWARD (`bottom: calc(100% + 8px)`), and only `.launch-profile__list`
  scrolls so `Edit profiles in Settings…` stays visible; I found that last defect while checking.
  Verified in headless Chromium against the real component DOM (dumped from jsdom, real
  `src/styles` CSS, served from scratch, since removed), not in Electron: at 1280x720 the line is
  one 21px row with the path ellipsized; at 780x560 with 13 tiles the bar's bottom stays at 555 of
  a 556px page at scrollTop 0, 80 and the end; the open menu (336px) lies fully inside the page
  with its footer row at 479-507 above the bar at 509; the short page rests the bar at the bottom
  and its menu opens inside the page. Gates: page test file 35 passed; `src/launcher src/styles
  scripts/design-language.test.ts` 267 passed; `tsc` and `prettier --check` clean. Not checked:
  the real app's chrome heights, Windows, and a failure alert on a page that scrolls.

- 2026-10-11 (lead): review + task 6 done on `feat/launch-page-details` at `2ed930e5`. **Ready for owner
  eye review; not merged, not pushed, no CHANGELOG or spec-table change.**
  - Gates (worktree): `npm run lint` exit 0 (warnings only, prettier clean); `npm run build` and
    `npm run electron:build` exit 0; full `npm test` 6532 passed, 1 failed + 3 unhandled errors,
    all attributed: `scripts/electron-dev-build.test.ts` timing and `src/files/ui/file-panel.test.tsx`
    `cancelAnimationFrame` after teardown; both files pass alone (16/16) and package C touches
    neither. After the fix commit: targeted 29 files / 438 tests passed; lint clean.
  - `docs-anchors.sh`: `AGENTS.md:4` (worktree-environmental, known) and `CHANGELOG.md:235`
    (2.4.0 entry links the deleted `quick-agent-editor.tsx`) — retarget or drop that link in the
    merge-time changelog commit.
  - Electron E2E (playwright-core, scratch userData wrapper, `CLAUDE_CONFIG_DIR` scratch, stub
    `codex`/`opencode` on a scratch PATH, renderer built with `VITE_DECK_E2E_INSTALL_COMMAND`,
    Electron lock held then released; dist rebuilt clean afterwards): Open board tiles; ⌘T page
    with tiles, pills, `→` + `Split beside Codex`; 10 missing built-ins dimmed with Install, press
    disabled; hover → `codex --search` · folder · placement, ⊕ → `New space` + tip, Terminal →
    "Opens a plain shell", missing → hint; profile popover opens, Esc closes it before the page,
    pick → `Custom profile` and the split typed the picked command (stub log), reopen forgets it,
    ⊕ ran the default in a new space; Install Amp from a tile ran the fake installer in a new
    `Install Amp` space; deleted target folder → red notice + Retry, folder restored → Retry
    launched `opencode`; Esc closes the page; 780px → two columns, focus ring, no horizontal
    overflow. Found and fixed (`2ed930e5`): the preview wrapped to three rows with a long path, and
    fell below the fold at 780px; re-walked after the fix: one 46px row with the path ellipsized,
    pinned at the bottom at 780x600, popover opens upward inside the page.
  - `~/.claude/settings.json` byte-identical to its pre-run backup. Screenshots in session scratch.
  - Not run: Windows, Tauri (Open board tiles reach it through the shared component; unrun),
    `electron:smoke` (a Deck Dev from the primary checkout was running).
- 2026-10-11 (lead, final): head `53d8f26b` (`docs(design-language)`: DL-32.6 now says the preview
  is pinned at the page bottom, the path ellipsizes, the popover opens upward; ledger row records
  the Electron walk, still owes owner eye review, light theme, Windows, Tauri's Open board and
  `electron:smoke`). Gates on `53d8f26b`: the pre-push command
  `npm test -- scripts/ src/styles/ <package tests>` 549 passed, 1 failed —
  `scripts/electron-dev-build.test.ts` timing at load average 14; it passes 6/6 alone and the
  branch changes nothing under `scripts/` or `electron/`. `npm run lint` clean. The earlier full
  `npm test` (6532 passed) ran on `a5de29f8`, before the two fix commits. Open board re-shot on
  the clean `2ed930e5` build: three 74px tiles, unchanged. **Ready for owner eye review.**
- 2026-10-11 (lead, merge — owner chose "merge to local main, push separately"): rebased on local
  `main` `bff11703` (clean; that commit only rewords an `agent-install-control.tsx` comment);
  on the rebased head `tsc` exit 0, `npm run lint` clean, the pre-push test command 38 files /
  550 passed. `main` fast-forwarded to `8b45ddf0`, then `a709ef4a docs(changelog)`: Unreleased
  entry, the 2.4.0 entry's dead `quick-agent-editor.tsx` link dropped, spec row C `Done`.
  `docs-anchors.sh` exit 0. Worktree removed, branch deleted. **Not pushed** (local `main` carries
  other sessions' unpushed commits). Still owed: owner eye review of the running app (restart
  `electron:dev`), light theme, Windows, Tauri's Open board, `electron:smoke`; the DL ledger row
  stays `building` until then.
- 2026-10-11 (release session): **not in 2.10.0** (owner chose scope A: `origin/main` + the undo
  fix). The 11 commits `c12f5929..a709ef4a` compose cleanly onto pre-2.10.0 `origin/main`
  (`tsc` both configs clean, pre-push set green; pinned as
  `backup/rc-2.10.0-option-b-2026-10-11`), but on `origin/main` now `a709ef4a` conflicts in
  `CHANGELOG.md`: the entries it sat beside moved under `## 2.10.0`; put its Quick Launch entry
  into a fresh `## Unreleased`. Skip `ca3ef483` (shipped as `ea8ce665`).
