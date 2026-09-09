# AGENTS.md — SpaceVibe Deck

> **Boundary:** standalone desktop app; no shared DB or API with the SpaceVibe web repos.
> Do not edit sibling repos from this session. Workspace map:
> [`../AGENTS.md`](../AGENTS.md) `current`.

Deck is a terminal for running many agent CLIs side by side. `main` carries **two hosts**: the
Tauri 2 + Rust host that every release still builds, and the Electron host in `electron/` that
is meant to replace it. The renderer is Preact + xterm.js and reaches whichever host it runs
under through the facades in `src/host/`. Everything in this repo — UI strings, comments, docs,
and commits — is **English only**.

Documentation index: [docs/README.md](docs/README.md) `current` — architecture and
invariants in [docs/internals/](docs/internals/overview.md) `current`, build and release
runbooks in [docs/operations/](docs/operations/development.md) `current`, user guides in
[docs/user/](docs/user/getting-started.md) `current`; visual rules:
[docs/DESIGN-LANGUAGE.md](docs/DESIGN-LANGUAGE.md) `current`. `docs/CONTEXT.md` and
`docs/ARCHITECTURE.md` are the earlier decision journal and Tauri-era architecture note,
superseded by `docs/internals/` wherever they disagree.

## Current direction

- **Auto-update is a core requirement.** A release is not complete if distribution falls
  back to manual-download-only. Release claims require platform-specific runtime evidence.
- **Tauri is feature-frozen** except hotfixes and release support. New product features land
  on Electron so they are not implemented twice.
