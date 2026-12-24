# Attention outside the window: alert click to pane, Dock badge

Record: Active task plan — implementation approved by the owner's request on 2026-10-24.
Settings screenshots approved on 2026-10-24 ("Duyệt UI, commit"). Native signed-build checks remain open.
Started: 2026-10-24
Base revision: `main` `36c4bd77`, clean primary checkout.
Requirements: no spec. The confirmed intent lives in the owner's task note
`/Users/kyantran/Documents/Development/Vault/kanban/deck-feat-attention-outside-app.md`
(`intent: confirmed`); the acceptance criteria below are its summary (D4).

## Requirements reference and delivery scope

- **AO1 Default on.** `DEFAULT_SETTINGS.agentNotifications` becomes `true`. A `settings.json`
  written before this change that stores `false` is flipped to `true` once; a `false` the user
  sets after the change survives every reload. The OS permission prompt is macOS's own, shown
  by the first alert Deck posts; Deck draws no prompt.
- **AO2 Kinds.** Alerts stay background-only (the existing per-window focus gate) and fire for
  `completed`, `requested` (asked or waiting for approval — one kind in Deck) and `error`.
  `warning` (OSC 9;4 state 4, an agent still working) no longer alerts.
- **AO3 Click.** Clicking a Deck alert restores (if minimized), shows and focuses the window
  that posted it, then focuses that exact pane through the rail's preflight (`focusRailPane`).
  A pane that no longer exists in that window leaves only the window focused.
- **AO4 Badge.** The Dock badge is the sum over windows of each window's "N need you" count
  (`currentAttentionList().entries.length`); `0` hides it; a closed window's count leaves the
  sum. The count is the chip's own, so it includes a finished pane not yet looked at (see
  Decision 1). The Deck toggle does not gate the badge; macOS's Badges switch does.
- **AO5 Settings.** The Agent notifications row keeps its toggle and gains an
  **Open System Settings** button (macOS Notifications pane, Windows `ms-settings:notifications`),
  hidden on `unsupported`.
- **AO6 R6.** Every new or changed channel is pinned in
  [`scripts/electron-ipc-contract.test.ts`](../../scripts/electron-ipc-contract.test.ts).
- **AO7 Boundaries.** No new dependency; no change to close/quit, the window coordinator or
  `electron/main.ts`; code, comments and commits in English.
