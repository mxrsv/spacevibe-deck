# Settings redesign — information architecture and function scope

Record: Active task plan — **Proposed, awaiting owner approval** (steps 1–3 done; step 4
prototype built 2026-10-04, now only in `backup/main-2026-10-07`; research update §4 added
2026-10-10)
Base revision: 154585c plus the uncommitted Studio integration in the primary checkout
Related record: [2026-10-04-settings-studio.md](2026-10-04-settings-studio.md) (another
session's Studio integration, awaiting owner eye review — not edited by this plan)

## Requirements reference

Owner request, 2026-10-04 (conversation): redesign the whole of Settings — information
architecture, layout, interaction and function — on the chosen **B — Studio** direction,
without being bound to today's categories or function count. Steps:

1. Audit current Settings across renderer, persistence and host.
2. Propose a new structure (categories, navigation, page layouts, search, basic/advanced,
   explanation, applied state).
3. Propose function extensions, separating existing from new, with value, storage scope and
   renderer/host changes per item.
4. Interactive prototype on in-memory data (normal, loading, error, narrow), not static cards.
5. After approval: integrate step by step with real components, persistence, validation,
   errors and checks; keep focus/keyboard/loading/multi-window contracts.

Owner constraints carried in from earlier decisions: minimal UI text with tooltips over
explanatory copy; "Deck types what you typed" (no injected launch flags, signal adapters off
by default); light/dark as the one theme choice since 2026-08-19; analytics mandatory with the
disclosure kept; Tauri feature-frozen (new host commands are Electron-only behind `available`).

## 1. Audit

States: **shipped** (in UI), **code, not in UI**, **missing**.

### Shipped, by current category (10 stops)

| Category | Rows | Note |
| --- | --- | --- |
| Appearance (Studio) | Light/Dark cards, font family, font size, tab bar position, pane bar, status bar, app logo, live preview | |
| Browser | Home address | single row |
| Terminal | Scrollback (cycle of 5) | single row |
| Agents (Studio) | Installed/available catalog; per agent: enabled, command + flag controls, default model/effort, additional models, Signals; Add command; Quick agents (checkout menu); custom agents (add/rename/retarget/remove); Token usage link | |
| Links & editor | Open with (external app) | single row, no editor control |
| Shortcuts | ~50 rebindable actions, conflicts, per-row reset | no filter, no reset-all |
| Notifications | Agent notifications switch (asks OS permission) | single row |
| About | Check for updates, Release notes | |
| Privacy | Analytics disclosure text, privacy link | no control by design |
| Reset | Restore defaults (native confirm) | single row |

Persistence: renderer sends patches through `apply_settings_patch`; Electron merges under one
writer, saves explicitly, re-syncs the native menu keymap and Claude/Codex hook registration,
then broadcasts `settings:merged` to every window (`electron/settings-ipc.ts`). Load guard:
disabled fieldset while loading, `LoadError` with retry. Errors surface through
`reportPersistError` toasts.

### Code exists, not in Settings UI

- `focusExpand` — toolbar button and `toggle-expand` action only.
- Theme gallery, theme import, themes folder, four colour overrides — unmounted by owner
  decision 2026-08-19; parsers and tests still build. Not proposed for restoration.
- `defaultAgent` — "Set default" removed 2026-08-19; only `open-board.tsx:479` reads it. The
  schema comment ("the agent a new tab opens with") overclaims.
- `promptTemplates` — managed only from the Prompt Board popover; Reset wipes them.
- `worktreeColors`, `railOrder`, `sidebarWidth/Collapsed`, `dock*` — set by gestures; Reset
  wipes them without saying so.
- Non-default launch profiles — added by "Add command", visible only as quick-picker chips.
- `zoom-in/out/reset` actions change the shared font size; Settings does not mention them.
- `quickLaunchPromptExpanded` — schema only; no reader or writer anywhere (dead field).

### Defects and inaccurate descriptions (confirmed from code)

1. **Reset scope is wider than its text.** `resetSettings()` patches the whole
   `DEFAULT_SETTINGS`: it also clears keybindings, rail order, worktree colours, sidebar/dock
   geometry, tab bar position, browser home and last page, launch profiles, models, GitHub star
   state (the star ask returns), and switches every signal adapter off — which makes the host
   `syncAgentSettings` unregister Claude/Codex hooks. The confirm names six areas.
2. **Saved launch commands cannot be removed.** `add()` appends a profile; the only other
   writer, `withAgentCommand`, edits or removes the *effective* one. Any non-default profile
   lives until a full Reset.
3. **Orphan launch profiles.** "Add command" validates characters only. Profiles match an
   agent by `commandAgentId(command) === agentId`; custom agent ids are `custom:<slug>` and a
   binary can never contain `:`, so a command for a custom agent (or any unknown binary) is
   saved, starred, never used, never shown.
4. **Signals switch can claim "on" while nothing is applied.** Both integrations catch
   registration failures into a main-process log; the renderer has no applied/failed
   state. **Correction 2026-10-04:** the audit read a stale local `main` (43 commits behind
   origin). The Windows half is fixed on origin — `02e17a1` + `5b85def` add
   `hooksSupported` and `src/settings/agent-hooks-support-store.ts`, making Claude's
   switch unavailable on Windows. The failure-state half still stands.
5. **Notifications text.** "when a background agent finishes or needs you" — it fires only
   while the Deck window is unfocused (`tab-manager.ts:254`), and also for warnings/errors. An
   agent in a hidden tab while Deck is focused never notifies. OS permission state is not shown.
6. **Fragmented IA.** Five of ten stops hold one row; "Links & editor" holds no editor control;
   Quick agents re-lists every agent already listed in the catalog; the Token usage link is
   navigation, not a setting; Studio pages and pill pages use two visual grammars.
7. **No applied-state signals.** No row says it differs from default; nothing says a change
   only reaches new sessions (launch command, flags, model, Signals) versus now (font,
   scrollback); there is no save status besides failure toasts.

## 2. Proposed structure

Eight rail stops (from ten) plus search. Order follows frequency of use.

| Stop | Holds | Replaces |
| --- | --- | --- |
| Appearance | Color mode, Text, Layout, Identity + live preview | Appearance |
| Terminal | History, Cursor, Selection + terminal preview | Terminal |
| Agents | Master–detail agent list, Quick launch, Prompt templates | Agents (+ Quick agents) |
| Notifications | Native alerts, which events, permission state, test | Notifications |
| Files & browser | Open with, Editor, Browser | Links & editor + Browser |
| Shortcuts | Filterable keymap, conflicts summary, reset all | Shortcuts |
| About | Version, updates, release notes, usage analytics disclosure | About + Privacy |
| Data & reset | Data folder, export/import, reset preferences / layout | Reset |

Shared spine: a renderer registry `settingKey → {page, group, label, keywords, default,
scope: preference | layout | data, appliesTo: now | new-sessions}`. It drives search,
modified marks, per-page reset, the exact Reset text and the export filter.

Page anatomy (Studio): title + one-line purpose, groups with a short task title, rows with
one value; descriptions only where behaviour is not obvious, the rest in tooltips. Low-use
rows sit behind a per-group "More" disclosure (no global basic/advanced switch). A changed row
carries a dot and ↺; the page head shows "N changed · Reset page". Rows whose change reaches
only new sessions carry a quiet "new sessions" tag. The header gains a save status
(Saving… / Saved / Couldn't save · Try again — retry re-sends the current values of the
failed keys, never a stale patch).

Narrow (< 720px): rail keeps DL-11.7 truncation; search collapses to an icon; Agents becomes
list → detail drill-in with Back; previews stack below controls.

## 3. Function scope

E = Electron-only new host command, degrades on Tauri through `available`.

| Function | Status | Value | Storage | Renderer | Host |
| --- | --- | --- | --- | --- | --- |
| Settings search | new | find any of ~80 controls | none | registry + rail search | — |
| Modified marks, per-page reset | new | see and undo own changes | none | registry | — |
| Honest Reset (preferences vs layout) | fix | no surprise wipes | none | registry-scoped patches | — |
| Save status | new | trust that a change stuck | none | store exposes pending/error | — |
| Agents master–detail, one list | redesign | one place per agent | existing keys | new layout | — |
| Saved commands list (default + delete) | fix | remove stale commands | `launchProfiles` | list rows | — |
| Add-command validation | fix | no orphan profiles | — | refuse unknown binaries | — |
| Signals applied state | fix | know hooks are really on | none | status row | E: per-agent applied/error + event |
| Match system color mode | new | follow OS light/dark | new `followSystem` | `resolveTheme` + selector | — |
| Line height | new | reading comfort | new `lineHeight` | xterm option + preview | — |
| Expand focused pane row | surface | discoverable | `focusExpand` | row | — |
| Cursor style / blink | new | terminal preference | new keys | xterm options | — |
| Copy on select | new | common terminal habit | new key | selection → clipboard | — |
| Notification events filter | new | only "needs you" | new key | notifier gate | — |
| Send test notification | new | verify OS setup | none | existing send path | — |
| Notification permission state | new | explain silence | none | status row | E: open OS notification settings |
| Editor tab size / word wrap | new | editor comfort | new keys | Monaco `updateOptions` | — |
| Browser home validation | fix | catch typos early | — | inline warning | — |
| Clear browser data | new | reset dev logins | none | action row | E: clear `persist:deck-browser` |
| Shortcuts filter + reset all | new | 50 rows are slow to scan | — | filter, bulk reset | — |
| Prompt templates list | surface | manage outside popover | `promptTemplates` | list rows | — |
| Open data folder | new | find settings.json | none | action row | E: open userData |
| Export / import preferences | new | move or back up setup | file | validate + preview diff | E: save dialog + file read/write |

Not proposed: theme gallery/import/overrides (owner decision 2026-08-19); Option-as-Meta
(breaks IME composition, e.g. Vietnamese Telex — `pane.ts:215`); font ligatures (new
dependency); global UI density (touches every chrome rule for little gain over font size);
restoring Set default (`defaultAgent` drives only the Open board).

Phasing: P1 IA + spine + Agents redesign + fixes 1–3 (renderer only). P2 new renderer-only
options. P3 Electron host additions (Signals state, permission, browser data, data folder,
export/import).

## 4. Research update (2026-10-10)

Owner asked (2026-10-10) for research and a whole-surface proposal instead of piecemeal
tweaks. Two read-only agents: a re-audit at `f1fa8fb1` and a reference scan (VS Code, Zed,
Warp, Windows Terminal, Ghostty, Claude Code, Codex app, Cursor, Conductor, Superset, crystl,
Raycast, Apple HIG). Warp `settings.toml` hot reload + error banner + bundled schema and the
Codex app's never / background / always turn-complete rule were spot-checked at source.

Re-audit deltas: defects 1, 3, 5, 6 still present; 2 and 7 partly; 4 half fixed (Windows
done, failure state missing). `defaultAgent` is read-only, `quickLaunchPromptExpanded` dead,
`worktreeColors` gone from the schema. The prototype survives only in
`backup/main-2026-10-07` (`01751d8b`, 42 files) and still carries `worktreeColors`.

Additions to section 3 (not in the 10-04 table):

| Function | Value | Source pattern | Effort |
| --- | --- | --- | --- |
| Notification rules: turn-complete never / background / always; needs-input and permission switches; sound | attention is Deck's core | Codex app, Superset, crystl | S–M |
| Context entry points: pane/rail/toast "Settings…" opens the row highlighted; ⌘, reopens last page | settings found where the need appears | Zed, Raycast, crystl | S |
| `deck://settings/<id>` deep link (E) | docs and toasts link to a row | VS Code, Codex app | S |
| Shortcut search by pressed chord | "what does ⌘K do" | Codex app | S |
| Agent health line (found / version / path / repair) and read-only "Open config" for `~/.claude/settings.json`, `~/.codex/config.toml` | permissions and MCP stay with the CLI | Claude Desktop, Codex IDE, crystl | S–M |
| Settings file escape hatch: open file, hot reload, warning banner on invalid values (E) | dotfiles; `validateSettings` silently drops bad keys today | Warp, Zed, WezTerm | M |
| Default worktree folder (`worktree-path.ts:41`), shell override (`macos.ts:36`), pane env vars (`spawn.ts:141`) | hardcoded today | Superset, Emdash | S–M |
| Update channel (stable / beta) (E) | `allowPrerelease` derived from the running version | — | S |
| Per-project overrides with "Reset to inherited", trust-gated | repo-specific worktree dir, default agent, setup | Windows Terminal, Conductor, Claude Code | L, needs spec |
| Settings CLI for agents (`deck settings --json`, allowlisted `set`) | agents configure Deck | crystl, Superset, Warp | M, security review |

Recommended order: W0 honest fixes (defects 1, 2, 3, 5, dead key) → W1 registry spine + IA +
search + changed/reset + one visual grammar (revive the prototype, drop `worktreeColors`) →
W2 notifications rules, Agents master–detail + health, terminal/editor options, context
entry points → W3 Electron host work (signals state, permission state, browser data, data
folder, settings file, export/import, update channel) → W4 per-project settings and CLI
behind their own specs. Still declined: Option-as-Meta, theme gallery, analytics switch,
cost caps (no reference app ships one).

## Forks requiring owner approval (batch)

**Superseded 2026-10-10 (`fb03b2b3`):** DESIGN-LANGUAGE.md now has two tiers. Every DL row
below (DL-6, DL-11.x, DL-12.x, DL-3.7) is a **pattern**, replaced by an eye-reviewed
redesign without per-rule approval. Only the two Product rows remain owner decisions.

| Rule | Today | Proposed |
| --- | --- | --- |
| DL-11.1/11.4 | rail is a list of tabs only | search field at the rail top; results replace the list while typing |
| DL-6 Studio amendment, DL-11.6 | Studio only on Appearance/Agents | Studio groups and switches on every page |
| DL-12.1/12.2 | list = one row per item, one × | Agents master–detail list; saved-command rows carry star + × |
| DL-6.1 | ↺ beside an overridden value | add a changed-dot and page-level "Reset page" |
| DL-6.5 | scrollback is a `cycle` | `menu` (five options) |
| DL-11.5 | Reset is its own last stop | "Data & reset", still last; per-page reset with confirm elsewhere |
| DL-11.1 header | Back + star | add save status |
| DL-11.7 | narrow rail only | Agents drill-in below 720px |
| Product | Privacy own stop | disclosure moves verbatim into About |
| Product | theme = Light/Dark | add Match system |

## Tasks

- [x] Step 1 audit (read-only).
- [x] Step 2–3 proposal recorded here.
- [x] Owner asked for the gallery prototype (2026-10-04), built by Sonnet subagents; the
      forks batch is reviewed on the prototype rather than approved in advance.
- [ ] Step 4 prototype: gallery section `settings-redesign` on in-memory data, all eight
      pages; search, changed marks, per-page reset, loading, load error, save error,
      agent-scan failure, Windows host, remote edit, 480px. Files under
      `src/gallery/sections/settings-redesign/` (primary checkout, uncommitted); contract
      `model.ts` + `primitives.tsx` written by the lead, shell and pages by four agents.
- [ ] Owner approves prototype.
- [ ] P1 / P2 / P3 integration, each with its own verification entries below.

## Verification evidence

- Audit claims are code-path reads at base revision; no gates run (read-only step).
- Prototype (2026-10-04, primary checkout): headless Chromium (playwright-core) walked
  all eight pages at 1280/900/480 frame widths, dark and light, plus search → jump,
  save failure, loading, load error, hook failure, scan failure, invalid command and the
  narrow Agents drill-in: zero page errors or console errors. `npx tsc --noEmit` exit 0
  on the local tree; oxlint 0 errors and prettier clean on the prototype folder.
  Screenshots: `/tmp/srd-qa/`.
- Fixed during QA: the gallery skin's `--gx-chat-*` tokens resolved on the gallery root,
  so Light left the rail black and row labels invisible — re-declared on `.srd-frame`;
  commands used `--board-font` (DL-4.1 keeps mono in the terminal) — now `--ui-font`.

## Handoff

Prototype ready for owner eye review at
`http://127.0.0.1:5175/gallery.html?section=settings-redesign` (gallery server from the
primary checkout). 41 files under `src/gallery/sections/settings-redesign/` plus one
registry entry in `src/gallery/section-registry.ts`; nothing committed. Waiting on owner:
eye review of the structure and the forks batch, then which phase (P1–P3) to integrate
first. Known prototype-only gaps: `restartDemo` does not reset page-local signals
(notification permission, open Add-agent form); layout keys have no row anchor, so a
search hit on them opens Data & reset without a flash. Dead `quickLaunchPromptExpanded`
stays out of scope.

2026-10-10: the accent pass (switches, the accent nav tick, filled update pill, desc text)
sits uncommitted in worktree `../../spacevibe-deck-worktrees/settings-polish`
(`feat/settings-polish`), awaiting the owner's eye review of four Electron screenshots.
It is committed as WIP `28805158` on `feat/settings-polish` (no worktree now) and stays
unmerged until that review. Its DL hunks (DL-3.7, the DL-6 table, DL-11.2, DL-21.3) were
written against the old rulebook and must be re-ported by meaning onto the two-tier DL
before it rebases; DL-3.7 is now a _(pattern)_ rule.

2026-10-10 exploration round: worktree `../../spacevibe-deck-worktrees/settings-polish`
now holds branch `feat/settings-explore` (from `da657e63`). Gallery section
`settings-explore` switches Command / Canvas / Control center / Reference; the Reference is
the 10-04 prototype restored from `backup/main-2026-10-07` (`9f6f9602`, `5486b06d`).
It stays open overnight for the owner's pick; it is not merged to `main` until the pick is
promoted into the real Settings, then the losing directions are deleted. Next step for this plan:
a fresh exploration round of 2–3 divergent Settings directions in the gallery, unbound by
patterns (§4 above lists the feature inputs).