- **Tags ship Electron on both platforms now; Tauri is retired from tag triggers
  (2026-08-20).** [`electron-release.yml`](.github/workflows/electron-release.yml) `current`
  is four jobs (prepare → mac + windows → promote): one `build/vX.Y.Z` (stable) or
  `build/vX.Y.Z-electron.N` (prerelease) tag — its commit must sit on `main` — produces a
  draft that goes public only with all six updater assets present, and a stable release
  publishes the tagged commit's `CHANGELOG.md` section as its notes (missing section = the
  release stays a draft); `release.yml` is `workflow_dispatch`-only for Tauri hotfixes. The
  stable is **`1.0.0`** — the owner named it a V1 (2026-08-20).
  **Gate A is CLOSED for macOS** — owner-verified auto-update against `v0.12.5-electron.2`,
  2026-08-19. Windows ships **unsigned and runtime-unverified by owner decision** (Gate C
  stays open), and an updating Windows `Deck Electron` preview.2 becomes a side-by-side
  `SpaceVibe Deck` install with fresh userData (fork F1's identity). No macOS preview ever
  shipped publicly, so the stable is the first public macOS release. **`SpaceVibe Deck 1.0.0`
  is PUBLIC and is `releases/latest` since 2026-08-20** — run 32383647050, all four jobs
  green, eight assets served; the maiden run before it died in `promote` on a
  transitive-needs empty output and published NOTHING, which is the fail-closed design
  working. See [spec](docs/specs/2026-08-20-electron-stable-release-design.md) `decided` and
  [plan](docs/plans/2026-08-20-electron-stable-release.md) `building`.
- The Electron cutover is a **clean install** with no settings/workspace migration. The final
  Tauri release must explain the manual transition and old data location. “No Electron” must
  stop being a proof point at cutover; “no accounts” remains valid. **“No telemetry” is
  retired, and analytics is ON by default (decided 2026-08-23, committed 2026-08-24 as
  `cdc07a0`):** the 2026-08-22 opt-in model was built, never released, and reversed by
  the owner the next day — no consent question is asked,
  `declined` (the Settings → Privacy switch) is the only state never inferred away, an
  unreadable state file still fails closed to off, and public copy says "on by default,
  no code, paths or prompts" and never "anonymous". `USAGE_CONSENT_ASKED` in
  [`usage-notice.ts`](src/telemetry/usage-notice.ts) `current` is the whole reversal
  switch; the consent modal stays in the tree behind it. Rollout consequence: every
  install of the next release POSTs, so the Worker and the privacy page are
  prerequisites, not follow-ups. See the
  [usage analytics spec](docs/specs/2026-08-22-anonymous-usage-telemetry-design.md)
  `decided` (amended 2026-08-24).
- Electron process classification must use the measured `ps` snapshot path, not
  `node-pty.process`; the latter returned version/executable strings instead of argv0.
- **Pane detach Phase A exists on Tauri**, including IPC contract tests; remaining native
  manual checks live in `docs/CONTEXT.md`. Phase B is Electron-only and still gated by a real
  Windows pointer-capture check.
- **The browser is a tab on the stage strip, not a docked column (2026-08-15).** One chip
  (globe + page title) whose surface covers the stage like the document editor does (new
  DL-18.8); the docked right column, its resize drag and `browserWidth` are gone.
  [`composeSurfaceStrip`](src/ui/stage-surface-strip.ts) `current` folds it into TabManager's
  `SurfaceStrip` seam, so no R4 seam moved. Electron only, suite/build evidence only. See
  [docs/CONTEXT.md](docs/CONTEXT.md#the-browser-becomes-a-strip-tab--2026-08-15) `current`.
- **A grab stops at the clipboard and no longer reaches a pane (2026-08-16, temporary).**
  [`GRAB_PASTE_DISABLED`](src/browser/browser-store.ts) `current` short-circuits
  `deliverGrab`; `GrabTarget`, the `paste` seam and every `electron/browser/` gate are
  untouched, so reverting is flipping that one constant. See
  [docs/CONTEXT.md](docs/CONTEXT.md#the-grab-stops-at-the-clipboard--2026-08-16) `current`.
- **Gate M is retired as a current acceptance gate (2026-08-23).** Its packaged 6/6 run
  (2026-08-14) is historical evidence for the pre-reshape explorer only. The maintained
  [`packaged Monaco smoke`](electron-builder.monaco-smoke.yml) `current` keeps the regression
  seam and passed twice on 2026-08-23 via
  [`electron:verify:monaco-smoke`](scripts/verify-electron-monaco-smoke-package.mjs)
  `current`; adding a CSP later requires rerunning it. **Pending: owner eye review (DL §9.6),
  the packaged both-layout manual pass and native macOS sign-off.** Electron only. See
  [docs/CONTEXT.md](docs/CONTEXT.md#straight-through-completion-run--explorer-surface-board-redesign-usage-acceptance--2026-08-14)
  `current`.
- **The tabs are one strip on the stage's own frame-row half, and the document
  renders on the stage (2026-08-14).** [`TabStrip`](src/ui/tab-strip.tsx) `current` is the
  chips; `TabBar` is top-tab mode's frame and `.stage__strip` is sidebar mode's mount
  (DL-18.6). Since 2026-08-15 the sidebar mount shows only its selected worktree's terminal
  tabs; top-tab mode stays global. Suite/build only — **no packaged or native acceptance
  covers this shape**. See
  [docs/CONTEXT.md](docs/CONTEXT.md#the-stage-tab-strip-and-the-document-off-the-panel--2026-08-14)
  `current`.
- **The token usage dashboard is landed, ported, and its owner-machine acceptance table has
  run (2026-08-14).** The Rust backend has an Electron port in `electron/usage/` gated by a
  golden-fixture parity test; DESIGN-LANGUAGE §15/§16/§20/§21/§23 are written and §22 stays
  reserved — take the next free number above §23. All 7 acceptance rows pass, and the gap
  that run surfaced is fixed (2026-08-18):
  [`discoverClaude`](electron/usage/discover.ts#L199-L223) `current` walks `subagents/`
  recursively, with the Rust twin matched. Windows corpus unverified (Gate C). See
  [docs/CONTEXT.md](docs/CONTEXT.md#straight-through-completion-run--explorer-surface-board-redesign-usage-acceptance--2026-08-14)
  `current`.
- **New task is one shared composer on the Open Board and in Quick Launch (2026-08-24).**
  [`newTaskDraft`](src/launcher/launcher-store.ts) `current` holds prompt, workspace, agent,
  model and effort across both surfaces. `⌘T`, the strip `+` and each rail project `+` raise
  the anchored, non-modal [`QuickLaunch`](src/launcher/quick-launch.tsx) `current`; the old
  `AgentQuickPicker` component remains compiled as a revert seam but is no longer mounted.
  Folder and worktree creation are in-place subviews that select the result and return without
  starting a process. Plain folder creation uses Electron-only `create_directory`; Tauri omits
  that control, as it already does for `worktree_add`. Settings → Agents now separates a new
  CLI identity from another saved command and owns per-agent model/effort defaults. DL §32 and
  the production [`task-launcher stylesheet`](src/styles/18-new-task-launcher.css) `current`
  own the rendered treatment. Automated suite/build evidence exists; **the running Electron
  surface in its current shape still needs owner eye review, and Windows remains Gate C.** See
  [docs/CONTEXT.md](docs/CONTEXT.md#one-draft-two-task-launcher-surfaces--2026-08-24)
  `current`.
- **On a dark theme the side columns rise off the stage now (2026-08-19).** DL-18.7 amended;
  DL-2.2 gained one exception. `--sidebar-bg` is `#272D31` on `deck-dark` — LIGHTER than the
  stage — so the terminal is the deepest plane, and `--chrome-1`/`--chrome-2`/
  `--tab-active-bg`/`--input-bg`/`--seam-raised` are measured from it rather than from `--bg`
  ([`deriveChromeColors`](src/lib/derive-colors.ts) `current`), at dark steps 3/6/10 against
  light's 5/9/15. `#272d31` is a LITERAL pinned on the background, not the preset id, so a
  background override drops the pin. **Light themes are untouched.** Renderer-only, so it
  reaches BOTH hosts; a colour-relationship smoke is the only evidence. See
  [docs/CONTEXT.md](docs/CONTEXT.md#the-dark-sidebar-rises-off-the-stage--2026-08-19)
  `current`.
- **Appearance shows Light and Dark, and Settings reads as a document (2026-08-19).**
  [`ThemeModeSelector`](src/ui/settings/theme-mode-selector.tsx) `current` — a new DL-6.5
  `binary` radio group over `deck-light`/`deck-dark` — replaced the theme gallery, the import
  row, the themes-folder row and the four colour overrides in one step. **None of that was
  deleted:** every module still builds, imported by nothing in Settings, so a legacy `themeId`
  keeps resolving (DESIGN-LANGUAGE §24 carries a retirement banner). Opening Settings writes
  NOTHING; a click is the explicit conversion and also clears `colorOverrides`. New installs
  default to `deck-dark`. The section side gained a document hierarchy (new DL-11.6), a
  text-only compact rail at 132px (new DL-11.7; DL-11.3 retired and its icon module DELETED),
  achromatic chrome (new DL-3.7), and covers the **whole window** (`position: fixed`, DL-11.1
  amended) — a Settings-only exemption; Reset is an ordinary category (DL-11.5 amended).
  Renderer-only, so it reaches BOTH hosts; targeted suites only. See
  [docs/CONTEXT.md](docs/CONTEXT.md#light-dark-and-settings-as-a-document--2026-08-19)
  `current`.
- **The theme setting was a gallery of cards, and custom themes are imported files
  (2026-08-15).** Superseded as a SURFACE on 2026-08-19; the machinery is unchanged and still
  loaded. [`ThemeGallery`](src/ui/settings/theme-gallery.tsx) `deprecated` (DESIGN-LANGUAGE
  §24); custom themes are files in `<userData>/themes`, parsed in the renderer with no new
  dependency from Windows Terminal JSON, iTerm2 `.itermcolors`, Ghostty and Alacritty TOML.
  VS Code themes are out on purpose. Electron only. See
  [docs/CONTEXT.md](docs/CONTEXT.md#theme-gallery-and-themes-as-files--2026-08-15) `current`.
- **Session restore reopens Deck's tabs and resumes each pane's agent conversation on
  launch, since 2026-08-15.** A debounced [`session-journal`](src/terminal/session-journal.ts)
  `current` mirrors every window's live tabs into `session.json`, with a per-workspace archive
  behind the rail's resumable rows; boot restore
  ([`session-restore.ts`](src/terminal/session-restore.ts) `current`) runs under a crash-loop
  marker, drops dead cwds, and resolves each pane's session id through one batched
  `resume_lookup` before typing the resume command. Precision: claude/codex/opencode exact,
  gemini `--resume latest`, agy best-effort with `--continue`, custom agents relaunch bare. A
  deliberate window close clears its record, so its tabs cannot resurrect as ghosts.
  `Settings.restoreSessions` (default on) is the kill switch. Electron only; suite/build only.
  See [docs/CONTEXT.md](docs/CONTEXT.md#session-restore--2026-08-15) `current`.
- **Both docked edges resize by drag and close by dragging past their floor, and hiding the
  sidebar hides it completely (2026-08-16).** New DL-18.9; DL-19.4 amended.
  [`resolvePanelDrag`](src/ui/panel-resize.ts) `current` is the one threshold both seams use;
  [`SidebarGrip`](src/ui/sidebar-grip.tsx) `current` and `sidebarWidth`/`sidebarCollapsed` are
  new. Hidden means width 0 — rail, frame row and seam all go and the stage strip carries the
  traffic-light inset — which needed the frame row reduced to window controls plus
  [`SidebarToggle`](src/ui/sidebar-toggle.tsx) `current`, with the feature toolbar moved to
  the stage strip's trailing end. Renderer-only, so it reaches BOTH hosts; suite/build plus a
  browser measurement. See
  [docs/CONTEXT.md](docs/CONTEXT.md#panel-seams-that-close--2026-08-16) `current`.
- **The tab strip is one row of one chip shape, ordered by when things were opened
  (2026-08-16).** New DL-18.10; DL-18.6/18.8 amended. A terminal tab, a document and the
  browser share a shape and differ only by their glyph. **A chip says what is open and nothing
  else:** the colour dot, the attention mark and the rename popover came off (agent state is
  the rail's job, a click on the active chip is inert), and later that day `TabPopover`, the
  rename/logo features and ⌘⇧R were DELETED outright. Every chip has a resting wash
  (`--tab-rest-bg`, new DL-21.7) and the selected one a neutral `--hair-strong` frame (a
  scoped DL-21.1 exception). Order comes from one window-wide clock
  ([`open-sequence.ts`](src/lib/open-sequence.ts) `current`) merged by
  [`mergeStripOrder`](src/lib/strip-order.ts) `current`, which TabManager and `TabStrip` both
  walk — so ⌘⇧[/], ⌘1–9 and ⌘9 count chips and ⌘2 can land on a document, reversing the
  digits-stay-terminal-only rule. The R4 seam held: `SurfaceStrip` gained `orderKey`.
  Renderer-only, so it reaches BOTH hosts; suite/build plus a gallery screenshot. See
  [docs/CONTEXT.md](docs/CONTEXT.md#one-strip-one-chip-one-order--2026-08-16) `current`.
- **Every modal is one shell now, and the scrim closes it (2026-08-16).** New
  DESIGN-LANGUAGE §29; DL-1.3 amended. [`Modal`](src/ui/modal.tsx) `current` owns the scrim,
  the `role="dialog"` frame, focus-on-mount and both ways out; the three panels supply a class
  and a body. Dismissal reads the pointer **press**, not the click, and `PresetEditor`
  withdraws it entirely (`dismissOnScrim={false}`) — its draft exists nowhere else. The scrim
  blurs: `backdrop-filter` is DL-1.3's one sanctioned exception. `agentQuickPickerOpen` joined
  `panelObscured()`, and all three panels took `--sidebar-bg` (DL-29.6). Renderer-only, so it
  reaches BOTH hosts; suite/build plus gallery measurements. See
  [docs/CONTEXT.md](docs/CONTEXT.md#one-modal-shell-and-a-scrim-that-closes--2026-08-16)
  `current`.
- **AgentQuickPicker states a worktree once, then lists agents as rows (2026-08-16).** New
  DL-29.7. A §5 config row carries the destination as a `menu` value (`folder · branch`);
  below it the agents are a COLUMN. **Worktree and branch are one choice, because git makes
  them one**, so picking a branch independently is deliberately NOT offered.
  [`worktree-destinations.ts`](src/repositories/worktree-destinations.ts) `current` is the
  pure half and no new IPC was added; `openQuickAgent` took a destination argument, the one
  materialization seam that moved (owner-approved fork). Electron-only row (`git_repository`).
  See
  [docs/CONTEXT.md](docs/CONTEXT.md#the-panel-states-a-worktree-once-then-lists-agents-as-rows--2026-08-16)
  `current`.
- **The open board is home plus the worktree form; picking a workspace opens it (2026-08-16).**
  The Layout + Agent config view is DELETED, not hidden: a recents row, a picked folder or a
  fresh worktree goes straight to `onOpen` with that workspace's remembered `lastPresetId` +
  `lastAgent`. `renamePreset`/`deletePreset` lost their only call sites, so **a preset can be
  created but no longer renamed or deleted anywhere in the app**. Two consequences carried on
  purpose: a remembered agent missing from `$PATH` falls back SILENTLY, and the open path
  AWAITS `detect_agents` so a fast click cannot quietly spawn a Shell. The one failure line
  is home's `.board-home__notice`. Renderer-only, so it reaches BOTH hosts; typecheck only.
  See [docs/CONTEXT.md](docs/CONTEXT.md#the-open-board-stops-asking--2026-08-16) `current`.
- **Every rail row says what its agent just said; state no longer dims it (2026-08-17,
  amended 2026-08-19).** New DL-27.15; DL-27.11's "only `asked`/`failed` may spend a second
  line" is superseded. The sentence is read off the agent's own session log by
  [`session-tail.ts`](electron/resume/session-tail.ts) `current` over a flat `session_tail`
  channel and asked for by [`session-tail-store.ts`](src/terminal/session-tail-store.ts)
  `current` — debounced on `tabViews`, never on a timer, and **only for panes that have
  actually run something**. `claude`, `codex` and `opencode` produce a real tail; `gemini`,
  `agy` and custom agents answer null. Two frozen decisions were overridden on the owner's
  ask that day (the rail spec's §2.6 and its §10 sequencing gate). Electron only. On
  2026-08-19 the owner withdrew the quiet-row treatment — live agents read as disabled — so
  every row keeps full legibility and the trailing state vocabulary collapsed to one static
  9px dot (red `failed`, yellow `asked`, neutral `working`; `done`/`idle` paint nothing).
  See [docs/CONTEXT.md](docs/CONTEXT.md#the-rail-says-what-the-agent-just-said--2026-08-17)
  `current` and
  [docs/CONTEXT.md](docs/CONTEXT.md#the-agent-rail-stops-looking-disabled--2026-08-19)
  `current`.
- **The turn TAKES the agent's name, and the strip's chips say it too (2026-08-17).**
  DL-27.15 amended hours after it landed; DL-18.10 amended; DL-20.1 gained a fourth radius
  role. Every rail row is ONE line — the sentence stands where the agent name stood, since
  the brand glyph already said that word. A name the USER typed still wins;
  `RailPaneRow.message` is the tail or empty and `RailTabRow` gained `named`. The strip
  prints the SAME sentence through the same precedence
  ([`tabTail`](src/ui/agent-rail-model.ts) `current`) and still reports no agent STATE.
  Renderer-only, so it reaches BOTH hosts; suites, build and gallery screenshots. See
  [docs/CONTEXT.md](docs/CONTEXT.md#one-line-and-the-sentence-takes-the-agents-name--2026-08-17)
  `current`.
- **opencode moved to SQLite, and Deck was reading a dead store (2026-08-17).** opencode 1.18
  stopped writing the `storage/` json tree Deck scanned; everything lives in `opencode.db`
  beside it with ids unchanged. Nothing failed loudly — the stale tree silently broke both
  `session_tail` and `resolveResume`.
  [`opencode-db.ts`](electron/resume/opencode-db.ts) `current` reads it through
  **`node:sqlite`, Node's own driver** — no npm dependency, no native rebuild, no
  packaging/signing consequence (owner-approved fork). `opencode.ts` merges both layouts,
  database first, **deduping by id**; sub-agent sessions (`parent_id IS NOT NULL`) are
  excluded, and the tail's `json_extract` predicates skip the user and skip `reasoning` so
  private thinking never reaches the rail. `resolve.ts` did not change. Electron only. See
  [docs/CONTEXT.md](docs/CONTEXT.md#opencode-answers-a-tail-and-its-store-had-moved--2026-08-17)
  `current`.
- **Chrome ink is neutral gray now, and so are the hairlines (2026-08-17).** New DL-3.6;
  DL-2.3's hairline carve-out closed. `deriveChromeColors` builds the `--text-*` ladder out
  of the theme's `foreground`, so tinted built-in palettes were colouring every label in the
  app; each built-in `foreground` in [`THEME_PRESETS`](src/settings/themes.ts) `current`
  became the gray of **matching WCAG luminance**, so DL-3.5's floors did not move and only
  the hue is gone. **The ANSI sixteen are untouched.** DL-3.6 binds the four built-ins ONLY,
  so chrome under a tinted import is still tinted; `--hair`/`--hair-strong` now mix from
  `--tone`. Renderer-only plus a data change, so it reaches BOTH hosts. See
  [docs/CONTEXT.md](docs/CONTEXT.md#chrome-ink-goes-neutral--2026-08-17) `current`.
- **The quick picker answers the keyboard from anywhere, and every project has its own `+`
  (2026-08-19).** New DL-27.18 and DL-29.8; DL-27.17 and DL-29.5 amended.
  [`Modal`](src/ui/modal.tsx) `current` reads Escape at the DOCUMENT in the capture phase, so
  a scrim click can no longer strand a modal with Escape travelling into the terminal — one
  fix for all three modals. `AgentQuickPicker` gained roving focus, a `--text-faint` line
  naming the keys, and a missing row that opens Settings instead of spawning
  `command not found`. The rail's project header is TWO controls
  ([`AgentRail`](src/ui/agent-rail.tsx) `current`), the `+` opening the picker with
  [`quickPickerWorkspace`](src/chrome/events.ts) `current` pinned to that project — a signal
  `newTab()` must CLEAR or the next ⌘T inherits the rail's target. Renderer-only, so it
  reaches BOTH hosts; targeted suites and typecheck only. See
  [docs/CONTEXT.md](docs/CONTEXT.md#the-quick-picker-grows-keys-and-every-project-gets-a---2026-08-19)
  `current`.
- **Settings → Agents is the agent catalog, and the commands ship with the app
  (2026-08-19).** Every agent Deck knows is a row stating the command it will launch with,
  and that command comes from the CATALOG, not from a setting:
  [`BuiltinAgent`](src/lib/agent-catalog.ts) `current` gained `defaultCommand` and `url`, so
  a fresh install shows `claude --dangerously-skip-permissions` immediately. Flags are
  verbatim from each CLI's own `--help`; `opencode` ships bare because its `--auto` is opt-in
  per session. **A user preset replaces the shipped command for that agent** — nothing merges.
  The list splits on what the discovery probe found (**Installed** with a Refresh, then
  **Available to install**). Two settings fields carry the row's controls: `disabledAgents`
  (a built-in cannot be deleted, the probe finds it again) and `defaultAgent`, offered on
  installed rows ONLY. **A preset is a command line, not a set of options** —
  [`launch-profile.ts`](src/lib/launch-profile.ts) `current` stores the STRING, and because
  `AgentLauncher.arm` writes it VERBATIM into a live interactive shell,
  [`commandProblem`](src/lib/launch-profile.ts) `current` refuses separators, substitution,
  redirects, quotes and newlines; a pipeline belongs in a wrapper script declared as a custom
  agent. An agent is **derived from a command's first word**, and the journal stores the
  COMMAND, not a preset id, so editing a preset cannot rewrite a running session.
  `cursor-agent` is the sixth built-in, appended LAST so every digit key keeps its agent;
  **no Cursor session scanner exists**, so it relaunches bare. **Not built:** drag-to-reorder
  and the per-row expand caret. Renderer-only plus a catalog change, so it reaches BOTH
  hosts; `npm test` 3250/0, `npm run build`, gallery pass — **no host pass**. See
  [docs/CONTEXT.md](docs/CONTEXT.md#the-agent-catalog--2026-08-19) `current`.
- **The panes of one tab stand inside a frame (2026-08-20).** New DL-27.19. A rounded
  `--hair-strong` hairline closes each multi-agent block, which had said nothing about
  belonging together since DL-27.13's parent row went behind `PANE_TREE_HIDDEN`. It is **CSS
  only** — [the headless-item rule](src/styles/04b-agent-rail-rows.css) `current` is exactly
  "several panes, no parent row", so no markup, model or R4 seam moved. It must be DL-1.3's
  INSET hairline: a border bled back by negative margin overflows `.asr-rail__list` by 1px,
  and an outline paints outside the block where `overflow-x: hidden` clips it. The colour
  stays neutral — the `TabView.dotColor` alternative was turned down, since red and yellow
  are the status dot's words. Electron-only in effect (needs `showAgentPresence`) and it
  rides `PANE_TREE_HIDDEN`. See
  [docs/CONTEXT.md](docs/CONTEXT.md#one-tab-one-frame--2026-08-20) `current`.
- **⌘+click on a path an agent printed opens it in Deck (2026-08-20).** New DL-14.7 and
  DL-23.11. A path inside a workspace this window already has open lands in Deck's own editor
  as a preview tab revealed at its line; anything else goes to the app selected on a new
  split-button beside `More`. Containment is answered main-process side by
  [`workspaceForPath`](electron/fs/workspace-for-path.ts) `current`, which returns the root
  **as the renderer spelled it** — a realpath'd root is a key no file-surface lookup knows.
  Detection gained four grammars (tsc, quoted/Python, git's `a/` prefix, ESLint's cross-line
  rows). The external apps are a ten-entry catalog mirrored across
  [`src/lib/external-app-catalog.ts`](src/lib/external-app-catalog.ts) `current` and
  [`electron/external-apps.ts`](electron/external-apps.ts) `current`; launching is `execFile`
  argv, never a shell string. **One setting replaced two:** `externalAppId`, which costs the
  custom editor command (drift table below). `resolve_paths` and `open_editor` are UNCHANGED,
  so the Rust twin stays valid. **Tauri keeps today's behaviour because a host that cannot
  ANSWER is a third state, not an empty machine** —
  [`available`](src/host/external-apps-host.ts) `current` hides the button entirely. Suite and
  build only; Windows is Gate C. See
  [docs/CONTEXT.md](docs/CONTEXT.md#opening-a-path-an-agent-printed--2026-08-20) `current`.
- **The landing's window mock draws the shipped app, not the July one (2026-08-20).** Marketing
  only — **no `src/` or `electron/` file changed**, and no DL rule moved. The hero is one
  `.a-appwin` in `deck-dark`'s plane order (agent rail, unified strip, three streaming panes,
  no status bar and no dock); the tour's `grid` panel is cut and two panels are new. All ten
  `--sg-*` tokens are re-derived from `deck-dark`, eleven added, each named for the app token
  it mirrors, and a pane's script carries `tail`/`state` per step for
  [`mountStageStream`](marketing/landing-prototype/src/product-stage.js) `current`. Same day,
  owner-asked: the rail densified to six clusters and the stage **cycles through four scenes
  on a timer** ([`HERO_SCENES`](marketing/landing-prototype/src/directions/a.js) `current`),
  which **knowingly amends the 2026-08-19 no-decorative-loops line** — one timer, showing
  work, held still under reduced motion. **Two knowing divergences:** the active chip echoes
  the FOCUSED pane where the app's `tabTail` prints the LOUDEST, and **the marketing video
  keeps drawing the July shell by choice**, so `marketing/stage/` is untouched.
  **`marketing/**` has NO lint signal at all** (both `.prettierignore` and oxlint's
  `ignorePatterns`), so every "prettier clean" claim over this tree is vacuous. Verified by
  `build:landing`, `vitest run marketing/` 165/165 and headless captures; **owner eye review
  and `frontend-design-bar` are owed, and `marketing/video/out/` is stale in colour as well as
  shape**. See
  [docs/CONTEXT.md](docs/CONTEXT.md#the-landing-stage-draws-the-shipped-app--2026-08-20)
  `current`.
- **A chord that cannot do anything no longer eats the key, and Ctrl+C copies or
  interrupts on Windows (2026-08-20).** `handleShortcut` consumed the keystroke the
  moment `matchBinding` returned an action and only then let `overlayBlocksAction`
  decide whether the action could run — so every `scope: "pane"` chord was swallowed
  and then blocked over a file surface, and Ctrl+Shift+C on an open document copied
  nothing AND denied Chromium's own copy. [`isActionPerformable`](src/terminal/action-performable.ts)
  `current` is asked BEFORE `preventDefault()`, and a false answer leaves the event
  alone so it reaches whatever holds focus. The predicate is keyed on the ACTION, not
  the binding, because user overrides replace an action's whole chord set — so
  [`copy-or-interrupt`](src/terminal/action-registry.ts) `current` is a second action
  (Ctrl+C, `WINDOWS_KEYMAP` only, no `menu` field) rather than a flag on
  `copy-selection`. It consumes only while a terminal owns the stage AND holds a
  selection, and it CLEARS that selection so the next press interrupts;
  **Deck writes no `\x03`** — not consuming is what lets xterm encode the interrupt.
  Cancelling after a selection therefore takes two presses, accepted. macOS is
  untouched: ⌘C stays the native Cocoa Copy role. Renderer-only, so it reaches BOTH
  hosts. Verified by `npm test` (3375 passed / 10 failed, all ten reproduced on a
  pristine `HEAD` worktree and attributed to other sessions), both typechecks,
  `npm run build` and `generate:menu:check` — **the Ctrl+C keystroke has never been
  pressed on Windows (Gate C), and there is no host run and no owner eye review**.
  Known gap carried on purpose: macOS **menu**-bound chords (`find`, `clear-buffer`,
  `zoom-*`…) still die over a file surface, because Cocoa consumes their accelerators
  before the webview and no renderer-side reorder can reach them. See
  [docs/CONTEXT.md](docs/CONTEXT.md#performable-keybindings-and-ctrlc--2026-08-20)
  `current`.
- **Tauri users are told the build has stopped updating itself (2026-08-21).** New DL §30.
  [`migration-notice.ts`](src/updater/migration-notice.ts) `current` holds the switch
  (`MIGRATION_NOTICE_ENABLED`, the `GRAB_PASTE_DISABLED` precedent) and a pure
  `shouldShowNotice`, so the case that matters — Electron host → false — is proven without
  mounting anything; [`MigrationBanner`](src/ui/migration-banner.tsx) `current` is the row.
  It became true rather than defensive when `1.0.0` took `releases/latest`: the endpoint
  `tauri.macos.conf.json` serves, `releases/latest/download/latest.json`, now answers **404**,
  so a deployed Tauri client's update check FAILS. The row sits BENEATH the tab strip
  (the strip is `top: 0` and a hidden sidebar puts the traffic lights there), costs
  `--notice-h` of stage height rather than floating over the panes, and its dismissal is
  window-scoped and unpersisted — two windows dismiss twice, accepted. **No file under
  `src-tauri/` and no workflow step changed** (spec §2: the notice must never become a
  second way to reach `download-failed`). `npm test` 3529/0, `npm run build`,
  `generate:menu:check` and the design-language gate are green, plus a gallery screenshot
  of the real component — **no `tauri dev` pass, no `electron:dev` pass proving it stays
  hidden, no owner eye review**. See
  [spec](docs/specs/2026-08-17-tauri-migration-notice-design.md) `decided`.
- **A project cluster goes where the user drags it, and stays there (2026-08-22).** New
  DL-27.20. The rail's clusters sat where their oldest tab put them and the remembered tier
  below them sat in MRU order; the header is the whole cluster's drag handle now, and the
  position survives the case the owner named — the cluster's last tab closing. That works
  because [`RailStreamGroup.orderKey`](src/ui/agent-rail-model.ts) `current` is the
  un-prefixed key both tiers produce, where `key` carries `remembered:` and therefore
  changes. [`rail-order.ts`](src/ui/rail-order.ts) `current` is the pure half: pinned
  clusters first in stored order, everything else in exactly today's order, and an empty
  `railOrder` returns the assembled array ITSELF. A pinned cluster ignores the
  live/remembered boundary — a knowing break with 2026-08-20, because the owner asked for a
  position, not a position within a tier — and a drop pins every cluster above it, or slot 1's
  open order would push slot 2 around. `plain:<path>` entries written before a scan lands
  match AND are rewritten to the repository key on the next write, so the list canonicalizes
  instead of holding two spellings. **Only the CLUSTER drags** (owner: not a tab row, not a
  pane row, not between clusters), which is what keeps this off the tab strip: the shared
  order key is about TABS and no `openedAt` is rewritten. Settings are app-level, so a drag
  reorders every window's rail. Renderer-only, so it reaches BOTH hosts; targeted suites,
  typecheck, lint and the DL gate are green over every file it touches, but **the full suite,
  the build, a host pass and the owner eye review are all owed — no cluster has been dragged
  in a running app.** See
  [spec](docs/specs/2026-08-22-rail-workspace-reorder-design.md) `decided`.
- **Every rail row closes what it names, and the window outlives its last agent
  (2026-08-22).** New DL-27.21. The rail drew AGENTS and closed TABS: a single-agent row's
  ✕ said `Close tab`, a multi-agent tab's rows had no ✕ at all (DL-27.13's parent row is
  behind `PANE_TREE_HIDDEN`, so closing one of three agents from the rail was impossible),
  and a project header's ✕ existed only on a REMEMBERED cluster, where it forgot a folder.
  One rule replaces the three: **the control closes the thing its row names.** An agent row
  closes that pane — ⌘W's own contract, so the tab follows only when the pane was its last
  ([`closePaneAt`](src/terminal/close-coordinator.ts) `current`, deciding from
  `manager.paneCount()`, never from the rail's agent-row count); a row with no agent is a
  shell tab and closes the tab. **A tab holding one agent beside a plain shell now survives
  that agent's close.** A project header closes every tab of the repository, secondary
  worktrees included, under ONE busy dialog
  ([`closeTabs`](src/terminal/close-coordinator.ts) `current`, which pins entries by identity
  before the first dispose and answers `false` for a decline) and THEN takes the project off
  the rail — `RailStreamGroup.historyPaths` is populated for LIVE clusters now, by prefix
  attach AND by project key. **`disposeTab` stopped closing the window:** the last agent
  leaves the window standing on the Open board. `removeEmptyTab`'s `closeWindow` (the
  pane-MOVED path) is deliberately unchanged, and no pty exit reaches `disposeTab` at all.
  ⌘⇧W is untouched. Renderer-only apart from that one `disposeTab` branch, so it reaches
  BOTH hosts; typecheck plus six suites (183 tests). **Still owed: a host pass and an owner
  eye review.** See [spec](docs/specs/2026-08-22-rail-close-model-design.md) `decided`.
- **A rail row quotes its OWN session now, because the pairing is remembered (2026-08-22).**
  Three rows in one cluster printed the identical sentence: the tail request carried only
  `(agent, cwd, lastSeenAt)`, so the pane→session pairing was re-guessed by mtime proximity
  every 300ms, `merged` kept the previous sentence on a null answer, and null was the COMMON
  answer for a working pane. A request may now carry `preferredId` and
  [`resolveSessionTails`](electron/resume/session-tail.ts) `current` runs **two passes** —
  every pin honoured before anything is ranked. The answer became `{ id, tail }`: only the id
  separates "same conversation, nothing new" from "different conversation".
  [`findCandidateById`](electron/resume/resolve.ts) `current` skips the 30-day cutoff and the
  ranking on purpose. **A pairing must not outlive its agent generation** — a pane id
  outlives its occupants, so the forget reads two tells on `PaneView` (agent label changed,
  or `hasRun` went true → false) — **and a mark says "ask for this pane", never "this pane is
  running session X"**, which is why the id-carrying resume mark was built and WITHDRAWN the
  same day. **Deliberately not fixed:** a fresh pane's FIRST pairing is still ranked, the
  request still carries the TAB's cwd, and the 300-file scan cap is global and pre-cwd.
  Suites, both typechecks and both builds clean — **no host pass, no owner eye review, and no
  rail watched for the minutes of live traffic the bug needs.** See
  [docs/CONTEXT.md](docs/CONTEXT.md#one-sentence-on-three-rows--2026-08-22) `current` and the
  [plan](docs/plans/2026-08-22-rail-tail-pane-pairing.md) `current`.
- **Markdown opens rendered, and ⌘⇧V flips it to source (2026-08-23).** New DL §31.
  `.md`/`.markdown` shows the RENDERED document instead of Monaco; `.mdx` opens as source,
  because its JSX renders as broken prose. The view is a read-only picture of the LIVE BUFFER,
  debounced 150ms. [`markdown-render.ts`](src/files/markdown-render.ts) `current` is
  synchronous and pure — fences, mermaid and local images come out as `data-md-*`
  placeholders that [`markdown-enhance.ts`](src/files/markdown-enhance.ts) `current` fills in
  against the mounted node, which is what makes the policy assertable as strings with no
  jsdom. Fenced code is tokenized by **Monaco's own colorizer**; `mermaid` is imported ONLY
  for a document that holds a fence, and an unparseable diagram keeps its code block plus the
  error. **The feature needs no CSP, by design:** raw HTML is escaped, a link carries no
  `href` at all, `javascript:`/`data:`/out-of-root targets render as PLAIN TEXT, `http(s)`
  goes out through `shell_open_url`, and **images are local-only with no network fetch,
  ever** — read through `workspace_for_path` + `read_image_as_data_url` (a named departure
  from the spec's `read_file`, which refuses every PNG as binary), so **no new IPC**. No R4
  seam moved: `SurfaceStrip` gained `canToggleView`/`toggleView`. `toggle-markdown-view` is
  the 54th registry action, performable-gated and **macOS-only** (Ctrl+Shift+V is already
  `paste`). Electron-only by inheritance. Suites, both typechecks and build clean — **no host
  pass and no owner eye review.** See
  [spec](docs/specs/2026-08-23-markdown-rendered-view-design.md) `decided`,
  [plan](docs/plans/2026-08-23-markdown-rendered-view.md) `building` and
  [docs/CONTEXT.md](docs/CONTEXT.md#markdown-opens-rendered--2026-08-23) `current`.
- **The rail marks the agent holding the keyboard (2026-08-23).** New DL-27.22. A multi-agent
  tab renders headless (DL-27.13), so DL-27.8's row wash had no row to land on and the rail
  could show a whole column with NOTHING selected. The focused leaf now wears DL-21.1's own
  `--tab-active-bg`: one signifier, at most one washed row. **The fact had to be plumbed** —
  [`PaneView.focused`](src/terminal/tabs-store.ts) `current` is `activePaneId()` projected per
  pane, and [`onActivePaneChange`](src/terminal/terminal-manager-types.ts) `current`, fired
  from `setActive` where every focus path converges, is what tells the tab layer focus moved;
  `onPaneFocus` could not (suppressed while `focusPane` drives focus, foreground-gated, and
  syncs only on an attention-ACK change). The AND with the tab's `active` lives in
  [`paneRows`](src/ui/agent-rail-model.ts) `current`. A document or the browser on the stage
  does NOT clear the mark. Renderer-only apart from that one callback, so it reaches BOTH
  hosts; typecheck, build, five suites and a gallery pass — **no host pass, no owner eye
  review**. See [plan](docs/plans/2026-08-23-rail-focused-pane-marker.md) `building` and
  [docs/CONTEXT.md](docs/CONTEXT.md#the-rail-marks-the-agent-holding-the-keyboard--2026-08-23) `current`.
- **The unread mark radiates now (2026-08-25).** DL-27.3 amended; DL-1.2 gains its
  SECOND scoped exception. Four of the rail's five states were one 9px dot in four
  hues, so the single state meaning _come and look_ had the silhouette of the two
  meaning _nothing to do here_ — the owner had to read the column to find it. A
  13px disc under the `asked` dot now expands to 2.1x and fades on a 1.8s loop
  ([`asr-unread-ripple`](src/styles/04a-agent-rail.css) `current`). Chosen by the
  owner from three candidates drawn in the gallery first — a hairline ring, a
  layered non-blurred glow, and this — after the owner declined a written options
  prompt, since 1–4px of ink is not a choice a snippet settles. **The loop's cost is
  stated, not glossed:** DL-1.2 bans motion while the user is idle and an unread mark
  exists precisely then; it takes DL-18.11's shape (infinite only while
  `[data-state="asked"]` exists, `transform`/`opacity` only), so a row that has been
  read stops moving. **DL-1.3 did not move** — no blur, no shadow. The retired
  hairline ring survives as the `prefers-reduced-motion: reduce` state, with motion
  ADDED in a `no-preference` block rather than switched off later. The disc is 13px
  rather than 15px because at 2.1x its 13.65px radius must clear the 15.5px from the
  dot's centre to `.asr-rail__list`'s left edge — `overflow-x: hidden` clips a LEFT
  overflow and never reports it. The four-way comparison section was parked the same
  day: candidate C shipping made its `current` column untrue. Renderer-only, so it
  reaches BOTH hosts; `tsc`, `npm run build`, Prettier and the design-language gate
  (18/18) green plus a gallery pass measuring an unchanged 14px box, `::after` on
  `asked` alone, an uncut ripple, and both reduced-motion branches under Playwright
  media emulation — **no native `electron:dev` pass and no owner eye review**. See
  [docs/CONTEXT.md](docs/CONTEXT.md#the-unread-mark-radiates--2026-08-25) `current`.
- **The rail groups its rows by checkout, and a row stopped naming one (2026-08-25).** New
  DL-27.23 and DL-27.24; DL-27.9/DL-27.12 amended, and the 2026-08-16 rail spec's §2.1
  ("worktree named only when it is not primary") is superseded. The tier was never missing
  from the DATA — `buildRail` has always attached a tab to its worktree by longest prefix —
  only from the render, which flattened every checkout's tabs into one list: with several
  agents in several worktrees the runs INTERLEAVED with nothing saying which rows shared a
  checkout, and the branch word printed once per agent.
  [`RailWorktreeGroup`](src/ui/agent-rail-card-model.ts) `current` is the tier;
  `RailStreamGroup.rows` became `worktrees` and **`RailTabRow.worktree` is deleted**, its CSS
  with it — `.asr-wt__name` carries that exact treatment, minus the leading `·` that joined a
  suffix to a preceding word. Order is primary first (unconditionally, even rowless — git
  lists the main checkout first and that makes `main` a fixed anchor), then live groups by
  their oldest tab, then history-only ones; **no cluster moves and no `openedAt` is
  rewritten**, so the order the rail shares with the tab strip is untouched. An empty group
  needed NO new filtering: `filterRailToWorkspaceHistory` already answers "open, or in Deck's
  history", so a sibling the user has never opened stays invisible and one they have worked in
  stays reachable. **No indentation** — all three tiers stand on the same 31px left edge, since
  an indent step comes out of the row's `minmax(0, 1fr)` turn line (DL-27.15). A group is a
  LABEL: one `+` (the header's own, pinned to that checkout), no caret, no ✕ — a
  worktree-scoped close stays unbuilt and the project header's ✕ still covers the repository.
  A project git does not know prints no sub-header, which is **every project under Tauri**.
  Renderer-only: `npm test` 3954/0 (3 skipped), both typechecks, `npm run build`,
  `npm run electron:build` and the design-language gate green, plus a gallery pass on the real
  rail. **Owed: a native `electron:dev` pass and the owner eye review.** See
  [spec](docs/specs/2026-08-25-rail-worktree-tier-design.md) `decided` and
  [docs/CONTEXT.md](docs/CONTEXT.md#the-rail-groups-its-rows-by-checkout--2026-08-25) `current`.
- **The Electron rail renders one disclosure card per checkout (2026-08-27).**
  [`agent-rail-card-model.ts`](src/ui/agent-rail-card-model.ts) `current` keeps
  every agent pane pane-exact, retains one selectable/closable row for every
  shell-only tab, allocates unique checkout-wide labels, and marks a checkout
  active from its selected tab. Production withholds model pills because the
  available pane/session pairing is heuristic; a missing pill is more truthful
  than a guessed model. [`WorktreeCard`](src/ui/worktree-card.tsx) `current`
  exposes closed-segment state to assistive technology and spends one
  transform-only pulse per working agent — the conic beam, blur and extra bars
  are gone. Tauri explicitly stays on [`RepositoryRail`](src/ui/repository-rail.tsx)
  `current`, with open/resume callbacks wired, rather than inheriting an
  Electron surface whose git/session sources it lacks. Archived restores are
  serialized, and journal suspension is reference-counted across restore and
  quit/close. Focused suites 224/224, both typechecks and both builds green;
  the full suite is 4074/1/5 skipped (the known Woven Flag assertion; packaged
  cleanup passed 8/8 in-suite). **Owed: Gallery/native evidence, owner eye
  review and Windows Gate C.**
  See [docs/CONTEXT.md](docs/CONTEXT.md#the-electron-rail-card-keeps-every-live-route-truthful--2026-08-27)
  `current`.
- **The closed card's strip stopped being a picture, hours later the same day
  (2026-08-27).** DL-27.25's "non-interactive segments" is reversed; DL-27.3
  amended; DL-13.1 scoped; DL-13.7 and DL-13.8 are new. A segment is one agent
  KIND — [`groupSegments`](src/ui/agent-rail-card-model.ts) `current`, ranked
  by DL-27.3's own `outranks` — so a checkout running two Claudes spends one
  segment on them with `×N` beside the glyph. **The cost is stated, not
  argued: a merged segment wears ONE state mark**, its loudest pane's, which is
  why the hover menu is not a convenience. Every segment is a `<button>`: a
  single-pane one focuses its pane, and **since 2026-09-02 a merged `×N` one
  and the `+N` tail PIN the menu open on press** (DL-13.7 and spec §16 §15.1
  amended — pressing the loudest pane on the user's behalf closed the hover
  menu under a pointer that could not re-raise it, which the owner reported
  from two Codex agents as "click only blinks"); hover or keyboard focus raises
  the panes behind it as production `.asr-card__row`s (press, ✕, model pill and
  hover wash all arrive on existing seams), and `+N` raises exactly the panes
  it hides. The
  native `title` came OFF every segment (DL-23.10: a `title` never appears on
  focus). **The fold is by measured width**: `useStripMetrics` reads the
  stylesheet's own `max-width` back as the budget and the real segment boxes as
  their widths, so the room a strip has has one source of truth — and the `+`
  is never what folds, since a launcher that vanishes when a checkout gets busy
  is missing exactly when it is wanted. That `+` closes a real gap: a closed
  card with agents in it had NO create path pinned to its own checkout, and the
  project header's `+` silently resolves to the primary one — it says so now.
  It raises the actions menu (`Run <agent>` × N, `New split here`,
  `Create branch from here`, `Open in Finder`, `Open terminal here`), as does a
  right-click on the card, placed to the RIGHT of the card because the rail is
  a 276px column on the window's left edge and a menu hanging below covers the
  rail it was raised from. **No new IPC** — `openQuickAgent`, `worktree_add`
  via Quick Launch's own create-worktree subview, and `open_in_app` with the
  catalog's `finder`/terminal entries are the whole plumbing — and the one fork
  is [`splitInWorkspace`](src/terminal/tab-manager.ts) `current`, which
  materializes a tab in the checkout when it has none and otherwise selects and
  splits it, so no pane id leaves the terminal layer. Both surfaces are
  `position: fixed` over the stage, so they joined `browserPanelObscured` — the
  defect ⌘T had until 2026-08-16. A latent production bug went with it:
  `.asr-card__strip` paired `margin-left: 22px` with `max-width: 100%`, which
  resolves against the card's 242px CONTENT box, so a strip wider than 220px
  hung 22px past the card where `.asr-rail__list`'s `overflow-x: hidden` cut it
  silently; it is `calc(100% - 22px)` now. Electron-only in practice (`AgentRail`
  routes Tauri to `RepositoryRail`), and the gallery specimen is PARKED.
  **UNVERIFIED: no `npm test`, no typecheck, no build, no host pass and no
  owner eye review have been run on this change** — the owner's standing rule
  in this repo is that gates run only when asked. See
  [spec](docs/specs/2026-08-27-rail-card-strip-actions-design.md) `decided` and
  [docs/CONTEXT.md](docs/CONTEXT.md#the-strip-becomes-the-way-in--2026-08-27)
  `current`.
- **Every checkout has exactly one create control, and it opens the agent list
  (2026-09-02).** DL-27.18 RETIRED; DL-27.25 and DL-13.7 amended. The rail
  spent five controls on "create" that did three different things, and since
  Quick Launch was deferred four of them spawned a plain SHELL with no word
  about where — the `New agent` row included. Settled with the owner by
  interview: pressing `+` prefers an agent, the user must see which checkout it
  runs in, and the destination is stated by position, never re-chosen. So the
  project header's `+` and the tab strip's `+` are GONE in both layouts; the
  open card's `New agent` row, the bare row of a checkout with nothing open and
  a folder's flat entries all raise the same actions menu the closed strip's
  `+` does ([`useActionsMenu`](src/ui/worktree-card.tsx) `current`), and a
  press starts nothing — `Run <agent>` does. A REMEMBERED project prints its
  checkouts as rowless groups ([`rememberedWorktrees`](src/ui/agent-rail-model.ts)
  `current`) so their bare rows are its way back in. **`⌘T` raises the same
  menu FREE-STANDING** under the stage strip with a one-line destination
  heading and an `Open another project…` row, built from a
  [`MenuSubject`](src/ui/agent-rail-card-model.ts) `current` the chord derives
  from the same scans the rail reads ([`subjectForWorkspace`](src/ui/agent-rail-model.ts)
  `current`); with no workspace it raises the Open board. `new-tab` keeps its
  id and chords and is labelled `New Agent…`. A shell is `New split here`,
  nowhere else. The sidebar's `+ New` (DL-27.14) is untouched. Renderer-wide
  for the strip and `⌘T` halves, so they reach BOTH hosts; the rail half is
  Electron-only. **Evidence: targeted suites (menu, subject, card, rail, model,
  strip, bar, drag, app), both typechecks, `generate:menu:check`, the
  design-language gate and Prettier — no full suite, no build, no host pass, no
  owner eye review, and four consequences are recorded for the owner's veto in
  the fork queue below.** See
  [proposal](openspec/changes/rail-create-consolidation/proposal.md) `decided`
  and [docs/CONTEXT.md](docs/CONTEXT.md#one-create-control-per-checkout--2026-09-02)
  `current`.
- **The rail asks the agents and says how much it knows (2026-09-03).** All
  four stages of the
  [agent-signal contract layer](docs/specs/2026-09-03-agent-signal-contract-layer-design.md)
  `decided`, built in one pass on "implement this spec, skip plan". DL-27.3
  amended: every mark carries its CONFIDENCE — an inferred `asked`/`done`
  (output timing, the process table) is a hollow ring, an explicit one (OSC
  9;4, a BEL, a hook, the registry) is filled — and the rail has a sixth
  word, **`ended`**, a 7px square for an agent whose process left the pane,
  which used to wear `asked`'s yellow as an inferred `completed`. Main polls
  [`claude agents --json`](electron/agent-registry/claude-registry.ts)
  `current` on demand and the renderer joins it on `pty_info`'s pid, so a
  Claude pane's session is a FACT and its `waiting` is Claude's own word; every
  shell learns `DECK_PANE_ID`/`DECK_HOOK_TOKEN`/`DECK_HOOK_PORT`, main runs a
  loopback [hook endpoint](electron/agent-hooks/hook-server.ts) `current` behind
  a pure, tested [validator](electron/agent-hooks/hook-request.ts) `current`,
  writes `<userData>/agent-hooks/claude.json` (never `~/.claude`), and a launch
  is [augmented at arm time](src/lib/launch-augment.ts) `current` — `claude
  --settings '<file>' --session-id <minted>`, `codex -c
  tui.notification_condition=always`, `opencode --port <reserved>` — with the
  journal keeping the user's own command. `Stop`'s `last_assistant_message`
  goes straight to the rail; `StopFailure`/`session.error` are the only
  producers of `failed`; a contract state older than 120 s turns inferred;
  `cursor-agent` classifies as an agent on both hosts. `agentSignalAdapters`
  (default on) switches each adapter under Settings → Agents. **Evidence:
  both typechecks, both builds, the menu check, the DL gate, targeted suites
  and the full `npm test` (counts in the 2026-09-03 checkpoint); three hand
  checks outside any host (registry pid = tty foreground leader,
  `--settings` hooks are additive, opencode's SSE shapes). No `electron:dev`
  pass, no owner eye review, and the owner has not picked among the gallery's
  mark candidates.** See
  [docs/CONTEXT.md](docs/CONTEXT.md#the-rail-says-how-much-it-knows--2026-09-03)
  `current`.
- **The explorer shows its root, and that row carries the tab's four actions
  (2026-08-25).** New DL-19.9; DL-19.5 amended. The tree never said what it was
  rooted at — `flattenTree` emitted the root's CHILDREN at depth 0 — so two
  worktrees of one repository showed two identical columns of `src` /
  `electron` / `package.json`. The root is a `TreeRow` now, at index 0, drawn
  with a caret and a `--text-primary` name and NO folder icon, and it is in the
  MODEL rather than in separate DOM above the scroller because the spacer
  height, the window, the roving tabindex, `scrollIntoView` and every arrow key
  are all index arithmetic over one array. `rootExpanded` is a new
  per-workspace field and could not be folded into `expanded`, which already
  means "this child directory is open". **Focus moved from an index to a
  path** ([`resolveFocusIndex`](src/files/tree-focus.ts) `current`), because a
  create re-sorts the rows and the design's §5.3 asks focus to land on a created
  ENTRY, which is an identity. The four controls are a trailing cluster on that
  row, **always visible** — the drawn hover-reveal was declined — and each is a
  17px square rather than `.iconbtn`'s 24px box, which overflows a 22px row by
  1px above and below. Refresh re-lists every visible directory WITHOUT clearing
  the cache (clearing destroys the map `visibleDirectories` reads, so only the
  root would reload); Collapse All empties `expanded`, leaves the root open, and
  is a CONTROLLER operation because only the controller may call
  `refreshWatch()`. Creating goes out over one new Electron-only channel,
  [`create_entry`](electron/fs/create-entry.ts) `current` — `open(…, "wx")` or
  a non-recursive `mkdir`, so it can never overwrite, a symlink included — and
  its name validator is one pure module BOTH processes import, accepting a
  leading dot and refusing the Windows device names on every platform. The
  naming modal joins `browserPanelObscured`; failures land on the DL-19.5
  status line and never in a second dialog. **Root binding is stated, not
  fixed:** `resolveRoot` accepts any absolute non-UNC existing path and
  `registerExplorer` takes the renderer's `root` verbatim, which is a property
  of every EXISTING explorer channel; the owner's decision was accept and
  record, so it is a drift row below rather than a boundary this claims to
  hold. Electron-only. Focused suites 441/441 (`src/files`, `app`,
  `create-entry`, the IPC contract), `tsc -p tsconfig.electron.json` and
  `npm run electron:build` green, plus a browser measurement on the gallery's
  new `explorer tree` specimen. **Owed: a native `electron:dev` pass and the
  owner eye review** — nothing here has been pressed in a running app; Windows
  is Gate C. See
  [spec](docs/specs/2026-08-25-explorer-root-row-and-actions-design.md)
  `decided` and [plan](docs/plans/2026-08-25-explorer-root-row-and-actions.md)
  `building`.
- **Chrome gallery is current:** `gallery.html` mounts real components through `src/gallery/`;
  run `npm run prototype:gallery`. Gallery code must never enter the shipping bundle. Its
  window-chrome section is narrowed to the one selected direction on purpose; parked
  comparison specimens stay in the tree but out of the registry.

Closed release history, updater-fork rationale, measurements and long decision trails belong
in `docs/CONTEXT.md`, `docs/ARCHITECTURE.md`, frozen specs/plans, and git — not here.

## Forks

Stop and ask before writing code when a task touches:

- PTY ownership, process classification, window coordinator, tab materialization, layout or
  close/quit coordination, on either host;
- bundle, dependency, signing, release channel, updater or version configuration;
- a rule in `docs/DESIGN-LANGUAGE.md`;
- Electron/Tauri cutover scope or a platform claim without matching hardware evidence;
- any sibling repo.

Not a fork: internal renames, tests, styling within current DL rules, and editing the menu
registry. Record a resolved fork in this queue with a one-line reason; move it to
`docs/ARCHITECTURE.md` when the work closes.

Open queue:

- **The agent-signal contract layer, all four stages (2026-09-03,
  owner-approved by "implement this spec, skip plan"; the spec's own §1 table
  enumerates the forks and its §10 defaults stand).** Seven fork-listed
  categories at once. **Process classification** — `cursor-agent` joins
  `AGENT_BY_BINARY` and `info.rs`'s `PaneAgent`. **Rules in
  `docs/DESIGN-LANGUAGE.md`** — DL-27.3 gains a confidence dimension (hollow
  = inferred) and the sixth word `ended`; drawn as candidates in the gallery
  for the owner's eye, A shipping. **R4 seams** — the tracker gains
  `phaseConfidence`, `exitCode`, `sessionId`, `detail`, `noteRegistry`,
  `noteContract`, `noteMintedSession`, `tick`, and `noteProcess` takes a seed;
  `PaneView` gains the same facts; `PtyClient.listenExit` carries the exit
  code; `ResumeRequest` gains `exact`; `SessionPane` gains `sessionId`. **Tab
  materialization** — `launcher.arm` moved behind an async `armLaunch` that
  augments the command (only when the host answers `agent_signal_config`;
  Tauri and the test harness arm synchronously as before). **IPC** —
  `agent_registry`, `agent_signal_config`, `opencode_attach` join `CHANNELS`,
  `hook:event` joins `EVENTS`, each Electron-only and pinned by the wire and
  contract tests. **PTY env** — `buildEnv` takes a per-pane
  `{ paneId, hookToken, hookPort }` and the pane id is allocated before the
  spawn. **Settings schema** — `agentSignalAdapters`. Chosen over headless
  integration, global hook injection and opt-in-only adapters, all three
  rejected by the owner (spec §3.1). Departures recorded in `docs/CONTEXT.md`:
  `ended` comes from the agent → shell poll, not `noteExit`; the endpoint's
  generation check is a pure module; opencode's port is main-reserved and
  renderer-typed; the registry poll is demand-driven. NOT touched: PTY spawn,
  kill and resize, the window coordinator, layout, close/quit coordination,
  the keymap, any sibling repo, and any file under the user's `~/.claude`,
  `~/.codex`, `~/.config/opencode` or `~/.gemini`. **No host pass and no owner
  eye review yet; Windows has no hook script (Gate C).**
- **Every checkout has one create control, the header and strip `+` are gone,
  and `⌘T` states its destination (2026-09-02, owner-settled by interview,
  planned as `openspec/changes/rail-create-consolidation`, implemented the same
  day).** Three fork-listed categories. **Rules in `docs/DESIGN-LANGUAGE.md`** —
  DL-27.18 is RETIRED (a project header carries no launcher), DL-27.25 is
  amended (the open card's `New agent` row and the bare row open the actions
  menu instead of spawning a shell; a folder git does not know ends with the
  same row; a remembered project prints its checkouts as rowless groups; the
  menu's heading returns for the keyboard-raised placement only), and DL-13.7
  is amended (a popover may be KEYBOARD-raised when its trigger is a chord). **A
  renderer surface main must see** — none new: the free-standing menu sets the
  existing `railCardMenuOpen`. **Tab-adjacent routing** — `TabManager.newTab()`
  is UNCHANGED; `App.openTaskLauncher` answers it with `railKeyboardMenuFor`
  (a module signal in `chrome/events.ts`) or the Open board, never by calling
  `newTab()` back, which removes the recursion the deferral's `null` branch had
  when no tab was active. Chosen over `⌘T` revealing the sidebar and pinning
  the card's menu (a chord that resizes the layout, and top-tab mode has no
  sidebar), over reviving `AgentQuickPicker` (a second row vocabulary for one
  list) and over keeping `⌘T` as "shell in the active checkout" (the implicit
  destination the owner named as the defect). **Four consequences recorded for
  the owner's veto, not asked:** top-tab mode loses every mouse create control
  and its mouse route to the board (covered by the free-standing list's
  `Open another project…` row; the alternative was keeping `.tab-add` in
  `TabBar` only); a second shell TAB in a checkout that already has one is no
  longer reachable from the rail (`New split here` adds a PANE; the alternative
  is a `New shell tab` menu row); Tauri loses the strip `+` and gains the
  free-standing menu with fewer rows (renderer-wide paths); and the
  `taskOperationPending` guard the old `+` controls carried does not apply to
  the menu's rows, which the strip's `+` never had either. NOT touched: PTY
  ownership, process classification, the window coordinator, tab
  materialization, layout, close/quit coordination, IPC, the settings schema,
  the keymap (the `new-tab` id and chords are unchanged; only its label is
  `New Agent…`), or any sibling repo. **Evidence: targeted suites, both
  typechecks, `generate:menu:check`, the design-language gate and Prettier over
  the touched files, plus a Playwright pass on the gallery's new
  free-standing-menu specimen in both themes — which found and fixed one
  pre-existing defect (the menu focused its first row while still
  `visibility: hidden`, so focus stayed on the trigger; it waits for the
  placement now). No full `npm test`, no `npm run build`, no host pass and no
  owner eye review.**
- **A merged segment's press pins its menu instead of guessing a pane
  (2026-09-02, owner-chosen from three options after a live report).** One
  fork-listed category: **a rule in `docs/DESIGN-LANGUAGE.md`** — DL-13.7's
  hover-raised popover gains a press that PINS it when the trigger stands for
  several things (`×N`, `+N`), and spec §16's "§15.1 — closes on press" is
  narrowed to presses that focus a pane. Reproduced first on the real
  `WorktreeCard` in a browser harness: hover mounted the menu, the press
  unmounted it, and `pointerenter` never re-fired under a stationary pointer.
  Chosen over keeping the menu up after focusing the loudest pane (spec §15.1's
  own argument against a menu beside a terminal being typed in) and over
  relabelling only. Single-pane segments and the menu's rows keep press =
  focus. NOT touched: PTY ownership, process classification, the window
  coordinator, tab materialization, layout, close/quit coordination, IPC, the
  settings schema, the keymap, or any sibling repo; **no host pass and no owner
  eye review yet.**
- **The card head stops repeating the project, and the actions menu stops
  repeating the card (2026-08-30, owner-asked from two screenshots, plan
  approved as `openspec/changes/rail-card-menu-agents-and-naming`).** One
  fork-listed category: **a rule in `docs/DESIGN-LANGUAGE.md`** — DL-27.25's
  "the head states checkout plus branch" is amended, because for the PRIMARY
  checkout that is the project name printed twice: it sits at the repository
  root, so its basename IS the word the cluster header prints above it. The
  primary checkout is named by its BRANCH now, every other by its folder, and
  the badge takes whichever fact the label did not (`Primary`, `Worktree`, or
  the branch) — which also closes the same repetition one tier down, where
  `git worktree add ../fix-login fix-login` made folder and branch one word.
  The same amendment records the actions menu losing its `Actions for …` /
  `Runs in …` heading and its agent group gaining a third state. Chosen over
  rewriting `RailWorktreeGroup.name` in `buildAgentRail` (`name` is a FACT four
  readers and the gallery share; a label is display) and over `labelled: false`
  for a single-checkout repository (that routes the group to `FlatEntries`,
  deleting the card box, the strip, the `+` and the menu — far more than the
  repeated word). **Not a fork, and named so it is not mistaken for one:**
  `CardActions.agentsResolved` is a prop, not a settings field or an R4 seam;
  `onManageAgents` reuses the quick picker's own Settings route; and swapping
  two `ACTION_GLYPHS` names stays inside DL-14.1. NOT touched: PTY ownership,
  process classification, the window coordinator, tab materialization, layout,
  close/quit coordination, IPC, the settings schema, the keymap, or any sibling
  repo.
- **The explorer's root row adds a DL rule, amends another, adds one IPC
  channel and one state field (2026-08-25, owner-approved by the spec's §1
  table).** Two fork-listed categories: **rules in
  `docs/DESIGN-LANGUAGE.md`** — DL-19.9 is new (a docked panel's tab hangs its
  own actions off the row that names what it is showing, sized to the row
  rather than to chrome), and DL-19.5 is amended so a dialog the USER pressed a
  control to open may use the shared `Modal` shell, which the naming modal
  needs and the rule as written forbade; and **IPC** — `create_entry` joins
  `CHANNELS` as an Electron-only flat channel beside `create_directory`, with
  the contract fixture that pins its four keys. The per-workspace
  `rootExpanded` is state, not a settings field: it is window-scoped like the
  rest of `FileSurfaceState` and is deliberately NOT persisted, so it never
  becomes the only restored explorer state. Chosen over an explorer-owned 26px
  action row (spends tree height permanently and needs a nested-scroller fix),
  over the four controls in the shared `dock-panel__header` (`DockPanel`
  deliberately knows nothing about what its tabs contain, and at DL-19.4's
  360px floor it puts eight icon buttons in one row), over reusing
  `write_file` (renames over its target, so New File would silently truncate)
  and `create_directory` (not bounded to a root, and refuses every name
  starting with `.`), and over an inline editable row in the tree (a virtual
  row inside the windowing math plus its own focus and error handling). NOT
  touched: PTY ownership, process classification, the window coordinator, tab
  materialization, layout, close/quit coordination, the settings schema, the
  keymap, any R4 seam beyond `flattenTree`'s own signature, or any sibling repo.
- **The card's strip became controls, which opens tab materialization and moves
  four DL rules (2026-08-27, owner-approved by "implement this spec").** Three
  fork-listed categories. **Tab materialization** —
  `TabManager.splitInWorkspace(path)` is the spec's own §11.1 resolution:
  `split-row`/`split-column` act on the ACTIVE pane and the card that raised
  the menu may not own it, so doing it honestly is materialize-then-split,
  which is `TabManager`'s business (the `launchTask` precedent). The rail
  passes a PATH and receives a boolean, exactly as `onNewTabIn` already does,
  so no pane id leaves the terminal layer. Chosen over renaming the row
  `New shell here` and routing it through `onNewTabIn` — unambiguous and
  seamless, but it answers a different question than the owner's reference
  asked. One departure from the spec's wording, named: an empty checkout
  materializes and STOPS rather than also splitting the tab it just made, since
  a fresh tab's single pane IS the pane the row promised.
  **Rules in `docs/DESIGN-LANGUAGE.md`** — DL-13.7 (a hover-raised popover, with
  the four mechanics a click contract gives for free) and DL-13.8 (a two-line
  menu row) are new; DL-13.1's 12px `--radius-surface` is scoped to stage-level
  surfaces so a rail-anchored popover takes the card's 6px; DL-27.3's fold now
  ranks agent KINDS on a closed card; DL-27.25's "non-interactive segments" is
  reversed. **Renderer state that main must see** — `railCardMenuOpen` joins
  `chrome/events.ts` and `browserPanelObscured`, because both surfaces are
  placed over the stage where the browser's `WebContentsView` is a native layer
  above the renderer. NOT touched: PTY ownership, process classification, the
  window coordinator, layout, close/quit coordination, IPC (no channel was
  added — every row rides an existing one), the settings schema, the keymap, or
  any sibling repo.
- **Recent activity rows carry a status mark, lose the agent label, drop two
  type rungs and stop being a boot-time snapshot (2026-08-26, owner-asked, in
  two passes the same day).** One fork-listed category, repeatedly: **rules in
  `docs/DESIGN-LANGUAGE.md`** — DL-33.2 is amended to REVERSE its own design's
  "no synthetic status dot" AND to delete the compact visible agent label (the
  glyph carries identity, DL-27.15's move one surface later), DL-33.5 is new
  (the block keeps itself current from `paneTails`/`tabViews`/window focus,
  debounced and interval-floored, never a bare interval), and DL-4.4 records a
  group label spending the METADATA rung — the heading passed through
  `--type-project` for an hour and left it the same day. The state is joined to a row by the
  exact session id the tail store already confirmed
  ([`live-session-state.ts`](src/ui/sessions/live-session-state.ts) `current`),
  never by (agent, cwd) or mtime — that guess is the 2026-08-22
  one-sentence-on-three-rows bug — and `session-tail-store` gained a read-only
  signal mirror of its pairings so a render can subscribe without the fetch
  effect depending on a render. Chosen over inferring a state from
  `lastActivityMs` (a dot that would say "asked" about a conversation nobody is
  in) and over a decorative always-gray dot. NOT touched: PTY ownership, process
  classification, the window coordinator, tab materialization, layout,
  close/quit coordination, IPC, the settings schema, the keymap, or any sibling
  repo.
- **The sidebar banner is removed, which retires a whole DL section (2026-08-25,
  owner-asked, removal in full).** One fork-listed category: **rules in
  `docs/DESIGN-LANGUAGE.md`** — §26 takes a removal banner (its four rules stay
  DECLARED so the citation gate and DL-28.1's history still resolve, but they now
  bind nothing and no module survives to re-mount, unlike §24), DL-28.1 is amended
  in place because the rail footer closes the rail now, and the DL-1.3 ledger loses
  its `.sidebar-banner img` violation row. Also touched, and NOT fork-listed:
  `sidebar-banner.json` leaves the `register-store.ts` allowlist, which orphans any
  existing file rather than migrating it — the intended end state for a removed
  feature. Chosen over hiding the row and leaving the modules compiled (the §24
  precedent), because the owner asked for removal, not retirement, and a parked
  banner would keep a store file, an IPC allowlist entry and a gallery specimen
  alive for a surface nobody can reach. NOT touched: PTY ownership, process
  classification, the window coordinator, tab materialization, layout, close/quit
  coordination, the settings schema, the keymap, any R4 seam, or any sibling repo.
- **The unread mark radiates, which amends two DL rules (2026-08-25, owner-decided
  by picking candidate C from three gallery drawings).** One fork-listed category,
  twice: **rules in `docs/DESIGN-LANGUAGE.md`** — DL-27.3 is amended to un-retire the
  `asked` halo it had retired on 2026-08-19, and DL-1.2 gains its second scoped
  motion exception. The DL-1.2 half is the one that needed deciding: the rule bans
  infinite animation AND motion while the user is idle, and an unread mark exists
  precisely while nobody is watching — so the exception is recorded with that cost
  written into it rather than argued away. Chosen over the still hairline ring
  (candidate A: separates the mark in a screenshot, not in the corner of an eye — it
  survives as the reduced-motion state) and over the layered non-blurred glow
  (candidate B: would also have put a non-inset `box-shadow` into DL-1.3's territory
  for the first time). **DL-1.3 is untouched** — no blur, no shadow, only a
  transformed `::after`. NOT touched: PTY ownership, process classification, the
  window coordinator, tab materialization, layout, close/quit coordination, IPC, the
  settings schema, the keymap, the R4 seams, or any sibling repo — the change is one
  block of CSS plus its rule text.
- **The rail grew a worktree tier, and `RailStreamGroup` changed shape (2026-08-25,
  owner-approved by the spec's §1 table, agreed in chat).** Four fork-listed categories:
  **rules in `docs/DESIGN-LANGUAGE.md`** — DL-27.23 and DL-27.24 are new, DL-27.9/DL-27.12
  amended; **a frozen decision reversed** — the 2026-08-16 rail spec's §2.1 suffix rule, with
  its §9 "no worktree-first navigation" line narrowed rather than reversed (this adds a
  grouping tier, not a navigation axis: the rail is still entered by project and still answers
  "which agent"); **an R4 seam** — `RailStreamGroup.rows` → `worktrees`, which both rails and
  the gallery read; and **tab-adjacent routing** — the sub-header's `+` reuses `onNewTabIn`
  and `quickPickerWorkspace` rather than adding a destination path of its own, which is what
  keeps this OUT of tab materialization. Chosen over a branch suffix on rows and headers
  (leaves the interleaving and the repetition in place) and over worktree-first SORTING with
  no sub-header (reads as grouping, but deviates the rail from the open order it shares with
  the tab strip). NOT touched: PTY ownership, process classification, the window coordinator,
  tab materialization, layout, close/quit coordination, IPC, the settings schema, the keymap,
  or any sibling repo.
- **The task launcher owns materialization, adds a DL section, one IPC channel and three
  settings fields (2026-08-23, owner-approved by the spec's approved behavior and Gallery
  treatment status).** Four fork-listed categories: **tab materialization** — `TabManager`
  gains `launchTask`, which owns materialize → agent-readiness poll → one `injectIntoPane`,
  because `materialize` returns a boolean and pane ids must not leave the terminal layer; **a
  rule in `docs/DESIGN-LANGUAGE.md`** — §32 is the non-modal anchored launcher genre, using the
  `promptsOpen` precedent rather than DL §29's modal shell; **IPC** — `create_directory` joins
  `CHANNELS` as an Electron-only flat channel beside `worktree_add`; and **settings schema** —
  `agentModels`, `agentRuntimeDefaults` and `quickLaunchPromptExpanded`. Chosen over handing
  pane ids to `App` and over making Quick Launch a `Modal` variant. NOT touched: PTY ownership,
  process classification, the window coordinator, layout, close/quit coordination, the keymap
  or any sibling repo.
- **Analytics consent reversed to default-on (decided 2026-08-23 in conversation
  after hearing the risks; committed 2026-08-24 as `cdc07a0`).** A fork because it amends DL-29.9 —
  the decision modal's rule now governs a surface that mounts nowhere
  (retirement banner in `docs/DESIGN-LANGUAGE.md`, the §24 precedent) — and
  reverses the 2026-08-22 spec's first principle. `EMPTY_STATE` is `enabled`,
  `parsePersisted` folds every spelling except `declined` into the default,
  the `CONSENT_VERSION` downgrade-to-unanswered gate is deleted (nothing
  renders `unanswered` any more, so a version bump would have silently and
  permanently stopped collection), and README/landing/tour copy state the
  default honestly. Chosen over opt-out-with-notice and ask-with-default-share,
  both offered. NOT resolved here: the Worker, D1 and the privacy page are
  other repos/sessions and are now prerequisites for the next release — an
  opted-in-by-default client's POSTs die silently until they land (today the
  hostname does not even resolve).
- **The rail marks the focused agent, and the terminal manager reports focus
  moving (2026-08-23, owner-decided by choosing option B from three).** Two
  fork-listed categories: **a rule in `docs/DESIGN-LANGUAGE.md`** — DL-27.22 is
  new, and it reverses DL-27.13's "it marks selection with NOTHING" for a
  headless item, which was ruled while the pane TREE was on screen and meant
  _nothing covers the tree_; with the tree behind `PANE_TREE_HIDDEN` a leaf is
  a row, so washing it covers no guides — and **an R4 seam**,
  `ManagerCallbacks.onActivePaneChange`, plus `PaneView.focused`. Chosen over
  patching the existing focus paths (`onPaneFocus` is suppressed while
  `focusPane` drives focus, is gated on the window being foreground, and syncs
  only when an attention ACK changed something; `activateForAttention`'s
  same-tab branch returns before its own `syncViews`) and over a SECOND
  signifier for tab-vs-pane, which would have put two washes in one column. The
  callback is fired from `setActive` because that is where every FOCUS path
  converges and it already early-returns on a repeat, so the consumer can be
  unconditional; the structural paths (split, close, respawn, adoption) assign
  `activeId` directly and are covered by `onLayoutChange` and the pane poller,
  which is why this is additive rather than a re-routing. NOT
  touched: PTY ownership, process classification, the window coordinator, tab
  materialization, layout, close/quit coordination, IPC, settings, the keymap
  or any sibling repo.
- **Two new dependencies and a new DL section for the rendered markdown view
  (2026-08-23, owner-decided by "implement this spec right now").** Three
  fork-listed categories: **dependencies** — `marked` and `mermaid` join
  `dependencies`, chosen by the owner over a hand-rolled subset, over
  `markdown-it` (needs plugins for task lists) and over the remark/unified tree
  (~10+ transitive packages), with mermaid's weight accepted because the import
  is gated on a document actually holding a fence; **a rule in
  `docs/DESIGN-LANGUAGE.md`** — §31 is new, and DL-31.1 admits a SECOND type
  scale scoped to one selector subtree, which DL-4.5's "never a second standard
  ladder" does not cover because it was written about chrome; and **the
  `SurfaceStrip` seam**, which gained `canToggleView`/`toggleView` as optional
  methods (the `orderKey` precedent). Two decisions the spec left open are
  resolved here and recorded in the [plan](docs/plans/2026-08-23-markdown-rendered-view.md)
  `building`: ⌘⇧V is **macOS-only**, because a performable action that declines
  its key does not fall through to a second binding and Ctrl+Shift+V is already
  `paste`; and images take `workspace_for_path` + `read_image_as_data_url`
  rather than spec §6's `read_file`, which refuses every PNG as binary — both
  channels already exist, so **no new IPC** and spec §9's "no contract moves"
  survives. NOT touched: PTY, window coordinator, tab materialization, layout,
  close/quit coordination, bundle/signing/updater configuration, or any sibling
  repo.
- **The consent question became a decision modal (2026-08-22, owner-decided in
  conversation, hours after the row shipped).** A fork because it adds a DL rule —
  DL-29.9, the modal that withdraws BOTH of DL-29.3's exits — and re-amends two more:
  DL-30.1 (the notice row is back to one instance) and DL-30.5 (the decision-row branch
  moved out with the consent question). `Modal` gained `dismissOnEscape` (default true;
  only a decision modal may pass false), `browserPanelObscured` gained `usageConsentOpen`
  so the dialog can never draw under the browser's native view, and
  `UsageConsentBanner` was DELETED (component, test, CSS) rather than left unmounted —
  unlike the theme gallery there is no per-user state a revert would want to keep. Spec
  §6 carries the amendment note with the row design kept as the approved record. Chosen
  over showing the modal only while the Open board is up (a restored session would never
  be asked) and over keeping the banner for later launches (two surfaces, one question).
- **Opt-in usage analytics: a third outbound path, main-owned consent state, three IPC
  channels, and two DL amendments (2026-08-22, owner-decided by "implement this spec").**
  The spec's own §13 enumerates the forks and the owner's implement order resolves them:
  the app's outbound paths grow from two (updater, `gh`) to three, running unattended only
  after opt-in; `telemetry_count`/`telemetry_state`/`telemetry_set_enabled` join `CHANNELS`
  plus one `telemetry:state-changed` event; DL §30 widens from "the migration notice" to a
  two-instance notice-row genre (DL-30.1) and DL-30.5 gains the decision-row branch (no ✕)
  — both DL halves superseded the same day by the decision-modal entry above;
  and the analytics state lives in `telemetry.json`, reversing the earlier draft's
  settings-schema fields so copied settings can never carry consent. The public "no
  telemetry" claim is retired in the same change, replaced by precise opt-in wording. NOT
  resolved here: the `api.deck.spacevibe.dev` subdomain is workspace-level (`../AGENTS.md`,
  X1) and must be recorded in a workspace session; the Worker/D1/privacy-page work is a
  different repo and session, and the client ships dark until it exists.

- **The window outlives its last agent, and the rail's ✕ changed meaning
  (2026-08-22, owner-decided).** The owner's own settled table IS the fork
  resolution. Three fork-listed categories at once: **close/quit
  coordination** — `disposeTab`'s empty branch stops calling `closeWindow()`,
  reversing electron-migration spec §9.5's "every window is a peer, the last
  SURFACE closes THIS window"; **a rule in `docs/DESIGN-LANGUAGE.md`** —
  DL-27.21 is new; and **pane/tab close routing** — `CloseCoordinator` gained
  `closePaneAt` and `closeTabs`. Chosen over reacting to an empty `tabViews` in
  `App` (only `disposeTab` knows the last tab just went, and the board would
  race the sync), over N× `closeTab` for a project (N busy dialogs, stale
  indexes), and over leaving the tab-row ✕ on `closeTab` for a single-agent row
  (which would keep two meanings for one glyph in one column). NOT touched:
  `removeEmptyTab`'s own `closeWindow` — that is the pane-MOVED path, and a
  donor window sitting on a board is worse than one that closes. No R4 seam
  moved, no IPC, no settings field, no keymap action.
- **The migration notice adds DL §30 and ships enabled (2026-08-17 spec,
  built 2026-08-21).** A fork because it adds a rule to
  `docs/DESIGN-LANGUAGE.md` and because it upgrades a frozen decision: the
  migration spec §5 specified a final release's NOTES plus a doc page and
  said "Neither is code". An in-app surface is code; the owner asked for it.
  Ships **enabled** rather than dormant — the alternative (flip the constant
  as the deliberate act that makes a release the final one) was offered and
  declined — so any Tauri hotfix tagged from here carries the notice unless
  `MIGRATION_NOTICE_ENABLED` is set to false for that build. Release-adjacent
  but NOT release configuration: no updater endpoint, channel, signing input
  or workflow step moved.
- **The `More` trigger draws solid at 15px (2026-08-20, owner-asked).** Two DL
  amendments, which is what makes it a fork: DL-14.2's dock-header role
  widening gains the toolbar's `More` trigger (the entry point to every pane
  action since DL-23.8, icon-only at the strip's trailing end), and DL-14.1's
  surface-scoped `filled` list gains its second entry — `DotsThreeOutline`
  solid, a new import, because `DotsThree` at `fill` is the bare-glyph
  knock-out tile DL-14.1 records and its `regular` dots were near-invisible at
  13px. The 24px `.iconbtn` box and the split-button caret beside it are
  unchanged; the overrides live on `feature-toolbar.tsx`'s private
  `ToolbarControl`, not on `ToolbarItem`. Unverified: no typecheck, suite,
  build, host run or owner eye review has run on this change.
- **The rail keeps remembered projects, and the working spinner grew to 14px
  (2026-08-20, owner-asked).** Two halves. The spinner half amends DL-27.3
  twice: 12px `--text-muted` → 14px `--text-primary` because the ring read as
  a smudge, then — same day, owner again — the rotation itself went: the
  drawing is 8 round STILL dots and the motion is a bright head running
  around them on a staggered opacity cycle (`wschase` in `02-shell.css`,
  replacing `wsspin`), so the loop animates only `opacity` and the §5
  working-spinner gap is now about infinity alone. The remembered half ends
  "the rail contains live work only": a
  workspace-history entry whose last tab closed keeps a ROWLESS cluster header
  (still label, no caret — DL-19.7 — plus its own DL-27.18 `+`) after the live
  clusters, deduplicated against every live worktree path and folded per
  repository by the cached scans, which now also cover the recents. Chosen
  over resurrecting the archived-session "resume" rows: the header's `+` is a
  launcher, not a promise to restore a dead session. Model + component +
  CSS only; `openQuickAgent` already handles a destination with no open tab.
  Same day (owner-asked): the launcher glyph became `PlusSquare` at 15px (was
  the bare 13px `Plus`, then `PlusCircle` for minutes — too round beside the
  rows), the header's caret is hover/focus-revealed like the `+` (visible
  while collapsed, since the turned caret is then the only "folded, not
  empty" cue), and the rowless header carries a close of its own —
  `.asr-cluster__remove` in the caret's empty track — that forgets the folder
  by dropping EVERY history entry the header folds (`RailStreamGroup` gained
  `historyPaths` so one X cannot leave a sibling entry that re-derives the
  header). Neutral hover per DL-21.2; omitted when nothing wires it (DL-19.7).
- **A multi-agent tab's rows stand inside a frame (2026-08-20,
  owner-approved).** It is a fork because it adds a DL rule — DL-27.19 — to a
  rail whose tab tier the owner had stripped four times. Chosen over B4, the
  same frame in the tab's own `TabView.dotColor`: the status dot owns red and
  yellow, and nothing can set that field since `TabPopover` was deleted, so
  the colour would ship as a frame nobody can change. Also chosen over
  reviving DL-27.13's parent row, which is the chrome those four passes
  removed. CSS only — the frame rides the `data-headless` seam
  `PANE_TREE_HIDDEN` already produces, so no component, model or R4 seam moved.
- **⌘+click routing, three IPC channels and a settings-schema change
  (2026-08-20, owner-approved by "implement this spec").** Four fork-listed
  categories at once, which the design enumerates in its own §9: two DL rules
  are NEW (DL-14.7, a brand mark supplied by the user's machine at runtime;
  DL-23.11, the toolbar's first split-button), three flat Electron-only channels
  join `CHANNELS`, and `editorId`/`editorCommand` become the single
  `externalAppId`. Chosen over routing inside `openCandidate` (the link provider
  would have to import the file layer, making the `TabManager`-knows-no-files
  seam unobservable) and over stripping git's `a/` prefix in `resolveOne` (a fix
  that would be written twice or become a host parity gap, and would reshape a
  payload R6 freezes). No R4 seam moved.
- **The rail header grew a launcher and Escape left the modal panel
  (2026-08-19, owner-approved).** Both halves change DL rules, which is what
  makes it a fork: DL-27.17's "caret at the far edge" is amended by DL-27.18,
  and DL-29.5's "Escape stops at the panel" by DL-29.8. Chosen over a
  window-level shortcut for the `+` (a chord cannot name WHICH project) and
  over leaving Escape on the panel and re-focusing it after every scrim click
  (a fix that has to be repeated at each new focus sink). **Re-amended the same
  day on the owner's ask:** the `+` moved one slot INSIDE the caret, so
  DL-27.17's trailing caret is restored and the header became a grid whose two
  trailing tracks are the tab rows' own glyph slots — which also closed a
  `width: 100%` + padding overflow that had the header 11px wider than every
  row under it.
- **The dock header grew tooltips, bigger glyphs and two new chords
  (2026-08-19, owner-approved).** Three DL rules move, which is what makes it
  a fork: DL-14.2 gains the dock header at the 15px rung (a role widening, not
  a fifth size), and new DL-23.10 takes §23's tooltip out of the feature
  toolbar and hands it to any icon-only chrome control with an action — which
  also makes dropping the native `title` a rule. The third change is the
  reason for the other two: `toggle-sessions` did not exist (file-explorer
  spec §3.1 shipped the tab with "no shortcut, no menu item"), so one of the
  three chips could print no chord; it is an action now, at ⌘⇧Y, and
  `toggle-dock` — which had a menu item but no accelerator — took ⌘⇧J.
  Chosen over leaving one chip chordless (the row would say "these two are
  reachable by keyboard and this one is not") and over a literal chord string
  in the descriptor (a rebind would not reach it, and one platform's notation
  would ship to the other).
- **`cursor-agent` joined `BUILTIN_AGENTS` (2026-08-19, owner-approved).** The list reaches
  process classification (`agentProcessMatchers`), which is why it is a fork. Appended last
  rather than placed by "reach" so no existing digit key changes agent. `electron/agents.ts`
  mirrors it; `COMMAND_TABLE` gained an entry whose `id`/`latest` forms are unreachable until
  someone writes a Cursor session scanner.
- **Materialization gained a launch-command seam (2026-08-19, owner-approved).**
  `MaterializeIntent.launchCommand` has three states: `undefined` resolves the
  agent's starred preset, `null` forces the bare binary, a string is used as
  typed. `AgentLauncher` still receives one finished string, so its readiness
  state machine did not move.
- **The dark chrome ladder is measured from the sidebar, and one background pins its
  sidebar colour (2026-08-19, owner-approved).** Both halves change DL rules: DL-18.7's
  direction reverses for dark themes, and DL-2.2 admits a literal keyed on a background.
  Chosen over pinning `deck-dark` alone so imported dark themes get the same plane order,
  and over re-tuning the ladder from `--bg` so separation is structural rather than a
  spacing that a lighter import could close.
- **Updater install stands the quit/close census aside (2026-08-17, owner-approved).**
  `quitAndInstall` closes every window and only then emits `before-quit`, so main would
  raise a prompt the renderer already answered through `confirmInstall`, and the install
  would deadlock behind it. `registerUpdater`'s `isInstalling()` is the flag both handlers
  read, and `prepareForInstall` runs `pty.killAll()` then `stores.saveAll()` — `confirm_quit`'s
  own order — because that exit no longer reaches the census.

Resolved forks are logged in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#resolved-forks) `current`.

## Verification and commands

| Command                       | Purpose                                                                                                                                                                                                 |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                 | browser-only Vite preview; IPC operations fail soft                                                                                                                                                     |
| `npm run tauri dev`           | current native desktop app, the one releases build                                                                                                                                                      |
| `npm run electron:dev`        | the Electron host, built and launched from `dist-electron/`                                                                                                                                             |
| `npm run electron:dev:watch`  | same host with hot reload: renderer loads the Vite dev server (real HMR), main process rebuilds and relaunches on save via [`scripts/electron-dev-watch.mjs`](scripts/electron-dev-watch.mjs) `current` |
| `npm run electron:build`      | typecheck and bundle the Electron main process                                                                                                                                                          |
| `npm run electron:package`    | package the Electron host as a local **unsigned** `Deck Electron.app` (arm64, `dir` target, no installer/updater/publish) into `dist-electron-app/`                                                     |
| `npm run electron:smoke`      | headed smoke test; needs a display server and a real PTY                                                                                                                                                |
| `npm test`                    | Vitest suite                                                                                                                                                                                            |
| `npm run build`               | TypeScript + shipping renderer bundle                                                                                                                                                                   |
| `npm run generate:menu`       | regenerate menu from registry                                                                                                                                                                           |
| `npm run generate:menu:check` | prove generated menu is current                                                                                                                                                                         |
| `npm run lint`                | oxlint + prettier check; max-lines stays a warning (101 pre-existing over-length files are backlog)                                                                                                    |
| `npm run prototype:gallery`   | visual comparison gallery at `127.0.0.1:5175`                                                                                                                                                           |
| `npm run build:landing`       | landing production build                                                                                                                                                                                |
| `npm run video:render`        | render marketing video from DOM stage                                                                                                                                                                   |

## Layout

Both hosts are installed in this checkout, so Electron and its native dependencies belong
here now. Adding a feature to one host without the other leaves a parity gap: say which host
it runs on rather than implying both.

## Repo rules

- **R1. English only** for strings, comments, docs and commit messages.
- **R2. Design language is executable policy.** Chrome styling follows numbered DL rules;
  code comments cite them. Fixing a violation also updates the ledger in that document.
- **R3. Menu output is generated.** Edit the registry, then run `generate:menu`; never edit
  generated menu code manually.
- **R4. Load-bearing seams stay explicit.** PTY/window/tab/layout/close modules require a
  plan and cross-boundary verification, not a drive-by refactor.
- **R5. Renderer state uses Preact signals; module stores are window-scoped.**
- **R6. IPC payload shape is a contract.** Keep flat command arguments where the frozen
  frontend contract sends flat keys; `scripts/electron-ipc-contract.test.ts` guards this
  boundary in `npm test` (the excluded Tauri twin stays until `src-tauri/` goes — D8).
- **R7. Gallery imports flow app → gallery only.** Shipping modules must not import
  `src/gallery/` or its stubs.

## Known traps

- The app running an update is the **old build**; updater fixes do not retroactively protect
  the transition into that release.
- Green unit/build checks are not Windows or macOS native evidence. Name untested platform
  behavior as unverified.
- Browser `npm run dev` can paint the shell because IPC failures are caught; it cannot prove
  native persistence, PTY, updater or packaging behavior.
- Two hosts means two answers. A renderer change that passes under Electron says nothing
  about Tauri, which is what users actually run until the cutover.
- Marketing video shares application components and a virtual clock; component changes can
  silently alter rendered media.
- Old `FR-`/`ADR-` references are historical after removal of the ADR pipeline. Do not recreate
  `PIPELINE.lock` or `docs/decisions/` merely to satisfy those comments.
- `src/styles.css` has **no global `box-sizing` reset**, so `width`/`height: 100%` beside a
  `padding` overflows its box. Two shipped defects came from exactly this in one day
  (2026-08-16): `.asr-rail` stood 15px taller than its grid row, and `.session-row` grew a
  horizontal scrollbar the moment it stopped being a `<button>` — form controls get
  `border-box` from the UA, a plain element does not. Declare it on any element you give a
  percentage size and a padding.
- **`.iconbtn` never resets the UA's button padding, so every icon in one leans
  left.** Chrome gives every `<button>` `padding: 1px 6px` and `box-sizing:
  border-box`, and `.iconbtn` sets only `width: 24px` / `height: 24px` /
  `display: grid` / `place-items: center`. The grid TRACK is therefore 12px
  wide against a 15px glyph, and a grid item wider than its track is not
  centred — Chromium clamps the negative offset to the track's start edge. Every
  icon button in Deck sits 1.5px left of centre because of it. The rendered
  view's toggle made it visible by adding a 1px border, which cut the track to
  10px and pushed the glyph 5px off (measured 2026-08-23: 7px of air on the
  left, 2px on the right); it carries its own `padding: 0` now. **The app-wide
  fix — `padding: 0` on `.iconbtn` itself — has NOT been made**, so do not read
  the toggle's local reset as redundant.
- **A custom scrollbar does not repaint when only the SCROLLER's `:hover` flips.**
  `01-tokens.css`'s app-wide treatment paints the thumb `transparent` at rest and
  lights it through `*:hover::-webkit-scrollbar-thumb` — and that rule has never
  reached the screen. Chromium repaints a custom scrollbar when the scrollbar's
  OWN state changes (its hover, a drag, a resize) or when an inherited property
  on the scroller changes; flipping a declaration on the pseudo-element through
  the originating element's `:hover` computes the new value and paints nothing.
  Measured 2026-08-23 against the shipped stylesheet:
  `getComputedStyle(el, "::-webkit-scrollbar-thumb")` answered the 20% colour
  while every pixel of the 6px column stayed background, and the same thumb
  forced to a literal red painted at once. So the only step a user ever sees is
  `::-webkit-scrollbar-thumb:hover`, which fires because hovering the bar IS a
  scrollbar state change — every scroll surface in Deck is effectively
  thumbless until the pointer lands on the 6px strip. Only `.md-doc` is fixed
  (owner-scoped, 2026-08-23): it declares a resting colour and restates its own
  `:hover`, because the tokens file's 32% rule shares its specificity and sits
  earlier in the cascade. The rest of the app still has the defect.
- A shell that overflows by one pixel **moves the whole window**. `#root` was
  `overflow: hidden`, which still builds a scroll container, so the first focus the browser
  answered with `scrollIntoView` shifted the traffic lights, the stage strip and the chrome
  off their rows with nothing to scroll them back. It is `overflow: clip` now — keep it that
  way, and treat "the top bar looks misaligned" as a scroll report, not a layout one.

## Chưa khớp thực tế

_(Heading retained for the global living-doc convention.)_

| Claim                                                                         | Intent     | Status     | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------------------------------------------------------------------- | ---------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Electron can replace Tauri on both supported platforms                        | `building` | partial    | Gate A is CLOSED for macOS (owner-verified auto-update, 2026-08-19); Gate C still lacks a real Windows run and Windows ships unverified by decision — [detail](docs/CONTEXT.md#verification-state-ledger) `current`                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| One pushed tag ships macOS and Windows, both self-updating                    | `current`  | partial    | Shipped 2026-08-20: `SpaceVibe Deck 1.0.0` is public and `releases/latest` (run 32383647050, four jobs green, eight assets). macOS self-update was owner-verified on the prerelease channel; **the electron.2 → 1.0.0 hop and everything Windows (install, SmartScreen, self-update) are still unwitnessed** — Windows is unsigned by decision (Gate C); preview.2 on Windows updates into a side-by-side install; Intel Mac and Windows ARM not served — [detail](docs/CONTEXT.md#verification-state-ledger) `current`                                                                                                                                    |
| Pane detach is complete cross-platform                                        | `building` | partial    | Phase A has focused/native macOS evidence; Phase B and Windows pointer capture remain open — [detail](docs/CONTEXT.md#verification-state-ledger) `current`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| File explorer is available                                                    | `decided`  | backlog    | Surface built 2026-08-14 after the historical Gate M run, then reshaped the same day — that run is retired as current acceptance. The maintained packaged Monaco smoke passed its renamed universal package/runtime path twice on 2026-08-23, but proves packaging mechanics only; owner eye review, packaged both-layout pass and native macOS sign-off remain owed — [detail](docs/CONTEXT.md#verification-state-ledger) `current`                                                                                                                                                                                                                                    |
| The browser tab works everywhere Deck does                                    | `building` | partial    | Electron-only; no Tauri implementation exists. The 2026-08-15 tab-on-stage reshape is verified by suite/build only — native `electron:dev` pass… — [detail](docs/CONTEXT.md#verification-state-ledger) `current`                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| The new task launcher is native-verified                                      | `building` | unverified | The Open Board and Quick Launch now share one draft and one launch path; automated gates only — [detail](docs/CONTEXT.md#one-draft-two-task-launcher-surfaces--2026-08-24) `current`                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Sidebar collapse and drag-to-close are native-verified                        | `building` | unverified | Landed 2026-08-16 (DL-18.9; DL-19.4 amended); suite/build plus a browser measurement only — [detail](docs/CONTEXT.md#verification-state-ledger) `current`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| The unified tab strip is native-verified                                      | `building` | unverified | Landed 2026-08-16 (new DL-18.10): one chip shape, one row, open order, and the keyboard counting chips — [detail](docs/CONTEXT.md#verification-state-ledger) `current`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| The side panel's three tabs work                                              | `building` | unverified | Landed 2026-08-16: the docked column became a tab host (file explorer / token usage / session history) and the rail grew an action footer — [detail](docs/CONTEXT.md#verification-state-ledger) `current`                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Session restore resumes agent conversations                                   | `building` | unverified | Landed 2026-08-15, suite/build evidence only (`npm test` 2619 green) — [detail](docs/CONTEXT.md#verification-state-ledger) `current`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| The agent rail replaces the repository rail                                   | `building` | partial    | Landed 2026-08-16 and reshaped through DL-27.12/spec §2.7: the rail is project → tab only, with 34px flat rows, direct pane-focus glyphs, no tab… — [detail](docs/CONTEXT.md#verification-state-ledger) `current`                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| The rail row shows the agent's newest turn                                    | `building` | unverified | Tier 3 (`session_tail`) landed 2026-08-17 (new DL-27.15), then the turn took the agent name's slot the same day and the strip's chips began printing it too — [detail](docs/CONTEXT.md#one-line-and-the-sentence-takes-the-agents-name--2026-08-17) `current`                                                                                                                                                                                                                                                                                                                                                                                               |
| The rail row shows the turn of THAT pane's session                            | `building` | unverified | Was **false** from 2026-08-17 to 2026-08-22 and observed failing: the pane→session pairing was re-guessed by mtime proximity every 300ms, a null answer kept the previous sentence, and null was the common answer for a working pane — so one sentence was copied onto three rows at once and never cleared. Fixed 2026-08-22 by pairing and pinning (`preferredId`, two-pass allocation, `{ id, tail }` answers, a growing read window), then hardened the same day against an adversarial review that found the pairing outliving its pane's agent generation and the id-carrying resume mark pinning the WRONG pane — the first is fixed, the second is withdrawn. `npm test` 3673/8 with all eight attributed to other sessions on a pristine `HEAD` worktree (this change alone there: 1019/1019), both typechecks, both builds and Prettier clean — but **nothing has been watched in a running host**, which is the only place the bug appears, and a FRESH pane's first pairing is still ranked rather than anchored — [detail](docs/CONTEXT.md#one-sentence-on-three-rows--2026-08-22) `current` |
| The blurred modal scrim is native-verified                                    | `building` | unverified | Landed 2026-08-16 with DL §29 and DL-1.3's `backdrop-filter` exception — [detail](docs/CONTEXT.md#verification-state-ledger) `current`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| The collapsed feature toolbar is native-verified                              | `building` | unverified | Landed 2026-08-16 (new DL-23.8): the pane group moved off the bar into `More`, leaving one `Ellipsis` control at the stage strip's trailing end — [detail](docs/CONTEXT.md#verification-state-ledger) `current`                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Dragging `New` onto a pane docks an agent pane there                          | `building` | unverified | Landed 2026-08-16 (new DL-27.14) — [detail](docs/CONTEXT.md#verification-state-ledger) `current`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| The quick picker opens into a chosen worktree                                 | `building` | unverified | Landed 2026-08-16 (new DL-29.7) — [detail](docs/CONTEXT.md#verification-state-ledger) `current`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| One click on the open board opens the workspace                               | `current`  | **false**  | Superseded 2026-08-24: choosing a workspace fills the visible draft and never starts a process — [detail](docs/CONTEXT.md#one-draft-two-task-launcher-surfaces--2026-08-24) `current`                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| The icon set is Phosphor everywhere                                           | `current`  | unverified | Swapped 2026-08-16 (DL-1.1's exception moved, DL-14.1 rewritten): `lucide-preact` uninstalled, 41 source files and 31 class assertions… — [detail](docs/CONTEXT.md#verification-state-ledger) `current`                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| A preset can be renamed or deleted                                            | `current`  | **false**  | Was true until 2026-08-16 and is now unreachable: the layout cards were the only call sites of `renamePreset` / `deletePreset`, and they went… — [detail](docs/CONTEXT.md#verification-state-ledger) `current`                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| The new chrome typography and the stateless toggles are native-verified       | `building` | unverified | Landed 2026-08-16: group labels went to 14px `--text-muted` (DL-4.4/DL-3.4) and `.iconbtn.is-active` was deleted (DL-21.8) — [detail](docs/CONTEXT.md#verification-state-ledger) `current`                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| The neutral chrome ink is native-verified                                     | `building` | unverified | Landed 2026-08-17 (new DL-3.6; DL-2.3's hairline carve-out closed): built-in foregrounds and both hairline tokens went neutral — [detail](docs/CONTEXT.md#verification-state-ledger) `current`                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| A theme can be chosen from cards, imported, or colour-overridden              | `current`  | **false**  | True until 2026-08-19, now unreachable from Settings: `ThemeGallery`, `ColorOverrides` and the import/folder rows are unmounted, though every module still builds and a stored id still resolves — [detail](docs/CONTEXT.md#light-dark-and-settings-as-a-document--2026-08-19) `current`                                                                                                                                                                                                                                                                                                                                                                    |
| The raised dark sidebar and its re-based chrome ladder are verified           | `building` | unverified | Landed 2026-08-19 (DL-18.7 amended, DL-2.2 gained a pinned-literal exception): a colour-relationship smoke over every preset is the only evidence — no suite, no build, no typecheck, no host run, no eye review — [detail](docs/CONTEXT.md#the-dark-sidebar-rises-off-the-stage--2026-08-19) `current`                                                                                                                                                                                                                                                                                                                                                     |
| Light/Dark and the reshaped Settings are native-verified                      | `building` | unverified | Landed 2026-08-19 (new DL-3.7, DL-6.5, DL-11.6, DL-11.7; DL-4.3/4.5/21.3 amended, §24 retired): suite and build only, no host run and no owner eye review of the running app — [detail](docs/CONTEXT.md#light-dark-and-settings-as-a-document--2026-08-19) `current`                                                                                                                                                                                                                                                                                                                                                                                        |
| The rail's per-project `+` and the picker's keyboard are native-verified      | `building` | unverified | Landed 2026-08-19 (new DL-27.18, DL-29.8; DL-27.17/29.5 amended): document-capture Escape, roving focus, a stated key line, a missing row that routes to Settings, and a launcher on every project header, re-amended the same day so the `+` sits one slot INSIDE the caret and the header stops overflowing its rows by 11px. Rail and design-language suites, `tsc` and `npm run build` plus a gallery measurement (caret box and the rows' agent-glyph box are one 17px slot, both branches of the `:has` reserve) — no full suite, no host run — [detail](docs/CONTEXT.md#the-quick-picker-grows-keys-and-every-project-gets-a---2026-08-19) `current` |
| The dock header's tooltips, glyph size and two new chords are native-verified | `building` | unverified | Landed 2026-08-19 (new DL-23.10; DL-14.2 widened): §23's tooltip left the feature toolbar for the dock header, the native `title` came off, glyphs went 13px → 15px, and `toggle-sessions` (⌘⇧Y) / `toggle-dock` (⌘⇧J) became real chords with the Tauri menu regenerated. Targeted suites, `tsc`, `npm run build` and a gallery pass — no host run, and Windows Ctrl+Shift+J beside Chromium's DevTools chord is unverified (Gate C) — [detail](docs/CONTEXT.md#the-dock-header-says-what-it-is-and-its-third-tab-gets-a-chord--2026-08-19) `current`                                                                                                      |
| A custom editor command can be typed for ⌘+click                              | `current`  | **false**  | True until 2026-08-20 and now unreachable: `editorId`/`editorCommand` became the single catalog id `externalAppId`, and a stored `custom` migrates to the first catalog app. Named and accepted at removal time, exactly as the preset rename/delete loss was — restoring it needs a catalog entry that carries a command template. `editor-command.ts` and `open_editor`'s `custom` branch still build and still validate — [detail](docs/CONTEXT.md#opening-a-path-an-agent-printed--2026-08-20) `current`                                                                                                                                                |
| Opening a path an agent printed is native-verified                            | `building` | unverified | Landed 2026-08-20 (new DL-14.7, DL-23.11): ⌘+click routes into Deck's editor, four detection grammars, a ten-app catalog and a split-button. `npm test` 3356/8 with every failure attributed to a concurrent session, `npm run build` / `electron:build` / `generate:menu:check` clean, 133 targeted assertions — but nothing has been clicked in a running host and no bundle icon has ever rendered — [detail](docs/CONTEXT.md#verification-state-ledger) `current`                                                                                                                                                                                       |
| The migration notice reaches Tauri users                                      | `building` | unverified | Built 2026-08-21 (new DL §30) after sitting as a spec since 2026-08-17; urgent now that `releases/latest/download/latest.json` 404s for every deployed Tauri client. `npm test` 3529/0, `npm run build`, `generate:menu:check`, the design-language gate 15/15 and a gallery screenshot of the real row — but **nothing has run under `npm run tauri dev`**, which is the ONLY host that shows it, no `electron:dev` pass proves it stays hidden there, and no owner eye review — [detail](docs/specs/2026-08-17-tauri-migration-notice-design.md) `decided` |
| Ctrl+C copies or interrupts on Windows                                        | `building` | unverified | Landed 2026-08-20 (new `action-performable.ts`; `copy-or-interrupt` is the 53rd registry action). `npm test` 3375 passed / 10 failed with every failure reproduced identically on a pristine `HEAD` worktree, both typechecks, `npm run build` and `generate:menu:check` clean, 4 new chord tests on the real capture-phase listener — but no Windows hardware (Gate C), no host run and no owner eye review — [detail](docs/CONTEXT.md#performable-keybindings-and-ctrlc--2026-08-20) `current` |
| The agent catalog and its shipped commands are native-verified                | `building` | unverified | Landed 2026-08-19 after three reshapes the same day: enum options → typed commands → catalog rows with `defaultCommand`. `npm test` 3250/0 and `npm run build` plus a gallery pass on the real component — no host run; drag-to-reorder and the expand caret are unbuilt — [detail](docs/CONTEXT.md#the-agent-catalog--2026-08-19) `current`                                                                                                                                                                                                                                                                                                                |
| A multi-agent tab's frame is native-verified                                  | `building` | unverified | Landed 2026-08-20 (new DL-27.19): CSS only, on the `data-headless` seam. Design-language and agent-rail suites (57/57), plus a browser measurement proving a framed row and an unframed one start on the same x, and a screenshot of the real rail — no full suite, no build (another session's `terminal-links.ts` is mid-edit and red), no host run, no owner eye review — [detail](docs/CONTEXT.md#one-tab-one-frame--2026-08-20) `current`                                                                                                                                                                                                              |
| The landing stage mirrors the shipped app                                     | `building` | unverified | Landed 2026-08-20 across 21 tasks, marketing-only (no `src/`, no DL rule). `npm run build:landing` clean, `vitest run marketing/` 159/159 (38 before), and 42 headless screenshots at 1440/768/390 in both motion modes with every in-page check passing — but `frontend-design-bar` (gate 3) and the owner eye review (gate 5) are owner-side and NOT run, the capture is Linux chromium rather than macOS type, and `prefers-reduced-motion` was emulated — [detail](docs/CONTEXT.md#the-landing-stage-draws-the-shipped-app--2026-08-20) `current` |
| `marketing/**` has a lint gate                                                | `current`  | **false**  | Measured 2026-08-20 and never true: `marketing/**` sits in `.prettierignore` AND in `.oxlintrc.json`'s `ignorePatterns`, so `npx oxlint marketing/` answers "No files found to lint" and `prettier --check` reports clean without reading the file (proven with `--ignore-path /dev/null`). Every "prettier clean" claim over this tree is vacuous. Not fixed: the sheets are written at 80 columns against prettier's 100, so `--write` would reformat the tree against its own convention — [detail](docs/CONTEXT.md#the-landing-stage-draws-the-shipped-app--2026-08-20) `current` |
| The rendered marketing video matches the app                                  | `decided`  | **false**  | Knowingly stale in SHAPE since the Electron chrome landed, and since 2026-08-20 in COLOUR too: `tokens.css`'s `:root` is shared, so the live video page took the re-derived palette while `marketing/video/out/` still holds the old render. The video entry links and paints (896.2 x 555.8, no console error) and keeps drawing the July shell BY CHOICE — `stage-driver.js` hard-requires `[data-ws-avatar]`. Nothing was re-rendered — [detail](docs/CONTEXT.md#the-landing-stage-draws-the-shipped-app--2026-08-20) `current` |
| A project cluster can be dragged into place                                    | `building` | unverified | Built 2026-08-22 from the [spec](docs/specs/2026-08-22-rail-workspace-reorder-design.md) `decided` (new DL-27.20). Full `npm test` (3776/0) and `npm run build` ran green on 2026-08-24 with the whole batch, after a code review fixed six correctness findings; **still owed: a host pass and owner eye review — no cluster has ever actually been dragged.** Cross-window drag is phase 2 and unbuilt; there is no keyboard equivalent — [detail](docs/CONTEXT.md#a-project-cluster-goes-where-the-user-puts-it--2026-08-22) `current` |
| The rail's close model is native-verified                                     | `building` | unverified | Built 2026-08-22 from the [spec](docs/specs/2026-08-22-rail-close-model-design.md) `decided` (new DL-27.21): every agent row carries its own ✕ closing that PANE, a live project header closes every tab of the repository under one busy dialog and then drops its history entries, and the leaf became a container plus hit layer. Renderer-only apart from one `disposeTab` branch, so it reaches BOTH hosts. `npx tsc --noEmit` is clean and the six affected suites are green (183 tests: close-coordinator, agent-rail, agent-rail-model, app, tab-lifecycle, rail-order) — the full `npm test` (3776/0), `npm run build` and the design-language gate ran green on 2026-08-24 with the whole batch, but there is **no `electron:dev` or `tauri dev` pass and no owner eye review**; no agent has been closed from a leaf and no project from a header in a running app — [detail](docs/CONTEXT.md#every-rail-row-closes-what-it-names--2026-08-22) `current` |
| Closing the last tab closes the window                                        | `current`  | **false**  | True until 2026-08-22 and deliberately reversed (close model table row 3): `disposeTab`'s empty branch raises the Open board and leaves the window standing, so electron-migration spec §9.5's "the last SURFACE closes THIS window" no longer describes the tab path. `removeEmptyTab`'s pane-MOVED path still closes the window, and the `surfaces.total() > 0` branch still shows a document instead of the board. Pinned by `tab-manager.tab-lifecycle.test.ts` (the old assertion was inverted, not deleted); never seen in a running host — [detail](docs/CONTEXT.md#every-rail-row-closes-what-it-names--2026-08-22) `current` |
| Deck sends usage analytics by default                                         | `building` | unverified | Built 2026-08-22 as the spec's opt-in client, then REVERSED to default-on by the owner (decided 2026-08-23, committed 2026-08-24 as `cdc07a0`): no consent question, `declined` is the only value never inferred away, unreadable still fails closed, and the consent modal survives behind `USAGE_CONSENT_ASKED=false`. Suite-verified — the telemetry suites' first execution was 62/62 (2026-08-23) and the full `npm test` is 3776/0 with both typechecks and `npm run build` green — but **no host pass and no owner eye review**, and the Worker, D1 and privacy page DO NOT EXIST, so every install of the next release would POST into a hostname that does not resolve today, and Settings links a page that 404s; rollout §12 steps 1-2 are prerequisites now — [plan](docs/plans/2026-08-22-anonymous-usage-telemetry.md) |
| Markdown opens rendered, and its policy holds                                  | `building` | unverified | Built 2026-08-23 from the [spec](docs/specs/2026-08-23-markdown-rendered-view-design.md) `decided` (new DL §31): `.md` opens rendered, ⌘⇧V flips it, Monaco colorizes the fences, mermaid loads only for a document that has one, and the §6 policy (escaped raw HTML, no `href` anywhere, dead `javascript:`/`data:`/out-of-root links, local-only images, no network fetch) is unit-asserted as pure functions. `npm test` 3755 passed / 8 failed with every failure reproduced as another session's uncommitted work and green on a pristine `HEAD` worktree; `src/files` 278/278; both typechecks, `npm run build` and `generate:menu:check` clean; `marked` and `mermaid` measured as their own lazy chunks. **Owed: a native `electron:dev` pass and the owner eye review** — nothing has been rendered in a running host, so no diagram has been drawn, no image read off disk, no link clicked and no colorized fence seen in either theme. Electron-only by inheritance (no Tauri file surface); Windows is Gate C — [detail](docs/CONTEXT.md#markdown-opens-rendered--2026-08-23) `current` |
| “No telemetry” is public copy                                                 | `deprecated` | retired  | Retired 2026-08-22 with the opt-in client, re-worded with the default-on reversal (`cdc07a0`, 2026-08-24): README (both spots) and the landing proof point now say analytics is on by default with no code, paths or prompts and a Settings → Privacy switch; the tour's proof is `cat src/telemetry/payload.ts`, whose quoted lines state only what is absent. The 1.0.0 `CHANGELOG.md` entry keeps the old claim as a frozen release record on purpose — [spec §9](docs/specs/2026-08-22-anonymous-usage-telemetry-design.md) `decided` |
| The rail says which agent holds the keyboard                                  | `building` | unverified | Built 2026-08-23 (new DL-27.22) after the owner reported a rail with no active item: a multi-agent tab renders headless, so DL-27.8's row wash had nowhere to land. `PaneView.focused` projects `activePaneId()`, `ManagerCallbacks.onActivePaneChange` is what tells the tab layer focus moved, and the model ANDs the two so at most one leaf in the rail is washed. `npx tsc --noEmit`, `npm run build`, prettier and the five affected suites are green (156 tests across `agent-rail`, `agent-rail-model`, `terminal-manager`, `tab-manager.tab-lifecycle` and `tabs-store`), plus a gallery pass on the REAL rail measuring exactly one washed row at `--tab-active-bg` with `aria-current="true"`. **Owed: a native `electron:dev` pass and the owner's eye review** — no pane has been focused in a running app; the gallery screenshot shows the wash inside DL-27.19's frame on `deck-dark` only, and no light theme was checked. Renderer-only apart from one callback, so it reaches BOTH hosts — [plan](docs/plans/2026-08-23-rail-focused-pane-marker.md) `building` |
| The unread mark radiates, and the ripple holds its geometry                   | `building` | unverified | Landed 2026-08-25 (DL-27.3 amended, DL-1.2's second scoped motion exception): the `asked` dot gained a 13px disc expanding to 2.1x on a 1.8s loop, chosen by the owner from three candidates drawn in the gallery first. `npm test` 3941/2 (both failures attributed to another session and green on a pristine `HEAD` worktree), both typechecks, both builds, Prettier and the design-language gate (18/18) green, plus a browser pass on the REAL rail measuring the geometry and both reduced-motion branches. **No native `electron:dev` pass and no owner eye review — no ripple has run in the app itself, only in a browser gallery.** One limit accepted rather than fixed: while a sidebar-collapse drag is ARMED but unreleased, the fade clips on the left for those frames — [detail](docs/CONTEXT.md#the-unread-mark-radiates--2026-08-25) `current` |
| The Electron rail groups live work by checkout card                           | `building` | unverified | The 2026-08-25 worktree tier became the DL-27.25 card on 2026-08-27: shell-only tabs remain selectable/closable, checkout labels are unique, selected shells mark their card active, heuristic model pills are withheld, and each busy agent spends one transform-only pulse. Tauri is explicitly routed to the legacy repository rail; archived restores are serialized, and journal suspension is reference-counted across restore and quit/close. Focused suites 224/224, both typechecks, both builds, menu and design-language gates green; full suite 4074/1/5 skipped (known Woven Flag assertion; packaged cleanup passed 8/8 in-suite). **Owed: rendered Gallery/native evidence, owner eye review and Windows Gate C** — [detail](docs/CONTEXT.md#the-electron-rail-card-keeps-every-live-route-truthful--2026-08-27) `current` |
| A rail row names the worktree it runs in                                      | `current`  | **false**  | True from 2026-08-16 to 2026-08-25 and deliberately reversed: the checkout is the labelled group above the row (DL-27.23), and a suffix printed the branch once per agent in that checkout — the noise the primary-only rule existed to prevent. `RailTabRow.worktree` and `.asr-row__worktree` are DELETED, not parked, so restoring the suffix means restoring the field first. The composed `project · branch` string still reaches every accessible name and tooltip through `whereOf` — [detail](docs/CONTEXT.md#the-rail-groups-its-rows-by-checkout--2026-08-25) `current` |
| The closed card's strip is a set of controls                                  | `building` | unverified | Built 2026-08-27 from the [spec](docs/specs/2026-08-27-rail-card-strip-actions-design.md) `decided` (DL-27.25 reversed in its strip half; DL-27.3 amended; DL-13.1 scoped; DL-13.7/DL-13.8 new): segments are agent KINDS with `×N` and each is a `<button>` that focuses its loudest pane; hover or focus raises the panes behind it, and a trailing `+` plus a right-click open an actions menu built entirely on existing seams (**no new IPC**). One fork opened and resolved: `TabManager.splitInWorkspace`. **Evidence: NONE beyond the code and two new unit files (`agent-rail-card-strip.test.ts`, `worktree-card-menus.test.ts`) — no `npm test`, no `tsc --noEmit`, no `npm run build`, no design-language gate, no `electron:dev` pass and no owner eye review were run, per this repo's standing "gates only when asked" rule.** Known follow-on risk NOT checked: `agent-rail.test.tsx` asserts the old `<span role="img">` strip, which this change replaces with buttons — [detail](docs/CONTEXT.md#the-strip-becomes-the-way-in--2026-08-27) `current` |
| A Recent activity row reports what its agent is doing, and stays current     | `building` | unverified | Built 2026-08-26 on the owner's ask, in two passes (DL-33.2 amended twice, DL-33.5 new, DL-4.4 records a metadata-rung group label): a fourth 14px track carries the rail's own `RailStatusMark`, and the state comes from the pane running that EXACT session id through the tail store's confirmed pairings, never from the listing. The visible agent label is DELETED (the glyph names the agent; the word survives in the row's hidden prefix). [`recent-activity-sync.ts`](src/sessions/recent-activity-sync.ts) `current` replaced the boot-only load: `paneTails`, `tabViews` and window focus drive it, with a 4s floor because a scan is two directory walks on the process that owns every PTY. `npm test` 4016/1 (the `Woven Flag` assertion another session left behind), typecheck, build, Prettier and the design-language gate green, plus a gallery pass on the REAL block. **Owed: a native `electron:dev` pass and the owner eye review** — no live pane has been watched updating a row, the 4s cadence has never run against a real `~/.claude` corpus, and only `deck-dark` was looked at — [detail](docs/CONTEXT.md#recent-agent-activity--2026-08-25) `current` |
| The explorer names its root and can create, refresh and collapse | `building` | unverified | Built 2026-08-25 from the [spec](docs/specs/2026-08-25-explorer-root-row-and-actions-design.md) `decided` (new DL-19.9; DL-19.5 amended): the root is row 0 of the model, the four actions ride it, focus is a path, and `create_entry` is one Electron-only channel both processes validate against. Focused suites 441/441 across `src/files`, `src/ui/app.test.tsx`, `electron/fs/create-entry.test.ts` and the IPC contract; `npx tsc -p tsconfig.electron.json` and `npm run electron:build` green; a browser measurement on the gallery's `explorer tree` specimen at the 360px floor (every row 22px, each control a 17px square with 2.5px clearance, zero horizontal overflow, a caret and no type glyph on the root, a long name ellipsising while the cluster holds, a collapsed root keeping all four controls). **The shared checkout's `npm test` is 4192/6 and `npm run build` does not run at all — every one of those failures and both type errors belong to other sessions' in-flight rail-card work, and a pristine `HEAD` worktree cannot compile because committed code imports modules they have not committed. Owed: a native `electron:dev` pass and the owner eye review** — no entry has been created, no tooltip seen and no status line read in a running app; Windows is Gate C |
| An explorer channel's `root` is a workspace this window has open | `current` | **false** | `resolveRoot` accepts any absolute non-UNC existing path and `registerExplorer` takes the renderer's `root` verbatim; the guard proves containment, not authorization. Pre-existing across ALL explorer channels and not introduced by `create_entry`; **accepted by owner decision 2026-08-25** (spec §9) rather than fixed, because binding roots to the owning window changes every explorer channel's authorization and is an R6 contract move of its own. The exposure is bounded: `wx` and a non-recursive `mkdir` cannot overwrite |
| Hidden files can be shown and hidden from the UI | `decided` | backlog | `setShowHidden` has no UI control. The create flow turns it ON as a side effect of creating a hidden name and says so on the status line; there is no way back short of reopening the workspace (spec §12) |
| The explorer restores each workspace's scroll position | `current` | **false** | `FileSurfaceState.scrollTop` / `setScrollTop` are never read or written by `FileTreeView`, which keeps its own local state — so scroll leaks between workspaces when the component survives a `workspacePath` change. Made more visible by the root row and Collapse All; not fixed (spec §12) |
| Every checkout has one create control, and `⌘T` states its destination | `building` | unverified | Built 2026-09-02 from `openspec/changes/rail-create-consolidation` (DL-27.18 RETIRED; DL-27.25 and DL-13.7 amended): the header `+` and the tab strip `+` are gone in both layouts, the `New agent` row, the bare row and a folder's flat entries raise the checkout's actions menu instead of spawning a shell, a remembered project prints its checkouts as rowless groups, and `⌘T` raises the same menu free-standing with a destination heading and an `Open another project…` row. Targeted suites 439/439 across 13 files, both typechecks, `generate:menu:check`, the design-language gate and Prettier clean. **Owed: the full `npm test`, `npm run build`, an `electron:dev` pass, the owner eye review, and the owner's answer on four recorded consequences (top-tab mode, second shell tab, Tauri, the `taskOperationPending` guard)** — [detail](docs/CONTEXT.md#one-create-control-per-checkout--2026-09-02) `current` |
| The rail's marks say explicit vs inferred, a dead agent reads `ended`, and Claude/opencode report through their own channels | `building` | unverified | Built 2026-09-03 from the [spec](docs/specs/2026-09-03-agent-signal-contract-layer-design.md) `decided`, all four stages in one pass (DL-27.3 amended; `cursor-agent` classified on both hosts; `agent_registry`, `agent_signal_config`, `opencode_attach` and `hook:event` added; `agentSignalAdapters` in settings). Both typechecks, both builds, the menu check, the DL gate, Prettier, targeted suites and the full `npm test` (counts in the day's checkpoint); `cargo test --lib info::tests` 9/9; three hand checks outside a host — the registry pid is the tty's foreground leader, `claude --settings` ADDS hooks beside the user's own and its `Stop` carries `last_assistant_message`, opencode 1.18.25's SSE frame and `/doc` event shapes. **Owed: every audit-§8 live check in a running `electron:dev` (#0, #1, #4, #5, #11 with latency, #2, #6, #7, #8, #12, the endpoint-killed run, the freeze-and-degrade run), the owner's pick among the gallery's mark candidates, the owner eye review; Windows has no hook script and skips the Claude adapter by design (Gate C)** — [detail](docs/CONTEXT.md#the-rail-says-how-much-it-knows--2026-09-03) `current` |
| A rail row's `asked` for a codex/opencode/gemini pane is a documented signal | `current` | **false** | Unchanged in substance by 2026-09-03 and now DRAWN so: their `asked` is still the `completed` → `asked` fold over "3 s of silence after a streak" (audit §4.8), kept by the owner's §10.1 default, but it is a hollow mark and its accessible name says `(inferred)`. Codex's BEL now rings in a focused pane too (`-c tui.notification_condition=always`), and opencode's busy/idle/permission come from its server when launched through Deck — so the claim is false only for gemini, agy, cursor-agent, custom agents, and any pane launched outside Deck's augmentation |

Updated 2026-09-03.