- **AO8 Windows.** Alert and click work; no badge (Electron's `setBadgeCount` is macOS/Linux).

Out of scope: Dock bounce, a global shortcut, a tray icon, per-kind toggles, reading macOS's
authorization state (needs a native module), re-attaching click handlers to alerts from an
earlier session (`Notification.getHistory`), removing a delivered alert once its pane is acked.

## Facts the approach rests on (read 2026-10-24)

- Electron is `43.7.5`. macOS notification APIs need a code-signed app; unsigned builds deliver
  nothing (`node_modules/electron/electron.d.ts`, `Notification.getHistory` note). Correction
  verified on 2026-10-24: `scripts/electron-dev-launch.mjs` ad-hoc signs Deck Dev under its own
  bundle identity. `electron:dev` is not unsigned; native behavior must be checked on that
  exact identity, and a dev result does not establish release-app permission or delivery.
- `app.setBadgeCount` is `linux,darwin`, and on macOS needs notification permission (same file).
- No Electron API reads macOS's notification authorization.
- `notification_send` takes its payload whole
  ([`register-shell.ts:84-89`](../../electron/ipc/register-shell.ts)) and the facade sends a
  variable ([`shell-host.ts:33-35`](../../src/host/shell-host.ts)), so the contract scanner
  skips it today (`destructuredKeys` returns null, `sentKeys` sees no inline object).
- A `Notification` with no live reference can be collected, and its `click` handler with it.
- The notifier's copy table includes `warning`
  ([`agent-notifier.ts:58-63`](../../src/terminal/agent-notifier.ts)); `warning` is OSC 9;4
  state 4 ([`agent-activity.ts:137-139`](../../src/terminal/agent-activity.ts)).
- The rail folds `requested`, `warning` and `completed` into `asked`
  ([`agent-rail-model.ts:362-365`](../../src/ui/agent-rail-model.ts)), and the chip counts
  `asked` + `failed` ([`attention-list-model.ts:168`](../../src/ui/attention-list-model.ts)).
- `focusRailPane` ([`app.tsx:430-450`](../../src/ui/app.tsx)) is the preflight plus
  `activateForAttention` that the rail and the chip already use.
- Hidden settings keys exist: `railOrder` has `page: null`
  ([`settings-registry.ts:130`](../../src/settings/settings-registry.ts)) and a `NONE` row
  ([`settings-rows.ts:91`](../../src/settings/settings-rows.ts)).
- `updateSettings` sends a patch that main merges into the stored object
  ([`settings-store.ts:172`](../../src/settings/settings-store.ts),
  [`settings-ipc.ts`](../../electron/settings-ipc.ts)); load validates the raw file
  ([`settings-store.ts:120`](../../src/settings/settings-store.ts)). A migration computed only
  in memory is therefore lost on the next load, and a later `false` patch without the marker
  would be flipped again.
- Platform in the renderer: `DesktopPlatform` in [`platform.ts`](../../src/lib/platform.ts).

## Decisions

1. **Badge = the chip's number**, including a finished pane not yet opened and a `warning`
   pane, because the rail folds both into `asked`. Reason: the badge and the in-app chip cannot
   disagree, and the original task note asked for exactly "N need you". The approved implementation follows this count, as restated at implementation start.
   Excluding finished panes would mean a second count beside `buildAttentionList`.
2. **Focus gate stays per window.** An agent in window B alerts while the user works in window A.
   Reason: B's rail is not on screen, and the gate already lives in each window's `TabManager`.
3. **Alerts are routed to the window that posted them,** found with
   `BrowserWindow.fromWebContents(event.sender)`, not through the window coordinator. A pane moved
   to another window after its alert falls back to focusing the posting window. Reason: AO7.
4. **One live alert per pane.** `id: pane-<paneId>`, and a new alert for the same pane closes the
   previous one, so retained references are bounded by pane count.
5. **The migration persists itself.** A hidden marker key (working name
   `agentNotificationsDefaultOn`) is written the first time a file without it loads through
   the normal patch path. The renderer sends only the marker; `electron/settings-merge.ts`
   conditionally enables notifications against main's current marker, so a late window cannot
   undo an opt-out. The renderer retains a pending flag across failed saves because main's
   cached marker is not proof it reached disk. Every later persisted marker trusts the boolean.
6. **Open System Settings is a fixed-URL channel**, not `shell_open_url`, so the renderer never
   passes a URL and `OPENABLE_SCHEMES` stays closed. macOS URL:
   `x-apple.systempreferences:com.apple.Notifications-Settings.extension`, with `?id=<bundle id>`
   only if it deep-links on the device check (T8).

Expected forks: none. Hard stops: anything that needs `electron/main.ts`, the window coordinator,
close/quit, a dependency, or builder/identity configuration (including the AUMID below).

## Approach

**Main** ([`register-shell.ts`](../../electron/ipc/register-shell.ts),
[`channels.ts`](../../electron/ipc/channels.ts)):

- `notification_send` destructures `{ title, body, paneId }` and validates them (`title`
  string, `body` optional string, `paneId` optional non-negative integer). It keeps the alert in
  a `Map` keyed `<webContents id>:<paneId>`; on `click` it restores, shows and focuses the posting
  window and sends `EVENTS.notificationActivated` (`notification:activated`, flat `{ paneId }`) to
  that `webContents`; on actual dismissal or `failed` it drops the reference if still current.
  Windows `close({ reason: "timedOut" })` retains the route because the toast remains in Action
  Center; entries for
  a destroyed `webContents` are dropped.
- New `CHANNELS.attentionBadgeSet` (`attention_badge_set`, flat `{ count }`): validates a
  non-negative integer, keeps one count per `webContents`, and calls `app.setBadgeCount(sum)` on
  darwin/linux only; `webContents` `destroyed` removes the count and recomputes. Main re-applies
  the last sum after each alert it shows: on macOS the badge needs notification permission, the
  permission prompt arrives with the first alert, and the renderer sends only when the count
  changes, so without the re-apply the first badge after "Allow" stays missing.
- New `CHANNELS.notificationOpenSettings` (`notification_open_settings`, no payload): opens the
  platform's fixed notifications URL; resolves `false` on `unsupported`.

**Renderer:**

- [`shell-host.ts`](../../src/host/shell-host.ts): `sendNotification` sends an inline
  `{ title, body, paneId }`; new `setAttentionBadge`, `openNotificationSettings`,
  `listenNotificationActivated`. [`host-stub.ts`](../../src/gallery/host-stub.ts) gains the two
  channels.
- [`native-notification.ts`](../../src/lib/native-notification.ts): optional `paneId` passes
  through. [`agent-notifier.ts`](../../src/terminal/agent-notifier.ts): `warning` leaves the copy
  table and never sends; the payload carries `n.paneId`.
- [`app.tsx`](../../src/ui/app.tsx): on mount, listen for activation, find the tab index that
  owns the pane in `tabViews`, call `focusRailPane(index, paneId)`; unknown pane → nothing.
- Badge sync: a module beside the chip (`src/ui/attention/attention-badge-sync.ts`) with a
  `computed` over `currentAttentionList().entries.length` and an `effect` that invokes
  `setAttentionBadge` once per distinct value; started on App mount (sends the initial value, so a
  reload resets the window's count), disposed on unmount.
- Settings: [`settings-schema.ts`](../../src/settings/settings-schema.ts) default `true` plus the
  marker; registry `page: null`; row `NONE`.
  [`notifications-section.tsx`](../../src/ui/settings/sections/notifications-section.tsx) gains
  the button, built from the existing `Button` control.

## Tasks

- [x] **T1: Main channels** — AO3, AO4, AO6, AO8
  - Files: `electron/ipc/register-shell.ts`, `electron/ipc/channels.ts`,
    `electron/ipc/register-shell.test.ts`, `scripts/electron-ipc-contract.test.ts`
  - Verify: tests for a rejected payload, click → restore/show/focus + one activation event with
    the pane id, a replaced alert closing the old one, badge sum across two senders, a destroyed
    sender leaving the sum, the sum re-applied after an alert, no `setBadgeCount` on win32;
    contract fixtures for
    `notification_send` `{ title, body, paneId }`, `attention_badge_set` `{ count }`,
    `notification_open_settings` zero-payload.
- [x] **T2: Notifier and facades** — AO2
  - Files: `src/host/shell-host.ts`, `src/gallery/host-stub.ts`, `src/lib/native-notification.ts`,
    `src/terminal/agent-notifier.ts` and their tests
  - Depends on: T1 (channel names)
  - Verify: `warning` sends nothing; `completed` / `requested` / `error` send with `paneId`.
    `agent-notifier.test.ts` asserts `warning` alerts today (`:47`, `:73`, `:172-183`,
    `:218-265`): those cases are rewritten in the same commit, the dedupe cases moved to another
    kind. `tab-manager.notifier.test.ts` stays green.
- [x] **T3: Click lands on the pane** — AO3
  - Files: `src/ui/app.tsx` (or a small helper beside it if the lookup wants a test of its own)
  - Depends on: T2
  - Verify: an activation for a pane in a background tab focuses that pane and acks no other; a
    pane in another space lands the same way the chip does (space switches, pane focused); an
    unknown pane changes nothing; an open Settings screen is dismissed first (the preflight).
- [x] **T4: Badge sync** — AO4
  - Files: new `src/ui/attention/attention-badge-sync.ts` + test, `src/ui/app.tsx`
  - Depends on: T2
  - Verify: asked/failed panes raise the count, acknowledging lowers it, an unchanged count sends
    nothing, `0` is sent when the last one clears.
- [x] **T5: Default on + one-time migration** — AO1
  - Files: `src/settings/settings-schema.ts`, `settings-registry.ts`, `settings-rows.ts`,
    `settings-store.ts` if the persist step lands there, and their tests (the existing
    `settings-schema.test.ts:74-90` expectations of `false` change in the same commit)
  - Docs in the same commit (user-visible default): [`docs/user/settings.md:49-50`](../user/settings.md)
    drops "(off by default)"; the vi `settings.md` translation follows, then
    `npm run docs:translations -- --stamp vi/settings`.
  - Verify: a file storing `false` without the marker loads `true` and is persisted with the
    marker; a file with the marker and `false` stays `false`; `{}` loads `true`; turning the toggle
    off after the migration survives a reload.
- [x] **T6: Open System Settings button** — AO5 (UI change: eye approval before commit)
  - Files: `src/ui/settings/sections/notifications-section.tsx` + test
  - Depends on: T1
  - Docs in the same commit: the Notifications section of `docs/user/settings.md` says a click
    opens the pane, the Dock shows the count, and Open System Settings is where macOS/Windows
    control it; vi translation + stamp as in T5.
  - Verify: the button calls the channel on macOS/Windows and is absent on `unsupported`; a
    screenshot from an isolated-userData run to scratch; owner eye approval; then
    `impeccable distill` / `clarify` on the row; `npm run build:landing` resolves guide links.
- [x] **T7: Trap entry**
  - Files: [`docs/internals/traps.md`](../internals/traps.md) "Hosts and evidence": macOS alerts,
    the permission prompt and Dock badge need native evidence on the exact app identity;
    `electron:dev` is ad-hoc signed, while `electron:package` is the unsigned target.
  - Verify: `CHANGELOG.md` entry on `main` at merge.
- [ ] **T8 (owner, on a signed build): native check** — AO1–AO5 on device
  - With Deck in the background: the first alert brings macOS's permission prompt; an agent that
    finishes, asks and fails each alerts; a click lands on the pane in a background tab of a
    minimized window; the badge appears right after "Allow" is granted, follows the chip and
    clears at 0; Open System Settings opens the
    Notifications pane (and with `?id=` whether it deep-links to Deck).

## Verification

Per `AGENTS.md`: the tests beside each changed file, `scripts/check-changed.sh`, and
`npx vitest run scripts/ src/styles/ --exclude '.claude/**'` before any push (the pre-push hook
runs the same set). Full suite, `npm run build` and `electron:build` are CI's job and run locally
only when needed for the requested checks. The approved T6 screenshot run used `test-deck-app`
with an isolated userData and required renderer/main builds. It tests in-app integration;
T8 remains the native OS evidence.

Out-of-scope finding (hypothesis, unverified): `electron/main.ts:718` sets the AUMID
`dev.spacevibe.deck.electron` while the release build's `appId` is `dev.spacevibe.deck`
(`electron-builder.release.yml:22`), so Windows toasts from the release build may carry or route
under an identity the installer's shortcut does not own. Check: click a Deck toast on a real
Windows install. Identity config is a fork, so it is not part of this plan.

## Progress

- 2026-10-24: T1–T7 implemented in `.claude/worktrees/attention-outside-app`, branch
  `worktree-attention-outside-app`, based on `36c4bd77e27be9bde53861c4712149f0e713c5b5`.
- Added the atomic migration guard in `electron/settings-merge.ts` beyond T5's original file
  list. A cached-but-unsaved marker retry was reproduced red, fixed, and verified green.
- Independent correctness/TypeScript, tests/React, and security reviews ran. The Windows toast
  timeout finding and migration failure/retry test gap were fixed and re-reviewed. Gitleaks
  passed all 28 scanned source/test paths; Semgrep had no new production finding (two test files
  partially parsed, one pre-existing App hit). No open confirmed finding remains.
- `scripts/check-changed.sh`: 16 test files, 350 tests passed; renderer typecheck and changed-file
  lint passed. `npx vitest run scripts/ src/styles/ --exclude '.claude/**'`: 28 files, 428 tests
  passed. `npm run build`, `npm run electron:build`, `npm run build:landing` passed. The renderer
  build retains its large-chunk warning; landing notes the pre-existing stale vi/getting-started
  translation. vi/settings is current. Full `npm test` was not run.
- Impeccable distill/clarify and quality-gates review kept the existing ToggleRow/Button pattern,
  with no extra styling or redundant new helper copy. Mechanical detector returned `[]`.
- Owner approved both Dark and Light Settings screenshots on 2026-10-24.
- No change to main.ts, coordinator, PTY ownership, close/quit, dependencies, signing or identity.

### Isolated Electron evidence

- Checkout: `.claude/worktrees/attention-outside-app`; PID `98572`; base `36c4bd77` plus this
  working diff. userData: `/Users/kyantran/scratch/spacevibe-deck/attention-outside-app-9yVhDD/userdata`
  (temporary runtime data removed after the run). No real agent CLI was launched; two compiled
  scratch stubs named `claude` provided deterministic OSC output in real PTYs.
- Evidence directory: `/Users/kyantran/scratch/spacevibe-deck/attention-outside-app-9yVhDD/`.
  `electron-evidence.json` records observations. Settings screenshots:
  `settings-notifications-dark.png`, `settings-notifications-light.png`. Baseline and attention
  before/after screenshots are retained there too.
- Real UI inputs: open Notifications; legacy false is migrated and saved with marker; disable,
  reload and observe false; enable again; press Open System Settings twice. The OS opening was
  intercepted and recorded the exact fixed macOS URL twice. No `?id=` was added.
- Diagnostic native boundary: Notification.show and app.setBadgeCount were intercepted. Real
  stub OSC output in a background pane triggered the notifier. Simulated Notification click
  restored the minimized window and focused pane 1 in another space; chip 2 -> 1, while pane 2
  stayed failed. Repeated with Settings open: Settings became aria-hidden=true and only pane 1
  was acknowledged. An unknown-pane activation left Settings open. Real rail click on the last
  failed pane removed the chip and sent badge 0. Console/page errors: [].
- Playwright's focus emulation initially kept document.hasFocus true while the window was
  minimized. Disabling Emulation.setFocusEmulationEnabled made the focus gate reflect the
  actual native window. This is a test-recipe gap, not an app fix.
- Native OS delivery, permission prompt, visible Dock badge, notification-center click, Windows
  installation identity, and the System Settings destination UI are unverified (T8). Synthetic
  events verify in-app routing only. The isolated processes were stopped by their own PID.

## Handoff

- Owner approved merge, main-branch dev launch, and this task's worktree cleanup on 2026-10-24.
- Implementation commit `29b73211` was rebased unchanged onto `bbc83029`, producing `e3eae2c7`.
  `git range-diff` reported an identical patch; main fast-forwarded to `e3eae2c7` without conflict.
- CHANGELOG and the dev-signing correction are committed on main as `6f2b1166`. Main's tracked
  working tree is clean. No push was performed.
- Post-merge verification on main: changed-file Prettier, renderer and Electron typechecks,
  oxlint, and docs-anchors passed. `check-changed.sh`'s unscoped test invocation picked up
  other `.claude/worktrees` checkouts and was stopped; its tests reran with `--exclude
  '.claude/**'`: 16 files / 350 passed. Policy suites: 28 files / 428 passed.
- `npm run electron:dev` is running on main for the owner's inspection: watcher PID `35374`,
  Electron PID `35413`, both cwd at the primary checkout; Vite `127.0.0.1:1420` returned HTTP
  200 and the watcher reported `Deck Dev: main ready (1656 ms)`. This is the ordinary dev
  userData, as authorized, not the earlier isolated test profile. Native behavior is not
  claimed verified merely because the dev process launched.
- Worktree `.claude/worktrees/attention-outside-app` and branch `worktree-attention-outside-app`
  were removed after confirming the commit was in main, no live process used the worktree,
  and its only non-build ignored file (`.env.local`) was identical to the primary copy.
- T8 remains unverified; the running main-branch dev app is ready for the owner's check.
- Remaining owner check: T8 against the running dev app and release identity as appropriate,
  plus Windows alert/click smoke. Keep the AUMID mismatch above as an unverified out-of-scope
  hypothesis.

/goal Attention outside the window (docs/plans/2026-10-24-attention-outside-app.md, AO1–AO8): agent notifications default on with a persisted one-time flip of stored `false`; background alerts for completed/requested/error, not warning; clicking an alert restores and focuses the posting window and focuses that pane via `focusRailPane`; the Dock badge equals the summed "N need you" chip count and clears at 0; Settings' Agent notifications row has Open System Settings; `notification_send` `{ title, body, paneId }`, `attention_badge_set` `{ count }` and `notification_open_settings` are pinned in the IPC contract test; tests beside changed files, check-changed and the scripts/ + src/styles/ suites pass; owner approved the Settings screenshot; settings guide + vi translation and the traps entry updated; no change to main.ts, the coordinator, close/quit or dependencies.
